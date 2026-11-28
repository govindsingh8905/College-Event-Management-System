import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, beforeEach, describe, it, mock } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_campusconnect_verification_only';
process.env.RAZORPAY_KEY_ID = 'rzp_test_campusconnect_key';
process.env.RAZORPAY_KEY_SECRET = 'test_razorpay_secret_key_campusconnect';

const { default: app } = await import('../app.js');
const { default: Event } = await import('../models/Event.js');
const { default: Registration } = await import('../models/Registration.js');
const { default: Payment } = await import('../models/Payment.js');
const { default: Notification } = await import('../models/Notification.js');
const { default: User } = await import('../models/User.js');
const { generateToken } = await import('../utils/token.js');
const {
  registerFree,
  getEventParticipants,
  markAttendance,
} = await import('../controllers/registrationController.js');
const { verifyPayment } = await import('../controllers/paymentController.js');
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
} = await import('../controllers/notificationController.js');

const STUDENT_ID = '507f1f77bcf86cd799439011';
const ORG_ID = '507f1f77bcf86cd799439012';
const OTHER_ORG_ID = '507f1f77bcf86cd799439013';
const EVENT_ID = '507f1f77bcf86cd799439021';
const REG_ID = '507f1f77bcf86cd799439031';
const PAY_ID = '507f1f77bcf86cd799439041';
const NOTIF_ID = '507f1f77bcf86cd799439051';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Phase 7.1 & 8: Registration & Attendance Controllers', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it('registers student for free event atomically and rejects duplicates, paid events, and full capacity', async () => {
    const publishedFreeEvent = {
      _id: EVENT_ID,
      title: 'Open Source Sprint',
      venue: 'Lab 2',
      fee: 0,
      capacity: 50,
      registeredCount: 10,
      status: 'published',
      registrationDeadline: new Date(Date.now() + 7 * 86400 * 1000),
    };

    mock.method(Event, 'findById', async () => publishedFreeEvent);
    mock.method(Registration, 'exists', async () => null);
    mock.method(Event, 'findOneAndUpdate', async () => ({
      ...publishedFreeEvent,
      registeredCount: 11,
    }));
    mock.method(Registration, 'create', async (doc) => ({ _id: REG_ID, ...doc }));
    mock.method(Registration, 'findById', () => ({
      populate: async () => ({
        _id: REG_ID,
        paymentStatus: 'free',
        registrationStatus: 'confirmed',
        event: publishedFreeEvent,
      }),
    }));
    mock.method(Notification, 'create', async (doc) => ({ _id: NOTIF_ID, ...doc }));

    const okRes = createMockRes();
    await registerFree(
      { user: { _id: STUDENT_ID, role: 'student' }, body: { eventId: EVENT_ID } },
      okRes,
      () => {}
    );
    assert.equal(okRes.statusCode, 201);
    assert.equal(okRes.body.registration.paymentStatus, 'free');

    // Reject duplicate registration
    mock.method(Registration, 'exists', async () => ({ _id: REG_ID }));
    const dupRes = createMockRes();
    await registerFree(
      { user: { _id: STUDENT_ID, role: 'student' }, body: { eventId: EVENT_ID } },
      dupRes,
      () => {}
    );
    assert.equal(dupRes.statusCode, 400);
    assert.match(dupRes.body.message, /already registered/i);

    // Reject paid event on free endpoint
    mock.method(Event, 'findById', async () => ({ ...publishedFreeEvent, fee: 199 }));
    mock.method(Registration, 'exists', async () => null);
    const paidRes = createMockRes();
    await registerFree(
      { user: { _id: STUDENT_ID, role: 'student' }, body: { eventId: EVENT_ID } },
      paidRes,
      () => {}
    );
    assert.equal(paidRes.statusCode, 400);
    assert.match(paidRes.body.message, /paid event/i);

    // Reject full capacity when atomic $lt fails
    mock.method(Event, 'findById', async () => publishedFreeEvent);
    mock.method(Event, 'findOneAndUpdate', async () => null);
    const fullRes = createMockRes();
    await registerFree(
      { user: { _id: STUDENT_ID, role: 'student' }, body: { eventId: EVENT_ID } },
      fullRes,
      () => {}
    );
    assert.equal(fullRes.statusCode, 400);
    assert.match(fullRes.body.message, /capacity/i);
  });

  it('enforces organizer ownership for participant listing and computes attendance summary', async () => {
    mock.method(Event, 'findById', async () => ({ _id: EVENT_ID, organizer: ORG_ID }));
    mock.method(Registration, 'find', () => ({
      populate() {
        return {
          sort: async () => [
            { _id: 'r1', attendanceStatus: 'present' },
            { _id: 'r2', attendanceStatus: 'absent' },
            { _id: 'r3', attendanceStatus: 'unmarked' },
          ],
        };
      },
    }));

    // Non-owner blocked -> 403
    const forbiddenRes = createMockRes();
    await getEventParticipants(
      { params: { id: EVENT_ID }, user: { _id: OTHER_ORG_ID, role: 'organizer' } },
      forbiddenRes,
      () => {}
    );
    assert.equal(forbiddenRes.statusCode, 403);

    // Owner allowed + summary calculated
    const okRes = createMockRes();
    await getEventParticipants(
      { params: { id: EVENT_ID }, user: { _id: ORG_ID, role: 'organizer' } },
      okRes,
      () => {}
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.summary.totalRegistered, 3);
    assert.equal(okRes.body.summary.totalPresent, 1);
    assert.equal(okRes.body.summary.totalAbsent, 1);
    assert.equal(okRes.body.summary.unmarked, 1);
  });

  it('updates attendance with ownership check and validates allowed statuses', async () => {
    let saved = false;
    const regDoc = {
      _id: REG_ID,
      registrationStatus: 'confirmed',
      attendanceStatus: 'unmarked',
      attendedAt: null,
      event: { _id: EVENT_ID, organizer: ORG_ID },
      async save() {
        saved = true;
        return this;
      },
    };
    mock.method(Registration, 'findById', () => ({
      populate: async () => regDoc,
    }));

    // Invalid status rejected
    const badStatusRes = createMockRes();
    await markAttendance(
      {
        params: { id: REG_ID },
        user: { _id: ORG_ID, role: 'organizer' },
        body: { attendanceStatus: 'late' },
      },
      badStatusRes,
      () => {}
    );
    assert.equal(badStatusRes.statusCode, 400);

    // Owner marks present
    const okRes = createMockRes();
    await markAttendance(
      {
        params: { id: REG_ID },
        user: { _id: ORG_ID, role: 'organizer' },
        body: { attendanceStatus: 'present' },
      },
      okRes,
      () => {}
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(saved, true);
    assert.equal(regDoc.attendanceStatus, 'present');
    assert.ok(regDoc.attendedAt instanceof Date);
  });
});

