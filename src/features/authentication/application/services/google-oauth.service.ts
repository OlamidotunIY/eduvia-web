import { API_BASE_URL } from '@/shared/constant/api-constant'
import { parentInviteStore } from '@/shared/store'
import { peekAuthReturnTo } from './auth-redirect.service'

function resolveInviteQuery(): { inviteToken: string; inviteKind: 'organization' | 'parent' } | null {
  const returnTo = peekAuthReturnTo()
  if (returnTo) {
    const clean = returnTo.split('?')[0]?.split('#')[0] ?? ''
    const orgMatch = /^\/invite\/organization\/([^/]+)$/.exec(clean)
    if (orgMatch?.[1]) {
      return {
        inviteToken: decodeURIComponent(orgMatch[1]),
        inviteKind: 'organization',
      }
    }
    const parentMatch = /^\/invite\/parent\/([^/]+)$/.exec(clean)
    if (parentMatch?.[1]) {
      return {
        inviteToken: decodeURIComponent(parentMatch[1]),
        inviteKind: 'parent',
      }
    }
  }

  const storedParentToken = parentInviteStore.getState().pendingToken
  if (storedParentToken) {
    return { inviteToken: storedParentToken, inviteKind: 'parent' }
  }

  return null
}

export function beginGoogleOAuth(intent: 'login' | 'signup') {
  const url = new URL('/auth/google', API_BASE_URL)
  url.searchParams.set('intent', intent)
  url.searchParams.set(
    'returnPath',
    new URL('/auth/callback', window.location.origin).toString(),
  )
  const invite = resolveInviteQuery()
  if (invite) {
    url.searchParams.set('inviteToken', invite.inviteToken)
    url.searchParams.set('inviteKind', invite.inviteKind)
  }
  window.location.assign(url)
}
