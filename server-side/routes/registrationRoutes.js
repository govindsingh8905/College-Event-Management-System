import { Router } from 'express';
import {
  getMyEvents,
  markAttendance,
  registerFree,
} from '../controllers/registrationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.post('/', protect, authorize('student'), registerFree);
router.post('/free', protect, authorize('student'), registerFree);
router.get('/my-events', protect, authorize('student'), getMyEvents);
router.put('/:id/attendance', protect, authorize('organizer', 'admin'), markAttendance);

export default router;
