import { useEffect, useRef } from 'react'
import { API_BASE, getStoredToken } from '../api/client'

export function useRealtimeSync(enabled: boolean, onSync: () => void) {
  const onSyncRef = useRef(onSync)
  onSyncRef.current = onSync

  useEffect(() => {
    if (!enabled) return
    const token = getStoredToken()
    let es: EventSource | null = null

    if (token) {
      es = new EventSource(`${API_BASE}/api/stream/events?token=${encodeURIComponent(token)}`)
      es.addEventListener('SYNC', () => {
        onSyncRef.current()
      })
    }

    // 5-second polling fallback for live synchronization
    const timer = window.setInterval(() => {
      onSyncRef.current()
    }, 5000)

    return () => {
      if (es) es.close()
      window.clearInterval(timer)
    }
  }, [enabled])
}
