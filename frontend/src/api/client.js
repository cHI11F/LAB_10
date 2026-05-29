import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' }
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('fitclub_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      const msg = err.response?.data?.error || ''
      if (msg.includes('Токен') || msg.includes('прострочений')) {
        localStorage.removeItem('fitclub_token')
        localStorage.removeItem('fitclub_user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export default api
