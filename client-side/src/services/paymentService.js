import api from './api';

/**
 * Razorpay payment API service aligned with PRD Section 10.
 * All order creation and HMAC-SHA256 verification occur strictly on the backend.
 */
const paymentService = {
  /**
   * Create a Razorpay order on the backend for a paid event.
   * @param {string} eventId
   */
  createOrder: async (eventId) => {
    const { data } = await api.post('/payments/create-order', { eventId });
    return data;
  },

  /**
   * Verify Razorpay signature on the backend and confirm event registration.
   * @param {{ razorpayOrderId: string, razorpayPaymentId: string, razorpaySignature: string, eventId: string }} payload
   */
  verifyPayment: async (payload) => {
    const { data } = await api.post('/payments/verify', payload);
    return data;
  },

  /**
   * Fetch personal payment transaction records for the authenticated student.
   */
  getMyPayments: async () => {
    const { data } = await api.get('/payments/my-payments');
    return data;
  },
};

export default paymentService;
