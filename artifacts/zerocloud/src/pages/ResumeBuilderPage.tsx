import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Briefcase,
  CheckCheck,
  CheckCircle2,
  Copy,
  Download,
  GraduationCap,
  Globe,
  Lightbulb,
  Mail,
  MapPin,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Wand2,
  Phone,
  AlertTriangle,
} from 'lucide-react'
import { generateText, isModelReady } from '../lib/runanywhere'

type ResumeSection = {
  id: string
  title: string
  content: string
}

const ACTION_VERBS = [
  'led', 'built', 'created', 'designed', 'improved', 'launched', 'managed', 'optimized',
  'organized', 'planned', 'reduced', 'increased', 'implemented', 'delivered', 'developed',
  'automated', 'owned', 'streamlined', 'coordinated', 'analyzed', 'shipped', 'scaled',
]

const STOPWORDS = new Set([
  'about', 'after', 'also', 'and', 'are', 'been', 'from', 'into', 'more', 'over', 'that',
  'the', 'their', 'this', 'with', 'your', 'job', 'role', 'resume', 'experience', 'skills',
])

const SECTION_PRESETS = [
  'Certifications',
  'Achievements',
  'Leadership',
  'Volunteer Work',
  'Publications',
  'Awards',
]

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function normalizeWords(text: string) {
  return (text.toLowerCase().match(/[a-z0-9][a-z0-9+.-]{1,}/g) ?? []).filter(word => !STOPWORDS.has(word))
}

function splitKeywords(text: string) {
  return Array.from(new Set(
    text
      .split(/[\n,;/|]/)
      .flatMap(part => normalizeWords(part.trim()))
      .filter(Boolean)
  ))
}

function countBullets(text: string) {
  return text.split('\n').filter(line => /^\s*[-*•]/.test(line)).length
}

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0
}

function parseList(text: string) {
  return text
    .split('\n')
    .map(line => line.replace(/^\s*[-*•\d.)\]]+\s*/, '').trim())
    .filter(Boolean)
}

function sampleSections(role: string, keywords: string[]) {
  const keywordList = keywords.slice(0, 8)
  const skillLine = keywordList.length ? keywordList.join(' · ') : 'Strategy · Communication · Execution · AI collaboration'

  return {
    summary: `${role || 'Product-focused professional'} with a track record of shipping measurable outcomes, simplifying workflows, and working cross-functionally to turn ambiguous goals into results.`,
    skills: skillLine,
    experience: [
      `- Led initiatives aligned to ${role || 'the target role'}, improving delivery speed and clarity across the team.`,
      `- Built repeatable workflows around ${keywordList[0] || 'core priorities'} and reduced manual effort through better process design.`,
      `- Collaborated with stakeholders to ship measurable work, track outcomes, and keep priorities focused.`,
    ].join('\n'),
    projects: [
      `- Resume optimization project for ${role || 'target role'} applications`,
      `- Built a portfolio-ready workflow that highlights impact, tools, and metrics`,
    ].join('\n'),
  }
}

function defaultSections(): ResumeSection[] {
  return [
    { id: uid('summary'), title: 'Summary', content: '' },
    { id: uid('skills'), title: 'Skills', content: '' },
    { id: uid('experience'), title: 'Experience', content: '' },
    { id: uid('projects'), title: 'Projects', content: '' },
    { id: uid('education'), title: 'Education', content: '' },
  ]
}

function scoringLabels(score: number) {
  if (score >= 85) return 'Strong ATS match'
  if (score >= 70) return 'Good ATS match'
  if (score >= 50) return 'Needs refinement'
  return 'Needs work'
}

