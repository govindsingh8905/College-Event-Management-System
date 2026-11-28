import mongoose from 'mongoose';
import Event, { EVENT_CATEGORIES, EVENT_STATUSES } from '../models/Event.js';
import Registration from '../models/Registration.js';
import User from '../models/User.js';
import { createBulkNotifications } from '../services/notificationService.js';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseDateValue(value, { endOfDayIfDateOnly = false } = {}) {
  const raw = String(value || '').trim();
  if (!raw) return new Date(NaN);
  if (endOfDayIfDateOnly && DATE_ONLY_REGEX.test(raw)) {
    return new Date(`${raw}T23:59:59.999Z`);
  }
  return new Date(raw);
}

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildDateFilter(dateParam) {
  if (!dateParam || dateParam === 'all') return null;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (dateParam === 'today') {
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);
    return { $gte: startOfToday, $lt: endOfToday };
  }

  if (dateParam === 'week') {
    const endOfWeek = new Date(startOfToday);
    endOfWeek.setDate(endOfWeek.getDate() + 7);
    endOfWeek.setHours(23, 59, 59, 999);
    return { $gte: startOfToday, $lte: endOfWeek };
  }

  if (dateParam === 'month') {
    const endOfMonth = new Date(startOfToday);
    endOfMonth.setDate(endOfMonth.getDate() + 31);
    endOfMonth.setHours(23, 59, 59, 999);
    return { $gte: startOfToday, $lte: endOfMonth };
  }

  const parsed = new Date(dateParam);
  if (!Number.isNaN(parsed.getTime())) {
    const dayStart = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);
    return { $gte: dayStart, $lt: dayEnd };
  }

  return null;
}

function buildSortOption(sortParam) {
  if (sortParam === 'popular') {
    return { registeredCount: -1, date: 1 };
  }
  if (sortParam === 'price-low') {
    return { fee: 1, date: 1 };
  }
  return { date: 1 };
}

/**
 * List events with public discovery filtering, pagination, and organizer-owned views.
 * Route: GET /api/events
 */
