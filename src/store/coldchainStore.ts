import { create } from 'zustand'
import type { SensorData, AlertEvent, VehicleStatus, HeatmapPoint, RepairStation, RoutePlan } from '../../shared/types'

const MAX_VEHICLES = 20
const MAX_DATA_POINTS_PER_VEHICLE = 30
const MAX_ALERTS = 30

interface ColdchainState {
  sensorData: Record<string, SensorData[]>
  alerts: AlertEvent[]
  vehicleStatuses: VehicleStatus[]
  heatmapData: HeatmapPoint[]
  repairStations: RepairStation[]
  selectedVehicle: string | null
  dataVersion: number
  showBreakdownModal: boolean
  breakdownVehicleId: string | null
  routePlan: RoutePlan | null
  addSensorData: (data: SensorData) => void
  addAlert: (alert: AlertEvent) => void
  setVehicleStatuses: (statuses: VehicleStatus[]) => void
  setHeatmapData: (data: HeatmapPoint[]) => void
  setRepairStations: (stations: RepairStation[]) => void
  setSelectedVehicle: (id: string | null) => void
  setShowBreakdownModal: (show: boolean, vehicleId?: string) => void
  setRoutePlan: (plan: RoutePlan | null) => void
  clearOldData: () => void
  getStatistics: () => {
    totalVehicles: number
    onlineCount: number
    criticalCount: number
    avgTemperature: number
    brokenDownCount: number
  }
}

export const useColdchainStore = create<ColdchainState>((set, get) => ({
  sensorData: {},
  alerts: [],
  vehicleStatuses: [],
  heatmapData: [],
  repairStations: [],
  selectedVehicle: null,
  dataVersion: 0,
  showBreakdownModal: false,
  breakdownVehicleId: null,
  routePlan: null,

  addSensorData: (data: SensorData) => {
    const state = get()
    const sensorData = state.sensorData

    const vehicleData = sensorData[data.vehicleId] || []

    if (!sensorData[data.vehicleId] && Object.keys(sensorData).length >= MAX_VEHICLES) {
      return
    }

    vehicleData.push(data)

    if (vehicleData.length > MAX_DATA_POINTS_PER_VEHICLE) {
      vehicleData.shift()
    }

    set({
      sensorData: {
        ...sensorData,
        [data.vehicleId]: vehicleData,
      },
      dataVersion: state.dataVersion + 1,
    })
  },

  addAlert: (alert: AlertEvent) => {
    const state = get()
    const newAlerts = [alert, ...state.alerts]
    if (newAlerts.length > MAX_ALERTS) {
      newAlerts.length = MAX_ALERTS
    }

    if (alert.alertType === 'breakdown') {
      set({
        alerts: newAlerts,
        showBreakdownModal: true,
        breakdownVehicleId: alert.vehicleId,
      })
    } else {
      set({ alerts: newAlerts })
    }
  },

  setVehicleStatuses: (statuses: VehicleStatus[]) => {
    set({ vehicleStatuses: statuses })
  },

  setHeatmapData: (data: HeatmapPoint[]) => {
    set({ heatmapData: data })
  },

  setRepairStations: (stations: RepairStation[]) => {
    set({ repairStations: stations })
  },

  setSelectedVehicle: (id: string | null) => {
    set({ selectedVehicle: id })
  },

  setShowBreakdownModal: (show: boolean, vehicleId?: string) => {
    set({
      showBreakdownModal: show,
      breakdownVehicleId: vehicleId ?? null,
    })
  },

  setRoutePlan: (plan: RoutePlan | null) => {
    set({ routePlan: plan })
  },

  clearOldData: () => {
    set({ sensorData: {}, alerts: [], dataVersion: 0 })
  },

  getStatistics: () => {
    const { vehicleStatuses } = get()
    const totalVehicles = vehicleStatuses.length
    const onlineCount = vehicleStatuses.filter((v) => v.online).length
    const criticalCount = vehicleStatuses.filter((v) => v.riskLevel === 'critical' || v.riskLevel === 'warning').length
    const brokenDownCount = vehicleStatuses.filter((v) => v.isBrokenDown).length
    const avgTemperature =
      vehicleStatuses.length > 0
        ? vehicleStatuses.reduce((sum, v) => sum + v.currentTemp, 0) / vehicleStatuses.length
        : 0

    return { totalVehicles, onlineCount, criticalCount, avgTemperature, brokenDownCount }
  },
}))
