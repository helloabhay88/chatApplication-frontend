import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import axios from 'axios'
import './index.css'
import App from './App.jsx'

axios.defaults.withCredentials = true

let refreshPromise = null

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status
    const url = originalRequest?.url || ''

    const skipRefresh =
      !originalRequest ||
      originalRequest._retry ||
      url.includes('/chat/user/refresh') ||
      url.includes('/chat/user/logout') ||
      url.endsWith('/chat/user/')

    if (status === 401 && !skipRefresh) {
      originalRequest._retry = true
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${import.meta.env.VITE_API_URL}/chat/user/refresh`)
            .finally(() => {
              refreshPromise = null
            })
        }
        await refreshPromise
        return axios(originalRequest)
      } catch (refreshErr) {
        return Promise.reject(refreshErr)
      }
    }

    return Promise.reject(error)
  }
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
