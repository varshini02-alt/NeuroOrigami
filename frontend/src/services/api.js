import axios from 'axios'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

const api = axios.create({ baseURL: BASE_URL })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('neuroorigami_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const authService = {
  registerUser: (data) => api.post('/api/auth/register', data),
  loginUser: (data) => api.post('/api/auth/login', data),
  registerAdmin: (data) => api.post('/api/auth/admin/register', data),
  loginAdmin: (data) => api.post('/api/auth/admin/login', data),
}

export const userService = {
  getMe: () => api.get('/api/users/me'),
  getProgress: () => api.get('/api/users/progress'),
  listAllForAdmin: (search) => api.get('/api/users/admin/all', { params: search ? { search } : {} }),
  getUserProgressForAdmin: (userId) => api.get(`/api/users/admin/${userId}/progress`),
}

export const origamiService = {
  list: (difficulty) => api.get('/api/origami', { params: difficulty ? { difficulty } : {} }),
  listAllForAdmin: () => api.get('/api/origami/admin/all'),
  get: (id) => api.get(`/api/origami/${id}`),
  create: (data) => api.post('/api/origami', data),
  update: (id, data) => api.put(`/api/origami/${id}`, data),
  remove: (id) => api.delete(`/api/origami/${id}`),
  getSteps: (id) => api.get(`/api/origami/${id}/steps`),
  createStep: (origamiId, data) =>
  api.post(`/api/origami/${origamiId}/steps`, {
    ...data,
    origami_id: origamiId,
  }),
  updateStep: (stepId, data) => api.put(`/api/steps/${stepId}`, data),
  removeStep: (stepId) => api.delete(`/api/steps/${stepId}`),
}

export const sessionService = {
  create: (origamiId) => api.post('/api/sessions', { origami_id: origamiId }),
  get: (id) => api.get(`/api/sessions/${id}`),
  getActive: () => api.get('/api/sessions/active/mine'),
  submitStepResult: (sessionId, payload) => api.post(`/api/sessions/${sessionId}/step-result`, payload),
  complete: (sessionId) => api.post(`/api/sessions/${sessionId}/complete`),
}

export const analyticsService = {
  user: () => api.get('/api/analytics/user'),
  admin: () => api.get('/api/analytics/admin'),
  ai: () => api.get('/api/analytics/ai'),
  exportSystemCsv: () => api.get('/api/analytics/admin/export/system', { responseType: 'blob' }),
  exportStudentCsv: (userId) => api.get(`/api/analytics/admin/export/student/${userId}`, { responseType: 'blob' }),
}

// CSV export endpoints require the Authorization header, so a plain <a href> link
// won't carry the token -- fetch as a blob instead, then trigger a download from it.
export function triggerFileDownload(blob, filename) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

export function wsUrl(sessionId) {
  const base = BASE_URL.replace('http', 'ws')
  return `${base}/ws/sessions/${sessionId}`
}

// Exposed so pages can build absolute URLs for media served by the backend's
// static file mount (e.g. step video/audio paths stored as "/media/...").
export function backendUrl() {
  return BASE_URL
}

export default api