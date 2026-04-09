import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu } from 'lucide-react'
import Sidebar from './components/Sidebar'
import HomePage from './pages/HomePage'
import UniversalSearchPage from './pages/UniversalSearchPage'
import FocusModePage from './pages/FocusModePage'
import NotesPage from './pages/NotesPage'
import ChatPage from './pages/ChatPage'
import WritingPage from './pages/WritingPage'
import ResumeBuilderPage from './pages/ResumeBuilderPage'
import VoicePage from './pages/VoicePage'
import DocsPage from './pages/DocsPage'
import MemoryPage from './pages/MemoryPage'
import PrivacyPage from './pages/PrivacyPage'
import TasksPage from './pages/TasksPage'
import MeetingPage from './pages/MeetingPage'
import LanguagePage from './pages/LanguagePage'
import CodeDocsPage from './pages/CodeDocsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import AITutorPage from './pages/AITutorPage'
import { getStorageStats } from './lib/storage'

export type Page = 'home' | 'search' | 'focus' | 'notes' | 'chat' | 'writing' | 'resume' | 'voice' | 'docs' | 'memory' | 'privacy' | 'tasks' | 'meeting' | 'language' | 'codedocs' | 'analytics' | 'tutor'

export default function App() {
  const [page, setPage] = useState<Page>('home')
  const [stats, setStats] = useState({ notes: 0, tasks: 0, memories: 0 })
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function refreshStats() {
    getStorageStats().then(s =>
      setStats({ notes: s.notes, tasks: s.tasks, memories: s.memories })
    )
  }

  function handleNavigate(p: Page) {
    setPage(p)
    setSidebarOpen(false)
  }

  useEffect(() => {
    refreshStats()
  }, [page])

  const PAGES: Record<Page, React.ReactNode> = {
    home:      <HomePage onNavigate={handleNavigate} />,
    search:    <UniversalSearchPage onNavigate={handleNavigate} />,
    focus:     <FocusModePage />,
    notes:     <NotesPage onStatsChange={refreshStats} />,
    chat:      <ChatPage />,
    writing:   <WritingPage />,
    resume:    <ResumeBuilderPage />,
    voice:     <VoicePage />,
    docs:      <DocsPage onStatsChange={refreshStats} />,
    memory:    <MemoryPage onStatsChange={refreshStats} />,
    privacy:   <PrivacyPage />,
    tasks:     <TasksPage onStatsChange={refreshStats} />,
    meeting:   <MeetingPage />,
    language:  <LanguagePage />,
    codedocs:  <CodeDocsPage />,
    analytics: <AnalyticsPage />,
    tutor:     <AITutorPage />,
  }

  return (
    <div className="flex h-screen overflow-hidden page-bg">
      <Sidebar
        page={page}
        onNavigate={handleNavigate}
        stats={stats}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <button
        onClick={() => setSidebarOpen(true)}
        title="Open navigation"
        aria-label="Open navigation"
        className="md:hidden fixed top-3 left-3 z-30 w-10 h-10 rounded-xl flex items-center justify-center transition-all bg-[rgba(10,16,32,0.9)] border border-indigo-400/30 backdrop-blur-xl"
      >
        <Menu size={18} className="text-indigo-300" />
      </button>

      <main className="flex flex-1 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={page}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.15 }}
            className="flex flex-1 overflow-hidden"
          >
            {PAGES[page]}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
