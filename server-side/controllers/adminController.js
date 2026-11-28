import mongoose from 'mongoose';
import Event, { EVENT_CATEGORIES, EVENT_STATUSES } from '../models/Event.js';
import Payment from '../models/Payment.js';
import Registration from '../models/Registration.js';
import User from '../models/User.js';
import { createNotification } from '../services/notificationService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Retrieve high-level platform metrics, urgent clearance queue, and recent payments.
 * Route: GET /api/admin/dashboard
 */
export async function getDashboardMetrics(_req, res, next) {
  try {
    const [
      totalStudents,
      activeOrganizers,
      totalOrganizers,
      platformEvents,
      publishedEvents,
      pendingApprovals,
      totalRegistrations,
      successfulPaymentsCount,
      revenueAgg,
      recentApprovals,
      recentPayments,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'organizer', status: 'active' }),
      User.countDocuments({ role: 'organizer' }),
      Event.countDocuments(),
      Event.countDocuments({ status: 'published' }),
      Event.countDocuments({ status: 'pending' }),
      Registration.countDocuments({ registrationStatus: 'confirmed' }),
      Payment.countDocuments({ status: 'successful' }),
      Payment.aggregate([
        { $match: { status: 'successful' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Event.find({ status: 'pending' })
        .populate('organizer', 'name email organizationName contactNumber')
        .sort({ createdAt: -1 })
        .limit(5),
      Payment.find({ status: 'successful' })
        .populate('student', 'name email enrollmentNumber')
        .populate('event', 'title category')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const razorpayVolume = revenueAgg?.[0]?.total || 0;

    return res.status(200).json({
      success: true,
      metrics: {
        totalStudents,
        activeOrganizers,
        totalOrganizers,
        platformEvents,
        publishedEvents,
        pendingApprovals,
        totalRegistrations,
        successfulPaymentsCount,
        razorpayVolume,
      },
      recentApprovals,
      recentPayments,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * List all platform events across all lifecycle statuses with optional filters.
 * Route: GET /api/admin/events
 */
export async function getAdminEvents(req, res, next) {
  try {
    const { status, category, search, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (status && status !== 'all' && EVENT_STATUSES.includes(status)) {
      filter.status = status;
    }

    if (category && category !== 'all' && EVENT_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    if (search && String(search).trim()) {
      const safePattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      const matchedOrgs = await User.find({
        role: { $in: ['organizer', 'admin'] },
        $or: [{ organizationName: safePattern }, { name: safePattern }],
      }).select('_id');
      const orgIds = matchedOrgs.map((o) => o._id);

      const conditions = [{ title: safePattern }, { venue: safePattern }];
      if (orgIds.length > 0) {
        conditions.push({ organizer: { $in: orgIds } });
      }
      filter.$or = conditions;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [events, total] = await Promise.all([
      Event.find(filter)
        .populate('organizer', 'name email organizationName contactNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Event.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      events,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      currentPage: pageNum,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Approve a pending event proposal for public publication and alert organizer.
 * Route: PUT /api/admin/events/:id/approve
 */
export async function approveEvent(req, res, next) {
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

    if (['cancelled', 'completed'].includes(event.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot approve an event that is already ${event.status}.`,
      });
    }

    event.status = 'published';
    event.rejectionReason = null;
    await event.save();

    await createNotification({
      userId: event.organizer,
      title: `Event Approved: ${event.title}`,
      message: `Your event proposal "${event.title}" has been approved and is now live for student registrations.`,
      type: 'event_approved',
      relatedEventId: event._id,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Event proposal approved and published across CampusConnect.',
      event,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Reject a pending event proposal with mandatory feedback and alert organizer.
 * Route: PUT /api/admin/events/:id/reject
 */
export async function rejectEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID format.',
      });
    }

    const rawReason = req.body?.reason ?? req.body?.rejectionReason ?? '';
    const reason = String(rawReason).trim();

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason is required.',
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    if (['cancelled', 'completed'].includes(event.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot reject an event that is already ${event.status}.`,
      });
    }

    event.status = 'rejected';
    event.rejectionReason = reason;
    await event.save();

    await createNotification({
      userId: event.organizer,
      title: `Event Proposal Rejected: ${event.title}`,
      message: `"${event.title}" was declined during review. Reason: ${reason}`,
      type: 'event_rejected',
      relatedEventId: event._id,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Event proposal rejected with feedback dispatched to organizer.',
      event,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * List student accounts with registration counts and filters.
 * Route: GET /api/admin/students
 */
export async function getStudents(req, res, next) {
  try {
    const { search, status, page = 1, limit = 50 } = req.query;
    const filter = { role: 'student' };

    if (status && status !== 'all') {
      filter.status = status === 'inactive' ? 'deactivated' : status;
    }

    if (search && String(search).trim()) {
      const safePattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { name: safePattern },
        { email: safePattern },
        { enrollmentNumber: safePattern },
        { department: safePattern },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [students, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      User.countDocuments(filter),
    ]);

    let enriched = students;
    if (students.length > 0) {
      const studentIds = students.map((s) => s._id);
      const regCounts = await Registration.aggregate([
        {
          $match: {
            student: { $in: studentIds },
            registrationStatus: 'confirmed',
          },
        },
        {
          $group: {
            _id: '$student',
            count: { $sum: 1 },
          },
        },
      ]);
      const countMap = new Map(regCounts.map((row) => [String(row._id), row.count]));
      enriched = students.map((student) => {
        const { password: _removed, __v: _v, ...safeStudent } = student;
        return {
          ...safeStudent,
          registrationsCount: countMap.get(String(student._id)) || 0,
        };
      });
    }

    return res.status(200).json({
      success: true,
      students: enriched,
      total,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * List organizer accounts with hosted event counts and filters.
 * Route: GET /api/admin/organizers
 */
export async function getOrganizers(req, res, next) {
  try {
    const { search, status, page = 1, limit = 50 } = req.query;
    const filter = { role: 'organizer' };

    if (status && status !== 'all') {
      filter.status = status === 'inactive' ? 'deactivated' : status;
    }

    if (search && String(search).trim()) {
      const safePattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { name: safePattern },
        { email: safePattern },
        { organizationName: safePattern },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [organizers, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      User.countDocuments(filter),
    ]);

    let enriched = organizers;
    if (organizers.length > 0) {
      const orgIds = organizers.map((o) => o._id);
      const eventCounts = await Event.aggregate([
        { $match: { organizer: { $in: orgIds } } },
        { $group: { _id: '$organizer', count: { $sum: 1 } } },
      ]);
      const countMap = new Map(eventCounts.map((row) => [String(row._id), row.count]));
      enriched = organizers.map((org) => {
        const { password: _removed, __v: _v, ...safeOrg } = org;
        return {
          ...safeOrg,
          eventsCount: countMap.get(String(org._id)) || 0,
        };
      });
    }

    return res.status(200).json({
      success: true,
      organizers: enriched,
      total,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Provision a verified organizer account (Admin only).
 * Route: POST /api/admin/organizers
 */
export async function createOrganizer(req, res, next) {
  try {
    const {
      name,
      email,
      organizationName,
      contactNumber = '',
      password,
    } = req.body || {};

    const trimmedName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const trimmedOrg = String(organizationName || '').trim();

    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Representative name must be at least 2 characters long.',
      });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid institutional email address.',
      });
    }

    if (!trimmedOrg) {
      return res.status(400).json({
        success: false,
        message: 'Official organization or club name is required.',
      });
    }

    if (!password || String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const organizer = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      organizationName: trimmedOrg,
      contactNumber: String(contactNumber || '').trim(),
      password: String(password),
      role: 'organizer',
      status: 'active',
    });

    return res.status(201).json({
      success: true,
      message: 'Organizer account successfully provisioned and authorized.',
      organizer: {
        ...organizer.toJSON(),
        eventsCount: 0,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Activate or deactivate a student or organizer account.
 * Route: PUT /api/admin/users/:id/status
 */
export async function toggleUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format.',
      });
    }

    if (String(id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Administrators cannot deactivate their own active account.',
      });
    }

    const rawStatus = req.body?.status;
    const normalizedStatus = rawStatus === 'inactive' ? 'deactivated' : rawStatus;

    if (!['active', 'deactivated'].includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Status must be either 'active' or 'deactivated'.",
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Cannot modify administrator account status via this endpoint.',
      });
    }

    user.status = normalizedStatus;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `User account status updated to ${normalizedStatus}.`,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Retrieve global payment transaction ledger with student and event details.
 * Route: GET /api/admin/payments
 */
export async function getPaymentLedger(req, res, next) {
  try {
    const { status, search, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (status && status !== 'all' && ['pending', 'successful', 'failed'].includes(status)) {
      filter.status = status;
    }

    if (search && String(search).trim()) {
      const safePattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      const [matchedStudents, matchedEvents] = await Promise.all([
        User.find({
          role: 'student',
          $or: [{ name: safePattern }, { enrollmentNumber: safePattern }, { email: safePattern }],
        }).select('_id'),
        Event.find({ title: safePattern }).select('_id'),
      ]);

      const searchConditions = [
        { razorpayPaymentId: safePattern },
        { razorpayOrderId: safePattern },
      ];
      if (matchedStudents.length > 0) {
        searchConditions.push({ student: { $in: matchedStudents.map((s) => s._id) } });
      }
      if (matchedEvents.length > 0) {
        searchConditions.push({ event: { $in: matchedEvents.map((e) => e._id) } });
      }
      filter.$or = searchConditions;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate('student', 'name email enrollmentNumber')
        .populate('event', 'title category date')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Payment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      payments,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      currentPage: pageNum,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Compile university-wide event, attendance, category, and revenue reports.
 * Route: GET /api/admin/reports
 */
export async function getPlatformReports(_req, res, next) {
  try {
    const [
      totalStudents,
      totalOrganizers,
      totalEvents,
      totalRegistrations,
      totalPresent,
      successfulPaymentsCount,
      revenueAgg,
      activeDepts,
      categoryAgg,
      paymentByEventAgg,
      departmentAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'organizer' }),
      Event.countDocuments(),
      Registration.countDocuments({ registrationStatus: 'confirmed' }),
      Registration.countDocuments({
        registrationStatus: 'confirmed',
        attendanceStatus: 'present',
      }),
      Payment.countDocuments({ status: 'successful' }),
      Payment.aggregate([
        { $match: { status: 'successful' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      User.distinct('department', {
        role: 'student',
        status: 'active',
        department: { $nin: ['', null] },
      }),
      Event.aggregate([
        { $match: { status: { $in: ['published', 'completed'] } } },
        {
          $group: {
            _id: '$category',
            eventsCount: { $sum: 1 },
            footfall: { $sum: '$registeredCount' },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: 'successful' } },
        {
          $lookup: {
            from: 'events',
            localField: 'event',
            foreignField: '_id',
            as: 'eventDoc',
          },
        },
        { $unwind: '$eventDoc' },
        {
          $group: {
            _id: '$eventDoc.category',
            revenue: { $sum: '$amount' },
          },
        },
      ]),
      Registration.aggregate([
        { $match: { registrationStatus: 'confirmed' } },
        {
          $lookup: {
            from: 'users',
            localField: 'student',
            foreignField: '_id',
            as: 'studentDoc',
          },
        },
        { $unwind: '$studentDoc' },
        {
          $group: {
            _id: {
              $cond: [
                { $gt: [{ $strLenCP: { $ifNull: ['$studentDoc.department', ''] } }, 0] },
                '$studentDoc.department',
                'General Studies',
              ],
            },
            registrations: { $sum: 1 },
            presentCount: {
              $sum: { $cond: [{ $eq: ['$attendanceStatus', 'present'] }, 1, 0] },
            },
            eventSet: { $addToSet: '$event' },
          },
        },
        { $sort: { registrations: -1 } },
      ]),
    ]);

    const totalRevenueGross = revenueAgg?.[0]?.total || 0;
    const averageTurnoutRate =
      totalRegistrations > 0
        ? Number(((totalPresent / totalRegistrations) * 100).toFixed(1))
        : 0;

    const revByCatMap = new Map(paymentByEventAgg.map((r) => [r._id, r.revenue]));
    const categoryBreakdown = categoryAgg.map((cat) => ({
      category: cat._id,
      eventsCount: cat.eventsCount,
      footfall: cat.footfall,
      revenue: revByCatMap.get(cat._id) || 0,
    }));

    const departmentActivity = departmentAgg.map((dept) => ({
      department: dept._id,
      events: Array.isArray(dept.eventSet) ? dept.eventSet.length : 0,
      registrations: dept.registrations,
      turnoutPct:
        dept.registrations > 0
          ? Math.round((dept.presentCount / dept.registrations) * 100)
          : 0,
    }));

    return res.status(200).json({
      success: true,
      summary: {
        totalFootfall: totalPresent || totalRegistrations,
        averageTurnoutRate,
        totalRevenueGross,
        activeDepartmentsCount: activeDepts.length,
        totalEvents,
        totalRegistrations,
        totalStudents,
        totalOrganizers,
        successfulPaymentsCount,
      },
      categoryBreakdown,
      departmentActivity,
    });
  } catch (err) {
    return next(err);
  }
}
