import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { createNotification } from '../services/notificationService.js';

/**
 * Register authenticated student for a free published event.
 * Route: POST /api/registrations (and alias POST /api/registrations/free)
 */
export async function registerFree(req, res, next) {
  let seatReserved = false;
  let eventId = null;

  try {
    eventId = req.body?.eventId;
    if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid eventId is required.',
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.',
      });
    }

    if (event.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'Registration is closed because this event is not published.',
      });
    }

    if (Number(event.fee || 0) > 0) {
      return res.status(400).json({
        success: false,
        message: 'This is a paid event. Please use Razorpay checkout to register.',
      });
    }

    if (new Date() > new Date(event.registrationDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'The registration deadline for this event has passed.',
      });
    }

    const alreadyRegistered = await Registration.exists({
      student: req.user._id,
      event: event._id,
      registrationStatus: 'confirmed',
    });

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this event.',
      });
    }

    // Atomically increment registeredCount only when seat is still available
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        status: 'published',
        $expr: { $lt: ['$registeredCount', '$capacity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!updatedEvent) {
      return res.status(400).json({
        success: false,
        message: 'This event has reached maximum capacity.',
      });
    }

    seatReserved = true;

    const registration = await Registration.create({
      student: req.user._id,
      event: event._id,
      registrationStatus: 'confirmed',
      paymentStatus: 'free',
      attendanceStatus: 'unmarked',
    });

    await createNotification({
      userId: req.user._id,
      title: `Registration Confirmed: ${event.title}`,
      message: `Your free seat for "${event.title}" at ${event.venue} is confirmed.`,
      type: 'registration_confirmation',
      relatedEventId: event._id,
    }).catch(() => {});

    const populated = await Registration.findById(registration._id).populate(
      'event',
      'title category date startTime endTime venue fee status'
    );

    return res.status(201).json({
      success: true,
      message: 'Registration confirmed successfully.',
      registration: populated || registration,
    });
  } catch (err) {
    if (seatReserved && eventId) {
      await Event.findByIdAndUpdate(eventId, { $inc: { registeredCount: -1 } }).catch(() => {});
    }
    if (err?.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this event.',
      });
    }
    return next(err);
  }
}

/**
 * Retrieve all registered events for the logged-in student.
 * Route: GET /api/registrations/my-events
 */
export async function getMyEvents(req, res, next) {
  try {
    const registrations = await Registration.find({ student: req.user._id })
      .populate({
        path: 'event',
        populate: { path: 'organizer', select: 'name email organizationName' },
      })
      .populate('payment', 'razorpayOrderId razorpayPaymentId amount status createdAt')
      .sort({ registrationDate: -1 });

    return res.status(200).json({
      success: true,
      registrations,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Retrieve confirmed participants and attendance summary for an event (Owner Organizer or Admin).
 * Route: GET /api/events/:id/participants
 */
export async function getEventParticipants(req, res, next) {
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
        message: 'You are not authorized to view participants for another organizer\'s event.',
      });
    }

    const participants = await Registration.find({
      event: event._id,
      registrationStatus: 'confirmed',
    })
      .populate('student', 'name email enrollmentNumber department semester')
      .sort({ registrationDate: -1 });

    const totalRegistered = participants.length;
    const totalPresent = participants.filter((p) => p.attendanceStatus === 'present').length;
    const totalAbsent = participants.filter((p) => p.attendanceStatus === 'absent').length;
    const unmarked = totalRegistered - totalPresent - totalAbsent;

    return res.status(200).json({
      success: true,
      participants,
      summary: {
        totalRegistered,
        totalPresent,
        totalAbsent,
        unmarked,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Mark a participant's attendance manually ('present' or 'absent').
 * Guarded by ownership of the parent event (or Admin).
 * Route: PUT /api/registrations/:id/attendance
 */
export async function markAttendance(req, res, next) {
  try {
    const { id } = req.params;
    const { attendanceStatus } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration ID format.',
      });
    }

    if (!['present', 'absent'].includes(attendanceStatus)) {
      return res.status(400).json({
        success: false,
        message: "attendanceStatus must be either 'present' or 'absent'.",
      });
    }

    const registration = await Registration.findById(id).populate('event');
    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration record not found.',
      });
    }

    if (!registration.event) {
      return res.status(404).json({
        success: false,
        message: 'Associated event no longer exists.',
      });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwner = String(registration.event.organizer) === String(req.user._id);
    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update attendance for another organizer\'s event.',
      });
    }

    if (registration.registrationStatus !== 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Attendance can only be marked for confirmed registrations.',
      });
    }

    registration.attendanceStatus = attendanceStatus;
    registration.attendedAt = attendanceStatus === 'present' ? new Date() : null;
    await registration.save();

    return res.status(200).json({
      success: true,
      message: `Participant marked as ${attendanceStatus}.`,
      registration,
    });
  } catch (err) {
    return next(err);
  }
}
