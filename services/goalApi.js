import api from './api';

export const goalApi = {
  getGoals: (params) => api.get('/goals', { params }),
  getGoal: (id) => api.get(`/goals/${id}`),
  getAnalytics: (params) => api.get('/goals/analytics', { params }),
  createGoal: (data) => api.post('/goals', data),
  updateGoal: (id, data) => api.put(`/goals/${id}`, data),
  updateProgress: (id, data) => api.patch(`/goals/${id}/progress`, data),
  linkTasks: (id, data) => api.post(`/goals/${id}/tasks`, data),
  unlinkTask: (id, taskId) => api.delete(`/goals/${id}/tasks/${taskId}`),
  deleteGoal: (id) => api.delete(`/goals/${id}`),
};
