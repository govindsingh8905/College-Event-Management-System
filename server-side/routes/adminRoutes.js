import { Router } from 'express';
import {
  approveEvent,
  createOrganizer,
  getAdminEvents,
  getDashboardMetrics,
  getOrganizers,
  getPaymentLedger,
  getPlatformReports,
  getStudents,
  rejectEvent,
  toggleUserStatus,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

// Protect every route under /api/admin exclusively for administrators
router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboardMetrics);
router.get('/events', getAdminEvents);
router.put('/events/:id/approve', approveEvent);
router.put('/events/:id/reject', rejectEvent);
router.get('/students', getStudents);
router.get('/organizers', getOrganizers);
router.post('/organizers', createOrganizer);
router.put('/users/:id/status', toggleUserStatus);
router.get('/payments', getPaymentLedger);
router.get('/reports', getPlatformReports);

export default router;
