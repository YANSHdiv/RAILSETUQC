import { useEffect, useRef } from 'react'
import { API_BASE, getStoredToken } from '../api/client'

export function useRealtimeSync(enabled: boolean, onSync: () => void) {
  const onSyncRef = useRef(onSync)
  onSyncRef.current = onSync

  useEffect(() => {
    if (!enabled) return
    const token = getStoredToken()
    let es: EventSource | null = null
    let sseConnected = false

    if (token) {
      es = new EventSource(`${API_BASE}/api/stream/events?token=${encodeURIComponent(token)}`)
      es.addEventListener('CONNECTED', () => {
        sseConnected = true
      })
      es.addEventListener('HEARTBEAT', () => {
        sseConnected = true
      })
      es.addEventListener('SYNC', () => {
        sseConnected = true
        onSyncRef.current()
      })
      es.onerror = () => {
        sseConnected = false
      }
    }

    // Visibility-aware fallback polling: 15s when SSE is active, 5s otherwise
    let ticks = 0
    const timer = window.setInterval(() => {
      if (document.hidden) return
      ticks += 1
      if (!sseConnected || ticks % 3 === 0) {
        onSyncRef.current()
      }
    }, 5000)

    const onVisibilityChange = () => {
      if (!document.hidden) {
        onSyncRef.current()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      if (es) es.close()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [enabled])
}
