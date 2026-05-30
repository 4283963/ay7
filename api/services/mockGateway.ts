import type { VehicleConfig, SensorData, RepairStation, RoutePlan } from '../../shared/types.js'
import { slidingWindowAnalyzer } from './slidingWindow.js'
import { sseBroadcaster } from './sseBroadcaster.js'
import { alertService } from './alertService.js'

const VEHICLE_CONFIGS: VehicleConfig[] = [
  { vehicleId: 'VH-001', minTemp: -20, maxTemp: -18, faultProbability: 0.15, baseLatitude: 31.23, baseLongitude: 121.47 },
  { vehicleId: 'VH-002', minTemp: -20, maxTemp: -18, faultProbability: 0.10, baseLatitude: 31.22, baseLongitude: 121.55 },
  { vehicleId: 'VH-003', minTemp: 2, maxTemp: 4, faultProbability: 0.20, baseLatitude: 31.39, baseLongitude: 121.25 },
  { vehicleId: 'VH-004', minTemp: 2, maxTemp: 4, faultProbability: 0.12, baseLatitude: 31.00, baseLongitude: 121.23 },
  { vehicleId: 'VH-005', minTemp: -25, maxTemp: -22, faultProbability: 0.18, baseLatitude: 31.11, baseLongitude: 121.38 },
  { vehicleId: 'VH-006', minTemp: -20, maxTemp: -18, faultProbability: 0.08, baseLatitude: 31.41, baseLongitude: 121.49 },
]

export const REPAIR_STATIONS: RepairStation[] = [
  { id: 'RS-001', name: '上海冷链维修中心（浦东）', latitude: 31.24, longitude: 121.50, phone: '021-5888-8801', capacity: 20 },
  { id: 'RS-002', name: '嘉定冷链设备维修站', latitude: 31.39, longitude: 121.25, phone: '021-5999-9902', capacity: 15 },
  { id: 'RS-003', name: '松江冷链技术服务站', latitude: 31.00, longitude: 121.22, phone: '021-5777-7703', capacity: 12 },
  { id: 'RS-004', name: '闵行冷链车辆维修厂', latitude: 31.12, longitude: 121.38, phone: '021-5444-4404', capacity: 18 },
  { id: 'RS-005', name: '宝山冷链应急维修站', latitude: 31.41, longitude: 121.48, phone: '021-5666-6605', capacity: 10 },
]

const STATIONARY_THRESHOLD_MS = 30 * 60 * 1000
const BREAKDOWN_PROBABILITY = 0.02

interface VehicleState {
  isFaulty: boolean
  faultStartTime: number | null
  faultDuration: number
  faultTemperatureRiseRate: number
  temperature: number
  latitude: number
  longitude: number
  prevLatitude: number
  prevLongitude: number
  angle: number
  speed: number
  isBrokenDown: boolean
  stationarySince: number | null
  breakdownReported: boolean
}

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function generateRoutePoints(startLat: number, startLng: number, endLat: number, endLng: number): Array<{latitude: number, longitude: number}> {
  const points: Array<{latitude: number, longitude: number}> = []
  const steps = 10
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const lat = startLat + (endLat - startLat) * t + Math.sin(t * Math.PI) * 0.01
    const lng = startLng + (endLng - startLng) * t + Math.sin(t * Math.PI * 2) * 0.005
    points.push({ latitude: Math.round(lat * 10000) / 10000, longitude: Math.round(lng * 10000) / 10000 })
  }
  return points
}

export function findNearestRepairStation(lat: number, lng: number): RoutePlan | null {
  let nearest: RepairStation | null = null
  let minDistance = Infinity

  for (const station of REPAIR_STATIONS) {
    const dist = calculateDistance(lat, lng, station.latitude, station.longitude)
    if (dist < minDistance) {
      minDistance = dist
      nearest = station
    }
  }

  if (!nearest) return null

  return {
    vehicleId: '',
    vehicleLat: lat,
    vehicleLng: lng,
    nearestStation: nearest,
    distanceKm: Math.round(minDistance * 10) / 10,
    estimatedTimeMin: Math.round(minDistance * 8),
    routePoints: generateRoutePoints(lat, lng, nearest.latitude, nearest.longitude),
  }
}

class MockGateway {
  private vehicleStates: Map<string, VehicleState> = new Map()
  private intervalId: NodeJS.Timeout | null = null
  private isRunning: boolean = false

  constructor() {
    for (const config of VEHICLE_CONFIGS) {
      this.vehicleStates.set(config.vehicleId, {
        isFaulty: false,
        faultStartTime: null,
        faultDuration: 0,
        faultTemperatureRiseRate: 0,
        temperature: (config.minTemp + config.maxTemp) / 2,
        latitude: config.baseLatitude,
        longitude: config.baseLongitude,
        prevLatitude: config.baseLatitude,
        prevLongitude: config.baseLongitude,
        angle: Math.random() * Math.PI * 2,
        speed: 30 + Math.random() * 20,
        isBrokenDown: false,
        stationarySince: null,
        breakdownReported: false,
      })
    }
  }

