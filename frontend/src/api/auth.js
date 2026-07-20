import api from './axios';

export const login = async (email, password) => {
  const res = await api.post('/auth/login/', { email, password });
  const { access, refresh, user } = res.data;
  localStorage.setItem('access_token', access);
  localStorage.setItem('refresh_token', refresh);
  localStorage.setItem('user', JSON.stringify(user));
  return user;
};

export const register = async (data) => {
  const res = await api.post('/auth/register/', data);
  return res.data;
};

export const logout = async () => {
  const refresh = localStorage.getItem('refresh_token');
  try {
    await api.post('/auth/logout/', { refresh });
  } catch {}
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
};

export const getProfile = async () => {
  const res = await api.get('/auth/profile/');
  return res.data;
};

export const updateProfile = async (data) => {
  const res = await api.patch('/auth/profile/', data);
  return res.data;
};

export const getCurrentUser = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

export const isAuthenticated = () => !!localStorage.getItem('access_token');

export const isAdmin = () => {
  const user = getCurrentUser();
  return user?.role === 'admin';
};

// Admin user management
export const getAdminUsers = async (params) => {
  const res = await api.get('/auth/users/', { params });
  return res.data;
};

export const getAdminUser = async (id) => {
  const res = await api.get(`/auth/users/${id}/`);
  return res.data;
};

export const updateAdminUser = async (id, data) => {
  const res = await api.patch(`/auth/users/${id}/`, data);
  return res.data;
};

export const blockUser = async (id, action) => {
  const res = await api.post(`/auth/users/${id}/block/`, { action });
  return res.data;
};

export const assignUserRole = async (id, role) => {
  const res = await api.post(`/auth/users/${id}/role/`, { role });
  return res.data;
};

export const resetUserPassword = async (id, new_password) => {
  const res = await api.post(`/auth/users/${id}/reset-password/`, { new_password });
  return res.data;
};

export const deleteAdminUser = async (id) => {
  await api.delete(`/auth/users/${id}/`);
};