import { useEffect, useState } from 'react'
import BalanceSheetPage from './pages/BalanceSheetPage'
import SystemPage from './pages/SystemPage'
import SavingsRatePage from './pages/SavingsRatePage'
import CostOfLivingPage from './pages/CostOfLivingPage'
import './pages/SystemPage.css'

const pages = [
  { label: 'Capital retention', path: '/', Page: SystemPage },
  { label: 'Savings rate', path: '/savings-rate', Page: SavingsRatePage },
  { label: 'Cost of living', path: '/cost-of-living', Page: CostOfLivingPage },
]

function currentIndex() {
  const path = window.location.pathname.replace(/\/$/, '') || '/'
  return Math.max(0, pages.findIndex(page => page.path === path))
}

function App() {
  const [index, setIndex] = useState(currentIndex)
  useEffect(() => {
    const restore = () => setIndex(currentIndex())
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  if (window.location.pathname === '/balance-sheet') {
    return (
      <div className="app-shell">
        <BalanceSheetPage />
        <nav className="sheet-tabs" aria-label="Workbook pages">
          <a href="/">System</a>
        </nav>
      </div>
    )
  }

  const { label, Page } = pages[index]
  function navigate(next: number) {
    window.history.pushState(null, '', pages[next].path)
    setIndex(next)
  }

  return (
    <div className="app-shell">
      <main className="retention-page">
        <header className="retention-header">
          <div>
            <div>
              <div className="retention-brand">
                <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
                  <rect width="30" height="30" rx="9" fill="var(--turquoise)" />
                  <g transform="rotate(-45 15 15)" fill="none" strokeWidth="2.4">
                    <rect x="3" y="10.5" width="15" height="9" rx="4.5" stroke="var(--mint)" />
                    <rect x="12" y="10.5" width="15" height="9" rx="4.5" stroke="white" />
                  </g>
                </svg>
                <span>every cent<span>.</span></span>
              </div>
              <nav className="kpi-nav" aria-label="Financial indicators">
                {[-1, 1].map(direction => {
                  const next = index + direction
                  const target = pages[next]
                  const action = direction < 0 ? 'Previous' : 'Next'
                  return (
                    <button key={direction} type="button" disabled={!target}
                      aria-label={target ? `${action} page, ${target.label}` : `${action} page`}
                      onClick={() => navigate(next)}>
                      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path d={direction < 0 ? 'M12 5l-5 5 5 5' : 'M8 5l5 5-5 5'}
                          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  )
                })}
              </nav>
            </div>
            <h1 aria-live="polite">{label}</h1>
          </div>
        </header>
        <Page />
      </main>
    </div>
  )
}

export default App
