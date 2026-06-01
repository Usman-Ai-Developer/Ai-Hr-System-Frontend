// lib/api.ts
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor to add JWT token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refresh = localStorage.getItem('refreshToken');
        const res = await axios.post(`${API_URL}/auth/token/refresh/`, { refresh });
        localStorage.setItem('accessToken', res.data.access);
        api.defaults.headers.common['Authorization'] = `Bearer ${res.data.access}`;
        return api(originalRequest);
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH ====================
export const authAPI = {
  login: (data: { email: string; password: string }) => api.post('/auth/login/', data),
  register: (formData: FormData) => api.post('/auth/register/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  me: () => api.get('/auth/me/'),
  logout: () => api.post('/auth/logout/'),
};

// ==================== JOBS ====================
export const jobsAPI = {
  list: () => api.get('/jobs/'),
  get: (id: string) => api.get(`/jobs/${id}/`),
  create: (data: any) => api.post('/jobs/', data),
  update: (id: string, data: any) => api.patch(`/jobs/${id}/`, data),
  delete: (id: string) => api.delete(`/jobs/${id}/`),
  apply: (jobId: string, data?: { cover_letter?: string }) =>
    api.post(`/jobs/${jobId}/apply/`, data || {}),
};

// ==================== APPLICATIONS ====================
export const applicationsAPI = {
  list: () => api.get('/applications/'),
  get: (id: string) => api.get(`/applications/${id}/`),
  updateStatus: (id: string, status: string) =>
    api.patch(`/applications/${id}/status/`, { status }),
  deleteInterview: (id: string) =>
    api.post(`/applications/${id}/delete_interview/`),
};

// ==================== INTERVIEWS ====================
export const interviewsAPI = {
  getSession: (applicationId: string) =>
    api.get(`/interviews/session/${applicationId}/`),
  start: (applicationId: string) =>
    api.post(`/interviews/start/${applicationId}/`),
  complete: (applicationId: string) =>
    api.post(`/interviews/complete/${applicationId}/`),
  submitAnswer: (formData: FormData) =>
    api.post('/interviews/answers/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// ==================== ANALYSIS ====================
export const analysisAPI = {
  get: (interviewId: string) => api.get(`/analysis/results/${interviewId}/`),
};

// ==================== HR DASHBOARD ====================
export const hrAPI = {
  dashboard: () => api.get('/auth/hr-dashboard/'),
};

// ==================== PROFILE ====================
export const profileAPI = {
  update: (data: any) => api.patch('/auth/me/', data),
  uploadAvatar: (formData: FormData) =>
    api.post('/auth/me/avatar/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// ==================== RESUMES ====================
export const resumesAPI = {
  list: () => api.get('/resumes/'),
  upload: (formData: FormData) =>
    api.post('/resumes/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};