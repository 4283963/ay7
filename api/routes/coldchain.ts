import { Router, type Request, type Response } from 'express'
import type { SensorData, VehicleStatus } from '../../shared/types.js'
import { slidingWindowAnalyzer } from '../services/slidingWindow.js'
import { alertService } from '../services/alertService.js'
import { mockGateway } from '../services/mockGateway.js'
import { sseBroadcaster } from '../services/sseBroadcaster.js'

const router = Router()

router.post('/sensor-data', async (req: Request, res: Response): Promise<void> => {
  const data = req.body as SensorData

  slidingWindowAnalyzer.addData(data.vehicleId, data)
  const analysis = slidingWindowAnalyzer.analyze(data.vehicleId)
  alertService.processSensorData(data, analysis)

  sseBroadcaster.broadcastSensorData(data)

  res.json({ success: true })
})

router.get('/stream', async (req: Request, res: Response): Promise<void> => {
  const clientId = `client-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  })

  sseBroadcaster.addClient(clientId, res as unknown as Response)

  const initialAlerts = alertService.getAlerts(10)
  for (const alert of initialAlerts) {
    res.write(`event: alert\ndata: ${JSON.stringify(alert)}\n\n`)
  }

  req.on('close', () => {
    sseBroadcaster.removeClient(clientId)
  })
})

router.get('/vehicles', async (_req: Request, res: Response): Promise<void> => {
  const configs = mockGateway.getVehicleConfigs()
  const statuses: VehicleStatus[] = []

  for (const config of configs) {
    const analysis = slidingWindowAnalyzer.analyze(config.vehicleId)
    const window = slidingWindowAnalyzer.getWindow(config.vehicleId)
    const latestData = window.length > 0 ? window[window.length - 1] : null
    const vehicleState = mockGateway.getVehicleState(config.vehicleId)

    statuses.push({
      vehicleId: config.vehicleId,
      currentTemp: latestData?.temperature ?? (config.minTemp + config.maxTemp) / 2,
      trendSlope: analysis.slope,
      riskLevel: analysis.riskLevel,
      lastUpdate: latestData?.timestamp ?? Date.now(),
      online: window.length > 0,
      latitude: latestData?.latitude ?? config.baseLatitude,
      longitude: latestData?.longitude ?? config.baseLongitude,
      speed: latestData?.speed ?? 0,
      isBrokenDown: vehicleState?.isBrokenDown ?? false,
      stationarySince: vehicleState?.stationarySince ?? null,
    })
  }

  res.json(statuses)
})

router.get('/vehicles/:id/history', async (req: Request, res: Response): Promise<void> => {
  const vehicleId = req.params.id
  const data = slidingWindowAnalyzer.getWindow(vehicleId)
  res.json(data)
})

router.get('/vehicles/:id/alerts', async (req: Request, res: Response): Promise<void> => {
  const vehicleId = req.params.id
  const alerts = alertService.getVehicleAlerts(vehicleId)
  res.json(alerts)
})

router.get('/heatmap', async (_req: Request, res: Response): Promise<void> => {
  const data = alertService.getHeatmapData()
  res.json(data)
})

router.get('/alerts', async (_req: Request, res: Response): Promise<void> => {
  const alerts = alertService.getAlerts(50)
  res.json(alerts)
})

router.get('/repair-stations', async (_req: Request, res: Response): Promise<void> => {
  const stations = mockGateway.getRepairStations()
  res.json(stations)
})

router.get('/vehicles/:id/route-plan', async (req: Request, res: Response): Promise<void> => {
  const vehicleId = req.params.id
  const routePlan = mockGateway.getRoutePlan(vehicleId)

  if (!routePlan) {
    res.status(404).json({ error: 'Vehicle not found' })
    return
  }

  res.json(routePlan)
})

export default router
