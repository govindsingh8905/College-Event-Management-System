import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it, mock } from 'node:test';
import bcrypt from 'bcryptjs';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_campusconnect_verification_only';
process.env.ADMIN_NAME = 'Root Admin';
process.env.ADMIN_EMAIL = 'admin@campusconnect.edu';
process.env.ADMIN_PASSWORD = 'AdminPassword@123';

const { default: app } = await import('../app.js');
const { default: User } = await import('../models/User.js');
const { default: Event } = await import('../models/Event.js');
const { default: Registration } = await import('../models/Registration.js');
const { default: Payment } = await import('../models/Payment.js');
const { default: Notification } = await import('../models/Notification.js');
const { generateToken, verifyToken } = await import('../utils/token.js');
const { protect } = await import('../middleware/authMiddleware.js');
const { authorize } = await import('../middleware/roleMiddleware.js');
const { register, login, institutionalLogin, updateProfile } = await import(
  '../controllers/authController.js'
);
const { seedAdmin } = await import('../seeds/adminSeed.js');

function createMockRes() {
  const res = {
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
  return res;
}

describe('Phase 2: Mongoose Models & Validation', () => {
  it('validates User schema fields, defaults, and password stripping in toJSON', () => {
    const student = new User({
      name: 'Ananya Sharma',
      email: 'ANANYA@CAMPUS.EDU',
      enrollmentNumber: '2024CS104',
      password: 'Password123!',
      role: 'student',
    });

    const err = student.validateSync();
    assert.equal(err, undefined);
    assert.equal(student.email, 'ananya@campus.edu');
    assert.equal(student.status, 'active');

    const serialized = student.toJSON();
    assert.equal('password' in serialized, false);

    const invalidUser = new User({
      name: 'X',
      email: 'bad-email',
      password: '123',
      role: 'superadmin',
    });
    const invalidErr = invalidUser.validateSync();
    assert.ok(invalidErr.errors.name);
    assert.ok(invalidErr.errors.email);
    assert.ok(invalidErr.errors.password);
    assert.ok(invalidErr.errors.role);
  });

  it('validates Event schema constraints and status lifecycle default', () => {
    const validEvent = new Event({
      title: 'HackNova 2026',
      description: '36-hour campus hackathon.',
      category: 'Technical',
      image: 'https://example.com/banner.png',
      date: new Date('2027-02-01'),
      startTime: '09:00 AM',
      endTime: '06:00 PM',
      venue: 'Main Auditorium',
      registrationDeadline: new Date('2027-01-25'),
      fee: 299,
      capacity: 200,
      organizer: '507f1f77bcf86cd799439011',
    });

    assert.equal(validEvent.validateSync(), undefined);
    assert.equal(validEvent.status, 'pending');
    assert.equal(validEvent.registeredCount, 0);

    const badEvent = new Event({ fee: -50, capacity: 0 });
    const badErr = badEvent.validateSync();
    assert.ok(badErr.errors.fee);
    assert.ok(badErr.errors.capacity);
    assert.ok(badErr.errors.title);
  });

  it('defines unique compound index on Registration(student, event) and validates Payment & Notification', () => {
    const indexes = Registration.schema.indexes();
    const hasUniqueStudentEvent = indexes.some(
      ([fields, options]) =>
        fields.student === 1 && fields.event === 1 && options.unique === true
    );
    assert.equal(hasUniqueStudentEvent, true);

    const payment = new Payment({
      student: '507f1f77bcf86cd799439011',
      event: '507f1f77bcf86cd799439012',
      razorpayOrderId: 'order_RPZ12345',
      amount: 299,
    });
    assert.equal(payment.validateSync(), undefined);
    assert.equal(payment.status, 'pending');
    assert.equal(payment.currency, 'INR');

    const notification = new Notification({
      user: '507f1f77bcf86cd799439011',
      title: 'Registration Confirmed',
      message: 'You are registered for HackNova 2026.',
      type: 'registration_confirmation',
    });
    assert.equal(notification.validateSync(), undefined);
    assert.equal(notification.read, false);
  });
});

describe('Phase 3: JWT Utilities, Middleware & Auth Controllers', () => {
  after(() => {
    mock.restoreAll();
  });

  it('signs and verifies JWT payloads accurately', () => {
    const token = generateToken('507f1f77bcf86cd799439011', 'student');
    const decoded = verifyToken(token);
    assert.equal(decoded.id, '507f1f77bcf86cd799439011');
    assert.equal(decoded.role, 'student');
  });

  it('enforces student role on public register and blocks duplicates', async () => {
    mock.method(User, 'findOne', async () => null);
    let capturedPayload = null;
    mock.method(User, 'create', async (payload) => {
      capturedPayload = payload;
      return new User({
        _id: '507f1f77bcf86cd799439011',
        ...payload,
      });
    });

    const req = {
      body: {
        name: 'Priya Verma',
        email: 'priya@campusconnect.edu',
        enrollmentNumber: '2024CS201',
        password: 'StrongPass@1',
        confirmPassword: 'StrongPass@1',
        role: 'admin', // Attempt privilege escalation
      },
    };
    const res = createMockRes();
    let forwardedErr = null;
    await register(req, res, (err) => {
      forwardedErr = err;
    });

    assert.equal(forwardedErr, null);
    assert.equal(res.statusCode, 201);
    assert.equal(capturedPayload.role, 'student');
    assert.equal(res.body.user.role, 'student');
    assert.ok(res.body.token);

    // Duplicate email rejection
    mock.method(User, 'findOne', async () => ({ _id: 'existing' }));
    const dupRes = createMockRes();
    await register(req, dupRes, () => {});
    assert.equal(dupRes.statusCode, 400);
    assert.match(dupRes.body.message, /already exists/i);
  });

  it('blocks deactivated accounts on login and rejects students on institutional-login', async () => {
    const hashed = await bcrypt.hash('ValidPass@123', 10);

    // Deactivated student attempting /login
    const deactivatedStudent = {
      _id: '507f1f77bcf86cd799439011',
      email: 'student@campus.edu',
      role: 'student',
      status: 'deactivated',
      comparePassword: (pw) => bcrypt.compare(pw, hashed),
      toJSON: () => ({ _id: '507f1f77bcf86cd799439011', role: 'student', status: 'deactivated' }),
    };

    mock.method(User, 'findOne', () => ({
      select: async () => deactivatedStudent,
    }));

    const loginRes = createMockRes();
    await login(
      { body: { email: 'student@campus.edu', password: 'ValidPass@123' } },
      loginRes,
      () => {}
    );
    assert.equal(loginRes.statusCode, 403);
    assert.match(loginRes.body.message, /deactivated/i);

    // Active student attempting /institutional-login
    const activeStudent = {
      ...deactivatedStudent,
      status: 'active',
    };
    mock.method(User, 'findOne', () => ({
      select: async () => activeStudent,
    }));

    const instRes = createMockRes();
    await institutionalLogin(
      { body: { email: 'student@campus.edu', password: 'ValidPass@123' } },
      instRes,
      () => {}
    );
    assert.equal(instRes.statusCode, 403);
    assert.match(instRes.body.message, /Student Portal/i);

    // Active organizer succeeding on /institutional-login
    const activeOrg = {
      ...deactivatedStudent,
      role: 'organizer',
      status: 'active',
      toJSON: () => ({ _id: '507f1f77bcf86cd799439011', role: 'organizer', status: 'active' }),
    };
    mock.method(User, 'findOne', () => ({
      select: async () => activeOrg,
    }));

    const orgRes = createMockRes();
    await institutionalLogin(
      { body: { email: 'org@campus.edu', password: 'ValidPass@123' } },
      orgRes,
      () => {}
    );
    assert.equal(orgRes.statusCode, 200);
    assert.equal(orgRes.body.user.role, 'organizer');
    assert.ok(orgRes.body.token);
  });

  it('prevents role mutation during profile updates', async () => {
    let capturedSet = null;
    mock.method(User, 'findByIdAndUpdate', async (_id, updateDoc) => {
      capturedSet = updateDoc.$set;
      return { _id: '507f1f77bcf86cd799439011', ...capturedSet, role: 'student' };
    });

    const req = {
      user: { _id: '507f1f77bcf86cd799439011', role: 'student' },
      body: {
        name: 'Ananya Updated',
        department: 'Computer Science',
        role: 'admin',
        status: 'deactivated',
      },
    };
    const res = createMockRes();
    await updateProfile(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(capturedSet.name, 'Ananya Updated');
    assert.equal('role' in capturedSet, false);
    assert.equal('status' in capturedSet, false);
  });

  it('guards protected routes with protect and authorize middleware', async () => {
    // Missing token -> 401
    const noAuthRes = createMockRes();
    let nextCalled = false;
    await protect({ headers: {} }, noAuthRes, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(noAuthRes.statusCode, 401);

    // Valid token -> attaches user & enforces role
    const token = generateToken('507f1f77bcf86cd799439015', 'student');
    mock.method(User, 'findById', () => ({
      select: async () => ({
        _id: '507f1f77bcf86cd799439015',
        role: 'student',
        status: 'active',
      }),
    }));

    const validReq = { headers: { authorization: `Bearer ${token}` } };
    const validRes = createMockRes();
    await protect(validReq, validRes, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
    assert.equal(validReq.user.role, 'student');

    // Student hitting admin-only authorize -> 403
    const forbiddenRes = createMockRes();
    let adminNext = false;
    authorize('admin')(validReq, forbiddenRes, () => {
      adminNext = true;
    });
    assert.equal(adminNext, false);
    assert.equal(forbiddenRes.statusCode, 403);
  });

  it('runs admin seed idempotently', async () => {
    let createCalls = 0;
    mock.method(User, 'findOne', async () => null);
    mock.method(User, 'create', async (doc) => {
      createCalls += 1;
      return { ...doc, _id: 'admin-1' };
    });

    const created = await seedAdmin();
    assert.equal(createCalls, 1);
    assert.equal(created.role, 'admin');

    // Second run when admin exists
    mock.method(User, 'findOne', async () => created);
    const second = await seedAdmin();
    assert.equal(createCalls, 1);
    assert.equal(second._id, 'admin-1');
  });
});

describe('Phase 1: Express App HTTP Smoke Checks', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve, reject) => {
      server = http.createServer(app);
      server.on('error', reject);
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('serves GET /api/health with security headers', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'campusconnect-api');
    assert.ok(response.headers.get('x-content-type-options'));
  });

  it('returns 401 on GET /api/auth/me without Bearer token', async () => {
    const response = await fetch(`${baseUrl}/api/auth/me`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.success, false);
  });

  it('returns JSON 404 on unknown routes', async () => {
    const response = await fetch(`${baseUrl}/api/nonexistent-endpoint`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
    assert.match(body.message, /Route not found/i);
  });
});
