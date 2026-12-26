const historyDate = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
})

export function historyRange(week: string) {
  const start = new Date(week)
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 6)
  return historyDate.formatRange(start, end)
}

export function formatRate(rate: number | null) {
  return rate === null ? 'No income' : `${rate.toFixed(1)}%`
}
