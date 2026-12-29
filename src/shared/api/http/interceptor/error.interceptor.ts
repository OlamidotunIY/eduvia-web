import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { normalizeApiError } from '../errors'
import { extractWakingPayload, waitForServerReady } from '@/shared/store/server-wake-state'

interface RetryConfig extends InternalAxiosRequestConfig {
  _eduviaRetried?: boolean
  _eduviaWakeRetried?: boolean
}

export function applyErrorInterceptor(
  instance: AxiosInstance,
  options: {
    onTokenRefresh: () => Promise<string | null>
    onSessionExpired: () => void
  },
) {
  let refreshPromise: Promise<string | null> | null = null

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const request = error.config as RetryConfig | undefined
      const wakingPayload = extractWakingPayload(error)

      if (wakingPayload && request && !request._eduviaWakeRetried) {
        request._eduviaWakeRetried = true
        const ready = await waitForServerReady(wakingPayload)
        if (ready) {
          return instance(request)
        }
      }

      const isRefreshRequest = request?.url?.includes('/auth/refresh')

      if (error.response?.status !== 401 || !request || request._eduviaRetried || isRefreshRequest) {
        return Promise.reject(normalizeApiError(error))
      }

      request._eduviaRetried = true
      try {
        refreshPromise ??= options.onTokenRefresh().finally(() => {
          refreshPromise = null
        })
        const accessToken = await refreshPromise
        if (!accessToken) throw new Error('Session refresh did not return an access token.')

        request.headers.Authorization = `Bearer ${accessToken}`
        return instance(request)
      } catch (refreshError) {
        options.onSessionExpired()
        return Promise.reject(normalizeApiError(refreshError))
      }
    },
  )
}
