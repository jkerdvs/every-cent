import { useState } from 'react'
import KpiOverview from '../components/KpiOverview'
import { formatRate, historyRange } from '../data/kpiFormatting'
import { formatWeekRange, getWeekStart, parseJournalMoney } from '../data/capitalRetention'
import { cumulativeSavingsRate, loadSavingsWeeks, parseNetSavings, saveSavingsWeeks, savingsRate } from '../data/savingsRate'
import type { SavingsWeek } from '../data/savingsRate'
import { formatSystemMoney } from '../data/system'
import './SavingsRatePage.css'

const emptyForm = { week: '', income: '', saved: '', noIncome: false }

export default function SavingsRatePage() {
  const [entries, setEntries] = useState(loadSavingsWeeks)
  const [form, setForm] = useState(emptyForm)
  const [editingWeek, setEditingWeek] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [error, setError] = useState('')
  const sorted = [...entries].sort((a, b) => b.week.localeCompare(a.week))

  function openForm(entry?: SavingsWeek) {
    setEditingWeek(entry?.week ?? null)
    setForm(entry ? {
      week: entry.week,
      income: (entry.incomeCents / 100).toFixed(2),
      saved: (entry.savedCents / 100).toFixed(2),
      noIncome: entry.incomeCents === 0,
    } : emptyForm)
    setError('')
    setIsOpen(true)
  }

  function persist(next: SavingsWeek[]) {
    try {
      saveSavingsWeeks(next)
      setEntries(next)
      setIsOpen(false)
      setError('')
    } catch {
      setError('Unable to save in this browser. Please try again; your inputs are still here.')
    }
  }

  function save() {
    const week = getWeekStart(form.week)
    const incomeCents = form.noIncome ? 0 : parseJournalMoney(form.income)
    const savedCents = parseNetSavings(form.saved)
    if (!week || incomeCents === null || (!form.noIncome && incomeCents === 0) || savedCents === null) {
      setError('Select a week and enter positive income or choose No Income. Enter net savings with up to two decimal places.')
      return
    }
    if (entries.some(entry => entry.week === week && entry.week !== editingWeek)) {
      setError('This week already has an entry. Edit its existing row instead.')
      return
    }
    persist([...entries.filter(entry => entry.week !== editingWeek), { week, incomeCents, savedCents }])
  }

  function deleteWeek() {
    if (editingWeek && window.confirm(`Delete the savings record for ${formatWeekRange(editingWeek)}?`)) {
      persist(entries.filter(entry => entry.week !== editingWeek))
    }
  }

  return (
    <>
      <KpiOverview label="Savings rate" headline={cumulativeSavingsRate(entries)}
        entries={sorted.map(entry => ({ week: entry.week, rate: savingsRate(entry) }))} />
      <section className="retention-history" aria-labelledby="savings-history-heading">
        <div className="retention-heading">
          <h2 id="savings-history-heading">Weekly history</h2>
          <button type="button" onClick={() => openForm()} aria-expanded={isOpen} aria-controls="savings-form">
            <span aria-hidden="true">+ </span>Add Week
          </button>
        </div>
        {isOpen && (
          <form id="savings-form" className="retention-form savings-form"
            onSubmit={event => { event.preventDefault(); save() }}>
            <h3>{editingWeek ? 'Edit week' : 'Add week'}</h3>
            <label>Week
              <input autoFocus required type="date" value={form.week}
                onChange={event => setForm({ ...form, week: event.target.value })} />
            </label>
            <label>Take-home income
              <input required type="number" inputMode="decimal" min="0.01" step="0.01"
                disabled={form.noIncome} value={form.noIncome ? '0' : form.income}
                onChange={event => setForm({ ...form, income: event.target.value })} />
            </label>
            <label className="income-toggle">
              <input type="checkbox" checked={form.noIncome}
                onChange={event => setForm({ ...form, noIncome: event.target.checked })} />
              No Income
            </label>
            <label>Net saved &amp; invested
              <input required type="number" step="0.01" value={form.saved}
                onChange={event => setForm({ ...form, saved: event.target.value })} />
            </label>
            <p className="retention-help">
              Select any date in the Monday–Sunday week. Include take-home income received by deposit or in cash.
              Count new savings and investments once. Subtract withdrawals for spending and enter a negative amount
              if withdrawals exceed contributions. Exclude transfers between savings or investments and market gains.
            </p>
            {error && <p className="retention-error" role="alert">{error}</p>}
            <div className="retention-form-actions">
              <button type="submit">Save Week</button>
              <button type="button" onClick={() => setIsOpen(false)}>Cancel</button>
              {editingWeek && <button type="button" className="delete-week" onClick={deleteWeek}>Delete Week</button>}
            </div>
          </form>
        )}
        <div className="retention-table-scroll" role="region" aria-label="Weekly history table" tabIndex={0}>
          <table className="retention-table savings-table">
            <thead>
              <tr>
                {['Week', 'Take-home income', 'Net saved & invested', 'Savings rate'].map(label =>
                  <th scope="col" key={label}>{label}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {sorted.map(entry => (
                <tr key={entry.week}>
                  <td>
                    <button className="retention-edit" type="button" aria-label={`Edit week ${formatWeekRange(entry.week)}`}
                      onClick={() => openForm(entry)}>{historyRange(entry.week)}</button>
                  </td>
                  <td data-label="Take-home income">{formatSystemMoney(entry.incomeCents)}</td>
                  <td data-label="Net saved & invested">{formatSystemMoney(entry.savedCents)}</td>
                  <td>
                    <span className={!entry.incomeCents ? 'income-missing' :
                      entry.savedCents < 0 ? 'retention-badge below' : 'retention-badge'}>
                      {formatRate(savingsRate(entry))}
                    </span>
                  </td>
                </tr>
              ))}
              {!sorted.length && <tr><td colSpan={4} className="retention-empty">No weeks recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
        {sorted.length > 0 && <p className="retention-help">Select a week to edit or delete it.</p>}
      </section>
    </>
  )
}
