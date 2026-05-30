import ReactECharts from 'echarts-for-react'
import { useMemo, useRef, useEffect } from 'react'
import { useColdchainStore } from '../store/coldchainStore'

const MAX_HEATMAP_POINTS = 50

export function HeatmapChart() {
  const chartRef = useRef<any>(null)
  const heatmapData = useColdchainStore((state) => state.heatmapData)
  const vehicleStatuses = useColdchainStore((state) => state.vehicleStatuses)
  const repairStations = useColdchainStore((state) => state.repairStations)

  const option = useMemo(() => {
    const limitedHeatmapData = heatmapData.slice(0, MAX_HEATMAP_POINTS)
    const heatmapPoints = limitedHeatmapData.map((point) => [
      point.longitude,
      point.latitude,
      point.alertCount,
    ])

    const brokenDownVehicles = vehicleStatuses.filter((v) => v.isBrokenDown)
    const normalVehicles = vehicleStatuses.filter((v) => !v.isBrokenDown).slice(0, 15)

    const maxAlertCount = Math.max(...limitedHeatmapData.map((p) => p.alertCount), 1)

    return {
      backgroundColor: 'transparent',
      title: {
        text: '断链风险热力图',
        left: 'left',
        textStyle: { color: '#E2E8F0', fontSize: 16, fontWeight: 'normal' },
      },
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
        formatter: (params: any) => {
          if (params.seriesName === '抛锚车辆') {
            return `<div style="color:#FF4757;font-weight:bold">⚠️ ${params.name} - 车辆抛锚！</div>温度: ${params.data.value[2]}°C<br/>位置: ${params.data.value[0]}, ${params.data.value[1]}`
          }
          if (params.seriesName === '车辆位置') {
            const riskText =
              params.data.riskLevel === 'critical'
                ? '<span style="color:#FF4757">严重</span>'
                : params.data.riskLevel === 'warning'
                ? '<span style="color:#FFB830">注意</span>'
                : '<span style="color:#00E5A0">正常</span>'
            return `<strong>${params.name}</strong><br/>温度: ${params.data.value[2]}°C<br/>状态: ${riskText}`
          }
          if (params.seriesName === '维修站') {
            return `<strong>🔧 ${params.name}</strong><br/>电话: ${params.data.phone}<br/>容量: ${params.data.capacity} 辆`
          }
          if (params.seriesName === '风险区域') {
            return `<strong>风险区域</strong><br/>预警次数: ${params.data[2]}<br/>经度: ${params.data[0]}<br/>纬度: ${params.data[1]}`
          }
          return ''
        },
      },
      visualMap: {
        min: 0,
        max: maxAlertCount,
        left: 'right',
        top: 'center',
        text: ['高', '低'],
        textStyle: { color: '#94A3B8' },
        calculable: false,
        inRange: { color: ['#0A1628', '#1E40AF', '#7C3AED', '#DC2626'] },
        show: true,
      },
      grid: { left: '5%', right: '15%', top: '15%', bottom: '5%' },
      xAxis: {
        type: 'value',
        min: 121.05,
        max: 121.75,
        name: '经度',
        nameTextStyle: { color: '#64748B', fontSize: 10 },
        axisLabel: { color: '#64748B', fontSize: 9 },
        axisLine: { lineStyle: { color: '#334155' } },
        splitLine: { lineStyle: { color: '#1E293B', type: 'dashed' } },
      },
      yAxis: {
        type: 'value',
        min: 30.85,
        max: 31.55,
        name: '纬度',
        nameTextStyle: { color: '#64748B', fontSize: 10 },
        axisLabel: { color: '#64748B', fontSize: 9 },
        axisLine: { lineStyle: { color: '#334155' } },
        splitLine: { lineStyle: { color: '#1E293B', type: 'dashed' } },
      },
      series: [
        {
          name: '风险区域',
          type: 'effectScatter',
          data: heatmapPoints,
          symbolSize: (val: number[]) => Math.min(Math.max(val[2] * 6, 10), 40),
          rippleEffect: { brushType: 'stroke', scale: 2.5 },
          itemStyle: { shadowBlur: 6, shadowColor: 'rgba(255, 71, 87, 0.4)' },
          animation: false,
          z: 1,
        },
        {
          name: '维修站',
          type: 'scatter',
          data: repairStations.map((s) => ({
            name: s.name,
            value: [s.longitude, s.latitude, 0],
            phone: s.phone,
            capacity: s.capacity,
          })),
          symbol: 'path://M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 14H6c-.55 0-1-.45-1-1V6c0-.55.45-1 1-1h12c.55 0 1 .45 1 1v10c0 .55-.45 1-1 1zm-4.5-6h-3v3h-1v-3h-3v-1h3v-3h1v3h3v1z',
          symbolSize: 20,
          itemStyle: { color: '#00E5A0' },
          z: 3,
          animation: false,
        },
        {
          name: '车辆位置',
          type: 'scatter',
          data: normalVehicles.map((v) => ({
            name: v.vehicleId,
            value: [v.longitude, v.latitude, v.currentTemp],
            riskLevel: v.riskLevel,
          })),
          symbolSize: 10,
          itemStyle: {
            color: (params: any) => {
              switch (params.data.riskLevel) {
                case 'critical': return '#FF4757'
                case 'warning': return '#FFB830'
                default: return '#00E5A0'
              }
            },
            shadowBlur: 5,
            shadowColor: (params: any) => {
              switch (params.data.riskLevel) {
                case 'critical': return '#FF4757'
                case 'warning': return '#FFB830'
                default: return '#00E5A0'
              }
            },
          },
          z: 5,
          animation: false,
        },
        {
          name: '抛锚车辆',
          type: 'scatter',
          data: brokenDownVehicles.map((v) => ({
            name: v.vehicleId,
            value: [v.longitude, v.latitude, v.currentTemp],
          })),
          symbol: 'path://M2 22h20L12 2 2 22zm10.5-7h-1v-2h1v2zm0-4h-1V9h1v2z',
          symbolSize: 30,
          symbolRotate: 180,
          itemStyle: { color: '#FF4757' },
          rippleEffect: { brushType: 'stroke', scale: 3, period: 2 },
          animation: true,
          z: 10,
        },
      ],
    }
  }, [heatmapData, vehicleStatuses, repairStations])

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
