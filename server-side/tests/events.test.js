import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, beforeEach, describe, it, mock } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_campusconnect_verification_only';

const { default: app } = await import('../app.js');
const { default: Event } = await import('../models/Event.js');
const { default: Registration } = await import('../models/Registration.js');
const { default: Notification } = await import('../models/Notification.js');
const { default: User } = await import('../models/User.js');
const { generateToken } = await import('../utils/token.js');
const {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  cancelEvent,
} = await import('../controllers/eventController.js');

const ORG_ID = '507f1f77bcf86cd799439011';
const OTHER_ORG_ID = '507f1f77bcf86cd799439012';
const STUDENT_ID = '507f1f77bcf86cd799439013';
const ADMIN_ID = '507f1f77bcf86cd799439014';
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

describe('Phase 5 & 6: Event Management & Discovery Controllers', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it('exposes only published events on public GET /api/events with filtering & pagination', async () => {
    let capturedFilter = null;
    let capturedSort = null;

    mock.method(User, 'find', () => ({
      select: async () => [],
    }));
    mock.method(Event, 'countDocuments', async () => 1);
    mock.method(Event, 'find', (filter) => {
      capturedFilter = filter;
      return {
        populate() {
          return {
            sort(sortOpt) {
              capturedSort = sortOpt;
              return {
                skip() {
                  return {
                    limit() {
                      return {
                        lean: async () => [
                          {
                            _id: EVENT_ID,
                            title: 'HackNova 2027',
                            category: 'Technical',
                            status: 'published',
                            fee: 299,
                            capacity: 200,
                            registeredCount: 40,
                          },
                        ],
                      };
                    },
                  };
                },
              };
            },
          };
        },
      };
    });

    const req = {
      query: {
        category: 'Technical',
        feeType: 'paid',
        sort: 'popular',
        search: 'Hack',
        page: '1',
        limit: '6',
      },
      user: null,
    };
    const res = createMockRes();
    await getEvents(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(capturedFilter.status, 'published');
    assert.equal(capturedFilter.category, 'Technical');
    assert.deepEqual(capturedFilter.fee, { $gt: 0 });
    assert.deepEqual(capturedSort, { registeredCount: -1, date: 1 });
    assert.equal(res.body.total, 1);
    assert.equal(res.body.events.length, 1);
  });

  it('returns organizer-owned events across all statuses with attendance aggregates', async () => {
    let capturedFilter = null;
    mock.method(Event, 'countDocuments', async () => 1);
    mock.method(Event, 'find', (filter) => {
      capturedFilter = filter;
      return {
        populate() {
          return {
            sort() {
              return {
                skip() {
                  return {
                    limit() {
                      return {
                        lean: async () => [
                          {
                            _id: EVENT_ID,
                            title: 'Draft Workshop',
                            status: 'pending',
                            registeredCount: 15,
                          },
                        ],
                      };
                    },
                  };
                },
              };
            },
          };
        },
      };
    });

    mock.method(Registration, 'aggregate', async () => [
      { _id: EVENT_ID, presentCount: 10, absentCount: 2 },
    ]);

    const req = {
      query: { organizer: 'me', includeAllStatuses: 'true' },
      user: { _id: ORG_ID, role: 'organizer' },
    };
    const res = createMockRes();
    await getEvents(req, res, () => {});

    assert.equal(res.statusCode, 200);
    assert.equal(capturedFilter.organizer, ORG_ID);
    assert.equal('status' in capturedFilter, false);
    assert.equal(res.body.events[0].presentCount, 10);
    assert.equal(res.body.events[0].absentCount, 2);
  });

  it('hides pending/rejected events from students on GET /api/events/:id while computing registration metadata for published', async () => {
    const pendingEvent = {
      _id: EVENT_ID,
      status: 'pending',
      capacity: 100,
      registeredCount: 10,
      organizer: { _id: ORG_ID, name: 'Org' },
    };

    mock.method(Event, 'findById', () => ({
      populate: async () => pendingEvent,
    }));

    const studentRes = createMockRes();
    await getEventById(
      { params: { id: EVENT_ID }, user: { _id: STUDENT_ID, role: 'student' } },
      studentRes,
      () => {}
    );
    assert.equal(studentRes.statusCode, 403);

    // Owner can view pending event
    mock.method(Registration, 'exists', async () => null);
    const ownerRes = createMockRes();
    await getEventById(
      { params: { id: EVENT_ID }, user: { _id: ORG_ID, role: 'organizer' } },
      ownerRes,
      () => {}
    );
    assert.equal(ownerRes.statusCode, 200);
    assert.equal(ownerRes.body.remainingSeats, 90);
    assert.equal(ownerRes.body.isSoldOut, false);
  });

  it('creates pending events for Organizers and published events for Admins, validating constraints', async () => {
    let createdDoc = null;
    mock.method(Event, 'create', async (doc) => {
      createdDoc = { _id: EVENT_ID, ...doc };
      return createdDoc;
    });

    const futureDate = new Date(Date.now() + 14 * 86400 * 1000).toISOString();
    const deadlineDate = new Date(Date.now() + 7 * 86400 * 1000).toISOString();

    const validBody = {
      title: 'Cloud Bootcamp',
      description: 'Hands-on cloud systems workshop.',
      category: 'Workshop',
      image: 'https://example.com/cloud.png',
      date: futureDate,
      startTime: '10:00 AM',
      endTime: '02:00 PM',
      venue: 'Lab 3',
      registrationDeadline: deadlineDate,
      fee: 0,
      capacity: 80,
    };

    // Organizer submission -> pending
    const orgRes = createMockRes();
    await createEvent(
      { user: { _id: ORG_ID, role: 'organizer' }, body: validBody },
      orgRes,
      () => {}
    );
    assert.equal(orgRes.statusCode, 201);
    assert.equal(createdDoc.status, 'pending');

    // Admin submission -> published
    const adminRes = createMockRes();
    await createEvent(
      { user: { _id: ADMIN_ID, role: 'admin' }, body: validBody },
      adminRes,
      () => {}
    );
    assert.equal(adminRes.statusCode, 201);
    assert.equal(createdDoc.status, 'published');

    // Invalid deadline after event date -> 400
    const badRes = createMockRes();
    await createEvent(
      {
        user: { _id: ORG_ID, role: 'organizer' },
        body: {
          ...validBody,
          date: deadlineDate,
          registrationDeadline: futureDate,
        },
      },
      badRes,
      () => {}
    );
    assert.equal(badRes.statusCode, 400);
  });

  it('enforces ownership on PUT /api/events/:id, protects capacity, and sends update notifications', async () => {
    const existing = {
      _id: EVENT_ID,
      title: 'Published Tech Talk',
      date: new Date(Date.now() + 10 * 86400 * 1000),
      registrationDeadline: new Date(Date.now() + 5 * 86400 * 1000),
      venue: 'Auditorium',
      status: 'published',
      registeredCount: 25,
      capacity: 100,
      organizer: ORG_ID,
    };

    mock.method(Event, 'findById', async () => existing);

    // Non-owner organizer blocked -> 403
    const otherRes = createMockRes();
    await updateEvent(
      {
        params: { id: EVENT_ID },
        user: { _id: OTHER_ORG_ID, role: 'organizer' },
        body: { venue: 'Hacked Room' },
      },
      otherRes,
      () => {}
    );
    assert.equal(otherRes.statusCode, 403);

    // Capacity below registeredCount blocked -> 400
    const lowCapRes = createMockRes();
    await updateEvent(
      {
        params: { id: EVENT_ID },
        user: { _id: ORG_ID, role: 'organizer' },
        body: { capacity: 10 },
      },
      lowCapRes,
      () => {}
    );
    assert.equal(lowCapRes.statusCode, 400);

    // Valid edit by owner dispatches bulk notifications
    mock.method(Event, 'findByIdAndUpdate', async (_id, { $set }) => ({
      ...existing,
      ...$set,
    }));
    mock.method(Registration, 'find', () => ({
      select: async () => [{ student: STUDENT_ID }],
    }));
    let insertedAlerts = null;
    mock.method(Notification, 'insertMany', async (docs) => {
      insertedAlerts = docs;
      return docs;
    });

    const okRes = createMockRes();
    await updateEvent(
      {
        params: { id: EVENT_ID },
        user: { _id: ORG_ID, role: 'organizer' },
        body: { venue: 'Hall B' },
      },
      okRes,
      () => {}
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.event.venue, 'Hall B');
    assert.equal(insertedAlerts.length, 1);
    assert.equal(insertedAlerts[0].type, 'event_updated');
  });

  it('cancels owned event and broadcasts cancellation notifications to registered students', async () => {
    let savedStatus = null;
    const eventDoc = {
      _id: EVENT_ID,
      title: 'Annual Cultural Night',
      venue: 'Open Stage',
      status: 'published',
      organizer: ORG_ID,
      async save() {
        savedStatus = this.status;
        return this;
      },
    };

    mock.method(Event, 'findById', async () => eventDoc);
    mock.method(Registration, 'find', () => ({
      select: async () => [{ student: STUDENT_ID }],
    }));
    let cancelAlerts = null;
    mock.method(Notification, 'insertMany', async (docs) => {
      cancelAlerts = docs;
      return docs;
    });

    const res = createMockRes();
    await cancelEvent(
      { params: { id: EVENT_ID }, user: { _id: ORG_ID, role: 'organizer' } },
      res,
      () => {}
    );

    assert.equal(res.statusCode, 200);
    assert.equal(savedStatus, 'cancelled');
    assert.equal(cancelAlerts.length, 1);
    assert.equal(cancelAlerts[0].type, 'event_cancelled');
  });
});

describe('Event Routes HTTP RBAC Integration', () => {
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

  it('blocks unauthenticated POST /api/events with 401 and Student POST /api/events with 403', async () => {
    const unauth = await fetch(`${baseUrl}/api/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Test' }),
    });
    assert.equal(unauth.status, 401);

    const studentToken = generateToken(STUDENT_ID, 'student');
    mock.method(User, 'findById', () => ({
      select: async () => ({ _id: STUDENT_ID, role: 'student', status: 'active' }),
    }));

    const studentAttempt = await fetch(`${baseUrl}/api/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ title: 'Unauthorized Event' }),
    });
    assert.equal(studentAttempt.status, 403);
  });
});
