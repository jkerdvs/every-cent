import { useState } from 'react'
import { parseJournalMoney } from '../data/capitalRetention'
import { annualCost, loadExpenses, periods, saveExpenses, summarizeExpenses } from '../data/costOfLiving'
import type { Expense, Frequency } from '../data/costOfLiving'
import { formatSystemMoney as money } from '../data/system'
import './CostOfLivingPage.css'

const colors = ['#70C6B9', '#98BEE6', '#EAC088', '#B7ACDF', '#EBA8BD', '#AACD94']

function allocationColor(index: number) {
  return colors[index] ?? `hsl(${index * 137.5} 48% 76%)`
}

function CostOverview({ expenses }: { expenses: Expense[] }) {
  const { annual, allocation } = summarizeExpenses(expenses)
  return (
    <section className="retention-overview" aria-labelledby="cost-heading">
      <div className="retention-summary cost-summary">
        <div>
          <h2 id="cost-heading">Estimated annual cost of living</h2>
          <strong>{money(annual)}</strong>
        </div>
        <div className="retention-latest">
          <h2>Monthly</h2>
          <strong>{money(annual / 12)}</strong>
        </div>
        <div className="retention-latest">
          <h2>Weekly</h2>
          <strong>{money(annual / 52)}</strong>
        </div>
      </div>
      <figure className="cost-allocation">
        <figcaption>Expense allocation</figcaption>
        <div className="cost-bar" aria-hidden="true">
          {allocation.map(({ key, cents }, index) =>
            <span key={key} style={{ flexGrow: cents, background: allocationColor(index) }} />
          )}
        </div>
        {annual ? (
          <ul>
            {allocation.map(({ key, name, cents }, index) => (
              <li key={key}>
                <span className="cost-dot" style={{ background: allocationColor(index) }} />
                <span>{name}</span>
                <span>{money(cents)}</span>
                <span>{(cents / annual * 100).toFixed(2)}%</span>
              </li>
            ))}
          </ul>
        ) : <p className="retention-help">No annual costs to allocate yet.</p>}
      </figure>
    </section>
  )
}

function revealSuggestions(list: HTMLUListElement | null) {
  list?.scrollIntoView({ block: 'nearest' })
}

