import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Sparkles, Trash2, Search, Loader, ArrowLeft, BookOpen, Heading1, Pilcrow, ListChecks, Quote, Minus, Table2, CheckCheck } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { openDB } from 'idb'
import { generateText, isModelReady } from '../lib/runanywhere'

interface Doc {
  id: string
  title: string
  content: string
  summary?: string
  createdAt: number
  updatedAt: number
}

interface Props { onStatsChange: () => void }

const DB_NAME = 'SecondBrainDB'
const DB_VER = 2

async function getDB() {
  return openDB(DB_NAME, DB_VER, {
    upgrade(d) {
      if (!d.objectStoreNames.contains('notes'))    d.createObjectStore('notes',    { keyPath: 'id' })
      if (!d.objectStoreNames.contains('tasks'))    d.createObjectStore('tasks',    { keyPath: 'id' })
      if (!d.objectStoreNames.contains('memories')) d.createObjectStore('memories', { keyPath: 'id' })
      if (!d.objectStoreNames.contains('chats'))    d.createObjectStore('chats',    { keyPath: 'id' })
      if (!d.objectStoreNames.contains('docs'))     d.createObjectStore('docs',     { keyPath: 'id' })
      if (!d.objectStoreNames.contains('meetings')) d.createObjectStore('meetings', { keyPath: 'id' })
    },
  })
}

