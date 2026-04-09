import { motion, AnimatePresence } from 'framer-motion'
import { FileText, MessageSquare, PenLine, Brain, BookOpen, Database, Shield, Zap, CheckSquare, Mic, Globe, Code2, Users, Cloud, BarChart3, Lightbulb, Home, Search, Target, X, Briefcase } from 'lucide-react'
import type { Page } from '../App'

const NAV_GROUPS = [
  { label: 'Productivity', items: [
    { id: 'search'   as Page, label: 'Search',     icon: Search,        badge: null,                active: 'text-cyan-300',   indicator: 'bg-cyan-400',   badgeActive: 'bg-cyan-400/15 text-cyan-300' },
    { id: 'focus'    as Page, label: 'Focus Mode', icon: Target,        badge: null,                active: 'text-orange-300', indicator: 'bg-orange-400', badgeActive: 'bg-orange-400/15 text-orange-300' },
  ]},
  { label: 'Create', items: [
    { id: 'notes'    as Page, label: 'Notes',      icon: FileText,      badge: (s:any)=>s.notes,    active: 'text-sky-300',    indicator: 'bg-sky-400',    badgeActive: 'bg-sky-400/15 text-sky-300' },
    { id: 'writing'  as Page, label: 'Writing',    icon: PenLine,       badge: null,                active: 'text-pink-300',   indicator: 'bg-pink-400',   badgeActive: 'bg-pink-400/15 text-pink-300' },
    { id: 'resume'   as Page, label: 'Resume',     icon: Briefcase,     badge: null,                active: 'text-emerald-300', indicator: 'bg-emerald-400', badgeActive: 'bg-emerald-400/15 text-emerald-300' },
    { id: 'tasks'    as Page, label: 'Tasks',      icon: CheckSquare,   badge: (s:any)=>s.tasks,    active: 'text-emerald-300', indicator: 'bg-emerald-400', badgeActive: 'bg-emerald-400/15 text-emerald-300' },
  ]},
  { label: 'AI Tools', items: [
    { id: 'chat'     as Page, label: 'AI Chat',    icon: MessageSquare, badge: null,                active: 'text-indigo-300', indicator: 'bg-indigo-400', badgeActive: 'bg-indigo-400/15 text-indigo-300' },
    { id: 'docs'     as Page, label: 'Documents',  icon: BookOpen,      badge: null,                active: 'text-orange-300', indicator: 'bg-orange-400', badgeActive: 'bg-orange-400/15 text-orange-300' },
    { id: 'tutor'    as Page, label: 'AI Tutor',   icon: Lightbulb,     badge: null,                active: 'text-amber-300',  indicator: 'bg-amber-400',  badgeActive: 'bg-amber-400/15 text-amber-300' },
    { id: 'codedocs' as Page, label: 'Code Docs',  icon: Code2,         badge: null,                active: 'text-emerald-300', indicator: 'bg-emerald-400', badgeActive: 'bg-emerald-400/15 text-emerald-300' },
    { id: 'meeting'  as Page, label: 'Meetings',   icon: Users,         badge: null,                active: 'text-rose-300',   indicator: 'bg-rose-400',   badgeActive: 'bg-rose-400/15 text-rose-300' },
  ]},
  { label: 'Learn', items: [
    { id: 'language' as Page, label: 'Languages',  icon: Globe,         badge: null,                active: 'text-amber-300',  indicator: 'bg-amber-400',  badgeActive: 'bg-amber-400/15 text-amber-300' },
    { id: 'voice'    as Page, label: 'Study AI',   icon: Brain,         badge: null,                active: 'text-cyan-300',   indicator: 'bg-cyan-400',   badgeActive: 'bg-cyan-400/15 text-cyan-300' },
  ]},
  { label: 'Personal', items: [
    { id: 'memory'   as Page, label: 'Memory',     icon: Database,      badge: (s:any)=>s.memories, active: 'text-cyan-300',   indicator: 'bg-cyan-400',   badgeActive: 'bg-cyan-400/15 text-cyan-300' },
    { id: 'analytics' as Page, label: 'Analytics', icon: BarChart3,     badge: null,                active: 'text-indigo-300', indicator: 'bg-indigo-400', badgeActive: 'bg-indigo-400/15 text-indigo-300' },
    { id: 'privacy'  as Page, label: 'Privacy',    icon: Shield,        badge: null,                active: 'text-slate-300',  indicator: 'bg-slate-400',  badgeActive: 'bg-slate-400/15 text-slate-300' },
  ]},
]