export default function ResumeBuilderPage() {
  const [fullName, setFullName] = useState('')
  const [headline, setHeadline] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [portfolio, setPortfolio] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [summary, setSummary] = useState('')
  const [skillsText, setSkillsText] = useState('')
  const [experienceText, setExperienceText] = useState('')
  const [projectsText, setProjectsText] = useState('')
  const [educationText, setEducationText] = useState('')
  const [sections, setSections] = useState<ResumeSection[]>(defaultSections())
  const [newSectionTitle, setNewSectionTitle] = useState('')
  const [newSectionContent, setNewSectionContent] = useState('')
  const [fillLoading, setFillLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [exported, setExported] = useState(false)
  const [customState, setCustomState] = useState<'idle' | 'filled' | 'partial'>('idle')
  const saveTimer = useRef<number | null>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('zerocloud_resume_builder_v1')
      if (!raw) return
      const data = JSON.parse(raw)
      setFullName(data.fullName ?? '')
      setHeadline(data.headline ?? '')
      setEmail(data.email ?? '')
      setPhone(data.phone ?? '')
      setLocation(data.location ?? '')
      setPortfolio(data.portfolio ?? '')
      setTargetRole(data.targetRole ?? '')
      setJobDescription(data.jobDescription ?? '')
      setSummary(data.summary ?? '')
      setSkillsText(data.skillsText ?? '')
      setExperienceText(data.experienceText ?? '')
      setProjectsText(data.projectsText ?? '')
      setEducationText(data.educationText ?? '')
      setSections(Array.isArray(data.sections) && data.sections.length ? data.sections : defaultSections())
    } catch {
      setSections(defaultSections())
    }
  }, [])

  useEffect(() => {
    const payload = {
      fullName,
      headline,
      email,
      phone,
      location,
      portfolio,
      targetRole,
      jobDescription,
      summary,
      skillsText,
      experienceText,
      projectsText,
      educationText,
      sections,
    }

    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      localStorage.setItem('zerocloud_resume_builder_v1', JSON.stringify(payload))
    }, 250)

    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
    }
  }, [fullName, headline, email, phone, location, portfolio, targetRole, jobDescription, summary, skillsText, experienceText, projectsText, educationText, sections])

  const keywords = useMemo(() => {
    const extracted = splitKeywords(`${jobDescription}\n${targetRole}`)
    return extracted.slice(0, 24)
  }, [jobDescription, targetRole])

  const resumeBody = useMemo(() => {
    const builtSections = [summary, skillsText, experienceText, projectsText, educationText, ...sections.map(section => section.content)]
    return [fullName, headline, email, phone, location, portfolio, targetRole, jobDescription, ...builtSections].join('\n')
  }, [fullName, headline, email, phone, location, portfolio, targetRole, jobDescription, summary, skillsText, experienceText, projectsText, educationText, sections])

  const score = useMemo(() => {
    const filled = [fullName, headline, email, phone, location, targetRole, summary, skillsText, experienceText, educationText].filter(value => value.trim()).length
    const completeness = (filled / 10) * 35

    const resumeWords = normalizeWords(resumeBody)
    const matches = keywords.filter(keyword => resumeWords.includes(keyword.toLowerCase()))
    const keywordScore = keywords.length ? (matches.length / Math.max(keywords.length, 8)) * 35 : 12

    const bullets = countBullets(experienceText) + countBullets(projectsText) + sections.reduce((total, section) => total + countBullets(section.content), 0)
    const formattingScore = clamp(bullets * 3, 0, 15)

    const quantified = /\b\d+%\b|\$\d+|\b\d{2,}\b/.test(resumeBody)
    const metricsScore = quantified ? 10 : 3

    const verbs = ACTION_VERBS.reduce((total, verb) => total + (resumeWords.includes(verb) ? 1 : 0), 0)
    const actionScore = clamp(verbs * 2, 0, 15)

    return Math.round(clamp(completeness + keywordScore + formattingScore + metricsScore + actionScore, 0, 100))
  }, [resumeBody, keywords, fullName, headline, email, phone, location, targetRole, summary, skillsText, experienceText, projectsText, educationText, sections])

  const missingTips = useMemo(() => {
    const tips: string[] = []
    if (!email.trim() || !phone.trim()) tips.push('Add contact details in the header so recruiters can reach you quickly.')
    if (!summary.trim()) tips.push('Write a 2 to 3 sentence summary tailored to the target role.')
    if (!skillsText.trim()) tips.push('Add a compact skills block with tools, domain knowledge, and systems.')
    if (!countBullets(experienceText)) tips.push('Use bullet points in experience so ATS systems can parse outcomes cleanly.')
    if (keywords.length < 5) tips.push('Paste a stronger job description so the keyword match can be more precise.')
    if (!/\b\d+%\b|\$\d+|\b\d{2,}\b/.test(resumeBody)) tips.push('Add measurable impact with numbers, percentages, or time saved.')
    if (!portfolio.trim()) tips.push('Include a portfolio or LinkedIn link if you have one.')
    return tips.slice(0, 4)
  }, [email, phone, summary, skillsText, experienceText, keywords.length, resumeBody, portfolio])

  const keywordHits = useMemo(() => {
    const words = normalizeWords(resumeBody)
    return keywords.filter(keyword => words.includes(keyword.toLowerCase()))
  }, [resumeBody, keywords])

  const topKeywordTips = useMemo(() => {
    const words = normalizeWords(resumeBody)
    return keywords.filter(keyword => !words.includes(keyword.toLowerCase())).slice(0, 6)
  }, [resumeBody, keywords])

  const previewLines = useMemo(() => {
    return [
      { label: 'Summary', value: summary || 'Fill a short summary to anchor the resume.' },
      { label: 'Skills', value: skillsText || 'Add stack, tools, and role-specific capabilities.' },
      { label: 'Experience', value: experienceText || 'Write bullet points with actions and outcomes.' },
      { label: 'Projects', value: projectsText || 'Add project bullets with tools and results.' },
      { label: 'Education', value: educationText || 'List degree, school, and key details.' },
      ...sections.map(section => ({ label: section.title, value: section.content || `Add ${section.title.toLowerCase()} content here.` })),
    ]
  }, [summary, skillsText, experienceText, projectsText, educationText, sections])

  function updateSection(id: string, patch: Partial<ResumeSection>) {
    setSections(current => current.map(section => section.id === id ? { ...section, ...patch } : section))
  }

  function addSection() {
    const title = newSectionTitle.trim()
    if (!title) return
    setSections(current => [...current, { id: uid('custom'), title, content: newSectionContent.trim() }])
    setNewSectionTitle('')
    setNewSectionContent('')
  }

  function removeSection(id: string) {
    setSections(current => current.filter(section => section.id !== id))
  }

  function buildExportText() {
    return [
      fullName,
      headline,
      [email, phone, location, portfolio].filter(Boolean).join(' | '),
      '',
      `Target Role: ${targetRole || 'Not set'}`,
      '',
      'Summary',
      summary,
      '',
      'Skills',
      skillsText,
      '',
      'Experience',
      experienceText,
      '',
      'Projects',
      projectsText,
      '',
      'Education',
      educationText,
      '',
      ...sections.flatMap(section => [section.title, section.content, '']),
    ].join('\n').trim()
  }

  async function copyResume() {
    await navigator.clipboard.writeText(buildExportText())
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  function downloadResume() {
    const blob = new Blob([buildExportText()], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${(fullName || 'resume').toLowerCase().replace(/\s+/g, '-')}.txt`
    link.click()
    URL.revokeObjectURL(url)
    setExported(true)
    window.setTimeout(() => setExported(false), 1800)
  }

  function loadSample() {
    const preset = sampleSections(targetRole || 'Product Manager', keywords)
    setFullName('Jordan Reyes')
    setHeadline(targetRole || 'Resume Builder Candidate')
    setEmail('jordan.reyes@email.com')
    setPhone('+1 (555) 014-0288')
    setLocation('Remote / New York')
    setPortfolio('linkedin.com/in/jordanreyes')
    setTargetRole(targetRole || 'Product Operations Analyst')
    setJobDescription(jobDescription || 'We need someone who can lead projects, improve workflows, communicate clearly, and ship measurable results.')
    setSummary(preset.summary)
    setSkillsText(preset.skills)
    setExperienceText(preset.experience)
    setProjectsText(preset.projects)
    setEducationText('B.S. in Business Administration, Metro State University')
    setSections(current => current.length ? current : defaultSections())
    setCustomState('partial')
  }

  async function autoFill() {
    const fallback = sampleSections(targetRole || 'Target role', keywords)
    if (!isModelReady()) {
      if (!summary.trim()) setSummary(fallback.summary)
      if (!skillsText.trim()) setSkillsText(fallback.skills)
      if (!experienceText.trim()) setExperienceText(fallback.experience)
      if (!projectsText.trim()) setProjectsText(fallback.projects)
      setCustomState('filled')
      return
    }

    setFillLoading(true)
    try {
      let raw = ''
      await generateText(
        `Fill and tailor this resume for the target role.
Target role: ${targetRole || 'Unknown role'}
Job description: ${jobDescription || 'None provided'}
Current summary: ${summary || 'blank'}
Current skills: ${skillsText || 'blank'}
Current experience: ${experienceText || 'blank'}
Current projects: ${projectsText || 'blank'}

Return this exact format:
SUMMARY: <2-3 sentences>
SKILLS: <single line with separated keywords>
EXPERIENCE: <3 bullet points>
PROJECTS: <2 bullet points>
TIPS: <single short sentence>`,
        {
          systemPrompt: 'You are an ATS resume writer. Be concise, specific, and metric-driven.',
          maxTokens: 220,
          temperature: 0.2,
          timeoutMs: 9000,
          onToken: (_, acc) => { raw = acc },
        }
      )

      const summaryMatch = raw.match(/SUMMARY:\s*(.+?)(?=SKILLS:|$)/is)?.[1]?.trim()
      const skillsMatch = raw.match(/SKILLS:\s*(.+?)(?=EXPERIENCE:|$)/is)?.[1]?.trim()
      const experienceMatch = raw.match(/EXPERIENCE:\s*(.+?)(?=PROJECTS:|$)/is)?.[1]?.trim()
      const projectsMatch = raw.match(/PROJECTS:\s*(.+?)(?=TIPS:|$)/is)?.[1]?.trim()

      if (summaryMatch) setSummary(summaryMatch)
      if (skillsMatch) setSkillsText(skillsMatch)
      if (experienceMatch) setExperienceText(experienceMatch)
      if (projectsMatch) setProjectsText(projectsMatch)
      setCustomState('filled')
    } catch {
      if (!summary.trim()) setSummary(fallback.summary)
      if (!skillsText.trim()) setSkillsText(fallback.skills)
      if (!experienceText.trim()) setExperienceText(fallback.experience)
      if (!projectsText.trim()) setProjectsText(fallback.projects)
      setCustomState('partial')
    } finally {
      setFillLoading(false)
    }
  }

  function resetAll() {
    setFullName('')
    setHeadline('')
    setEmail('')
    setPhone('')
    setLocation('')
    setPortfolio('')
    setTargetRole('')
    setJobDescription('')
    setSummary('')
    setSkillsText('')
    setExperienceText('')
    setProjectsText('')
    setEducationText('')
    setSections(defaultSections())
    setNewSectionTitle('')
    setNewSectionContent('')
    setCustomState('idle')
  }

  const scoreLabel = scoringLabels(score)

  return (
    <div className="flex flex-col flex-1 overflow-hidden page-bg">
      <div className="flex flex-col gap-3 px-4 md:px-6 py-4 border-b border-border/70 bg-black/10 backdrop-blur-sm flex-shrink-0">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center">
              <Briefcase size={18} className="text-emerald-300" />
            </div>
            <div>
              <p className="text-bright font-semibold text-sm md:text-base">Resume Builder</p>
              <p className="text-[10px] md:text-xs text-dim font-mono">ATS score · text filling · section builder</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={autoFill} disabled={fillLoading} className="btn-accent">
              {fillLoading ? <Sparkles size={13} className="animate-pulse" /> : <Wand2 size={13} />}
              {fillLoading ? 'Filling…' : 'Auto-fill'}
            </button>
            <button onClick={copyResume} className="btn-ghost">
              {copied ? <CheckCheck size={13} className="text-accent" /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button onClick={downloadResume} className="btn-ghost">
              {exported ? <CheckCheck size={13} className="text-accent" /> : <Download size={13} />}
              {exported ? 'Saved' : 'Download'}
            </button>
            <button onClick={resetAll} className="btn-danger">
              <Trash2 size={13} /> Reset
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {SECTION_PRESETS.map(title => (
            <button key={title} onClick={() => {
              setSections(current => current.some(section => section.title === title) ? current : [...current, { id: uid('preset'), title, content: '' }])
            }} className="px-3 py-1.5 rounded-full text-xs border border-border text-dim hover:text-bright hover:border-emerald-400/40 hover:bg-emerald-400/10 transition-all">
              + {title}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden flex-col xl:flex-row">
        <aside className="w-full xl:w-[380px] flex-shrink-0 border-b xl:border-b-0 xl:border-r border-border overflow-y-auto bg-surface/30">
          <div className="p-4 md:p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="section-label mb-1 block">Name</label>
                <input value={fullName} onChange={e => setFullName(e.target.value)} className="input" placeholder="Your full name" />
              </div>
              <div className="sm:col-span-2">
                <label className="section-label mb-1 block">Headline</label>
                <input value={headline} onChange={e => setHeadline(e.target.value)} className="input" placeholder="Senior Product Analyst" />
              </div>
              <div>
                <label className="section-label mb-1 block">Email</label>
                <input value={email} onChange={e => setEmail(e.target.value)} className="input" placeholder="name@email.com" />
              </div>
              <div>
                <label className="section-label mb-1 block">Phone</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} className="input" placeholder="+1 (555) 123-4567" />
              </div>
              <div>
                <label className="section-label mb-1 block">Location</label>
                <input value={location} onChange={e => setLocation(e.target.value)} className="input" placeholder="Remote / City" />
              </div>
              <div>
                <label className="section-label mb-1 block">Portfolio</label>
                <input value={portfolio} onChange={e => setPortfolio(e.target.value)} className="input" placeholder="portfolio, LinkedIn, GitHub" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="section-label block">Target Role</label>
                <Target size={12} className="text-emerald-300" />
              </div>
              <input value={targetRole} onChange={e => setTargetRole(e.target.value)} className="input" placeholder="Product Manager, Analyst, Designer…" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="section-label block">Job Description</label>
                <Lightbulb size={12} className="text-amber-300" />
              </div>
              <textarea value={jobDescription} onChange={e => setJobDescription(e.target.value)} className="input resize-none min-h-32" placeholder="Paste the job description here to tune the ATS score and auto-fill text." />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="section-label block">Keyword Focus</label>
                <Sparkles size={12} className="text-iris" />
              </div>
              <textarea value={keywords.join('\n')} readOnly className="input resize-none min-h-28 opacity-85" placeholder="Keywords will appear here." />
            </div>

            <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/6 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-bright">Text fill</p>
                  <p className="text-xs text-dim">Fill gaps with a local AI draft or a smart fallback.</p>
                </div>
                <Sparkles size={15} className="text-emerald-300" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={autoFill} className="btn-accent justify-center">Fill fields</button>
                <button onClick={loadSample} className="btn-ghost justify-center">Load sample</button>
              </div>
              <p className="text-[11px] text-dim leading-relaxed">Tip: use the job description to get better keyword alignment and a stronger ATS score.</p>
            </div>

            <div className="space-y-2">
              <label className="section-label block">New Section</label>
              <input value={newSectionTitle} onChange={e => setNewSectionTitle(e.target.value)} className="input" placeholder="e.g. Certifications" />
              <textarea value={newSectionContent} onChange={e => setNewSectionContent(e.target.value)} className="input resize-none min-h-24" placeholder="Add section text or bullets." />
              <button onClick={addSection} className="btn-accent w-full justify-center"><Plus size={13} />Add section</button>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-4 md:gap-6">
            <section className="space-y-4">
              <div className="rounded-3xl border border-border bg-card/60 p-4 md:p-5">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <p className="text-sm font-semibold text-bright">Resume Draft</p>
                    <p className="text-xs text-dim">Edit the sections below and keep the structure ATS-friendly.</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-dim">
                    <CheckCircle2 size={13} className="text-emerald-300" />
                    Live draft
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="section-label mb-1 block">Summary</label>
                    <textarea value={summary} onChange={e => setSummary(e.target.value)} className="input resize-none min-h-32" placeholder="Write a targeted summary with your value proposition." />
                  </div>
                  <div>
                    <label className="section-label mb-1 block">Skills</label>
                    <textarea value={skillsText} onChange={e => setSkillsText(e.target.value)} className="input resize-none min-h-32" placeholder="List core skills separated by commas or bullets." />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 mb-4">
                  <div>
                    <label className="section-label mb-1 block">Experience</label>
                    <textarea value={experienceText} onChange={e => setExperienceText(e.target.value)} className="input resize-none min-h-40" placeholder="Use bullet points with outcomes, metrics, and verbs." />
                  </div>
                  <div>
                    <label className="section-label mb-1 block">Projects</label>
                    <textarea value={projectsText} onChange={e => setProjectsText(e.target.value)} className="input resize-none min-h-36" placeholder="Highlight projects, tools, and impact." />
                  </div>
                  <div>
                    <label className="section-label mb-1 block">Education</label>
                    <textarea value={educationText} onChange={e => setEducationText(e.target.value)} className="input resize-none min-h-28" placeholder="School, degree, years, and honors." />
                  </div>
                </div>

                <div className="space-y-4">
                  {sections.map(section => (
                    <div key={section.id} className="rounded-2xl border border-border bg-surface/50 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <input value={section.title} onChange={e => updateSection(section.id, { title: e.target.value })} className="input flex-1 min-w-0 font-semibold" placeholder="Section title" />
                        <button onClick={() => removeSection(section.id)} className="btn-danger px-3 py-2"><Trash2 size={12} /> Remove</button>
                      </div>
                      <textarea value={section.content} onChange={e => updateSection(section.id, { content: e.target.value })} className="input resize-none min-h-28" placeholder="Write the section content here." />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-card/50 p-4 md:p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-semibold text-bright">Resume preview</p>
                    <p className="text-xs text-dim">Structured output for copy/paste, export, or further formatting.</p>
                  </div>
                  <span className="text-[10px] px-2 py-1 rounded-full border border-border text-dim uppercase tracking-wide">ATS-safe</span>
                </div>

                <div className="space-y-3">
                  {previewLines.map(line => (
                    <div key={line.label} className="rounded-2xl border border-border/70 bg-black/10 p-3">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">{line.label}</p>
                        <span className="text-[10px] text-dim">{wordCount(line.value)} words</span>
                      </div>
                      <p className="text-sm text-text leading-relaxed whitespace-pre-wrap">{line.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <aside className="space-y-4">
              <div className="rounded-3xl border border-emerald-400/20 bg-emerald-400/8 p-5 sticky top-4">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <p className="text-sm font-semibold text-bright">ATS Score</p>
                    <p className="text-xs text-dim">Live matching based on completeness and keyword coverage.</p>
                  </div>
                  <div className="w-12 h-12 rounded-full border border-emerald-300/30 flex items-center justify-center text-lg font-bold text-emerald-200">
                    {score}
                  </div>
                </div>
                <div className="h-2 rounded-full bg-white/8 overflow-hidden mb-3 grid grid-cols-[repeat(20,minmax(0,1fr))] gap-0.5 p-0.5">
                  {Array.from({ length: 20 }).map((_, index) => {
                    const active = index < Math.max(1, Math.round(score / 5))
                    return (
                      <div
                        key={index}
                        className={`h-full rounded-full transition-colors ${active ? 'bg-gradient-to-r from-emerald-300 to-cyan-300' : 'bg-white/10'}`}
                      />
                    )
                  })}
                </div>
                <p className="text-sm text-bright font-medium mb-4">{scoreLabel}</p>

                <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                  <div className="rounded-2xl border border-border bg-black/10 p-3">
                    <p className="text-dim mb-1">Keyword hits</p>
                    <p className="text-bright font-semibold">{keywordHits.length}/{Math.max(keywords.length, 1)}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-black/10 p-3">
                    <p className="text-dim mb-1">Sections</p>
                    <p className="text-bright font-semibold">{5 + sections.length}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-black/10 p-3">
                    <p className="text-dim mb-1">Words</p>
                    <p className="text-bright font-semibold">{wordCount(resumeBody)}</p>
                  </div>
                  <div className="rounded-2xl border border-border bg-black/10 p-3">
                    <p className="text-dim mb-1">Status</p>
                    <p className="text-bright font-semibold capitalize">{customState}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-dim">Fix next</p>
                  {missingTips.length ? missingTips.map(tip => (
                    <div key={tip} className="flex gap-2 rounded-2xl border border-amber-400/15 bg-amber-400/8 p-3 text-xs text-text">
                      <AlertTriangle size={13} className="mt-0.5 text-amber-300 flex-shrink-0" />
                      <span>{tip}</span>
                    </div>
                  )) : (
                    <div className="flex gap-2 rounded-2xl border border-emerald-400/15 bg-emerald-400/8 p-3 text-xs text-text">
                      <CheckCircle2 size={13} className="mt-0.5 text-emerald-300 flex-shrink-0" />
                      <span>Resume looks balanced. Keep tailoring keywords to each role.</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-card/50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <GraduationCap size={14} className="text-iris" />
                  <p className="text-sm font-semibold text-bright">Keyword Gaps</p>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {topKeywordTips.length ? topKeywordTips.map(keyword => (
                    <span key={keyword} className="px-2.5 py-1 rounded-full text-[11px] border border-border text-dim">{keyword}</span>
                  )) : <p className="text-xs text-dim">Paste a job description to find gaps.</p>}
                </div>
                <div className="space-y-2 text-xs text-dim">
                  <div className="flex items-center gap-2">
                    <Mail size={12} /> Keep contact details at the top.
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={12} /> Use measurable bullets and action verbs.
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin size={12} /> Keep formatting simple for parsing.
                  </div>
                  <div className="flex items-center gap-2">
                    <Globe size={12} /> Match keywords from the role description.
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
  )
}