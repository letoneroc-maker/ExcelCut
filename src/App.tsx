import { TopNav } from '@/components/TopNav'
import { FilePanel } from '@/components/FilePanel'
import { DataWorkspace } from '@/components/DataWorkspace'
import { ConfigPanel } from '@/components/ConfigPanel'
import { VizPage } from '@/components/VizPage'
import { Footer } from '@/components/Footer'
import { AppProvider, useAppContext } from '@/store/AppContext'
import { ToastProvider } from '@/components/Toast'

function AppContent() {
  const { activeTab } = useAppContext()

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <TopNav />
      <main className="flex-1 flex overflow-hidden min-h-0">
        {activeTab === 'data' ? (
          <>
            <FilePanel />
            <DataWorkspace />
            <ConfigPanel />
          </>
        ) : (
          <VizPage />
        )}
      </main>
      <Footer />
    </div>
  )
}

function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </AppProvider>
  )
}

export default App
