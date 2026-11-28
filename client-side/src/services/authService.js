import api from './api';

/**
 * Authentication API service matching backend /api/auth endpoints.
 */
const authService = {
  /**
   * Register a new student account.
   * @param {{ name: string, email: string, enrollmentNumber: string, department?: string, password: string, confirmPassword: string }} payload
   */
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },

  /**
   * Sign in via student portal.
   * @param {{ email: string, password: string }} payload
   */
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },

  /**
   * Sign in via organizer & administrator institutional portal.
   * @param {{ email: string, password: string }} payload
   */
  institutionalLogin: async (payload) => {
    const { data } = await api.post('/auth/institutional-login', payload);
    return data;
  },

  /**
   * Fetch current authenticated user profile.
   */
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data;
  },

  /**
   * Update authenticated user's allowed profile fields.
   * @param {{ name?: string, department?: string, contactNumber?: string, semester?: number }} payload
   */
  updateProfile: async (payload) => {
    const { data } = await api.put('/auth/me', payload);
    return data;
  },

  /**
   * Notify backend of logout action.
   */
  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },
};

export default authService;