async function getAllDocs(): Promise<Doc[]> {
  const db = await getDB()
  const all: Doc[] = await db.getAll('docs')
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

async function putDoc(doc: Doc) {
  const db = await getDB()
  await db.put('docs', doc)
}

async function deleteDoc(id: string) {
  const db = await getDB()
  await db.delete('docs', id)
}

function timeAgo(ts: number) {
  const d = Date.now() - ts
  if (d < 60000) return 'just now'
  if (d < 3600000) return `${Math.floor(d / 60000)}m ago`
  if (d < 86400000) return `${Math.floor(d / 3600000)}h ago`
  return new Date(ts).toLocaleDateString()
}

export default function DocsPage({ onStatsChange }: Props) {
  const [docs, setDocs] = useState<Doc[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [search, setSearch] = useState('')
  const [summarizing, setSummarizing] = useState(false)
  const [stream, setStream] = useState('')
  const saveTimer = useRef<any>(null)
  const editorRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => { load() }, [])

  async function load() {
    setDocs(await getAllDocs())
    onStatsChange()
  }

  async function save(id: string, t: string, c: string) {
    const all = await getAllDocs()
    const existing = all.find(d => d.id === id)
    if (!existing) return
    await putDoc({ ...existing, title: t, content: c, updatedAt: Date.now() })
    setDocs(await getAllDocs())
  }

  function onTitleChange(v: string) {
    setTitle(v)
    if (saveTimer.current) clearTimeout(saveTimer.current)
    if (selectedId) saveTimer.current = setTimeout(() => save(selectedId, v, content), 700)
  }

  function onContentChange(v: string) {
    setContent(v)
    if (saveTimer.current) clearTimeout(saveTimer.current)
    if (selectedId) saveTimer.current = setTimeout(() => save(selectedId, title, v), 700)
  }

  function insertAtCursor(snippet: string) {
    const el = editorRef.current
    if (!el) {
      onContentChange(`${content}${content ? '\n' : ''}${snippet}`)
      return
    }

    const start = el.selectionStart ?? content.length
    const end = el.selectionEnd ?? content.length
    const next = `${content.slice(0, start)}${snippet}${content.slice(end)}`
    onContentChange(next)

    window.requestAnimationFrame(() => {
      el.focus()
      const cursor = start + snippet.length
      el.setSelectionRange(cursor, cursor)
    })
  }

  function insertSection(type: 'heading' | 'subheading' | 'bullets' | 'checklist' | 'quote' | 'divider' | 'table') {
    const snippets: Record<'heading' | 'subheading' | 'bullets' | 'checklist' | 'quote' | 'divider' | 'table', string> = {
      heading: '## New Section\n\nWrite the section body here.',
      subheading: '### Subsection\n\nAdd supporting details here.',
      bullets: '- Key point one\n- Key point two\n- Key point three',
      checklist: '- [ ] Action item one\n- [ ] Action item two\n- [ ] Action item three',
      quote: '> Add a highlighted takeaway or insight here.',
      divider: '\n---\n',
      table: '| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |',
    }

    insertAtCursor(snippets[type])
  }

  async function newDoc() {
    const doc: Doc = { id: uuidv4(), title: 'Untitled Document', content: '', createdAt: Date.now(), updatedAt: Date.now() }
    await putDoc(doc)
    await load()
    setSelectedId(doc.id); setTitle(doc.title); setContent(doc.content); setStream('')
  }

  function selectDoc(d: Doc) {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSelectedId(d.id); setTitle(d.title); setContent(d.content); setStream('')
  }

  async function del(id: string) {
    await deleteDoc(id)
    if (selectedId === id) { setSelectedId(null); setTitle(''); setContent('') }
    await load()
  }

  async function summarize() {
    if (!selectedId || !content.trim()) return
    if (!isModelReady()) return
    setSummarizing(true); setStream('')
    try {
      let full = ''
      await generateText(
        `Summarize this document in 3-4 sentences:\n\nTitle: ${title}\n\n${content}`,
        { maxTokens: 80, temperature: 0, onToken: (_, a) => { full = a; setStream(a) } }
      )
      const all = await getAllDocs()
      const doc = all.find(d => d.id === selectedId)
      if (doc) await putDoc({ ...doc, title, content, summary: full, updatedAt: Date.now() })
      await load()
    } finally { setSummarizing(false); setStream('') }
  }

  const filtered = docs.filter(d =>
    !search || d.title.toLowerCase().includes(search.toLowerCase()) || d.content.toLowerCase().includes(search.toLowerCase())
  )
  const selected = docs.find(d => d.id === selectedId)
  const showEditor = selectedId !== null

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className={`${showEditor ? 'hidden md:flex' : 'flex'} w-full md:w-64 flex-shrink-0 md:border-r border-border flex-col bg-surface/30`}>
        <div className="p-3 border-b border-border space-y-2">
          <div className="flex items-center justify-between pl-10 md:pl-0">
            <span className="text-bright font-semibold text-sm">Documents</span>
            <button onClick={newDoc} className="btn-accent py-1 px-2 text-xs"><Plus size={12} />New</button>
          </div>
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-dim" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…" className="input pl-7 py-1.5 text-xs" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-dim text-xs gap-2">
              <p>No documents yet</p>
              <button onClick={newDoc} className="text-accent hover:underline text-xs">Create one →</button>
            </div>
          ) : filtered.map(d => (
            <motion.div key={d.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              onClick={() => selectDoc(d)}
              className={`group relative px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-150 ${
                selectedId === d.id ? 'bg-iris/10 border border-iris/20' : 'hover:bg-card border border-transparent hover:border-border'
              }`}
            >
              <div className="flex items-start justify-between gap-1 mb-0.5">
                <p className="text-sm font-medium text-text truncate">{d.title}</p>
              </div>
              <p className="text-xs text-dim line-clamp-2 leading-relaxed">{d.content || <span className="italic">Empty…</span>}</p>
              <div className="flex items-center gap-1 mt-1.5">
                <span className="text-[10px] text-dim">{timeAgo(d.updatedAt)}</span>
                {d.summary && <span className="ml-auto text-[10px] text-iris">✦ AI</span>}
              </div>
              <div className="absolute right-2 top-2 hidden group-hover:flex gap-1">
                <button onClick={e => { e.stopPropagation(); del(d.id) }} title="Delete document" aria-label="Delete document" className="p-1 rounded hover:bg-rose/20 text-dim hover:text-rose">
                  <Trash2 size={10} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className={`${showEditor ? 'flex' : 'hidden md:flex'} flex-1 flex-col overflow-hidden`}>
        {selected ? (
          <>
            <div className="flex items-center justify-between px-4 md:px-6 py-3 border-b border-border gap-2">
              <button onClick={() => setSelectedId(null)} title="Back to documents" aria-label="Back to documents" className="md:hidden p-1.5 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0">
                <ArrowLeft size={18} className="text-white/60" />
              </button>
              <input value={title} onChange={e => onTitleChange(e.target.value)}
                className="flex-1 bg-transparent text-bright font-semibold text-base md:text-lg focus:outline-none placeholder-dim min-w-0"
                placeholder="Document title…" />
              <button onClick={summarize} disabled={!content.trim() || summarizing}
                className="btn-accent disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0 text-xs">
                {summarizing ? <Loader size={13} className="animate-spin" /> : <Sparkles size={13} />}
                <span className="hidden sm:inline">AI Summary</span>
                <span className="sm:hidden">AI</span>
              </button>
            </div>
            <div className="px-4 md:px-6 py-2 border-b border-border/80 bg-black/10 flex flex-wrap items-center gap-2 text-xs">
              <span className="section-label mr-1">Insert section</span>
              <button onClick={() => insertSection('heading')} className="btn-ghost px-2 py-1 text-xs"><Heading1 size={12} />Heading</button>
              <button onClick={() => insertSection('subheading')} className="btn-ghost px-2 py-1 text-xs"><Pilcrow size={12} />Sub</button>
              <button onClick={() => insertSection('bullets')} className="btn-ghost px-2 py-1 text-xs"><ListChecks size={12} />Bullets</button>
              <button onClick={() => insertSection('checklist')} className="btn-ghost px-2 py-1 text-xs"><CheckCheck size={12} />Checklist</button>
              <button onClick={() => insertSection('quote')} className="btn-ghost px-2 py-1 text-xs"><Quote size={12} />Quote</button>
              <button onClick={() => insertSection('divider')} className="btn-ghost px-2 py-1 text-xs"><Minus size={12} />Divider</button>
              <button onClick={() => insertSection('table')} className="btn-ghost px-2 py-1 text-xs"><Table2 size={12} />Table</button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <textarea ref={editorRef} value={content} onChange={e => onContentChange(e.target.value)}
                className="w-full h-64 bg-transparent text-text text-sm leading-7 px-4 md:px-6 py-4 focus:outline-none resize-none placeholder-dim"
                placeholder="Write your document here…" />
              <AnimatePresence>
                {(summarizing || selected.summary) && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="mx-4 md:mx-6 mb-6 rounded-2xl bg-iris/5 border border-iris/20 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles size={12} className="text-iris" />
                      <span className="text-xs font-semibold text-iris uppercase tracking-wide">AI Summary</span>
                    </div>
                    {summarizing ? (
                      <p className="text-sm text-text leading-relaxed">
                        {stream || ' '}{stream && <span className="ai-cursor" />}
                      </p>
                    ) : (
                      <p className="text-sm text-text leading-relaxed">{selected.summary}</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-dim gap-3">
            <div className="w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center">
              <BookOpen size={22} className="opacity-30" />
            </div>
            <p className="text-sm">Select a document or create a new one</p>
            <button onClick={newDoc} className="btn-accent"><Plus size={13} />New Document</button>
          </div>
        )}
      </div>
    </div>
  )
}
