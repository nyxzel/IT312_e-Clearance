import axios from 'axios'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  'https://dnsc-clearance-hub-api.onrender.com/api/v1/'
).replace(/\/+$/, '') + '/'

const ACCESS_TOKEN_KEY = 'dnsc_hub_access_token'
const REFRESH_TOKEN_KEY = 'dnsc_hub_refresh_token'

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (access, refresh) => {
    if (access) localStorage.setItem(ACCESS_TOKEN_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_TOKEN_KEY, refresh)
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  },
}

/**
 * Unwraps the backend's CustomResponseRenderer envelope:
 * { status_code, message, data, errors } -> returns `data` when present.
 */
export function unwrapEnvelope(payload) {
  if (payload && typeof payload === 'object' && 'status_code' in payload && 'data' in payload) {
    return payload.data
  }
  return payload
}

/**
 * Extracts a clean, user-friendly error message from DRF / CustomResponseRenderer errors.
 */
export function extractApiError(err, fallback = 'Something went wrong. Please try again.') {
  const resData = err?.response?.data
  if (!resData) return err?.message || fallback

  const errors = resData.errors ?? resData
  if (typeof errors === 'string') return errors
  if (errors?.detail) return errors.detail
  if (errors?.error) {
    if (typeof errors.error === 'string') return errors.error
    const firstField = Object.values(errors.error)[0]
    return Array.isArray(firstField) ? firstField[0] : String(firstField)
  }
  if (typeof errors === 'object') {
    const firstVal = Object.values(errors)[0]
    if (Array.isArray(firstVal)) return firstVal[0]
    if (typeof firstVal === 'string') return firstVal
  }
  return resData.message || fallback
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 75000, // Accommodates Render free-tier cold start + migration boot
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess()
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshPromise = null

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error?.response?.status
    const isAuthRoute =
      originalRequest?.url?.includes('login/') || originalRequest?.url?.includes('token/refresh/')

    if (status === 401 && !originalRequest?._retry && !isAuthRoute) {
      const refresh = tokenStorage.getRefresh()
      if (!refresh) {
        tokenStorage.clear()
        window.dispatchEvent(new CustomEvent('hub:session-expired'))
        return Promise.reject(error)
      }

      originalRequest._retry = true
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${API_BASE_URL}token/refresh/`, { refresh }, { timeout: 30000 })
            .then((res) => unwrapEnvelope(res.data))
            .finally(() => {
              refreshPromise = null
            })
        }
        const tokens = await refreshPromise
        tokenStorage.setTokens(tokens.access, tokens.refresh || refresh)
        originalRequest.headers.Authorization = `Bearer ${tokens.access}`
        return apiClient(originalRequest)
      } catch (refreshErr) {
        tokenStorage.clear()
        window.dispatchEvent(new CustomEvent('hub:session-expired'))
        return Promise.reject(refreshErr)
      }
    }

    return Promise.reject(error)
  }
)

export default apiClient
