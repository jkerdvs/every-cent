import { useState } from 'react'
import {
  averageCapitalRetention, capitalRetention, formatWeekRange, getWeekStart, loadRetentionWeeks,
  parseJournalMoney, saveRetentionWeeks,
} from '../data/capitalRetention'
import type { RetentionWeek } from '../data/capitalRetention'
import { formatSystemMoney } from '../data/system'
import KpiOverview from '../components/KpiOverview'
import { historyRange } from '../data/kpiFormatting'

const emptyForm = { week: '', starting: '', ending: '', invested: '' }

export default function SystemPage() {
  const [entries, setEntries] = useState(loadRetentionWeeks)
  const [form, setForm] = useState(emptyForm)
  const [editingWeek, setEditingWeek] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [error, setError] = useState('')
  const sorted = [...entries].sort((a, b) => b.week.localeCompare(a.week))
  const average = averageCapitalRetention(entries)

  function openForm(entry?: RetentionWeek) {
    setEditingWeek(entry?.week ?? null)
    setForm(entry ? {
      week: entry.week, starting: (entry.startingCents / 100).toFixed(2),
      ending: (entry.endingCents / 100).toFixed(2), invested: (entry.investedCents / 100).toFixed(2),
    } : emptyForm)
    setError('')
    setIsOpen(true)
  }

  function save() {
    const week = getWeekStart(form.week)
    const startingCents = parseJournalMoney(form.starting)
    const endingCents = parseJournalMoney(form.ending)
    const investedCents = parseJournalMoney(form.invested)
    if (!week || startingCents === null || startingCents <= 0 || endingCents === null || investedCents === null) {
      setError('Enter a week, starting cash greater than zero, and nonnegative ending cash and invested amounts with up to two decimal places.')
      return
    }
    if (entries.some((entry) => entry.week === week && entry.week !== editingWeek)) {
      setError('This week already has an entry. Edit its existing row instead.')
      return
    }
    const next = [...entries.filter((entry) => entry.week !== editingWeek), { week, startingCents, endingCents, investedCents }]
    try {
      saveRetentionWeeks(next)
      setEntries(next)
      setIsOpen(false)
      setError('')
    } catch {
      setError('Unable to save in this browser. Please try again; your inputs are still here.')
    }
  }

  return (
    <>
      <KpiOverview label="Average weekly retention" headline={average} benchmark
        entries={sorted.map(entry => ({ week: entry.week, rate: capitalRetention(entry) }))} />
      <section className="retention-history" aria-labelledby="retention-history-heading">
        <div className="retention-heading">
          <h2 id="retention-history-heading">Weekly history</h2>
          <button type="button" onClick={() => openForm()} aria-expanded={isOpen} aria-controls="retention-form"><span aria-hidden="true">+ </span>Add Week</button>
        </div>
        {isOpen && (
          <form id="retention-form" className="retention-form" onSubmit={(event) => { event.preventDefault(); save() }}>
            <h3>{editingWeek ? 'Edit week' : 'Add week'}</h3>
            <label>Week<input autoFocus required type="date" value={form.week} onChange={(event) => setForm({ ...form, week: event.target.value })} /></label>
            {(['starting', 'ending', 'invested'] as const).map((field) => (
              <label key={field}>{field === 'starting' ? 'Starting cash' : field === 'ending' ? 'Ending cash' : 'Invested'}
                <input required type="number" inputMode="decimal" min={field === 'starting' ? '0.01' : '0'} step="0.01" value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} />
              </label>
            ))}
            <p className="retention-help">Select any date in the Monday–Sunday week. Invested is cash moved from your options trading account into long-term holdings that week.</p>
            {error && <p className="retention-error" role="alert">{error}</p>}
            <div className="retention-form-actions">
              <button type="submit">Save Week</button>
              <button type="button" onClick={() => setIsOpen(false)}>Cancel</button>
            </div>
          </form>
        )}
        <div className="retention-table-scroll" role="region" aria-label="Weekly history table" tabIndex={0}>
          <table className="retention-table">
            <thead><tr>{['Week', 'Starting cash', 'Ending cash', 'Invested', 'Capital retention'].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>
              {sorted.map((entry) => <tr key={entry.week}>
                <td><button className="retention-edit" type="button" aria-label={`Edit week ${formatWeekRange(entry.week)}`} onClick={() => openForm(entry)}>{historyRange(entry.week)}</button></td>
                <td data-label="Starting cash">{formatSystemMoney(entry.startingCents)}</td>
                <td data-label="Ending cash">{formatSystemMoney(entry.endingCents)}</td>
                <td data-label="Invested">{formatSystemMoney(entry.investedCents)}</td>
                <td>
                  <span className={capitalRetention(entry) >= 100 ? 'retention-badge' : 'retention-badge below'}>
                    {capitalRetention(entry).toFixed(1)}%
                  </span>
                </td>
              </tr>)}
              {!sorted.length && <tr><td colSpan={5} className="retention-empty">No weeks recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
        {sorted.length > 0 && <p className="retention-help">Select a week to edit it.</p>}
      </section>
    </>
  )
}
