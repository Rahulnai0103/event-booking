import { apiClient } from './client';

export const authApi = {
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  sendOtp: (phone) => apiClient.post('/auth/otp/send', { phone }).then((r) => r.data),
  verifyOtp: (payload) => apiClient.post('/auth/otp/verify', payload).then((r) => r.data),
};

export const eventsApi = {
  list: (params) => apiClient.get('/events', { params }).then((r) => r.data),
  search: (params) => apiClient.get('/events/search', { params }).then((r) => r.data),
  create: (payload) => apiClient.post('/events', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/events/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/events/${id}`),
  addSeats: (id, seats) => apiClient.post(`/events/${id}/add-seats`, { seats }).then((r) => r.data),
  book: (id, tickets) => apiClient.post(`/events/${id}/book`, { tickets }).then((r) => r.data),
};

export const paymentsApi = {
  createOrder: (event_id, tickets) => apiClient.post('/payments/razorpay/order', { event_id, tickets }).then((r) => r.data),
  verifyOrder: (payload) => apiClient.post('/payments/razorpay/verify', payload).then((r) => r.data),
};

export const bookingsApi = {
  mine: (status) => apiClient.get('/bookings/me', { params: status ? { status } : {} }).then((r) => r.data),
  cancel: (id) => apiClient.post(`/bookings/${id}/cancel`).then((r) => r.data),
  checkIn: (rawRef) => apiClient.post(`/bookings/${encodeURIComponent(rawRef)}/check-in`).then((r) => r.data),
};

export const promoApi = {
  validate: (payload) => apiClient.post('/promo/validate', payload).then((r) => r.data),
};