export async function getEvents(req, res, next) {
  try {
    const {
      search,
      category,
      date,
      feeType,
      sort,
      page = 1,
      limit = 10,
      organizer,
      includeAllStatuses,
      status,
    } = req.query;

    const filter = {};
    const isOrganizerWorkspace = organizer === 'me';

    if (isOrganizerWorkspace) {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required to view organizer events.',
        });
      }
      if (!['organizer', 'admin'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Only organizers or administrators can access managed event listings.',
        });
      }

      filter.organizer = req.user._id;
      if (status && EVENT_STATUSES.includes(status)) {
        filter.status = status;
      } else if (includeAllStatuses !== 'true') {
        filter.status = 'published';
      }
    } else {
      // Strictly expose only published events in public/student discovery
      filter.status = 'published';
    }

    if (category && category !== 'all' && EVENT_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    if (feeType === 'free') {
      filter.fee = 0;
    } else if (feeType === 'paid') {
      filter.fee = { $gt: 0 };
    }

    const dateRange = buildDateFilter(date);
    if (dateRange) {
      filter.date = dateRange;
    }

    if (search && String(search).trim()) {
      const safePattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      const matchingOrganizers = await User.find({
        role: { $in: ['organizer', 'admin'] },
        $or: [{ organizationName: safePattern }, { name: safePattern }],
      }).select('_id');

      const organizerIds = matchingOrganizers.map((org) => org._id);
      const searchConditions = [
        { title: safePattern },
        { venue: safePattern },
        { description: safePattern },
      ];
      if (organizerIds.length > 0 && !isOrganizerWorkspace) {
        searchConditions.push({ organizer: { $in: organizerIds } });
      }
      filter.$or = searchConditions;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;
    const sortOption = buildSortOption(sort);

    const [events, total] = await Promise.all([
      Event.find(filter)
        .populate('organizer', 'name email organizationName')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Event.countDocuments(filter),
    ]);

    let enrichedEvents = events;
    if (isOrganizerWorkspace && events.length > 0) {
      const eventIds = events.map((ev) => ev._id);
      const attendanceStats = await Registration.aggregate([
        {
          $match: {
            event: { $in: eventIds },
            registrationStatus: 'confirmed',
          },
        },
        {
          $group: {
            _id: '$event',
            presentCount: {
              $sum: { $cond: [{ $eq: ['$attendanceStatus', 'present'] }, 1, 0] },
            },
            absentCount: {
              $sum: { $cond: [{ $eq: ['$attendanceStatus', 'absent'] }, 1, 0] },
            },
          },
        },
      ]);

      const statsMap = new Map(
        attendanceStats.map((row) => [String(row._id), row])
      );

      enrichedEvents = events.map((ev) => {
        const counts = statsMap.get(String(ev._id));
        return {
          ...ev,
          presentCount: counts?.presentCount || 0,
          absentCount: counts?.absentCount || 0,
        };
      });
    }

    const totalPages = Math.max(1, Math.ceil(total / limitNum));

    return res.status(200).json({
      success: true,
      events: enrichedEvents,
      total,
      totalPages,
      currentPage: pageNum,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Retrieve detailed metadata for a single event.
 * Route: GET /api/events/:id
 */
export async function getEventById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID format.',
      });
    }

    const event = await Event.findById(id).populate(
      'organizer',
      'name email organizationName'
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    // Hide unapproved/rejected proposals from students and public guests
    if (['pending', 'rejected'].includes(event.status)) {
      const isAdmin = req.user?.role === 'admin';
      const isOwner =
        req.user &&
        event.organizer &&
        String(event.organizer._id) === String(req.user._id);

      if (!isAdmin && !isOwner) {
        return res.status(403).json({
          success: false,
          message: 'This event is not published for public viewing.',
        });
      }
    }

    let isRegistered = false;
    if (req.user) {
      const existingReg = await Registration.exists({
        student: req.user._id,
        event: event._id,
        registrationStatus: 'confirmed',
      });
      isRegistered = Boolean(existingReg);
    }

    const remainingSeats = Math.max(0, event.capacity - event.registeredCount);
    const isSoldOut = event.registeredCount >= event.capacity;

    return res.status(200).json({
      success: true,
      event,
      isRegistered,
      isSoldOut,
      remainingSeats,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Create a new campus event proposal.
 * Organizers create with default status='pending'; Admins can auto-publish.
 * Route: POST /api/events
 */
export async function createEvent(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      image,
      date,
      startTime,
      endTime,
      venue,
      registrationDeadline,
      fee = 0,
      capacity,
    } = req.body || {};

    if (
      !title?.trim() ||
      !description?.trim() ||
      !category ||
      !image?.trim() ||
      !date ||
      !startTime?.trim() ||
      !endTime?.trim() ||
      !venue?.trim() ||
      !registrationDeadline ||
      capacity === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'All required event fields must be provided.',
      });
    }

    if (!EVENT_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${EVENT_CATEGORIES.join(', ')}.`,
      });
    }

    const eventDate = parseDateValue(date, { endOfDayIfDateOnly: true });
    const deadlineDate = parseDateValue(registrationDeadline, { endOfDayIfDateOnly: true });

    if (Number.isNaN(eventDate.getTime()) || Number.isNaN(deadlineDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Event date and registration deadline must be valid dates.',
      });
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (eventDate < startOfToday) {
      return res.status(400).json({
        success: false,
        message: 'Event date must be in the future.',
      });
    }

    if (deadlineDate > eventDate) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline cannot be after the event date.',
      });
    }

    const capacityNum = Number(capacity);
    if (!Number.isInteger(capacityNum) || capacityNum < 1) {
      return res.status(400).json({
        success: false,
        message: 'Maximum participant capacity must be a positive whole number.',
      });
    }

    const feeNum = Number(fee);
    if (!Number.isFinite(feeNum) || feeNum < 0) {
      return res.status(400).json({
        success: false,
        message: 'Registration fee must be 0 or greater.',
      });
    }

    const initialStatus = req.user.role === 'admin' ? 'published' : 'pending';

    const event = await Event.create({
      title: title.trim(),
      description: description.trim(),
      category,
      image: image.trim(),
      date: eventDate,
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      venue: venue.trim(),
      registrationDeadline: deadlineDate,
      fee: feeNum,
      capacity: capacityNum,
      organizer: req.user._id,
      status: initialStatus,
      registeredCount: 0,
    });

    return res.status(201).json({
      success: true,
      message:
        initialStatus === 'published'
          ? 'Event created and published.'
          : 'Event submitted for administrator approval.',
      event,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Update an event owned by the organizer (or any event if Admin).
 * Route: PUT /api/events/:id
 */
export async function updateEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID format.',
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwner = String(event.organizer) === String(req.user._id);
    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit another organizer\'s event.',
      });
    }

    if (['cancelled', 'completed'].includes(event.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot edit an event with status '${event.status}'.`,
      });
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'image',
      'date',
      'startTime',
      'endTime',
      'venue',
      'registrationDeadline',
      'fee',
      'capacity',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body?.[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.category !== undefined && !EVENT_CATEGORIES.includes(updates.category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event category.',
      });
    }

    const nextDate = updates.date
      ? parseDateValue(updates.date, { endOfDayIfDateOnly: true })
      : event.date;
    const nextDeadline = updates.registrationDeadline
      ? parseDateValue(updates.registrationDeadline, { endOfDayIfDateOnly: true })
      : event.registrationDeadline;

    if (Number.isNaN(nextDate.getTime()) || Number.isNaN(nextDeadline.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event date or registration deadline.',
      });
    }

    if (nextDeadline > nextDate) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline cannot be after the event date.',
      });
    }

    if (updates.capacity !== undefined) {
      const capNum = Number(updates.capacity);
      if (!Number.isInteger(capNum) || capNum < 1) {
        return res.status(400).json({
          success: false,
          message: 'Capacity must be a positive whole number.',
        });
      }
      if (capNum < event.registeredCount) {
        return res.status(400).json({
          success: false,
          message: `Capacity cannot be reduced below current registered count (${event.registeredCount}).`,
        });
      }
      updates.capacity = capNum;
    }

    if (updates.fee !== undefined) {
      const feeNum = Number(updates.fee);
      if (!Number.isFinite(feeNum) || feeNum < 0) {
        return res.status(400).json({
          success: false,
          message: 'Registration fee must be 0 or greater.',
        });
      }
      updates.fee = feeNum;
    }

    if (updates.date) updates.date = nextDate;
    if (updates.registrationDeadline) updates.registrationDeadline = nextDeadline;

    // Organizers editing a rejected proposal resubmit it into pending review; never self-approve
    if (!isAdmin && event.status === 'rejected') {
      updates.status = 'pending';
      updates.rejectionReason = null;
    }

    const wasPublished = event.status === 'published';
    const updatedEvent = await Event.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (wasPublished) {
      const registrations = await Registration.find({
        event: event._id,
        registrationStatus: 'confirmed',
      }).select('student');

      const studentIds = registrations.map((r) => r.student);
      await createBulkNotifications(studentIds, {
        title: `Event Updated: ${updatedEvent.title}`,
        message: `Details for "${updatedEvent.title}" have been updated. Please review the latest schedule and venue.`,
        type: 'event_updated',
        relatedEventId: updatedEvent._id,
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: 'Event updated successfully.',
      event: updatedEvent,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Cancel an owned event (or any event if Admin) and notify registered attendees.
 * Route: DELETE /api/events/:id
 */
export async function cancelEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID format.',
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwner = String(event.organizer) === String(req.user._id);
    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel another organizer\'s event.',
      });
    }

    if (['cancelled', 'completed'].includes(event.status)) {
      return res.status(400).json({
        success: false,
        message: `Event is already ${event.status}.`,
      });
    }

    event.status = 'cancelled';
    await event.save();

    const registrations = await Registration.find({
      event: event._id,
      registrationStatus: 'confirmed',
    }).select('student');

    const studentIds = registrations.map((reg) => reg.student);
    await createBulkNotifications(studentIds, {
      title: `Event Cancelled: ${event.title}`,
      message: `"${event.title}" scheduled for ${event.venue} has been cancelled by the organizer.`,
      type: 'event_cancelled',
      relatedEventId: event._id,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Event cancelled successfully.',
      event,
    });
  } catch (err) {
    return next(err);
  }
}
