import axios from 'axios'

const apiClient = axios.create({
  baseURL: `${import.meta.env.PUBLIC_API_URL ?? 'http://localhost:3000'}/api`,
})

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        window.location.href = '/login'
      }
    }
    // 將後端統一錯誤格式 { error: { code, message } } 往上拋
    const apiError = error.response?.data?.error
    if (apiError) {
      const normalized = new Error(apiError.message) as Error & { code?: string; status?: number }
      normalized.code = apiError.code
      normalized.status = error.response.status
      return Promise.reject(normalized)
    }
    return Promise.reject(error)
  },
)

export default apiClient
