import axios from 'axios'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 15_000,
  headers: { Accept: 'application/json' },
})

apiClient.interceptors.response.use(
  response => response,
  error => Promise.reject(error instanceof Error ? error : new Error('Falha inesperada na comunicação com a API')),
)