  start(intervalMs: number = 5000): void {
    if (this.isRunning) return

    this.isRunning = true
    console.log('[MockGateway] Starting mock gateway...')

    this.intervalId = setInterval(() => {
      this.tick()
    }, intervalMs)
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
    this.isRunning = false
    console.log('[MockGateway] Gateway stopped')
  }

  private tick(): void {
    const now = Date.now()

    for (const config of VEHICLE_CONFIGS) {
      const state = this.vehicleStates.get(config.vehicleId)!
      this.updateVehicleState(config, state, now)
      this.generateSensorData(config, state, now)
    }
  }

  private updateVehicleState(config: VehicleConfig, state: VehicleState, now: number): void {
    state.prevLatitude = state.latitude
    state.prevLongitude = state.longitude

    if (state.isBrokenDown) {
      state.speed = 0
      state.temperature += 0.3 / 12
      return
    }

    if (state.isFaulty) {
      if (state.faultStartTime && now - state.faultStartTime >= state.faultDuration * 60 * 1000) {
        state.isFaulty = false
        state.faultStartTime = null
        console.log(`[MockGateway] ${config.vehicleId} recovered from fault`)
      } else {
        state.temperature += state.faultTemperatureRiseRate / 12
      }
    } else {
      if (Math.random() < config.faultProbability / 100) {
        state.isFaulty = true
        state.faultStartTime = now
        state.faultDuration = 3 + Math.random() * 5
        state.faultTemperatureRiseRate = 0.5 + Math.random() * 1.0
        console.log(`[MockGateway] ${config.vehicleId} fault started, rise rate: ${state.faultTemperatureRiseRate.toFixed(2)}°C/min`)
      } else {
        const targetTemp = (config.minTemp + config.maxTemp) / 2 + (Math.random() - 0.5) * 0.5
        state.temperature += (targetTemp - state.temperature) * 0.1
      }
    }

    if (Math.random() < BREAKDOWN_PROBABILITY) {
      state.isBrokenDown = true
      state.stationarySince = now
      state.breakdownReported = false
      console.log(`[MockGateway] ${config.vehicleId} BROKEN DOWN!`)
      return
    }

    state.angle += (Math.random() - 0.5) * 0.2
    const baseSpeed = 30 + Math.random() * 20
    state.speed = baseSpeed

    const moveDistance = (state.speed / 3600) * (5 / 1000)
    state.latitude += Math.cos(state.angle) * moveDistance
    state.longitude += Math.sin(state.angle) * moveDistance

    const latRange = [30.9, 31.5]
    const lngRange = [121.1, 121.7]
    if (state.latitude < latRange[0] || state.latitude > latRange[1]) {
      state.angle = Math.PI - state.angle
    }
    if (state.longitude < lngRange[0] || state.longitude > lngRange[1]) {
      state.angle = -state.angle
    }
    state.latitude = Math.max(latRange[0], Math.min(latRange[1], state.latitude))
    state.longitude = Math.max(lngRange[0], Math.min(lngRange[1], state.longitude))

    if (state.speed < 1) {
      if (!state.stationarySince) {
        state.stationarySince = now
      }
    } else {
      state.stationarySince = null
    }
  }

  private generateSensorData(config: VehicleConfig, state: VehicleState, timestamp: number): void {
    const distKm = calculateDistance(state.prevLatitude, state.prevLongitude, state.latitude, state.longitude)
    const calculatedSpeed = state.isBrokenDown ? 0 : (distKm * 720)

    const sensorData: SensorData = {
      vehicleId: config.vehicleId,
      timestamp,
      temperature: Math.round(state.temperature * 100) / 100,
      latitude: Math.round(state.latitude * 10000) / 10000,
      longitude: Math.round(state.longitude * 10000) / 10000,
      speed: Math.round(calculatedSpeed * 10) / 10,
    }

    slidingWindowAnalyzer.addData(config.vehicleId, sensorData)

    const analysis = slidingWindowAnalyzer.analyze(config.vehicleId)
    alertService.processSensorData(sensorData, analysis)

    if (state.isBrokenDown && !state.breakdownReported && analysis.slope > 0.1) {
      alertService.reportBreakdown(config.vehicleId, sensorData)
      state.breakdownReported = true
      console.log(`[MockGateway] ${config.vehicleId} breakdown alert reported`)
    }

    sseBroadcaster.broadcastSensorData(sensorData)
  }

  getVehicleConfigs(): VehicleConfig[] {
    return VEHICLE_CONFIGS
  }

  getVehicleState(vehicleId: string): VehicleState | undefined {
    return this.vehicleStates.get(vehicleId)
  }

  getRepairStations(): RepairStation[] {
    return REPAIR_STATIONS
  }

  getRoutePlan(vehicleId: string): RoutePlan | null {
    const state = this.vehicleStates.get(vehicleId)
    if (!state) return null

    const plan = findNearestRepairStation(state.latitude, state.longitude)
    if (!plan) return null

    return { ...plan, vehicleId }
  }
}

export const mockGateway = new MockGateway()
