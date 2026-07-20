import api from './axios';

export const searchSchedules = async (params) => {
  const res = await api.get('/schedules/search/', { params });
  return res.data;
};

export const getSchedule = async (id) => {
  const res = await api.get(`/schedules/${id}/`);
  return res.data;
};

export const getCities = async () => {
  const res = await api.get('/routes/cities/');
  return res.data;
};

export const getRoutes = async (params) => {
  const res = await api.get('/routes/', { params });
  return res.data;
};

// Admin
export const createSchedule = async (data) => {
  const res = await api.post('/schedules/', data);
  return res.data;
};

export const updateSchedule = async (id, data) => {
  const res = await api.patch(`/schedules/${id}/`, data);
  return res.data;
};

export const deleteSchedule = async (id) => {
  await api.delete(`/schedules/${id}/`);
};

export const getAllSchedules = async (params) => {
  const res = await api.get('/schedules/', { params });
  return res.data;
};