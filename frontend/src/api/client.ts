import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Token ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && err.config?.url !== '/auth/login/') {
      localStorage.removeItem('token')
      localStorage.removeItem('full_name')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

export function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error) || !error.response) return 'ارتباط با سرور برقرار نشد.'
  const data = error.response.data
  if (typeof data === 'object' && data) {
    const message = Object.values(data).flat()[0]
    if (typeof message === 'string' && /[آ-ی]/.test(message)) return message
  }
  return 'درخواست انجام نشد. اطلاعات را بررسی کنید.'
}
