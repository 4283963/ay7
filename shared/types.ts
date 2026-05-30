export type RiskLevel = 'normal' | 'warning' | 'critical'

export interface SensorData {
  vehicleId: string
  timestamp: number
  temperature: number
  latitude: number
  longitude: number
  speed: number
}

export interface AlertEvent {
  id: string
  vehicleId: string
  timestamp: number
  temperature: number
  trendSlope: number
  riskLevel: RiskLevel
  message: string
  latitude: number
  longitude: number
  alertType: 'temperature' | 'breakdown'
}

export interface VehicleStatus {
  vehicleId: string
  currentTemp: number
  trendSlope: number
  riskLevel: RiskLevel
  lastUpdate: number
  online: boolean
  latitude: number
  longitude: number
  speed: number
  isBrokenDown: boolean
  stationarySince: number | null
}

export interface HeatmapPoint {
  latitude: number
  longitude: number
  alertCount: number
}

export interface VehicleConfig {
  vehicleId: string
  minTemp: number
  maxTemp: number
  faultProbability: number
  baseLatitude: number
  baseLongitude: number
}

export interface WindowAnalysisResult {
  slope: number
  averageTemp: number
  riskLevel: RiskLevel
}

export interface RepairStation {
  id: string
  name: string
  latitude: number
  longitude: number
  phone: string
  capacity: number
}

export interface RoutePoint {
  latitude: number
  longitude: number
}

export interface RoutePlan {
  vehicleId: string
  vehicleLat: number
  vehicleLng: number
  nearestStation: RepairStation
  distanceKm: number
  estimatedTimeMin: number
  routePoints: RoutePoint[]
}
