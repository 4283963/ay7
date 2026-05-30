import { Thermometer, TrendingUp, TrendingDown, Minus, Navigation, Gauge, AlertTriangle } from 'lucide-react'
import { useColdchainStore } from '../store/coldchainStore'
import { cn } from '@/lib/utils'
import type { RiskLevel } from '../../shared/types'

export function VehicleStatusPanel() {
  const vehicleStatuses = useColdchainStore((state) => state.vehicleStatuses)
  const selectedVehicle = useColdchainStore((state) => state.selectedVehicle)
  const setSelectedVehicle = useColdchainStore((state) => state.setSelectedVehicle)

  const getRiskColor = (riskLevel: RiskLevel, isBrokenDown: boolean) => {
    if (isBrokenDown) return 'bg-orange-500'
    switch (riskLevel) {
      case 'critical':
        return 'bg-red-500'
      case 'warning':
        return 'bg-amber-500'
      default:
        return 'bg-emerald-500'
    }
  }

  const getTrendIcon = (slope: number) => {
    if (slope > 0.2) {
      return <TrendingUp className="h-3 w-3 text-red-400" />
    }
    if (slope < -0.2) {
      return <TrendingDown className="h-3 w-3 text-emerald-400" />
    }
    return <Minus className="h-3 w-3 text-slate-400" />
  }

  return (
    <div className="h-full w-full rounded-xl border border-slate-700/50 bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-medium text-slate-200 flex items-center gap-2">
          <Navigation className="h-4 w-4 text-cyan-400" />
          车辆状态
        </h3>
        {selectedVehicle && (
          <button
            onClick={() => setSelectedVehicle(null)}
            className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            查看全部
          </button>
        )}
      </div>

      <div className="space-y-2 h-[calc(100%-3rem)] overflow-y-auto pr-1">
        {vehicleStatuses.length === 0 ? (
          <div className="flex h-full items-center justify-center text-slate-500 text-sm">
            等待车辆数据...
          </div>
        ) : (
          vehicleStatuses.map((vehicle) => (
            <div
              key={vehicle.vehicleId}
              onClick={() =>
                setSelectedVehicle(
                  selectedVehicle === vehicle.vehicleId ? null : vehicle.vehicleId,
                )
              }
              className={cn(
                'cursor-pointer rounded-lg border p-3 transition-all duration-200',
                vehicle.isBrokenDown
                  ? 'border-orange-500/50 bg-orange-500/10'
                  : selectedVehicle === vehicle.vehicleId
                  ? 'border-cyan-500/50 bg-cyan-500/10'
                  : 'border-slate-700/50 bg-slate-800/30 hover:border-slate-600',
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      'h-2 w-2 rounded-full animate-pulse',
                      getRiskColor(vehicle.riskLevel, vehicle.isBrokenDown),
                    )}
                  />
                  <span className="font-mono text-sm font-medium text-slate-200">
                    {vehicle.vehicleId}
                  </span>
                  {vehicle.isBrokenDown && (
                    <span className="flex items-center gap-1 rounded bg-orange-500/20 px-1.5 py-0.5 text-xs font-medium text-orange-400">
                      <AlertTriangle className="h-3 w-3" />
                      抛锚
                    </span>
                  )}
                </div>
                {getTrendIcon(vehicle.trendSlope)}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1 text-slate-400">
                  <Thermometer className="h-3 w-3" />
                  温度:
                  <span
                    className={cn(
                      'font-mono',
                      vehicle.riskLevel === 'critical'
                        ? 'text-red-400'
                        : vehicle.riskLevel === 'warning'
                        ? 'text-amber-400'
                        : 'text-slate-200',
                    )}
                  >
                    {vehicle.currentTemp.toFixed(1)}°C
                  </span>
                </div>
                <div className="flex items-center gap-1 text-slate-400">
                  <Gauge className="h-3 w-3" />
                  速度:
                  <span
                    className={cn(
                      'font-mono',
                      vehicle.isBrokenDown ? 'text-orange-400' : 'text-slate-200',
                    )}
                  >
                    {vehicle.speed.toFixed(0)} km/h
                  </span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>
                  {vehicle.latitude.toFixed(2)}, {vehicle.longitude.toFixed(2)}
                </span>
                <span className={vehicle.online ? 'text-emerald-500' : 'text-slate-600'}>
                  {vehicle.online ? '在线' : '离线'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
