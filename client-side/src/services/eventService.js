import api from './api';

/**
 * Event API service matching backend /api/events and /api/admin/events endpoints.
 */
const eventService = {
  /**
   * Fetch paginated published events with optional filters.
   * @param {{ search?: string, category?: string, date?: string, feeType?: string, sort?: string, page?: number, limit?: number }} params
   */
  getEvents: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== '' && value !== 'all')
    );
    const { data } = await api.get('/events', { params: cleanParams });
    return data;
  },

  /**
   * Fetch events owned by the currently authenticated organizer.
   */
  getOrganizerEvents: async () => {
    const { data } = await api.get('/events', {
      params: { organizer: 'me', includeAllStatuses: true },
    });
    return data;
  },

  /**
   * Fetch single event details by ID.
   * @param {string} eventId
   */
  getEventById: async (eventId) => {
    const { data } = await api.get(`/events/${eventId}`);
    return data;
  },

  /**
   * Create a new event (Organizer/Admin).
   * @param {Object} payload
   */
  createEvent: async (payload) => {
    const { data } = await api.post('/events', payload);
    return data;
  },

  /**
   * Update an existing event (Owner Organizer/Admin).
   * @param {string} eventId
   * @param {Object} payload
   */
  updateEvent: async (eventId, payload) => {
    const { data } = await api.put(`/events/${eventId}`, payload);
    return data;
  },

  /**
   * Cancel an event (Owner Organizer/Admin).
   * @param {string} eventId
   */
  cancelEvent: async (eventId) => {
    const { data } = await api.delete(`/events/${eventId}`);
    return data;
  },
};

export default eventService;
