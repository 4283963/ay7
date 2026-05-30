import type { SensorData, AlertEvent, WindowAnalysisResult, HeatmapPoint } from '../../shared/types.js'
import { sseBroadcaster } from './sseBroadcaster.js'
import { slidingWindowAnalyzer } from './slidingWindow.js'

class AlertService {
  private alerts: AlertEvent[] = []
  private vehicleLastAlertLevel: Map<string, string> = new Map()
  private heatmapGrid: Map<string, number> = new Map()
  private maxAlertId = 0

  processSensorData(data: SensorData, analysis: WindowAnalysisResult): void {
    const lastLevel = this.vehicleLastAlertLevel.get(data.vehicleId) || 'normal'

    if (analysis.riskLevel !== 'normal') {
      const shouldCreateAlert = analysis.riskLevel !== lastLevel || analysis.riskLevel === 'critical'

      if (shouldCreateAlert) {
        this.createAlert(data, analysis, 'temperature')
      }
    }

    this.vehicleLastAlertLevel.set(data.vehicleId, analysis.riskLevel)
  }

  reportBreakdown(vehicleId: string, data: SensorData): void {
    this.maxAlertId++
    const alert: AlertEvent = {
      id: `alert-${this.maxAlertId}`,
      vehicleId: vehicleId,
      timestamp: data.timestamp,
      temperature: data.temperature,
      trendSlope: 0.5,
      riskLevel: 'critical',
      message: '车辆抛锚！速度为0且温度持续上升，请立即安排救援！',
      latitude: data.latitude,
      longitude: data.longitude,
      alertType: 'breakdown',
    }

    this.alerts.unshift(alert)
    if (this.alerts.length > 100) {
      this.alerts.pop()
    }

    const gridKey = `${data.latitude.toFixed(2)},${data.longitude.toFixed(2)}`
    const currentCount = this.heatmapGrid.get(gridKey) || 0
    this.heatmapGrid.set(gridKey, currentCount + 5)

    sseBroadcaster.broadcastAlert(alert)
    console.log(`[AlertService] BREAKDOWN ALERT: ${alert.vehicleId} - ${alert.message}`)
  }

  private createAlert(data: SensorData, analysis: WindowAnalysisResult, alertType: 'temperature' | 'breakdown' = 'temperature'): void {
    this.maxAlertId++
    const alert: AlertEvent = {
      id: `alert-${this.maxAlertId}`,
      vehicleId: data.vehicleId,
      timestamp: data.timestamp,
      temperature: data.temperature,
      trendSlope: analysis.slope,
      riskLevel: analysis.riskLevel,
      message: this.generateMessage(analysis.riskLevel, analysis.slope),
      latitude: data.latitude,
      longitude: data.longitude,
      alertType,
    }

    this.alerts.unshift(alert)
    if (this.alerts.length > 100) {
      this.alerts.pop()
    }

    const gridKey = `${data.latitude.toFixed(2)},${data.longitude.toFixed(2)}`
    const currentCount = this.heatmapGrid.get(gridKey) || 0
    this.heatmapGrid.set(gridKey, currentCount + 1)

    sseBroadcaster.broadcastAlert(alert)
    console.log(`[AlertService] ${alert.vehicleId} ${alert.riskLevel}: ${alert.message}`)
  }

  private generateMessage(riskLevel: string, slope: number): string {
    const slopeText = slope.toFixed(2)
    if (riskLevel === 'critical') {
      return `温度急剧上升 (${slopeText}°C/min)，制冷机严重故障，请立即处理！`
    }
    return `温度持续上升 (${slopeText}°C/min)，疑似制冷机异常，请关注`
  }

  getAlerts(limit: number = 50): AlertEvent[] {
    return this.alerts.slice(0, limit)
  }

  getVehicleAlerts(vehicleId: string, limit: number = 20): AlertEvent[] {
    return this.alerts.filter((a) => a.vehicleId === vehicleId).slice(0, limit)
  }

  getHeatmapData(): HeatmapPoint[] {
    const result: HeatmapPoint[] = []
    this.heatmapGrid.forEach((count, key) => {
      const [lat, lng] = key.split(',').map(Number)
      result.push({
        latitude: lat,
        longitude: lng,
        alertCount: count,
      })
    })
    return result
  }
}

export const alertService = new AlertService()
