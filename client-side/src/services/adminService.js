import api from './api';
import { SAMPLE_EVENTS } from '../data/mockEvents';

// Initial in-memory mock datasets for smooth offline/preview demo mode
let mockPendingProposals = [
  {
    _id: 'pending-robowars-2025',
    title: 'RoboWars 2025: National Campus Derby',
    description:
      'Annual national robotics combat derby featuring 40+ collegiate rover and bot engineering teams battling across customized hazardous arenas. Includes safety certifications and live proctor oversight.',
    category: 'Technical',
    date: '2027-03-25T09:00:00.000Z',
    startTime: '09:00 AM',
    endTime: '06:00 PM',
    venue: 'Indoor Sports Arena & Engineering Atrium',
    registrationDeadline: '2027-03-20T23:59:00.000Z',
    fee: 150,
    capacity: 650,
    registeredCount: 0,
    organizer: {
      _id: 'org-robowars',
      name: 'Tanmay Saxena',
      organizationName: 'Robotics & AI Student Society',
      email: 'robotics@campusconnect.edu',
      contactNumber: '+91 98765 43219',
    },
    status: 'pending',
    rejectionReason: null,
    createdAt: '2027-02-15T10:00:00.000Z',
  },
  {
    _id: 'pending-design-sprint',
    title: 'DesignSprint UXathon: Human-Centered Campus',
    description:
      '48-hour design challenge focused on redesigning digital campus utilities, wayfinding kiosks, and accessibility accommodations. Co-hosted by Design & Media Guild.',
    category: 'Workshop',
    date: '2027-04-02T10:00:00.000Z',
    startTime: '10:00 AM',
    endTime: '04:00 PM',
    venue: 'Architecture Design Studio Hall B',
    registrationDeadline: '2027-03-28T23:59:00.000Z',
    fee: 0,
    capacity: 120,
    registeredCount: 0,
    organizer: {
      _id: 'org-design',
      name: 'Pooja Bhatt',
      organizationName: 'Design & Media Guild',
      email: 'design@campusconnect.edu',
      contactNumber: '+91 98765 43220',
    },
    status: 'pending',
    rejectionReason: null,
    createdAt: '2027-02-16T11:30:00.000Z',
  },
  {
    _id: 'pending-litfest-2025',
    title: 'Annual LitFest: Echoes & Voices of Subcontinent',
    description:
      'Flagship university literature colloquium with panel debates, book launches, slam poetry, and student bilingual essay competition across three campus halls.',
    category: 'Cultural',
    date: '2027-04-10T11:00:00.000Z',
    startTime: '11:00 AM',
    endTime: '08:00 PM',
    venue: 'Main Auditorium & Amphitheatre',
    registrationDeadline: '2027-04-05T23:59:00.000Z',
    fee: 50,
    capacity: 500,
    registeredCount: 0,
    organizer: {
      _id: 'org-lit',
      name: 'Devika Sen',
      organizationName: 'Humanities & Debate Guild',
      email: 'humanities@campusconnect.edu',
      contactNumber: '+91 98765 43221',
    },
    status: 'pending',
    rejectionReason: null,
    createdAt: '2027-02-17T09:15:00.000Z',
  },
];

