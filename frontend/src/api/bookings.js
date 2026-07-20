import api from './axios';

export const createBooking = async (data) => {
  const res = await api.post('/bookings/', data);
  return res.data;
};

export const getMyBookings = async (params) => {
  const res = await api.get('/bookings/', { params });
  return res.data;
};

export const getBooking = async (id) => {
  const res = await api.get(`/bookings/${id}/`);
  return res.data;
};

export const cancelBooking = async (id) => {
  const res = await api.post(`/bookings/${id}/cancel/`);
  return res.data;
};

export const requestRefund = async (id) => {
  const res = await api.post(`/bookings/${id}/refund/`);
  return res.data;
};

export const getAllBookings = async (params) => {
  const res = await api.get('/bookings/admin/all/', { params });
  return res.data;
};

export const getAdminSeatStatus = async (scheduleId) => {
  const res = await api.get(`/bookings/admin/seats/${scheduleId}/`);
  return res.data;
};

export const overrideSeats = async (scheduleId, available_seats) => {
  const res = await api.post(`/bookings/admin/seats/${scheduleId}/`, { available_seats });
  return res.data;
};

export const getAnalytics = async (days = 30) => {
  const res = await api.get('/bookings/admin/analytics/', { params: { days } });
  return res.data;
};

export const exportBookings = async (params) => {
  const res = await api.get('/bookings/admin/export/', {
    params,
    responseType: params?.format === 'json' ? 'json' : 'blob',
  });
  return res;
};

export const initiatePayment = async (data) => {
  const res = await api.post('/payments/', data);
  return res.data;
};

export const getAllPayments = async (params) => {
  const res = await api.get('/payments/admin/all/', { params });
  return res.data;
};

// ── Advanced Reports ──────────────────────────────────────────────────────

/**
 * Fetch daily bookings report (JSON, paginated).
 * @param {Object} params - { date_from, date_to, period, status, route_id, user_type, page, page_size }
 */
export const getDailyBookingsReport = async (params) => {
  const res = await api.get('/bookings/admin/reports/daily/', { params });
  return res.data;
};

/**
 * Download daily bookings report as file (CSV or PDF).
 * @param {Object} params - same as above plus export='csv'|'pdf'
 */
export const exportDailyBookingsReport = async (params) => {
  const res = await api.get('/bookings/admin/reports/daily/', {
    params,
    responseType: 'blob',
  });
  return res;
};

/**
 * Fetch revenue summary report (JSON, paginated).
 * @param {Object} params - { date_from, date_to, period, route_id, payment_method, include_refunds, page, page_size }
 */
export const getRevenueReport = async (params) => {
  const res = await api.get('/bookings/admin/reports/revenue/', { params });
  return res.data;
};

/**
 * Download revenue report as file (CSV or PDF).
 * @param {Object} params - same as above plus export='csv'|'pdf'
 */
export const exportRevenueReport = async (params) => {
  const res = await api.get('/bookings/admin/reports/revenue/', {
    params,
    responseType: 'blob',
  });
  return res;
};