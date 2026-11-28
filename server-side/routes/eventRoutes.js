import { Router } from 'express';
import {
  cancelEvent,
  createEvent,
  getEventById,
  getEvents,
  updateEvent,
} from '../controllers/eventController.js';
import { getEventParticipants } from '../controllers/registrationController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.get('/', optionalAuth, getEvents);
router.get('/:id/participants', protect, authorize('organizer', 'admin'), getEventParticipants);
router.get('/:id', optionalAuth, getEventById);
router.post('/', protect, authorize('organizer', 'admin'), createEvent);
router.put('/:id', protect, authorize('organizer', 'admin'), updateEvent);
router.delete('/:id', protect, authorize('organizer', 'admin'), cancelEvent);

export default router;
