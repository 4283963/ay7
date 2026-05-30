import ReactECharts from 'echarts-for-react'
import { useMemo, useRef, useEffect } from 'react'
import { useColdchainStore } from '../store/coldchainStore'

const VEHICLE_COLORS: Record<string, string> = {
  'VH-001': '#00D4FF',
  'VH-002': '#00E5A0',
  'VH-003': '#FFB830',
  'VH-004': '#A78BFA',
  'VH-005': '#F472B6',
  'VH-006': '#34D399',
  'VH-007': '#60A5FA',
  'VH-008': '#F87171',
  'VH-009': '#34D399',
  'VH-010': '#FBBF24',
  'VH-011': '#A78BFA',
  'VH-012': '#FB7185',
}

const formatTime = (timestamp: number) => {
  const d = new Date(timestamp)
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`
}

export function TemperatureChart() {
  const chartRef = useRef<any>(null)
  const sensorData = useColdchainStore((state) => state.sensorData)
  const selectedVehicle = useColdchainStore((state) => state.selectedVehicle)
  const alerts = useColdchainStore((state) => state.alerts)

  const option = useMemo(() => {
    const allVehicleIds = Object.keys(sensorData)
    const vehicleIds = selectedVehicle
      ? [selectedVehicle]
      : allVehicleIds.slice(0, 6)

    if (vehicleIds.length === 0) {
      return {
        backgroundColor: 'transparent',
        title: {
          text: '温度实时监控',
          left: 'left',
          textStyle: { color: '#E2E8F0', fontSize: 16, fontWeight: 'normal' },
        },
        xAxis: { type: 'category', data: [] },
        yAxis: { type: 'value' },
        series: [],
      }
    }

    const timeLabels: string[] = []
    const firstVehicleData = sensorData[vehicleIds[0]] || []
    for (let i = 0; i < firstVehicleData.length; i++) {
      timeLabels.push(formatTime(firstVehicleData[i].timestamp))
    }

    const series = vehicleIds.map((vehicleId) => {
      const data = sensorData[vehicleId] || []
      const color = VEHICLE_COLORS[vehicleId] || '#00D4FF'

      return {
        name: vehicleId,
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        showSymbol: false,
        lineStyle: { width: 1.5, color },
        itemStyle: { color },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: `${color}25` },
              { offset: 1, color: `${color}00` },
            ],
          },
        },
        data: data.map((d) => d.temperature),
        animation: false,
      }
    })

    const alertSeries: any[] = []
    const filteredAlerts = alerts
      .filter((a) => (selectedVehicle ? a.vehicleId === selectedVehicle : vehicleIds.includes(a.vehicleId)))
      .slice(0, 8)

    if (filteredAlerts.length > 0) {
      const criticalData: (string | number)[][] = []
      const warningData: (string | number)[][] = []

      filteredAlerts.forEach((alert) => {
        const timeStr = formatTime(alert.timestamp)
        const idx = timeLabels.indexOf(timeStr)
        if (idx >= 0) {
          if (alert.riskLevel === 'critical') {
            criticalData.push([idx, alert.temperature])
          } else {
            warningData.push([idx, alert.temperature])
          }
        }
      })

      if (criticalData.length > 0) {
        alertSeries.push({
          name: '严重预警',
          type: 'scatter',
          data: criticalData,
          symbol: 'diamond',
          symbolSize: 10,
          itemStyle: { color: '#FF4757' },
          z: 101,
          animation: false,
        })
      }

      if (warningData.length > 0) {
        alertSeries.push({
          name: '注意预警',
          type: 'scatter',
          data: warningData,
          symbol: 'diamond',
          symbolSize: 8,
          itemStyle: { color: '#FFB830' },
          z: 100,
          animation: false,
        })
      }
    }

    return {
      backgroundColor: 'transparent',
      title: {
        text: '温度实时监控',
        left: 'left',
        textStyle: { color: '#E2E8F0', fontSize: 16, fontWeight: 'normal' },
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
      },
      legend: {
        data: [...vehicleIds, '严重预警', '注意预警'],
        top: 0,
        right: 0,
        textStyle: { color: '#94A3B8', fontSize: 11 },
      },
      grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: timeLabels,
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#64748B', fontSize: 9, interval: 'auto' },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        name: '温度 (°C)',
        nameTextStyle: { color: '#64748B' },
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#64748B' },
        splitLine: { lineStyle: { color: '#1E293B', type: 'dashed' } },
      },
      series: [...series, ...alertSeries],
      animation: false,
    }
  }, [sensorData, selectedVehicle, alerts])

  useEffect(() => {
    return () => {
      if (chartRef.current) {
        const instance = chartRef.current.getEchartsInstance()
        if (instance) {
          instance.dispose()
        }
      }
    }
  }, [])

  return (
    <div className="h-full w-full rounded-xl border border-slate-700/50 bg-slate-900/50 p-4 backdrop-blur-sm">
      <ReactECharts
        ref={chartRef}
        option={option}
        notMerge={false}
        lazyUpdate={true}
        style={{ height: '100%', width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
    </div>
  )
}
