import crypto from 'node:crypto';
import mongoose from 'mongoose';
import getRazorpayClient from '../config/razorpay.js';
import Event from '../models/Event.js';
import Payment from '../models/Payment.js';
import Registration from '../models/Registration.js';
import { createNotification } from '../services/notificationService.js';

/**
 * Create a server-side Razorpay order for a paid event.
 * Route: POST /api/payments/create-order
 */
export async function createOrder(req, res, next) {
  try {
    const { eventId } = req.body || {};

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
        message: 'Payments are only accepted for published events.',
      });
    }

    const feeInr = Number(event.fee || 0);
    if (!Number.isFinite(feeInr) || feeInr <= 0) {
      return res.status(400).json({
        success: false,
        message: 'This event is free. Use standard registration instead.',
      });
    }

    if (new Date() > new Date(event.registrationDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'The registration deadline for this event has passed.',
      });
    }

    if (event.registeredCount >= event.capacity) {
      return res.status(400).json({
        success: false,
        message: 'This event has reached maximum capacity.',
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

    const razorpay = getRazorpayClient();
    const amountInPaise = Math.round(feeInr * 100);
    const receiptId = `cc_${String(event._id).slice(-6)}_${Date.now()}`;

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: receiptId,
      notes: {
        eventId: String(event._id),
        studentId: String(req.user._id),
      },
    });

    await Payment.create({
      student: req.user._id,
      event: event._id,
      razorpayOrderId: order.id,
      amount: feeInr,
      currency: order.currency || 'INR',
      status: 'pending',
    });

    return res.status(201).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency || 'INR',
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Verify Razorpay payment signature via HMAC-SHA256 and confirm student registration.
 * Route: POST /api/payments/verify
 */
export async function verifyPayment(req, res, next) {
  let seatReserved = false;
  let verifiedEventId = null;

  try {
    const {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      eventId,
    } = req.body || {};

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !eventId) {
      return res.status(400).json({
        success: false,
        message:
          'razorpayOrderId, razorpayPaymentId, razorpaySignature, and eventId are required.',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid eventId format.',
      });
    }

    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment order not found.',
      });
    }

    if (String(payment.student) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to verify this payment order.',
      });
    }

    if (String(payment.event) !== String(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'Payment order does not match the specified event.',
      });
    }

    // Idempotent handling: return confirmed record cleanly without double-booking seats
    if (payment.status === 'successful' && payment.registration) {
      const existingReg = await Registration.findById(payment.registration).populate(
        'event',
        'title category date startTime endTime venue fee status'
      );
      return res.status(200).json({
        success: true,
        message: 'Payment was already verified and registration confirmed.',
        payment,
        registration: existingReg,
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret || keySecret.includes('YourRazorpaySecretKeyHere')) {
      return res.status(500).json({
        success: false,
        message: 'RAZORPAY_KEY_SECRET is not configured on the server.',
      });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
    const providedBuffer = Buffer.from(String(razorpaySignature).trim().toLowerCase(), 'utf8');

    const isAuthentic =
      expectedBuffer.length === providedBuffer.length &&
      crypto.timingSafeEqual(expectedBuffer, providedBuffer);

    if (!isAuthentic) {
      payment.status = 'failed';
      payment.razorpayPaymentId = razorpayPaymentId;
      payment.failureReason = 'HMAC-SHA256 signature mismatch';
      await payment.save();

      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed. Registration was not confirmed.',
      });
    }

    const existingConfirmed = await Registration.findOne({
      student: req.user._id,
      event: eventId,
      registrationStatus: 'confirmed',
    });

    if (existingConfirmed) {
      return res.status(400).json({
        success: false,
        message: 'Duplicate registration prevented: student is already enrolled.',
      });
    }

    verifiedEventId = eventId;
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        status: 'published',
        $expr: { $lt: ['$registeredCount', '$capacity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!updatedEvent) {
      payment.status = 'failed';
      payment.razorpayPaymentId = razorpayPaymentId;
      payment.failureReason = 'Event reached capacity or is unavailable prior to capture';
      await payment.save();

      return res.status(400).json({
        success: false,
        message: 'Unable to reserve seat: event is full or no longer available.',
      });
    }

    seatReserved = true;

    const registration = await Registration.create({
      student: req.user._id,
      event: eventId,
      registrationStatus: 'confirmed',
      paymentStatus: 'successful',
      payment: payment._id,
      attendanceStatus: 'unmarked',
    });

    payment.status = 'successful';
    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.registration = registration._id;
    payment.failureReason = null;
    await payment.save();

    await Promise.all([
      createNotification({
        userId: req.user._id,
        title: `Payment Successful: ${updatedEvent.title}`,
        message: `Payment of ₹${payment.amount} verified (Ref: ${razorpayPaymentId}).`,
        type: 'payment_confirmation',
        relatedEventId: updatedEvent._id,
      }),
      createNotification({
        userId: req.user._id,
        title: `Registration Confirmed: ${updatedEvent.title}`,
        message: `Your pass for "${updatedEvent.title}" at ${updatedEvent.venue} is now active.`,
        type: 'registration_confirmation',
        relatedEventId: updatedEvent._id,
      }),
    ]).catch(() => {});

    const populatedRegistration = await Registration.findById(registration._id).populate(
      'event',
      'title category date startTime endTime venue fee status'
    );

    return res.status(200).json({
      success: true,
      message: 'Payment verified and registration confirmed.',
      payment,
      registration: populatedRegistration || registration,
    });
  } catch (err) {
    if (seatReserved && verifiedEventId) {
      await Event.findByIdAndUpdate(verifiedEventId, { $inc: { registeredCount: -1 } }).catch(
        () => {}
      );
    }
    return next(err);
  }
}

/**
 * Retrieve payment transaction receipts for logged-in student.
 * Route: GET /api/payments/my-payments
 */
export async function getMyPayments(req, res, next) {
  try {
    const payments = await Payment.find({ student: req.user._id })
      .populate('event', 'title category date venue fee status')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      payments,
    });
  } catch (err) {
    return next(err);
  }
}
