import api from './api';

export const activityApi = {
  getActivity: (params) => api.get('/dashboard/activity', { params }),
};
