import api from './api';

/**
 * Registration and attendance API service aligned with PRD Section 10.
 */
const registrationService = {
  /**
   * Register current student for a free event.
   * @param {string} eventId
   */
  registerFree: async (eventId) => {
    const { data } = await api.post('/registrations', { eventId });
    return data;
  },

  /**
   * Fetch all event registrations for the logged-in student.
   */
  getMyEvents: async () => {
    const { data } = await api.get('/registrations/my-events');
    return data;
  },

  /**
   * Fetch participants registered for a specific organizer event.
   * @param {string} eventId
   */
  getEventParticipants: async (eventId) => {
    const { data } = await api.get(`/events/${eventId}/participants`);
    return data;
  },

  /**
   * Mark participant attendance as 'present' or 'absent'.
   * @param {string} registrationId
   * @param {'present'|'absent'} attendanceStatus
   */
  markAttendance: async (registrationId, attendanceStatus) => {
    const { data } = await api.put(`/registrations/${registrationId}/attendance`, {
      attendanceStatus,
    });
    return data;
  },
};

export default registrationService;
