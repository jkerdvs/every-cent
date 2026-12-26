import { useLayoutEffect, useRef, useState } from 'react'
import { formatRate } from '../data/kpiFormatting'
import { formatWeekRange } from '../data/capitalRetention'

const chartDate = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', timeZone: 'UTC',
})

type ChartEntry = { week: string, rate: number | null }
type Point = { week: string, x: number, y: number, rate: number }

function HistoryChart({ entries, benchmark }: { entries: ChartEntry[], benchmark: boolean }) {
  const plot = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  useLayoutEffect(() => {
    if (!plot.current) return
    setWidth(plot.current.getBoundingClientRect().width)
    const observer = new ResizeObserver(([box]) => setWidth(box.contentRect.width))
    observer.observe(plot.current)
    return () => observer.disconnect()
  }, [])

  const chronological = [...entries].reverse()
  const height = width < 450 ? 142 : 174
  const peak = entries.reduce((max, entry) => Math.max(max, entry.rate ?? 0), benchmark ? 100 : 0)
  const trough = benchmark ? 0 : entries.reduce((min, entry) => Math.min(min, entry.rate ?? 0), 0)
  const span = peak - trough
  const magnitude = 10 ** Math.floor(Math.log10((span || 1) / 4))
  const interval = Math.ceil(span / 4 / magnitude) * magnitude || 1
  const step = benchmark ? (peak <= 180 ? 50 : Math.ceil(peak / 400) * 100) : interval
  const bottom = trough * 1.08
  const top = benchmark ? Math.max(150, peak * 1.08) : Math.max(peak * 1.08, bottom + step * 3)
  const ticks = benchmark ? [100] : []
  for (let tick = -step; tick >= bottom; tick -= step) ticks.push(tick)
  for (let tick = 0; tick <= top; tick += step) {
    if (!benchmark || Math.abs(tick - 100) / top * height >= 20) ticks.push(tick)
  }

  const first = Date.parse(chronological[0]?.week)
  const last = Date.parse(entries[0]?.week)
  const y = (value: number) => height * ((top - value) / (top - bottom))
  const zero = y(0)
  const split = zero / height
  // Keep undefined weeks on the time axis, but break the stroke and fill.
  const segments: Point[][] = []
  let segment: Point[] = []
  for (const { week, rate } of chronological) {
    if (rate === null) {
      segment = []
      continue
    }
    if (!segment.length) segments.push(segment)
    const x = last === first ? width / 2 : width * (Date.parse(week) - first) / (last - first)
    segment.push({ week, x, y: y(rate), rate })
  }

  return (
    <figure className="retention-chart" aria-label={benchmark ? 'Capital retention history' : 'Savings rate history'}>
      <div ref={plot} className="retention-plot">
        <svg width="100%" height={height} role="img" aria-label={benchmark ? 'Weekly retention against a 100% benchmark. Exact values are in the history table.' : 'Weekly savings rates. Weeks without income have no rate.'}>
          <defs>
            <linearGradient id="retention-fill" x2="0" y2="1" gradientUnits="objectBoundingBox">
              <stop stopColor="var(--turquoise)" stopOpacity=".17" />
              <stop offset="1" stopColor="var(--turquoise)" stopOpacity=".015" />
            </linearGradient>
            {bottom < 0 && <>
              <linearGradient id="net-line" gradientUnits="userSpaceOnUse" x2="0" y2={height}>
                <stop offset={split} stopColor="var(--turquoise)" />
                <stop offset={split} stopColor="var(--rose)" />
              </linearGradient>
              <linearGradient id="net-fill" gradientUnits="userSpaceOnUse" x2="0" y2={height}>
                <stop stopColor="var(--turquoise)" stopOpacity=".17" />
                <stop offset={split} stopColor="var(--turquoise)" stopOpacity=".015" />
                <stop offset={split} stopColor="var(--soft-pink)" stopOpacity=".4" />
                <stop offset="1" stopColor="var(--rose)" stopOpacity=".18" />
              </linearGradient>
            </>}
          </defs>
          {(benchmark || segments.length > 0) && ticks.map(tick => (
            <g key={tick} transform={`translate(0 ${y(tick)})`}>
              <line x2={width} stroke="currentColor" strokeOpacity={benchmark && tick === 100 ? .6 : .2}
                strokeDasharray={benchmark && tick === 100 ? '5 5' : undefined} />
              <text x={width + 54} dy=".35em" textAnchor="end">{Number(tick.toPrecision(5))}%</text>
            </g>
          ))}
          {segments.map(points => {
            // Horizontal handles keep the curve between each pair of values.
            const line = points.map((point, index) => {
              if (!index) return `M${point.x},${point.y}`
              const previous = points[index - 1]
              const dx = (point.x - previous.x) * 0.42
              return `C${previous.x + dx},${previous.y} ${point.x - dx},${point.y} ${point.x},${point.y}`
            }).join(' ')
            return (
              <g key={points[0].week}>
                {points.length > 1 && <>
                  <path d={`${line} L${points[points.length - 1].x},${zero} H${points[0].x} Z`}
                    fill={bottom < 0 ? 'url(#net-fill)' : 'url(#retention-fill)'} />
                  <path d={line} stroke={bottom < 0 ? 'url(#net-line)' : 'var(--turquoise)'} strokeWidth="3" fill="none" />
                </>}
                {points.map(point => (
                  <circle key={point.week} cx={point.x} cy={point.y} r={point.week === entries[0].week ? 5 : 3.5}
                    color={point.rate < 0 ? 'var(--rose)' : 'var(--turquoise)'}
                    stroke="currentColor" strokeWidth="2"
                    fill={point.week === entries[0].week ? 'currentColor' : 'var(--surface)'}>
                    <title>{formatWeekRange(point.week)} · {point.rate.toFixed(1)}%</title>
                  </circle>
                ))}
              </g>
            )
          })}
        </svg>
        {!benchmark && !segments.length ? (
          <p className="savings-placeholder">{entries.length ? 'No income recorded yet.' : 'Add your first week to see your history.'}</p>
        ) : entries.length ? (
          <div className="retention-dates">
            <span>{chartDate.format(first)}</span>
            {entries.length > 2 && width >= 240 && <span>{chartDate.format((first + last) / 2)}</span>}
            {entries.length > 1 && <span>{chartDate.format(last)}</span>}
          </div>
        ) : <p>Add your first week to see your history.</p>}
      </div>
    </figure>
  )
}

type OverviewProps = {
  label: string
  headline: number | null
  entries: ChartEntry[]
  benchmark?: boolean
}

export default function KpiOverview({ label, headline, entries, benchmark = false }: OverviewProps) {
  const latest = entries[0]?.rate
  return (
    <section className="retention-overview" aria-labelledby="retention-headline">
      <div className="retention-summary">
        <div>
          <h2 id="retention-headline">{label}</h2>
          <strong className={headline !== null && headline < 0 ? 'negative-rate' : undefined}>{headline === null ? '—' : `${headline.toFixed(1)}%`}</strong>
          <span>{entries.length} recorded {entries.length === 1 ? 'week' : 'weeks'}</span>
        </div>
        <div className={latest != null && latest < 0 ? 'retention-latest negative-rate' : 'retention-latest'}>
          <h2>Latest week</h2>
          <strong className={latest === null ? 'no-income' : undefined}>{entries.length ? formatRate(entries[0].rate) : '—'}</strong>
        </div>
      </div>
      <HistoryChart entries={entries} benchmark={benchmark} />
    </section>
  )
}