let mockStudentsList = [
  {
    _id: 'stu-1',
    name: 'Aarav Deshmukh',
    email: 'aarav.deshmukh@campusconnect.edu',
    enrollmentNumber: '2023CS0144',
    department: 'Computer Science',
    semester: 6,
    contactNumber: '+91 98765 01001',
    role: 'student',
    status: 'active',
    registrationsCount: 4,
    createdAt: '2026-08-01T10:00:00.000Z',
  },
  {
    _id: 'stu-2',
    name: 'Kavya Nambiar',
    email: 'kavya.nambiar@campusconnect.edu',
    enrollmentNumber: '2021BT0890',
    department: 'Biotechnology',
    semester: 8,
    contactNumber: '+91 98765 01002',
    role: 'student',
    status: 'active',
    registrationsCount: 3,
    createdAt: '2026-08-02T11:00:00.000Z',
  },
  {
    _id: 'stu-3',
    name: 'Rohan Gupta',
    email: 'rohan.gupta@campusconnect.edu',
    enrollmentNumber: '2024ME0032',
    department: 'Mechanical Engineering',
    semester: 4,
    contactNumber: '+91 98765 01003',
    role: 'student',
    status: 'active',
    registrationsCount: 2,
    createdAt: '2026-08-05T09:30:00.000Z',
  },
  {
    _id: 'stu-4',
    name: 'Ananya Sharma',
    email: 'ananya.sharma@campusconnect.edu',
    enrollmentNumber: '2022EC0512',
    department: 'Electronics & Communication',
    semester: 6,
    contactNumber: '+91 98765 01004',
    role: 'student',
    status: 'deactivated',
    registrationsCount: 1,
    createdAt: '2026-08-08T14:15:00.000Z',
  },
  {
    _id: 'stu-5',
    name: 'Devraj Patel',
    email: 'devraj.patel@campusconnect.edu',
    enrollmentNumber: '2023IT0219',
    department: 'Information Technology',
    semester: 6,
    contactNumber: '+91 98765 01005',
    role: 'student',
    status: 'active',
    registrationsCount: 5,
    createdAt: '2026-08-10T16:45:00.000Z',
  },
  {
    _id: 'stu-6',
    name: 'Pooja Joshi',
    email: 'pooja.joshi@campusconnect.edu',
    enrollmentNumber: '2023CS0088',
    department: 'Computer Science',
    semester: 6,
    contactNumber: '+91 98765 01006',
    role: 'student',
    status: 'active',
    registrationsCount: 2,
    createdAt: '2026-08-12T10:10:00.000Z',
  },
  {
    _id: 'stu-7',
    name: 'Siddharth Rao',
    email: 'siddharth.rao@campusconnect.edu',
    enrollmentNumber: '2022EC0114',
    department: 'Electronics & Communication',
    semester: 6,
    contactNumber: '+91 98765 01007',
    role: 'student',
    status: 'active',
    registrationsCount: 4,
    createdAt: '2026-08-14T12:00:00.000Z',
  },
];

let mockOrganizersList = [
  {
    _id: 'org-acm',
    name: 'Arjun Mehta',
    email: 'acm@campusconnect.edu',
    organizationName: 'ACM Student Chapter & Tech Council',
    contactNumber: '+91 98765 43210',
    role: 'organizer',
    status: 'active',
    eventsCount: 6,
    createdAt: '2026-07-15T09:00:00.000Z',
  },
  {
    _id: 'org-cultural',
    name: 'Meera Nair',
    email: 'culture@campusconnect.edu',
    organizationName: 'Student Cultural Union',
    contactNumber: '+91 98765 43211',
    role: 'organizer',
    status: 'active',
    eventsCount: 4,
    createdAt: '2026-07-20T10:30:00.000Z',
  },
  {
    _id: 'org-gdsc',
    name: 'Rohan Kulkarni',
    email: 'gdsc@campusconnect.edu',
    organizationName: 'Google Developer Student Club',
    contactNumber: '+91 98765 43212',
    role: 'organizer',
    status: 'active',
    eventsCount: 5,
    createdAt: '2026-07-22T14:00:00.000Z',
  },
  {
    _id: 'org-sports',
    name: 'Kabir Gill',
    email: 'athletics@campusconnect.edu',
    organizationName: 'Varsity Athletic Council',
    contactNumber: '+91 98765 43213',
    role: 'organizer',
    status: 'active',
    eventsCount: 3,
    createdAt: '2026-07-25T11:00:00.000Z',
  },
  {
    _id: 'org-cs-dept',
    name: 'Dr. Kavita Mohan',
    email: 'research@campusconnect.edu',
    organizationName: 'Department of Computer Science',
    contactNumber: '+91 98765 43214',
    role: 'organizer',
    status: 'active',
    eventsCount: 2,
    createdAt: '2026-08-01T08:30:00.000Z',
  },
  {
    _id: 'org-ecell',
    name: 'Sneha Verma',
    email: 'ecell@campusconnect.edu',
    organizationName: 'E-Cell & Incubator Hub',
    contactNumber: '+91 98765 43215',
    role: 'organizer',
    status: 'active',
    eventsCount: 4,
    createdAt: '2026-08-05T13:45:00.000Z',
  },
];

