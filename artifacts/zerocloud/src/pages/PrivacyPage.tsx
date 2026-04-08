import { useState } from 'react'
import { motion } from 'framer-motion'
import { Shield, Trash2, Database, Lock, Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react'
import { NotesDB, TasksDB, MemoryDB, ChatDB } from '../lib/storage'

export default function PrivacyPage() {
  const [clearing, setClearing] = useState<string | null>(null)
  const [cleared, setCleared] = useState<string[]>([])

  async function clearData(type: string) {
    if (!confirm(`Clear all ${type}? This cannot be undone.`)) return
    setClearing(type)
    try {
      if (type === 'notes') {
        const notes = await NotesDB.getAll()
        for (const n of notes) await NotesDB.delete(n.id)
      } else if (type === 'tasks') {
        const tasks = await TasksDB.getAll()
        for (const t of tasks) await TasksDB.delete(t.id)
      } else if (type === 'memories') {
        const mems = await MemoryDB.getAll()
        for (const m of mems) await MemoryDB.delete(m.id)
      } else if (type === 'chats') {
        await ChatDB.clearSession('main')
      } else if (type === 'all') {
        const [notes, tasks, mems] = await Promise.all([NotesDB.getAll(), TasksDB.getAll(), MemoryDB.getAll()])
        for (const n of notes) await NotesDB.delete(n.id)
        for (const t of tasks) await TasksDB.delete(t.id)
        for (const m of mems) await MemoryDB.delete(m.id)
        await ChatDB.clearSession('main')
        localStorage.clear()
      }
      setCleared(c => [...c, type])
    } finally {
      setClearing(null)
    }
  }

  const sections = [
    { key: 'notes',    label: 'Notes',    icon: Database, desc: 'All saved notes and their AI summaries', color: '#60a5fa' },
    { key: 'tasks',    label: 'Tasks',    icon: CheckCircle, desc: 'All task items across all columns', color: '#34d399' },
    { key: 'memories', label: 'Memories', icon: Lock, desc: 'AI memory context and personal preferences', color: '#22d3ee' },
    { key: 'chats',    label: 'Chat History', icon: Eye, desc: 'All AI chat sessions and messages', color: '#818cf8' },
  ]

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="px-4 md:px-6 py-4 border-b border-border flex-shrink-0 pl-14 md:pl-6">
        <div className="flex items-center gap-3">
          <Shield size={20} className="text-dim" />
          <div>
            <h1 className="text-lg font-bold text-bright">Privacy & Data</h1>
            <p className="text-xs text-dim">All data stored locally in your browser's IndexedDB</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-6 max-w-2xl">
        {/* Privacy notice */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl bg-accent/5 border border-accent/20">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center flex-shrink-0">
              <Shield size={18} className="text-accent" />
            </div>
            <div>
              <h3 className="font-semibold text-bright text-sm mb-1">Your data stays private</h3>
              <p className="text-xs text-dim leading-relaxed">
                Notes, tasks, memories, and chat history are stored locally in your browser's IndexedDB. 
                AI prompts are sent to our API for processing but are not permanently stored.
                Nothing else leaves your device.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Data sections */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-soft">Clear Specific Data</h3>
          {sections.map((s, i) => {
            const isCleaned = cleared.includes(s.key)
            return (
              <motion.div key={s.key} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                className="p-4 rounded-xl bg-card border border-border flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: `${s.color}15` }}>
                  <s.icon size={16} style={{ color: s.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text">{s.label}</p>
                  <p className="text-xs text-dim">{s.desc}</p>
                </div>
                {isCleaned ? (
                  <div className="flex items-center gap-1 text-xs text-accent">
                    <CheckCircle size={12} />
                    Cleared
                  </div>
                ) : (
                  <button onClick={() => clearData(s.key)} disabled={clearing === s.key}
                    className="btn-danger text-xs flex-shrink-0">
                    {clearing === s.key ? 'Clearing…' : 'Clear'}
                  </button>
                )}
              </motion.div>
            )
          })}
        </div>

        {/* Nuclear option */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="p-5 rounded-2xl bg-rose/5 border border-rose/20">
          <div className="flex items-start gap-3 mb-3">
            <AlertCircle size={18} className="text-rose flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-bright text-sm mb-1">Clear Everything</h3>
              <p className="text-xs text-dim">Remove all data including notes, tasks, memories, chats, and settings. This cannot be undone.</p>
            </div>
          </div>
          {cleared.includes('all') ? (
            <div className="flex items-center gap-1 text-xs text-accent">
              <CheckCircle size={12} />
              All data cleared
            </div>
          ) : (
            <button onClick={() => clearData('all')} disabled={clearing === 'all'}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-rose border border-rose/40 hover:bg-rose/10 transition-all">
              {clearing === 'all' ? 'Clearing…' : 'Clear All Data'}
            </button>
          )}
        </motion.div>
      </div>
    </div>
  )
}
