import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, beforeEach, describe, it, mock } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_campusconnect_verification_only';

const { default: app } = await import('../app.js');
const { default: Event } = await import('../models/Event.js');
const { default: Registration } = await import('../models/Registration.js');
const { default: Payment } = await import('../models/Payment.js');
const { default: Notification } = await import('../models/Notification.js');
const { default: User } = await import('../models/User.js');
const { generateToken } = await import('../utils/token.js');
const {
  getDashboardMetrics,
  approveEvent,
  rejectEvent,
  createOrganizer,
  toggleUserStatus,
  getPlatformReports,
} = await import('../controllers/adminController.js');

const ADMIN_ID = '507f1f77bcf86cd799439011';
const OTHER_ADMIN_ID = '507f1f77bcf86cd799439012';
const ORG_ID = '507f1f77bcf86cd799439013';
const STUDENT_ID = '507f1f77bcf86cd799439014';
const EVENT_ID = '507f1f77bcf86cd799439021';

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

describe('Phase 10: Admin Control Center Controllers', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it('compiles dashboard KPI metrics and recent operational streams', async () => {
    mock.method(User, 'countDocuments', async (query) => {
      if (query.role === 'student') return 120;
      if (query.role === 'organizer' && query.status === 'active') return 12;
      if (query.role === 'organizer') return 14;
      return 0;
    });
    mock.method(Event, 'countDocuments', async (query = {}) => {
      if (query.status === 'published') return 18;
      if (query.status === 'pending') return 3;
      return 25;
    });
    mock.method(Registration, 'countDocuments', async () => 450);
    mock.method(Payment, 'countDocuments', async () => 95);
    mock.method(Payment, 'aggregate', async () => [{ _id: null, total: 28500 }]);

    mock.method(Event, 'find', () => ({
      populate() {
        return {
          sort() {
            return { limit: async () => [{ _id: EVENT_ID, title: 'Pending Expo', status: 'pending' }] };
          },
        };
      },
    }));
    mock.method(Payment, 'find', () => ({
      populate() {
        return {
          populate() {
            return {
              sort() {
                return { limit: async () => [{ _id: 'tx1', amount: 299, status: 'successful' }] };
              },
            };
          },
        };
      },
    }));

    const res = createMockRes();
    await getDashboardMetrics({}, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.metrics.totalStudents, 120);
    assert.equal(res.body.metrics.activeOrganizers, 12);
    assert.equal(res.body.metrics.platformEvents, 25);
    assert.equal(res.body.metrics.pendingApprovals, 3);
    assert.equal(res.body.metrics.totalRegistrations, 450);
    assert.equal(res.body.metrics.razorpayVolume, 28500);
    assert.equal(res.body.recentApprovals.length, 1);
    assert.equal(res.body.recentPayments.length, 1);
  });

  it('approves and rejects events cleanly while alerting organizers', async () => {
    const eventDoc = {
      _id: EVENT_ID,
      title: 'Robotics Derby',
      organizer: ORG_ID,
      status: 'pending',
      rejectionReason: null,
      async save() {
        return this;
      },
    };
    mock.method(Event, 'findById', async () => eventDoc);

    const notifications = [];
    mock.method(Notification, 'create', async (doc) => {
      notifications.push(doc);
      return doc;
    });

    // Reject without reason -> 400
    const emptyRejectRes = createMockRes();
    await rejectEvent(
      { params: { id: EVENT_ID }, body: { reason: '   ' } },
      emptyRejectRes,
      () => {}
    );
    assert.equal(emptyRejectRes.statusCode, 400);

    // Valid reject -> status 'rejected' + alert
    const rejectRes = createMockRes();
    await rejectEvent(
      { params: { id: EVENT_ID }, body: { reason: 'Missing safety clearance.' } },
      rejectRes,
      () => {}
    );
    assert.equal(rejectRes.statusCode, 200);
    assert.equal(eventDoc.status, 'rejected');
    assert.equal(eventDoc.rejectionReason, 'Missing safety clearance.');
    assert.equal(notifications[0].type, 'event_rejected');

    // Approve -> status 'published', clears rejectionReason + alert
    const approveRes = createMockRes();
    await approveEvent({ params: { id: EVENT_ID } }, approveRes, () => {});
    assert.equal(approveRes.statusCode, 200);
    assert.equal(eventDoc.status, 'published');
    assert.equal(eventDoc.rejectionReason, null);
    assert.equal(notifications[1].type, 'event_approved');
  });

  it('provisions organizer accounts securely and blocks duplicate emails', async () => {
    mock.method(User, 'findOne', async () => null);
    let createdPayload = null;
    mock.method(User, 'create', async (doc) => {
      createdPayload = doc;
      return new User({ _id: ORG_ID, ...doc });
    });

    const res = createMockRes();
    await createOrganizer(
      {
        body: {
          name: 'Meera Nair',
          email: 'culture@campusconnect.edu',
          organizationName: 'Cultural Guild',
          contactNumber: '+91 98765 43211',
          password: 'OrgPassword@2026',
        },
      },
      res,
      () => {}
    );

    assert.equal(res.statusCode, 201);
    assert.equal(createdPayload.role, 'organizer');
    assert.equal(res.body.organizer.eventsCount, 0);
    assert.equal('password' in res.body.organizer, false);
  });

  it('enforces self-protection and normalizes inactive/deactivated on toggleUserStatus', async () => {
    // Block self-deactivation
    const selfRes = createMockRes();
    await toggleUserStatus(
      {
        params: { id: ADMIN_ID },
        user: { _id: ADMIN_ID, role: 'admin' },
        body: { status: 'deactivated' },
      },
      selfRes,
      () => {}
    );
    assert.equal(selfRes.statusCode, 400);

    // Block modifying another admin
    mock.method(User, 'findById', async () => ({
      _id: OTHER_ADMIN_ID,
      role: 'admin',
      status: 'active',
    }));
    const adminTargetRes = createMockRes();
    await toggleUserStatus(
      {
        params: { id: OTHER_ADMIN_ID },
        user: { _id: ADMIN_ID, role: 'admin' },
        body: { status: 'deactivated' },
      },
      adminTargetRes,
      () => {}
    );
    assert.equal(adminTargetRes.statusCode, 403);

    // Normalize 'inactive' -> 'deactivated' for student
    const studentDoc = {
      _id: STUDENT_ID,
      role: 'student',
      status: 'active',
      async save() {
        return this;
      },
      toJSON() {
        return { _id: this._id, role: this.role, status: this.status };
      },
    };
    mock.method(User, 'findById', async () => studentDoc);

    const okRes = createMockRes();
    await toggleUserStatus(
      {
        params: { id: STUDENT_ID },
        user: { _id: ADMIN_ID, role: 'admin' },
        body: { status: 'inactive' },
      },
      okRes,
      () => {}
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(studentDoc.status, 'deactivated');
  });

  it('computes campus reports safely including empty state without NaN', async () => {
    mock.method(User, 'countDocuments', async () => 0);
    mock.method(Event, 'countDocuments', async () => 0);
    mock.method(Registration, 'countDocuments', async () => 0);
    mock.method(Payment, 'countDocuments', async () => 0);
    mock.method(Payment, 'aggregate', async () => []);
    mock.method(User, 'distinct', async () => []);
    mock.method(Event, 'aggregate', async () => []);
    mock.method(Registration, 'aggregate', async () => []);

    const res = createMockRes();
    await getPlatformReports({}, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.summary.averageTurnoutRate, 0);
    assert.equal(res.body.summary.totalRevenueGross, 0);
    assert.deepEqual(res.body.categoryBreakdown, []);
    assert.deepEqual(res.body.departmentActivity, []);
  });
});

describe('Admin Routes HTTP Security & RBAC', () => {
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

  after(async () => {
    mock.restoreAll();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('blocks unauthenticated, student, and organizer requests to /api/admin/*', async () => {
    const unauth = await fetch(`${baseUrl}/api/admin/dashboard`);
    assert.equal(unauth.status, 401);

    const orgToken = generateToken(ORG_ID, 'organizer');
    mock.method(User, 'findById', () => ({
      select: async () => ({ _id: ORG_ID, role: 'organizer', status: 'active' }),
    }));
    const orgAttempt = await fetch(`${baseUrl}/api/admin/payments`, {
      headers: { Authorization: `Bearer ${orgToken}` },
    });
    assert.equal(orgAttempt.status, 403);

    const studentToken = generateToken(STUDENT_ID, 'student');
    mock.method(User, 'findById', () => ({
      select: async () => ({ _id: STUDENT_ID, role: 'student', status: 'active' }),
    }));
    const studentAttempt = await fetch(`${baseUrl}/api/admin/events`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(studentAttempt.status, 403);
  });
});