interface Props {
  page: Page; onNavigate: (p: Page) => void
  stats: { notes: number; tasks: number; memories: number }
  isOpen: boolean
  onClose: () => void
}

export default function Sidebar({ page, onNavigate, stats, isOpen, onClose }: Props) {
  function handleNavigate(p: Page) {
    onNavigate(p)
    onClose()
  }

  const sidebarContent = (
    <aside className="w-56 flex-shrink-0 flex flex-col h-full bg-[#0a1020] border-r border-white/10">
      {/* Logo */}
      <div className="px-4 py-5 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ boxShadow: ['0 0 12px rgba(99,102,241,0.5)','0 0 28px rgba(99,102,241,0.85)','0 0 12px rgba(99,102,241,0.5)'] }}
            transition={{ duration: 2.5, repeat: Infinity }}
            className="w-9 h-9 rounded-2xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-indigo-500 to-indigo-700"
          >
            <Zap size={17} className="text-white" />
          </motion.div>
          <div>
            <div className="font-bold text-sm leading-none text-[#f1f5f9]">ZeroCloud AI</div>
            <div className="flex items-center gap-1.5 mt-1">
              <div className="live-dot w-1.5 h-1.5" />
              <span className="text-[9px] font-mono font-bold tracking-widest text-emerald-400">CLOUD</span>
            </div>
          </div>
        </div>
        {/* Close button - only on mobile */}
        <button onClick={onClose} title="Close navigation" aria-label="Close navigation" className="md:hidden p-1.5 rounded-lg hover:bg-white/10 transition-colors">
          <X size={18} className="text-white/60" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2.5 overflow-y-auto space-y-4">
        {/* Home Button */}
        <div className="px-0.5">
          <motion.button onClick={() => handleNavigate('home')} whileTap={{ scale:0.97 }}
            className={`nav-item ${page === 'home' ? 'nav-item-active' : 'nav-item-idle'}`}>
            {page === 'home' && (
              <motion.div layoutId="sidebar-indicator"
                className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-indigo-400" />
            )}
            <Home size={14} className={page === 'home' ? 'text-indigo-400' : undefined} />
            <span className="flex-1 text-left font-semibold">Home</span>
          </motion.button>
        </div>

        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            <p className="section-label px-2 mb-1.5">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map(({ id, label, icon: Icon, badge, active, indicator, badgeActive }) => {
                const isActive = page === id
                const count = badge ? badge(stats) : 0
                return (
                  <motion.button key={id} onClick={() => handleNavigate(id)} whileTap={{ scale:0.97 }}
                    className={`nav-item ${isActive ? 'nav-item-active' : 'nav-item-idle'}`}>
                    {isActive && (
                      <motion.div layoutId="sidebar-indicator"
                        className={`absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full ${indicator}`} />
                    )}
                    <Icon size={14} className={isActive ? active : undefined} />
                    <span className="flex-1 text-left">{label}</span>
                    {count > 0 && (
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold ${isActive ? badgeActive : 'bg-white/5 text-slate-500'}`}>
                        {count}
                      </span>
                    )}
                  </motion.button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/10">
        <div className="px-3 py-2.5 rounded-xl bg-indigo-400/8 border border-indigo-400/20">
          <div className="flex items-center gap-1.5 mb-1">
            <Cloud size={10} className="text-indigo-300" />
            <span className="text-[10px] font-mono font-bold text-indigo-300">GPT-5 Nano</span>
          </div>
          <p className="text-[9px] leading-relaxed text-slate-500">Cloud AI · Real-time streaming ⚡</p>
        </div>
      </div>
    </aside>
  )

  return (
    <>
      {/* Desktop sidebar - always visible */}
      <div className="hidden md:flex">
        {sidebarContent}
      </div>

      {/* Mobile sidebar - overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="md:hidden fixed inset-y-0 left-0 z-50"
            >
              {sidebarContent}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