describe('Phase 7.2: Razorpay HMAC-SHA256 Payment Verification', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it('rejects tampered Razorpay signature and marks Payment failed without registering student', async () => {
    const paymentDoc = {
      _id: PAY_ID,
      student: STUDENT_ID,
      event: EVENT_ID,
      razorpayOrderId: 'order_RPZ_999',
      amount: 299,
      status: 'pending',
      registration: null,
      async save() {
        return this;
      },
    };

    mock.method(Payment, 'findOne', async () => paymentDoc);
    let registrationCreated = false;
    mock.method(Registration, 'create', async () => {
      registrationCreated = true;
      return {};
    });

    const res = createMockRes();
    await verifyPayment(
      {
        user: { _id: STUDENT_ID, role: 'student' },
        body: {
          razorpayOrderId: 'order_RPZ_999',
          razorpayPaymentId: 'pay_RPZ_111',
          razorpaySignature: 'tampered_invalid_signature_hex',
          eventId: EVENT_ID,
        },
      },
      res,
      () => {}
    );

    assert.equal(res.statusCode, 400);
    assert.equal(paymentDoc.status, 'failed');
    assert.equal(registrationCreated, false);
  });

  it('verifies authentic HMAC-SHA256 signature, creates registration, updates payment, and dispatches alerts', async () => {
    const orderId = 'order_RPZ_VALID_123';
    const paymentId = 'pay_RPZ_VALID_456';
    const validSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const paymentDoc = {
      _id: PAY_ID,
      student: STUDENT_ID,
      event: EVENT_ID,
      razorpayOrderId: orderId,
      amount: 299,
      status: 'pending',
      registration: null,
      async save() {
        return this;
      },
    };

    mock.method(Payment, 'findOne', async () => paymentDoc);
    mock.method(Registration, 'findOne', async () => null);
    mock.method(Event, 'findOneAndUpdate', async () => ({
      _id: EVENT_ID,
      title: 'HackNova 2027',
      venue: 'Tech Hub',
    }));
    mock.method(Registration, 'create', async (doc) => ({ _id: REG_ID, ...doc }));
    mock.method(Registration, 'findById', () => ({
      populate: async () => ({
        _id: REG_ID,
        paymentStatus: 'successful',
        registrationStatus: 'confirmed',
      }),
    }));

    const sentNotifications = [];
    mock.method(Notification, 'create', async (doc) => {
      sentNotifications.push(doc);
      return doc;
    });

    const res = createMockRes();
    await verifyPayment(
      {
        user: { _id: STUDENT_ID, role: 'student' },
        body: {
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: validSignature,
          eventId: EVENT_ID,
        },
      },
      res,
      () => {}
    );

    assert.equal(res.statusCode, 200);
    assert.equal(paymentDoc.status, 'successful');
    assert.equal(paymentDoc.razorpayPaymentId, paymentId);
    assert.equal(String(paymentDoc.registration), REG_ID);
    assert.equal(sentNotifications.length, 2);
  });
});

