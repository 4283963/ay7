import type { SensorData, WindowAnalysisResult, RiskLevel } from '../../shared/types.js'

const WINDOW_SIZE = 120
const WARNING_THRESHOLD = 0.3
const CRITICAL_THRESHOLD = 0.6

export class SlidingWindowAnalyzer {
  private windows: Map<string, SensorData[]> = new Map()

  addData(vehicleId: string, data: SensorData): void {
    if (!this.windows.has(vehicleId)) {
      this.windows.set(vehicleId, [])
    }

    const window = this.windows.get(vehicleId)!
    window.push(data)

    if (window.length > WINDOW_SIZE) {
      window.shift()
    }
  }

  analyze(vehicleId: string): WindowAnalysisResult {
    const window = this.windows.get(vehicleId) || []

    if (window.length < 5) {
      return {
        slope: 0,
        averageTemp: window.length > 0 ? window[window.length - 1].temperature : 0,
        riskLevel: 'normal',
      }
    }

    const slope = this.calculateSlope(window)
    const averageTemp = this.calculateAverage(window)
    const riskLevel = this.determineRiskLevel(slope)

    return { slope, averageTemp, riskLevel }
  }

  private calculateSlope(window: SensorData[]): number {
    const n = window.length
    let sumX = 0
    let sumY = 0
    let sumXY = 0
    let sumXX = 0

    for (let i = 0; i < n; i++) {
      sumX += i
      sumY += window[i].temperature
      sumXY += i * window[i].temperature
      sumXX += i * i
    }

    const denominator = n * sumXX - sumX * sumX
    if (denominator === 0) return 0

    const slopePerSample = (n * sumXY - sumX * sumY) / denominator
    const slopePerMinute = slopePerSample * 12

    return slopePerMinute
  }

  private calculateAverage(window: SensorData[]): number {
    if (window.length === 0) return 0
    const sum = window.reduce((acc, d) => acc + d.temperature, 0)
    return sum / window.length
  }

  private determineRiskLevel(slope: number): RiskLevel {
    if (slope >= CRITICAL_THRESHOLD) {
      return 'critical'
    }
    if (slope >= WARNING_THRESHOLD) {
      return 'warning'
    }
    return 'normal'
  }

  getWindow(vehicleId: string): SensorData[] {
    return this.windows.get(vehicleId) || []
  }

  getAllVehicleIds(): string[] {
    return Array.from(this.windows.keys())
  }
}

export const slidingWindowAnalyzer = new SlidingWindowAnalyzer()
