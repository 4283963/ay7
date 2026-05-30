import { useEffect, useRef } from 'react'
import type { SensorData, AlertEvent } from '../../shared/types'
import { useColdchainStore } from '../store/coldchainStore'

const RECONNECT_DELAY = 5000
const MAX_RECONNECT_ATTEMPTS = 10

export function useSSE() {
  const eventSourceRef = useRef<EventSource | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const isConnectedRef = useRef(false)

  const addSensorData = useColdchainStore((state) => state.addSensorData)
  const addAlert = useColdchainStore((state) => state.addAlert)

  useEffect(() => {
    const connect = () => {
      if (eventSourceRef.current) {
        try {
          eventSourceRef.current.close()
        } catch (e) {
          console.error('Error closing previous SSE connection:', e)
        }
        eventSourceRef.current = null
      }

      const eventSource = new EventSource('/api/stream')
      eventSourceRef.current = eventSource
      isConnectedRef.current = true

      eventSource.addEventListener('sensor-data', (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data) as SensorData
          addSensorData(data)
        } catch (e) {
          console.error('Failed to parse sensor data:', e)
        }
      })

      eventSource.addEventListener('alert', (event: MessageEvent) => {
        try {
          const alert = JSON.parse(event.data) as AlertEvent
          addAlert(alert)
        } catch (e) {
          console.error('Failed to parse alert:', e)
        }
      })

      eventSource.addEventListener('open', () => {
        reconnectAttemptsRef.current = 0
        console.log('[SSE] Connection established')
      })

      eventSource.onerror = () => {
        if (!isConnectedRef.current) return

        console.warn(`[SSE] Connection error, attempt ${reconnectAttemptsRef.current + 1}/${MAX_RECONNECT_ATTEMPTS}`)

        if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttemptsRef.current++
          setTimeout(() => {
            if (isConnectedRef.current) {
              connect()
            }
          }, RECONNECT_DELAY)
        } else {
          console.error('[SSE] Max reconnection attempts reached')
          eventSource.close()
        }
      }
    }

    connect()

    return () => {
      isConnectedRef.current = false
      if (eventSourceRef.current) {
        try {
          eventSourceRef.current.close()
        } catch (e) {
          console.error('Error closing SSE connection on cleanup:', e)
        }
        eventSourceRef.current = null
      }
    }
  }, [addSensorData, addAlert])
}