function GroupInput({ groups, initial = '' }: { groups: string[], initial?: string }) {
  const [value, setValue] = useState(initial)
  const [query, setQuery] = useState<string | null>(null)
  const [active, setActive] = useState(-1)
  const matches = query === null ? [] : groups.filter(group => group.toLowerCase().includes(query.toLowerCase()))
  const open = matches.length > 0

  function show(filter: string | null) {
    setQuery(filter)
    setActive(-1)
  }

  function choose(group: string) {
    setValue(group)
    show(null)
  }

  return (
    <div className="expense-group" data-has-groups={groups.length > 0}>
      <label htmlFor="expense-group">Group (optional)</label>
      <input id="expense-group" name="group" value={value} autoComplete="off"
        role="combobox" aria-autocomplete="list" aria-expanded={open}
        aria-controls={open ? 'expense-groups' : undefined}
        aria-activedescendant={active >= 0 ? `group-option-${active}` : undefined}
        onFocus={() => show('')} onBlur={() => show(null)}
        onClick={() => { if (query === null) show('') }}
        onChange={event => {
          setValue(event.target.value)
          show(event.target.value.trim())
        }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return
          if (event.key === 'Escape' && open) {
            event.preventDefault()
            show(null)
          } else if (event.key === 'Enter' && active >= 0) {
            event.preventDefault()
            choose(matches[active])
          } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            if (!groups.length) return
            event.preventDefault()
            if (!open) show('')
            const count = open ? matches.length : groups.length
            setActive(event.key === 'ArrowDown' ? (active + 1) % count : active <= 0 ? count - 1 : active - 1)
          }
        }} />
      {open && (
        <ul ref={revealSuggestions} id="expense-groups" role="listbox" aria-label="Existing groups"
          onMouseDown={event => event.preventDefault()}>
          {matches.map((group, index) => (
            <li key={group} role="option" id={`group-option-${index}`} aria-selected={index === active}
              ref={node => { if (index === active) node?.scrollIntoView({ block: 'nearest' }) }}
              onClick={() => choose(group)}>{group}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function CostOfLivingPage() {
  const [expenses, setExpenses] = useState(loadExpenses)
  const [editor, setEditor] = useState<{ expense?: Expense } | null>(null)
  const [error, setError] = useState('')
  const editing = editor?.expense
  const groups = [...new Set(expenses.flatMap(item => item.group ? [item.group] : []))].sort()

  function openEditor(expense?: Expense) {
    setError('')
    setEditor({ expense })
  }

  function persist(next: Expense[]) {
    if (!Number.isSafeInteger(summarizeExpenses(next).annual)) {
      setError('The annual total is too large. Check the amount.')
      return
    }
    try {
      saveExpenses(next)
      setExpenses(next)
      setEditor(null)
    } catch {
      setError('Unable to save in this browser. Please try again.')
    }
  }

  function save(data: FormData) {
    const name = String(data.get('name')).trim()
    const amountCents = parseJournalMoney(String(data.get('amount')))
    if (!name || amountCents === null) {
      setError('Enter an expense name and a nonnegative amount with up to two decimal places.')
      return
    }
    const expense = {
      id: editing?.id ?? crypto.randomUUID(),
      name,
      amountCents,
      frequency: data.get('frequency') as Frequency,
      group: String(data.get('group')).trim() || undefined,
    }
    persist(editing ? expenses.map(item => item.id === editing.id ? expense : item) : [...expenses, expense])
  }

  function remove(expense: Expense) {
    if (window.confirm(`Delete ${expense.name}?`)) {
      persist(expenses.filter(item => item.id !== expense.id))
    }
  }

  return (
    <>
      <CostOverview expenses={expenses} />
      <section className="retention-history cost-history" aria-labelledby="expenses-heading">
        <div className="retention-heading">
          <h2 id="expenses-heading">Recurring expenses</h2>
          <button type="button" onClick={() => openEditor()} aria-expanded={!!editor} aria-controls="expense-form">
            <span aria-hidden="true">+ </span>Add Expense
          </button>
        </div>
        {editor && (
          <form className="retention-form" id="expense-form" key={editing?.id ?? 'new'}
            onSubmit={event => { event.preventDefault(); save(new FormData(event.currentTarget)) }}>
            <h3>{editing ? 'Edit expense' : 'Add expense'}</h3>
            <label>Expense
              <input autoFocus required name="name" defaultValue={editing?.name} />
            </label>
            <label>Amount
              <input required name="amount" type="number" min="0" step="0.01" inputMode="decimal"
                defaultValue={editing && (editing.amountCents / 100).toFixed(2)} />
            </label>
            <label>Frequency
              <select name="frequency" defaultValue={editing?.frequency ?? 'Monthly'}>
                {Object.keys(periods).map(period => <option key={period}>{period}</option>)}
              </select>
            </label>
            <GroupInput groups={groups} initial={editing?.group} />
            {error && <p className="retention-error" role="alert">{error}</p>}
            <div className="retention-form-actions">
              <button type="submit">Save Expense</button>
              <button type="button" onClick={() => setEditor(null)}>Cancel</button>
              {editing && <button type="button" className="delete-expense" onClick={() => remove(editing)}>Delete Expense</button>}
            </div>
          </form>
        )}
        <div className="retention-table-scroll" role="region" aria-label="Recurring expenses table" tabIndex={0}>
          <table className="retention-table cost-table">
            <thead>
              <tr><th scope="col">Expense</th><th scope="col">Amount</th><th scope="col">Frequency</th><th scope="col">Annual cost</th></tr>
            </thead>
            <tbody>
              {expenses.map(expense => (
                <tr key={expense.id}>
                  <td>
                    <button className="retention-edit" type="button" aria-label={`Edit expense ${expense.name}`}
                      onClick={() => openEditor(expense)}>
                      {expense.name}
                      {expense.group && <small>{expense.group}</small>}
                    </button>
                  </td>
                  <td data-label="Amount">{money(expense.amountCents)}</td>
                  <td data-label="Frequency">{expense.frequency}</td>
                  <td data-label="Annual cost">{money(annualCost(expense))}</td>
                </tr>
              ))}
              {!expenses.length && <tr><td colSpan={4} className="retention-empty">No recurring expenses yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
