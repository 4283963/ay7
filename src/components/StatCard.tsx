import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  suffix?: string
  trend?: 'up' | 'down' | 'stable'
  color: 'blue' | 'green' | 'red' | 'amber'
  icon?: React.ReactNode
}

export function StatCard({ title, value, suffix, trend, color, icon }: StatCardProps) {
  const [displayValue, setDisplayValue] = useState(value)

  useEffect(() => {
    setDisplayValue(value)
  }, [value])

  const colorClasses = {
    blue: 'border-cyan-500/30 bg-cyan-500/10',
    green: 'border-emerald-500/30 bg-emerald-500/10',
    red: 'border-red-500/30 bg-red-500/10',
    amber: 'border-amber-500/30 bg-amber-500/10',
  }

  const textColors = {
    blue: 'text-cyan-400',
    green: 'text-emerald-400',
    red: 'text-red-400',
    amber: 'text-amber-400',
  }

  const iconColors = {
    blue: 'bg-cyan-500/20 text-cyan-400',
    green: 'bg-emerald-500/20 text-emerald-400',
    red: 'bg-red-500/20 text-red-400',
    amber: 'bg-amber-500/20 text-amber-400',
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border p-5 backdrop-blur-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-lg',
        colorClasses[color],
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-400">{title}</p>
          <div className="mt-2 flex items-baseline gap-1">
            <span className={cn('text-3xl font-bold', textColors[color])}>{displayValue}</span>
            {suffix && <span className="text-sm text-gray-400">{suffix}</span>}
          </div>
          {trend && (
            <div className="mt-2 flex items-center gap-1 text-xs">
              {trend === 'up' && <span className="text-red-400">↑</span>}
              {trend === 'down' && <span className="text-emerald-400">↓</span>}
              {trend === 'stable' && <span className="text-gray-400">→</span>}
              <span className="text-gray-500">
                {trend === 'up' ? '上升趋势' : trend === 'down' ? '下降趋势' : '稳定'}
              </span>
            </div>
          )}
        </div>
        {icon && <div className={cn('rounded-lg p-2', iconColors[color])}>{icon}</div>}
      </div>
      <div className={cn('absolute bottom-0 left-0 h-1 w-full opacity-30', `bg-gradient-to-r from-transparent ${textColors[color].replace('text-', 'bg-')} to-transparent`)} />
    </div>
  )
}
