import { useEffect, useState } from 'react'
import { AlertTriangle, X, Phone, MapPin, Clock, Navigation, Wrench } from 'lucide-react'
import { useColdchainStore } from '../store/coldchainStore'
import type { RoutePlan } from '../../shared/types'
import { cn } from '@/lib/utils'

export function BreakdownModal() {
  const showBreakdownModal = useColdchainStore((state) => state.showBreakdownModal)
  const breakdownVehicleId = useColdchainStore((state) => state.breakdownVehicleId)
  const setShowBreakdownModal = useColdchainStore((state) => state.setShowBreakdownModal)
  const vehicleStatuses = useColdchainStore((state) => state.vehicleStatuses)
  const [routePlan, setRoutePlan] = useState<RoutePlan | null>(null)
  const [loading, setLoading] = useState(false)

  const vehicle = vehicleStatuses.find((v) => v.vehicleId === breakdownVehicleId)

  useEffect(() => {
    if (showBreakdownModal && breakdownVehicleId) {
      setLoading(true)
      fetch(`/api/vehicles/${breakdownVehicleId}/route-plan`)
        .then((res) => res.json())
        .then((data) => {
          setRoutePlan(data)
          setLoading(false)
        })
        .catch(() => setLoading(false))
    } else {
      setRoutePlan(null)
    }
  }, [showBreakdownModal, breakdownVehicleId])

  if (!showBreakdownModal || !breakdownVehicleId) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowBreakdownModal(false)} />

      <div className="relative z-10 w-full max-w-lg animate-in zoom-in-95 duration-200">
        <div className="overflow-hidden rounded-2xl border-2 border-red-500/50 bg-gradient-to-br from-red-950/90 to-slate-950/90 shadow-2xl shadow-red-500/20">
          <div className="relative overflow-hidden bg-gradient-to-r from-red-600/20 to-orange-600/20 p-6">
            <div className="absolute -top-10 -right-10 h-32 w-32 animate-pulse rounded-full bg-red-500/20 blur-3xl" />
            <div className="absolute -bottom-10 -left-10 h-32 w-32 animate-pulse rounded-full bg-orange-500/20 blur-3xl" />

            <div className="relative flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="rounded-full bg-red-500/20 p-3">
                    <div className="relative">
                      <svg className="h-10 w-10 text-red-400" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 7c0-1.1-.9-2-2-2H7c-1.1 0-2 .9-2 2v9H3v2h1c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h1v-2h-2V7zm-2 0v3H7V7h10zM7 19c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm10 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z" />
                      </svg>
                      <div className="absolute -top-3 -right-1 animate-bounce">
                        <svg className="h-6 w-6 text-gray-400" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M2 22h20L12 2 2 22zm10.5-7h-1v-2h1v2zm0-4h-1V9h1v2z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                  <div className="absolute -top-1 -right-1 animate-ping rounded-full bg-red-500 p-1" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-red-400">车辆抛锚预警！</h2>
                  <p className="text-red-300/80">{breakdownVehicleId} 疑似抛锚，请立即处理</p>
                </div>
              </div>
              <button
                onClick={() => setShowBreakdownModal(false)}
                className="rounded-full bg-white/10 p-2 text-white/60 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="space-y-4 p-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-white/5 p-3">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <MapPin className="h-4 w-4" />
                  当前位置
                </div>
                <p className="mt-1 font-mono text-sm text-slate-200">
                  {vehicle?.latitude.toFixed(4)}, {vehicle?.longitude.toFixed(4)}
                </p>
              </div>
              <div className="rounded-lg bg-white/5 p-3">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Clock className="h-4 w-4" />
                  停留时间
                </div>
                <p className="mt-1 text-sm text-slate-200">超过 30 分钟</p>
              </div>
              <div className="rounded-lg bg-white/5 p-3">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Navigation className="h-4 w-4" />
                  当前速度
                </div>
                <p className="mt-1 text-sm text-slate-200">{vehicle?.speed.toFixed(1)} km/h</p>
              </div>
              <div className="rounded-lg bg-red-500/10 p-3">
                <div className="flex items-center gap-2 text-sm text-red-400">
                  <AlertTriangle className="h-4 w-4" />
                  当前温度
                </div>
                <p className="mt-1 font-mono text-lg font-bold text-red-400">
                  {vehicle?.currentTemp.toFixed(1)}°C
                </p>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
              </div>
            ) : routePlan ? (
              <div className="mt-4 rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Wrench className="h-5 w-5 text-cyan-400" />
                  <span className="font-semibold text-cyan-300">最近维修站路线规划</span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">维修站</span>
                    <span className="font-medium text-slate-200">{routePlan.nearestStation.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">距离</span>
                    <span className="font-mono text-cyan-400">{routePlan.distanceKm} km</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">预计到达时间</span>
                    <span className="font-mono text-cyan-400">{routePlan.estimatedTimeMin} 分钟</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">联系电话</span>
                    <span className="flex items-center gap-1 font-mono text-amber-400">
                      <Phone className="h-3 w-3" />
                      {routePlan.nearestStation.phone}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex gap-3">
                  <button
                    onClick={() => setShowBreakdownModal(false)}
                    className="flex-1 rounded-lg bg-cyan-500/20 py-2 text-center text-sm font-medium text-cyan-300 transition-colors hover:bg-cyan-500/30"
                  >
                    稍后处理
                  </button>
                  <button className="flex-1 rounded-lg bg-red-500/80 py-2 text-center text-sm font-medium text-white transition-colors hover:bg-red-500">
                    立即派单救援
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
