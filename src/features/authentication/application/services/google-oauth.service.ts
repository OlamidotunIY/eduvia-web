import { API_BASE_URL } from '@/shared/constant/api-constant'

export function beginGoogleOAuth(intent: 'login' | 'signup', loginHint?: string) {
  const url = new URL('/auth/google', API_BASE_URL)
  url.searchParams.set('intent', intent)
  url.searchParams.set(
    'returnPath',
    new URL('/auth/callback', window.location.origin).toString(),
  )
  if (loginHint?.trim()) {
    url.searchParams.set('loginHint', loginHint.trim())
  }
  window.location.assign(url)
}