describe('Phase 9.1: In-App Notifications Controllers & Routes RBAC', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve, reject) => {
      server = http.createServer(app);
      server.on('error', reject);
      server.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  beforeEach(() => {
    mock.restoreAll();
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('lists notifications with unreadCount and marks individual / all as read', async () => {
    mock.method(Notification, 'find', () => ({
      sort() {
        return {
          limit: async () => [
            { _id: NOTIF_ID, title: 'Confirmed', read: false },
          ],
        };
      },
    }));
    mock.method(Notification, 'countDocuments', async () => 1);

    const listRes = createMockRes();
    await getNotifications({ user: { _id: STUDENT_ID } }, listRes, () => {});
    assert.equal(listRes.statusCode, 200);
    assert.equal(listRes.body.unreadCount, 1);

    mock.method(Notification, 'findOneAndUpdate', async () => ({
      _id: NOTIF_ID,
      read: true,
    }));
    const readOneRes = createMockRes();
    await markAsRead(
      { params: { id: NOTIF_ID }, user: { _id: STUDENT_ID } },
      readOneRes,
      () => {}
    );
    assert.equal(readOneRes.statusCode, 200);
    assert.equal(readOneRes.body.notification.read, true);

    mock.method(Notification, 'updateMany', async () => ({ modifiedCount: 1 }));
    const readAllRes = createMockRes();
    await markAllAsRead({ user: { _id: STUDENT_ID } }, readAllRes, () => {});
    assert.equal(readAllRes.statusCode, 200);
  });

  it('enforces student role on payments and organizer/admin role on attendance endpoints over HTTP', async () => {
    const orgToken = generateToken(ORG_ID, 'organizer');
    mock.method(User, 'findById', () => ({
      select: async () => ({ _id: ORG_ID, role: 'organizer', status: 'active' }),
    }));

    const orgTryingOrder = await fetch(`${baseUrl}/api/payments/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgToken}`,
      },
      body: JSON.stringify({ eventId: EVENT_ID }),
    });
    assert.equal(orgTryingOrder.status, 403);

    const studentToken = generateToken(STUDENT_ID, 'student');
    mock.method(User, 'findById', () => ({
      select: async () => ({ _id: STUDENT_ID, role: 'student', status: 'active' }),
    }));

    const studentTryingAttendance = await fetch(
      `${baseUrl}/api/registrations/${REG_ID}/attendance`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
        body: JSON.stringify({ attendanceStatus: 'present' }),
      }
    );
    assert.equal(studentTryingAttendance.status, 403);
  });
});