let mockPaymentLedger = [
  {
    _id: 'pay-tx-1',
    razorpayPaymentId: 'pay_OxK92v81qL',
    razorpayOrderId: 'order_RPZ901842',
    student: {
      _id: 'stu-1',
      name: 'Aarav Deshmukh',
      email: 'aarav.deshmukh@campusconnect.edu',
      enrollmentNumber: '2023CS0144',
    },
    event: {
      _id: 'hacknova-2025',
      title: 'HackNova 2025: 36-Hour National Flagship Hackathon',
      category: 'Technical',
    },
    amount: 299,
    status: 'successful',
    createdAt: '2027-02-18T14:32:00.000Z',
  },
  {
    _id: 'pay-tx-2',
    razorpayPaymentId: 'pay_OxJ89d12rP',
    razorpayOrderId: 'order_RPZ901843',
    student: {
      _id: 'stu-5',
      name: 'Devraj Patel',
      email: 'devraj.patel@campusconnect.edu',
      enrollmentNumber: '2023IT0219',
    },
    event: {
      _id: 'hoops-slam-2025',
      title: 'Inter-Collegiate 3v3 Basketball Championship',
      category: 'Sports',
    },
    amount: 199,
    status: 'successful',
    createdAt: '2027-02-18T16:10:00.000Z',
  },
  {
    _id: 'pay-tx-3',
    razorpayPaymentId: 'pay_OxH74b88wZ',
    razorpayOrderId: 'order_RPZ901844',
    student: {
      _id: 'stu-3',
      name: 'Rohan Gupta',
      email: 'rohan.gupta@campusconnect.edu',
      enrollmentNumber: '2024ME0032',
    },
    event: {
      _id: 'startup-venture-seminar',
      title: 'Founders Playbook: From Campus Prototype to Seed Stage',
      category: 'Seminar',
    },
    amount: 149,
    status: 'successful',
    createdAt: '2027-02-19T09:45:00.000Z',
  },
  {
    _id: 'pay-tx-4',
    razorpayPaymentId: 'pay_OxG63a77vY',
    razorpayOrderId: 'order_RPZ901845',
    student: {
      _id: 'stu-2',
      name: 'Kavya Nambiar',
      email: 'kavya.nambiar@campusconnect.edu',
      enrollmentNumber: '2021BT0890',
    },
    event: {
      _id: 'hacknova-2025',
      title: 'HackNova 2025: 36-Hour National Flagship Hackathon',
      category: 'Technical',
    },
    amount: 299,
    status: 'successful',
    createdAt: '2027-02-19T11:20:00.000Z',
  },
  {
    _id: 'pay-tx-5',
    razorpayPaymentId: 'pay_OxF52z66uX',
    razorpayOrderId: 'order_RPZ901846',
    student: {
      _id: 'stu-6',
      name: 'Pooja Joshi',
      email: 'pooja.joshi@campusconnect.edu',
      enrollmentNumber: '2023CS0088',
    },
    event: {
      _id: 'hoops-slam-2025',
      title: 'Inter-Collegiate 3v3 Basketball Championship',
      category: 'Sports',
    },
    amount: 199,
    status: 'failed',
    createdAt: '2027-02-19T13:05:00.000Z',
  },
  {
    _id: 'pay-tx-6',
    razorpayPaymentId: 'pay_OxE41y55tW',
    razorpayOrderId: 'order_RPZ901847',
    student: {
      _id: 'stu-7',
      name: 'Siddharth Rao',
      email: 'siddharth.rao@campusconnect.edu',
      enrollmentNumber: '2022EC0114',
    },
    event: {
      _id: 'startup-venture-seminar',
      title: 'Founders Playbook: From Campus Prototype to Seed Stage',
      category: 'Seminar',
    },
    amount: 149,
    status: 'successful',
    createdAt: '2027-02-20T10:15:00.000Z',
  },
];

