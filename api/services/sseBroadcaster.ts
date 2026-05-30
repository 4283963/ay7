import type { Response } from 'express'
import type { SensorData, AlertEvent } from '../../shared/types.js'

interface Client {
  id: string
  res: Response
}

class SSEBroadcaster {
  private clients: Map<string, Client> = new Map()

  addClient(clientId: string, res: Response): void {
    this.clients.set(clientId, { id: clientId, res })
    console.log(`[SSE] Client connected: ${clientId}, total: ${this.clients.size}`)
  }

  removeClient(clientId: string): void {
    this.clients.delete(clientId)
    console.log(`[SSE] Client disconnected: ${clientId}, total: ${this.clients.size}`)
  }

  broadcastSensorData(data: SensorData): void {
    const message = `event: sensor-data\ndata: ${JSON.stringify(data)}\n\n`
    this.broadcast(message)
  }

  broadcastAlert(alert: AlertEvent): void {
    const message = `event: alert\ndata: ${JSON.stringify(alert)}\n\n`
    this.broadcast(message)
  }

  private broadcast(message: string): void {
    this.clients.forEach((client) => {
      try {
        client.res.write(message)
      } catch (error) {
        console.error(`[SSE] Failed to send to client ${client.id}:`, error)
      }
    })
  }

  getClientCount(): number {
    return this.clients.size
  }
}

export const sseBroadcaster = new SSEBroadcaster()
