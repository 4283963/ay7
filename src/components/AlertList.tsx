import { AlertTriangle, Clock, Wrench } from 'lucide-react'
import { useColdchainStore } from '../store/coldchainStore'
import { cn } from '@/lib/utils'

export function AlertList() {
  const alerts = useColdchainStore((state) => state.alerts)

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  const getAlertStyle = (alert: any) => {
    if (alert.alertType === 'breakdown') {
      return {
        border: 'border-orange-500/30 bg-orange-500/10',
        bar: 'bg-orange-500',
        badge: 'bg-orange-500/20 text-orange-400',
        label: '抛锚',
        icon: <Wrench className="h-4 w-4 text-orange-400" />,
      }
    }
    if (alert.riskLevel === 'critical') {
      return {
        border: 'border-red-500/30 bg-red-500/10',
        bar: 'bg-red-500',
        badge: 'bg-red-500/20 text-red-400',
        label: '严重',
        icon: <AlertTriangle className="h-4 w-4 text-red-400" />,
      }
    }
    return {
      border: 'border-amber-500/30 bg-amber-500/10',
      bar: 'bg-amber-500',
      badge: 'bg-amber-500/20 text-amber-400',
      label: '注意',
      icon: <AlertTriangle className="h-4 w-4 text-amber-400" />,
    }
  }

  return (
    <div className="h-full w-full rounded-xl border border-slate-700/50 bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-medium text-slate-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-400" />
          实时预警
        </h3>
        <span className="text-xs text-slate-500">
          共 {alerts.length} 条记录
        </span>
      </div>

      <div className="space-y-2 h-[calc(100%-3rem)] overflow-y-auto pr-1">
        {alerts.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-slate-500">
            <AlertTriangle className="mb-2 h-8 w-8 opacity-50" />
            <p className="text-sm">暂无预警信息</p>
          </div>
        ) : (
          alerts.map((alert) => {
            const style = getAlertStyle(alert)
            return (
              <div
                key={alert.id}
                className={cn(
                  'relative overflow-hidden rounded-lg border p-3 transition-all duration-300',
                  style.border,
                )}
              >
                <div
                  className={cn(
                    'absolute left-0 top-0 h-full w-1',
                    style.bar,
                  )}
                />
                <div className="pl-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="flex items-center gap-1.5 font-mono text-sm font-medium text-slate-200">
                      {style.icon}
                      {alert.vehicleId}
                    </span>
                    <span
                      className={cn(
                        'rounded px-2 py-0.5 text-xs font-medium',
                        style.badge,
                      )}
                    >
                      {style.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mb-1">{alert.message}</p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      温度: <span className="text-slate-300">{alert.temperature}°C</span>
                    </span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Clock className="h-3 w-3" />
                      {formatTime(alert.timestamp)}
                    </span>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
