import { useEffect, useMemo, useRef } from 'react'
import { Truck, ThermometerSnowflake, AlertTriangle, Signal, Wrench } from 'lucide-react'
import { StatCard } from '@/components/StatCard'
import { TemperatureChart } from '@/components/TemperatureChart'
import { HeatmapChart } from '@/components/HeatmapChart'
import { AlertList } from '@/components/AlertList'
import { VehicleStatusPanel } from '@/components/VehicleStatusPanel'
import { BreakdownModal } from '@/components/BreakdownModal'
import { useSSE } from '@/hooks/useSSE'
import { useColdchainStore } from '@/store/coldchainStore'

const MEMORY_CLEANUP_INTERVAL = 5 * 60 * 1000

export default function Home() {
  useSSE()

  const isMountedRef = useRef(true)
  const vehicleStatuses = useColdchainStore((state) => state.vehicleStatuses)
  const setVehicleStatuses = useColdchainStore((state) => state.setVehicleStatuses)
  const heatmapData = useColdchainStore((state) => state.heatmapData)
  const setHeatmapData = useColdchainStore((state) => state.setHeatmapData)
  const setRepairStations = useColdchainStore((state) => state.setRepairStations)
  const getStatistics = useColdchainStore((state) => state.getStatistics)
  const clearOldData = useColdchainStore((state) => state.clearOldData)

  const stats = useMemo(() => getStatistics(), [vehicleStatuses, getStatistics])

  useEffect(() => {
    isMountedRef.current = true

    const fetchVehicleStatuses = async () => {
      if (!isMountedRef.current) return
      try {
        const res = await fetch('/api/vehicles')
        const data = await res.json()
        if (isMountedRef.current) {
          setVehicleStatuses(data)
        }
      } catch (e) {
        if (isMountedRef.current) {
          console.error('Failed to fetch vehicle statuses:', e)
        }
      }
    }

    const fetchHeatmapData = async () => {
      if (!isMountedRef.current) return
      try {
        const res = await fetch('/api/heatmap')
        const data = await res.json()
        if (isMountedRef.current) {
          setHeatmapData(data)
        }
      } catch (e) {
        if (isMountedRef.current) {
          console.error('Failed to fetch heatmap data:', e)
        }
      }
    }

    const fetchRepairStations = async () => {
      if (!isMountedRef.current) return
      try {
        const res = await fetch('/api/repair-stations')
        const data = await res.json()
        if (isMountedRef.current) {
          setRepairStations(data)
        }
      } catch (e) {
        if (isMountedRef.current) {
          console.error('Failed to fetch repair stations:', e)
        }
      }
    }

    fetchVehicleStatuses()
    fetchHeatmapData()
    fetchRepairStations()

    const statusInterval = setInterval(fetchVehicleStatuses, 5000)
    const heatmapInterval = setInterval(fetchHeatmapData, 15000)
    const cleanupInterval = setInterval(() => {
      if (isMountedRef.current) {
        console.log('[Memory] Running periodic memory cleanup')
      }
    }, MEMORY_CLEANUP_INTERVAL)

    return () => {
      isMountedRef.current = false
      clearInterval(statusInterval)
      clearInterval(heatmapInterval)
      clearInterval(cleanupInterval)
      clearOldData()
    }
  }, [setVehicleStatuses, setHeatmapData, setRepairStations, clearOldData])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(0,212,255,0.05),transparent_50%)] pointer-events-none" />

      <BreakdownModal />

      <header className="relative border-b border-slate-800/50 bg-slate-900/30 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-cyan-500/20 p-2">
                <ThermometerSnowflake className="h-6 w-6 text-cyan-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-100">冷链物流温度断链预警系统</h1>
                <p className="text-xs text-slate-400">Cold Chain Temperature Monitoring Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 rounded-full bg-slate-800/50 px-3 py-1">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs text-slate-400">系统运行中</span>
              </div>
              <div className="text-xs text-slate-500">
                最后更新: {new Date().toLocaleTimeString('zh-CN')}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-6 py-6">
        <div className="grid grid-cols-5 gap-4 mb-6">
          <StatCard
            title="监控车辆"
            value={stats.totalVehicles}
            suffix="辆"
            color="blue"
            icon={<Truck className="h-5 w-5" />}
          />
          <StatCard
            title="在线率"
            value={stats.totalVehicles > 0 ? Math.round((stats.onlineCount / stats.totalVehicles) * 100) : 0}
            suffix="%"
            color="green"
            trend={stats.onlineCount >= stats.totalVehicles * 0.8 ? 'stable' : 'down'}
            icon={<Signal className="h-5 w-5" />}
          />
          <StatCard
            title="异常预警"
            value={stats.criticalCount}
            suffix="辆"
            color="red"
            trend={stats.criticalCount > 0 ? 'up' : 'stable'}
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <StatCard
            title="车辆抛锚"
            value={stats.brokenDownCount}
            suffix="辆"
            color="amber"
            trend={stats.brokenDownCount > 0 ? 'up' : 'stable'}
            icon={<Wrench className="h-5 w-5" />}
          />
          <StatCard
            title="平均温度"
            value={stats.avgTemperature.toFixed(1)}
            suffix="°C"
            color="amber"
            icon={<ThermometerSnowflake className="h-5 w-5" />}
          />
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-8 space-y-4">
            <div className="h-80">
              <TemperatureChart />
            </div>
            <div className="h-96">
              <HeatmapChart />
            </div>
          </div>

          <div className="col-span-4 space-y-4">
            <div className="h-72">
              <VehicleStatusPanel />
            </div>
            <div className="h-[calc(100%-18rem)] min-h-80">
              <AlertList />
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-700/50 bg-slate-900/30 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-slate-300">预警规则说明</h3>
          </div>
          <div className="grid grid-cols-4 gap-4 text-xs">
            <div className="rounded-lg bg-slate-800/30 p-3">
              <div className="flex items-center gap-2 mb-1">
                <div className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-slate-300 font-medium">正常</span>
              </div>
              <p className="text-slate-500">温度斜率 {'<'} 0.3°C/min</p>
              <p className="text-slate-600 mt-1">制冷系统运行正常</p>
            </div>
            <div className="rounded-lg bg-slate-800/30 p-3">
              <div className="flex items-center gap-2 mb-1">
                <div className="h-2 w-2 rounded-full bg-amber-500" />
                <span className="text-slate-300 font-medium">注意</span>
              </div>
              <p className="text-slate-500">温度斜率 0.3~0.6°C/min</p>
              <p className="text-slate-600 mt-1">温度异常上升，请关注</p>
            </div>
            <div className="rounded-lg bg-slate-800/30 p-3">
              <div className="flex items-center gap-2 mb-1">
                <div className="h-2 w-2 rounded-full bg-red-500" />
                <span className="text-slate-300 font-medium">严重</span>
              </div>
              <p className="text-slate-500">温度斜率 ≥ 0.6°C/min</p>
              <p className="text-slate-600 mt-1">制冷机故障，请立即处理</p>
            </div>
            <div className="rounded-lg bg-slate-800/30 p-3">
              <div className="flex items-center gap-2 mb-1">
                <div className="h-2 w-2 rounded-full bg-orange-500" />
                <span className="text-slate-300 font-medium">抛锚</span>
              </div>
              <p className="text-slate-500">速度=0 且温度上升</p>
              <p className="text-slate-600 mt-1">车辆疑似抛锚，自动规划救援</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
