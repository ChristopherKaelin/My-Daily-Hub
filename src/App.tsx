import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import { initializeDemoData, resetDemoData } from './services/demoService'
import Header from './components/common/Header'
import Sidebar, { type Tool } from './components/common/Sidebar'
import ConfirmModal from './components/common/ConfirmModal'
import AuthPage from './components/auth/AuthPage'
import UserSettings from './components/tools/UserSettings/UserSettings'
import Weather from './components/tools/Weather/Weather'
import BibleVerse from './components/tools/BibleVerse/BibleVerse'
import { Tasks } from './components/tools/Tasks/Tasks'
import { Habits } from './components/tools/Habits/Habits'
import { Goals } from './components/tools/Goals/Goals'
import { Tracker } from './components/tools/Tracker/Tracker'
import { FavoriteLinks } from './components/tools/FavoriteLinks/FavoriteLinks'
import { FavoriteQuotes } from './components/tools/FavoriteQuotes/FavoriteQuotes'
import { Journal } from './components/tools/Journal/Journal'
import Dashboard from './components/tools/Dashboard/Dashboard'

type AppMode = 'loading' | 'authed' | 'demo'

function App() {
  const [appMode, setAppMode] = useState<AppMode>('loading')
  const [activeTool, setActiveTool] = useState<Tool>('home')
  const [confirmResetDemo, setConfirmResetDemo] = useState(false)

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setAppMode('authed')
      } else {
        // Stay on loading until user chooses demo or signs in
        setAppMode('loading')
      }
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setAppMode('authed')
      } else {
        setAppMode('loading')
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleDemoMode = () => {
    initializeDemoData()
    setAppMode('demo')
  }

  const handleResetDemo = () => {
    resetDemoData()
    window.location.reload()
  }

  const renderTool = () => {
    switch (activeTool) {
      case 'settings': return <UserSettings />
      case 'weather': return <Weather />
      case 'bible': return <BibleVerse />
      case 'tasks': return <Tasks />
      case 'habits': return <Habits />
      case 'goals': return <Goals />
      case 'tracker': return <Tracker />
      case 'links': return <FavoriteLinks />
      case 'quotes': return <FavoriteQuotes />
      case 'journal': return <Journal />
      case 'home': return <Dashboard onNavigate={setActiveTool} />
      default: return <p>Coming soon...</p>
    }
  }

  if (appMode === 'loading') {
    return <div className="zone-dashboard"><AuthPage onDemoMode={handleDemoMode} /></div>
  }

  return (
    <div className="app-wrapper zone-dashboard">
      <Header appMode={appMode as 'authed' | 'demo'} />
      <div className="app-body">
        <Sidebar
          activeTool={activeTool}
          onToolSelect={setActiveTool}
          appMode={appMode as 'authed' | 'demo'}
          onAuthAction={async () => {
            if (appMode === 'authed') {
              await supabase.auth.signOut()
            } else {
              setAppMode('loading')
            }
          }}
          onResetDemo={appMode === 'demo' ? () => setConfirmResetDemo(true) : undefined}
        />
        <main className="app-main">
          <div className="container">
            {renderTool()}
          </div>
        </main>
      </div>

      {confirmResetDemo && (
        <ConfirmModal
          title="Reset Demo Data"
          message="Reset demo data? This clears anything you've added and restores the sample data."
          confirmLabel="Reset"
          danger
          onConfirm={() => {
            handleResetDemo()
            setConfirmResetDemo(false)
          }}
          onCancel={() => setConfirmResetDemo(false)}
        />
      )}
    </div>
  )
}

export default App
