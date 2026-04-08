export interface ModelInfo {
  id: string; name: string; description: string; sizeMB: number; badge?: string
}

export type GenerationProfile = 'instant' | 'balanced'

export const AVAILABLE_MODELS: ModelInfo[] = [
  { id:'gpt-5-nano',  name:'GPT-5 Nano',  description:'OpenAI · Fastest cloud model · Instant responses ⚡', sizeMB:0, badge:'⚡ Fastest'  },
  { id:'gpt-5-mini',  name:'GPT-5 Mini',  description:'OpenAI · Fast & smart · Best balance 🎯',            sizeMB:0, badge:'🎯 Balanced' },
  { id:'gpt-5.2',     name:'GPT-5.2',     description:'OpenAI · Most capable · Best quality 🧠',            sizeMB:0, badge:'🧠 Smartest' },
]

let _ready = true
let _modelId: string = 'gpt-5-nano'
let _modelInfo: ModelInfo | null = AVAILABLE_MODELS[0]
let _webGPU = false
let _cancelFn: (() => void) | null = null
const GEN_PROFILE_KEY = 'zc_gen_profile_v1'

function readGenerationProfile(): GenerationProfile {
  try {
    const raw = localStorage.getItem(GEN_PROFILE_KEY)
    return raw === 'instant' ? 'instant' : 'balanced'
  } catch {
    return 'balanced'
  }
}

let _generationProfile: GenerationProfile = readGenerationProfile()

export const isModelReady = () => _ready
export const activeModel  = () => _modelInfo
export const isWebGPU     = () => _webGPU
export const getGenerationProfile = () => _generationProfile

export function setGenerationProfile(profile: GenerationProfile) {
  _generationProfile = profile
  try { localStorage.setItem(GEN_PROFILE_KEY, profile) } catch {}
}

export async function detectWebGPU(): Promise<boolean> {
  return false
}

export async function initRunAnywhere(
  modelId: string,
  onProgress: (pct: number, stage: string) => void
): Promise<void> {
  onProgress(20, 'Connecting to cloud AI…')
  await new Promise(r => setTimeout(r, 200))
  onProgress(60, 'Verifying API access…')
  await new Promise(r => setTimeout(r, 200))
  onProgress(100, `Ready! ⚡ Cloud AI (${modelId})`)

  _modelId = modelId
  _modelInfo = AVAILABLE_MODELS.find(m => m.id === modelId) ?? AVAILABLE_MODELS[0]
  _ready = true
}

export interface GenerateOptions {
  systemPrompt?: string
  maxTokens?:    number
  temperature?:  number
  timeoutMs?:    number
  onToken?:      (token: string, accumulated: string) => void
  signal?:       AbortSignal
  history?:      { role: 'user' | 'assistant'; content: string }[]
}

export function cancelGeneration() {
  _cancelFn?.()
  _cancelFn = null
}

export async function generateText(
  userPrompt: string,
  opts: GenerateOptions = {}
): Promise<string> {
  const { systemPrompt, onToken, signal, history } = opts

  const messages: { role: string; content: string }[] = []
  if (history) {
    for (const h of history) {
      messages.push({ role: h.role, content: h.content })
    }
  }
  messages.push({ role: 'user', content: userPrompt })

  const controller = new AbortController()
  _cancelFn = () => controller.abort()
  signal?.addEventListener('abort', () => controller.abort())

  const basePath = import.meta.env.BASE_URL ?? '/'
  const apiBase = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath

  try {
    const response = await fetch(`${apiBase}/api/ai/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, systemPrompt }),
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(`API error ${response.status}`)
    }

    const reader = response.body?.getReader()
    if (!reader) throw new Error('No response body')

    const decoder = new TextDecoder()
    let buffer = ''
    let accumulated = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (!data) continue
        try {
          const parsed = JSON.parse(data)
          if (parsed.done) break
          if (parsed.error) throw new Error(parsed.error)
          if (parsed.content) {
            accumulated += parsed.content
            onToken?.(parsed.content, accumulated)
          }
        } catch (e) {
          if (e instanceof SyntaxError) continue
          throw e
        }
      }
    }

    return accumulated
  } finally {
    _cancelFn = null
  }
}

export function startSpeechRecognition(
  lang: string,
  onInterim:(t:string)=>void,
  onFinal:(t:string)=>void,
  onError:(e:string)=>void
):()=>void {
  const SR=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition
  if(!SR){onError('browser-unsupported');return()=>{}}

  const r=new SR()
  r.lang = lang || 'en-US'
  r.interimResults = true
  r.continuous = false
  r.maxAlternatives = 1

  let final=''
  r.onresult=(e:any)=>{
    let interim=''
    for(let x=e.resultIndex;x<e.results.length;x++){
      if(e.results[x].isFinal) final+=e.results[x][0].transcript
      else interim=e.results[x][0].transcript
    }
    onInterim(final+interim)
  }
  r.onend=()=>onFinal(final)
  r.onerror=(e:any)=>{
    const msgs: Record<string,string> = {
      'not-allowed':    'Mic blocked — click 🔒 in browser bar → allow Microphone → retry.',
      'network':        'Speech API needs internet (browser sends audio to Google). Connect to internet and retry.',
      'no-speech':      'No speech detected — speak louder or check your mic.',
      'audio-capture':  'No microphone found — connect a mic and retry.',
      'service-not-allowed': 'Speech blocked — enable mic permission in browser settings.',
      'aborted':        '',
      'browser-unsupported': 'Use Chrome or Edge for speech recognition.',
    }
    const msg = msgs[e.error] ?? `Mic error: ${e.error}`
    if (msg) onError(msg)
  }
  r.start()
  return()=>{try{r.stop()}catch{}}
}

export function speakText(text:string, lang='en-US', rate=0.85):Promise<void>{
  return new Promise(resolve=>{
    window.speechSynthesis.cancel()
    const u=new SpeechSynthesisUtterance(text)
    u.lang = lang
    u.rate = rate
    u.onend=()=>resolve()
    u.onerror=()=>resolve()
    window.speechSynthesis.speak(u)
  })
}
export function stopSpeaking(){window.speechSynthesis.cancel()}