function rethrowIfServerResponded(err) {
  if (err?.status || err?.response) {
    throw err;
  }
}

export const adminService = {
  /**
   * Fetch high-level operational metrics and recent activity for Admin Dashboard.
   */
  async getDashboardMetrics() {
    try {
      const response = await api.get('/admin/dashboard');
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      const pendingCount = mockPendingProposals.filter((e) => e.status === 'pending').length;
      const totalRev = mockPaymentLedger
        .filter((tx) => tx.status === 'successful')
        .reduce((sum, tx) => sum + tx.amount, 0);

      return {
        success: true,
        metrics: {
          totalStudents: mockStudentsList.length + 14813,
          activeOrganizers: mockOrganizersList.length + 118,
          platformEvents: SAMPLE_EVENTS.length + mockPendingProposals.length + 373,
          pendingApprovals: pendingCount,
          totalRegistrations: 38450,
          razorpayVolume: 1428400 + totalRev,
        },
        recentApprovals: mockPendingProposals.slice(0, 3),
        recentPayments: mockPaymentLedger.slice(0, 4),
      };
    }
  },

  /**
   * Fetch all platform events with status and query filters.
   */
  async getEvents(params = {}) {
    try {
      const response = await api.get('/admin/events', { params });
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      let combined = [...mockPendingProposals, ...SAMPLE_EVENTS];
      if (params.status) {
        combined = combined.filter((e) => e.status === params.status);
      }
      if (params.category) {
        combined = combined.filter((e) => e.category === params.category);
      }
      if (params.search) {
        const query = params.search.toLowerCase();
        combined = combined.filter(
          (e) =>
            e.title.toLowerCase().includes(query) ||
            e.venue?.toLowerCase().includes(query) ||
            e.organizer?.organizationName?.toLowerCase().includes(query)
        );
      }
      return {
        success: true,
        events: combined,
        total: combined.length,
      };
    }
  },

  /**
   * Approve a pending event proposal and publish it campus-wide.
   */
  async approveEvent(eventId) {
    try {
      const response = await api.put(`/admin/events/${eventId}/approve`);
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      const target = mockPendingProposals.find((e) => e._id === eventId);
      if (target) {
        target.status = 'published';
        target.rejectionReason = null;
      }
      return {
        success: true,
        message: 'Event proposal successfully approved and published to CampusConnect.',
        event: target,
      };
    }
  },

  /**
   * Reject a pending event proposal with institutional feedback.
   */
  async rejectEvent(eventId, reason) {
    try {
      const response = await api.put(`/admin/events/${eventId}/reject`, { reason });
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      const target = mockPendingProposals.find((e) => e._id === eventId);
      if (target) {
        target.status = 'rejected';
        target.rejectionReason = reason || 'Declined during Dean review.';
      }
      return {
        success: true,
        message: 'Event proposal rejected with feedback dispatched to organizer.',
        event: target,
      };
    }
  },

  /**
   * Fetch registered students directory.
   */
  async getStudents(params = {}) {
    try {
      const response = await api.get('/admin/students', { params });
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      let filtered = [...mockStudentsList];
      if (params.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q) ||
            s.enrollmentNumber?.toLowerCase().includes(q) ||
            s.department?.toLowerCase().includes(q)
        );
      }
      if (params.status && params.status !== 'all') {
        filtered = filtered.filter((s) => s.status === params.status);
      }
      return {
        success: true,
        students: filtered,
        total: filtered.length,
      };
    }
  },

  /**
   * Fetch registered student organizers directory.
   */
  async getOrganizers(params = {}) {
    try {
      const response = await api.get('/admin/organizers', { params });
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      let filtered = [...mockOrganizersList];
      if (params.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter(
          (o) =>
            o.name.toLowerCase().includes(q) ||
            o.email.toLowerCase().includes(q) ||
            o.organizationName.toLowerCase().includes(q)
        );
      }
      if (params.status && params.status !== 'all') {
        filtered = filtered.filter((o) => o.status === params.status);
      }
      return {
        success: true,
        organizers: filtered,
        total: filtered.length,
      };
    }
  },

  /**
   * Provision a verified organizer account.
   */
  async createOrganizer(payload) {
    try {
      const response = await api.post('/admin/organizers', payload);
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      const newOrg = {
        _id: `org-${Date.now()}`,
        name: payload.name,
        email: payload.email,
        organizationName: payload.organizationName,
        contactNumber: payload.contactNumber || '+91 98765 00000',
        role: 'organizer',
        status: 'active',
        eventsCount: 0,
        createdAt: new Date().toISOString(),
      };
      mockOrganizersList.unshift(newOrg);
      return {
        success: true,
        message: 'Organizer account successfully provisioned and authorized.',
        organizer: newOrg,
      };
    }
  },

  /**
   * Toggle activation status of any platform user (student or organizer).
   */
  async toggleUserStatus(userId, targetStatus) {
    try {
      const response = await api.put(`/admin/users/${userId}/status`, { status: targetStatus });
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      let found = mockStudentsList.find((u) => u._id === userId);
      if (found) {
        found.status = targetStatus;
      } else {
        found = mockOrganizersList.find((u) => u._id === userId);
        if (found) {
          found.status = targetStatus;
        }
      }
      return {
        success: true,
        message: `User status changed to ${targetStatus}.`,
        user: found,
      };
    }
  },

  /**
   * Fetch complete university Razorpay payments ledger.
   */
  async getPaymentLedger(params = {}) {
    try {
      const response = await api.get('/admin/payments', { params });
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      let filtered = [...mockPaymentLedger];
      if (params.status && params.status !== 'all') {
        filtered = filtered.filter((tx) => tx.status === params.status);
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter(
          (tx) =>
            (tx.razorpayPaymentId || '').toLowerCase().includes(q) ||
            (tx.razorpayOrderId || '').toLowerCase().includes(q) ||
            (tx.student?.name || '').toLowerCase().includes(q) ||
            (tx.student?.enrollmentNumber || '').toLowerCase().includes(q) ||
            (tx.event?.title || '').toLowerCase().includes(q)
        );
      }
      return {
        success: true,
        payments: filtered,
        total: filtered.length,
      };
    }
  },

  /**
   * Campus-wide analytics & audit report metrics.
   */
  async getPlatformReports() {
    try {
      const response = await api.get('/admin/reports');
      return response.data;
    } catch (err) {
      rethrowIfServerResponded(err);
      return {
        success: true,
        summary: {
          totalFootfall: 42180,
          averageTurnoutRate: 84.6,
          totalRevenueGross: 1428400,
          activeDepartmentsCount: 14,
        },
        categoryBreakdown: [
          { category: 'Technical', eventsCount: 12, footfall: 14200, revenue: 580000 },
          { category: 'Cultural', eventsCount: 9, footfall: 16500, revenue: 320000 },
          { category: 'Sports', eventsCount: 8, footfall: 4200, revenue: 210000 },
          { category: 'Academic', eventsCount: 11, footfall: 5100, revenue: 85000 },
          { category: 'Workshop', eventsCount: 14, footfall: 2180, revenue: 233400 },
        ],
        departmentActivity: [
          { department: 'Computer Science & Eng', events: 16, registrations: 12400, turnoutPct: 88 },
          { department: 'Electronics & Communication', events: 9, registrations: 6800, turnoutPct: 82 },
          { department: 'Mechanical Engineering', events: 7, registrations: 4900, turnoutPct: 79 },
          { department: 'Biotechnology & Life Sciences', events: 6, registrations: 3800, turnoutPct: 85 },
          { department: 'Business School & E-Cell', events: 8, registrations: 7200, turnoutPct: 89 },
          { department: 'Fine Arts & Humanities', events: 5, registrations: 4100, turnoutPct: 81 },
        ],
      };
    }
  },
};
