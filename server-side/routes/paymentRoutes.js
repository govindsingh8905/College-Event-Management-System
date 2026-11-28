import { Router } from 'express';
import {
  createOrder,
  getMyPayments,
  verifyPayment,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.post('/create-order', protect, authorize('student'), createOrder);
router.post('/verify', protect, authorize('student'), verifyPayment);
router.get('/my-payments', protect, authorize('student'), getMyPayments);

export default router;
