import { useEffect } from 'react'
import { authStore } from '@/shared/store'
import { buildUserSocketAuth } from './ws-auth'
import type { WsConnection } from './ws-connection'

/** Retains a scoped WebSocket connection only while the caller is mounted and enabled. */
export function useScopedWsConnection(
  connection: WsConnection,
  namespace: `/${string}`,
  enabled = true,
): void {
  const accessToken = authStore((state) => state.accessToken)
  const isHydrated = authStore((state) => state.isHydrated)

  useEffect(() => {
    if (!enabled || !isHydrated || !accessToken) return
    return connection.retain({
      namespace,
      auth: buildUserSocketAuth(accessToken),
    })
  }, [accessToken, connection, enabled, isHydrated, namespace])
}
