/**
 * Offline preview event catalog used exclusively as a graceful fallback
 * in UI discovery views when the backend API is unreachable.
 */

function createBannerSvg(title, subtitle, fromColor, toColor) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" fill="none">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="800" y2="450" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${fromColor}"/>
        <stop offset="100%" stop-color="${toColor}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#g)"/>
    <circle cx="670" cy="95" r="140" fill="#ffffff" fill-opacity="0.08"/>
    <circle cx="140" cy="370" r="180" fill="#ffffff" fill-opacity="0.06"/>
    <rect x="56" y="300" width="220" height="32" rx="16" fill="#ffffff" fill-opacity="0.16"/>
    <text x="56" y="195" fill="#ffffff" font-family="Plus Jakarta Sans, Inter, sans-serif" font-size="38" font-weight="700">${title}</text>
    <text x="56" y="240" fill="#dad7ff" font-family="Inter, sans-serif" font-size="20" font-weight="500">${subtitle}</text>
    <text x="74" y="321" fill="#ffffff" font-family="Inter, sans-serif" font-size="14" font-weight="600">CAMPUSCONNECT VERIFIED</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_EVENTS = [
  {
    _id: 'hacknova-2025',
    title: 'HackNova 2025: 36-Hour National Flagship Hackathon',
    description:
      'HackNova 2025 stands as the premier inter-university product hackathon, converging over 200 student developers, designers, and innovators under one roof. Over 36 hours, teams prototype solutions across AI, Web3, and Smart Campus tracks with industry mentorship.',
    category: 'Technical',
    image: createBannerSvg('HackNova 2025', '36-Hour National Hackathon • Tech Hub', '#3525cd', '#4f46e5'),
    date: '2027-02-24T09:00:00.000Z',
    startTime: '09:00 AM',
    endTime: '09:00 PM',
    venue: 'APJ Abdul Kalam Tech Hub Atrium',
    registrationDeadline: '2027-02-20T23:59:00.000Z',
    fee: 299,
    capacity: 200,
    registeredCount: 184,
    organizer: {
      _id: 'org-acm',
      name: 'Arjun Mehta',
      organizationName: 'ACM Student Chapter & Tech Council',
      email: 'acm@campusconnect.edu',
    },
    status: 'published',
  },
  {
    _id: 'rhythm-and-beats-2025',
    title: 'Rhythm & Beats: Inter-College Music & Cultural Fest',
    description:
      'The grand annual sonic showcase featuring 18 college bands, acoustic solo performances, and live beatboxing face-offs in an open-air campus amphitheatre setting.',
    category: 'Cultural',
    image: createBannerSvg('Rhythm & Beats', 'Annual Music & Cultural Showcase', '#4648d4', '#006693'),
    date: '2027-03-02T17:30:00.000Z',
    startTime: '05:30 PM',
    endTime: '10:00 PM',
    venue: 'Main Campus Open Amphitheatre',
    registrationDeadline: '2027-02-28T23:59:00.000Z',
    fee: 0,
    capacity: 450,
    registeredCount: 320,
    organizer: {
      _id: 'org-cultural',
      name: 'Meera Nair',
      organizationName: 'Student Cultural Union',
      email: 'culture@campusconnect.edu',
    },
    status: 'published',
  },
  {
    _id: 'distributed-systems-k8s',
    title: 'Distributed Systems & Kubernetes Hands-On Workshop',
    description:
      'Practical lab session covering container orchestration, microservices deployment, health checks, and observability workflows. Bring your laptop with Docker pre-installed.',
    category: 'Workshop',
    image: createBannerSvg('Kubernetes Lab', 'Cloud Native Hands-On Workshop', '#004d70', '#3525cd'),
    date: '2027-03-08T11:00:00.000Z',
    startTime: '11:00 AM',
    endTime: '03:00 PM',
    venue: 'Computing Center Lab 4',
    registrationDeadline: '2027-03-06T23:59:00.000Z',
    fee: 0,
    capacity: 60,
    registeredCount: 58,
    organizer: {
      _id: 'org-gdsc',
      name: 'Rohan Kulkarni',
      organizationName: 'Google Developer Student Club',
      email: 'gdsc@campusconnect.edu',
    },
    status: 'published',
  },
  {
    _id: 'hoops-slam-2025',
    title: 'Inter-Collegiate 3v3 Basketball Championship',
    description:
      'Fast-paced 3v3 knockout tournament hosted across indoor hardwood courts with certified referees, scoreboard tracking, and collegiate athletic honors.',
    category: 'Sports',
    image: createBannerSvg('Hoops Slam 3v3', 'Inter-Collegiate Athletic League', '#1e293b', '#4f46e5'),
    date: '2027-03-12T16:00:00.000Z',
    startTime: '04:00 PM',
    endTime: '08:30 PM',
    venue: 'Indoor Sports Complex Arena',
    registrationDeadline: '2027-03-10T23:59:00.000Z',
    fee: 199,
    capacity: 120,
    registeredCount: 84,
    organizer: {
      _id: 'org-sports',
      name: 'Kabir Gill',
      organizationName: 'Varsity Athletic Council',
      email: 'athletics@campusconnect.edu',
    },
    status: 'published',
  },
  {
    _id: 'ai-research-symposium',
    title: 'Annual Academic Symposium: Applied AI & Ethics',
    description:
      'Keynote panels and student research poster presentations exploring responsible machine learning deployment, scientific computing, and academic integrity.',
    category: 'Academic',
    image: createBannerSvg('AI Symposium', 'Faculty & Student Research Forum', '#3323cc', '#004c6e'),
    date: '2027-03-18T10:00:00.000Z',
    startTime: '10:00 AM',
    endTime: '04:00 PM',
    venue: 'Central Academic Seminar Hall',
    registrationDeadline: '2027-03-16T23:59:00.000Z',
    fee: 0,
    capacity: 250,
    registeredCount: 142,
    organizer: {
      _id: 'org-cs-dept',
      name: 'Dr. Kavita Mohan',
      organizationName: 'Department of Computer Science',
      email: 'research@campusconnect.edu',
    },
    status: 'published',
  },
  {
    _id: 'startup-venture-seminar',
    title: 'Founders Playbook: From Campus Prototype to Seed Stage',
    description:
      'Interactive seminar with alumni founders and angel investors sharing practical lessons on customer validation, product scoping, and early fundraising.',
    category: 'Seminar',
    image: createBannerSvg('Founders Seminar', 'E-Cell Entrepreneurship Series', '#0f0069', '#6063ee'),
    date: '2027-03-22T14:00:00.000Z',
    startTime: '02:00 PM',
    endTime: '05:00 PM',
    venue: 'Business School Auditorium C',
    registrationDeadline: '2027-03-20T23:59:00.000Z',
    fee: 149,
    capacity: 150,
    registeredCount: 112,
    organizer: {
      _id: 'org-ecell',
      name: 'Sneha Verma',
      organizationName: 'E-Cell & Incubator Hub',
      email: 'ecell@campusconnect.edu',
    },
    status: 'published',
  },
];

export const FALLBACK_EVENT_IMAGE = createBannerSvg(
  'CampusConnect Event',
  'Verified University Activity',
  '#3525cd',
  '#006693'
);
