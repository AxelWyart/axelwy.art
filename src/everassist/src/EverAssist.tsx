import { Stage } from '../kit/stage'
import type { Act } from '../kit/act'
import { Row } from '../kit/parts/Row'
import { Roll } from '../kit/motion/Roll'
import { Stream } from '../kit/motion/Stream'
import './everassist.css'

const prompt = 'What is your home address?'
const address = '42 Rue Victor Hugo, Paris, 75012'
const routerPrompt = 'Can you give me your router model?'
const question = 'Where is the model number?'
const answer = 'Look for “Model” or “Model No.” on the label on the back or bottom of the router.'
const count = (text: string) => text.split(' ').length

type Scene = {
  frame: 'ask' | 'detected' | 'assist' | 'speaking' | 'waiting' | 'caller' | 'captured'
    | 'router' | 'model' | 'listening' | 'expanded' | 'thinking' | 'answer'
  seconds: number
  heard: number
  draft: string
  words: number
}
const initial: Scene = { frame: 'ask', seconds: 54, heard: 0, draft: '', words: 0 }
export const frames: Record<Scene['frame'], Scene> = {
  ask: initial,
  detected: { ...initial, frame: 'detected' },
  assist: { ...initial, frame: 'assist' },
  speaking: { ...initial, frame: 'speaking', seconds: 56, heard: 3 },
  waiting: { ...initial, frame: 'waiting', seconds: 58 },
  caller: { ...initial, frame: 'caller', seconds: 60, heard: 4 },
  captured: { ...initial, frame: 'captured', seconds: 62 },
  router: { ...initial, frame: 'router', seconds: 63 },
  model: { ...initial, frame: 'model', seconds: 65, heard: 5 },
  listening: { ...initial, frame: 'listening', seconds: 67 },
  expanded: { ...initial, frame: 'expanded', seconds: 71, draft: question },
  thinking: { ...initial, frame: 'thinking', seconds: 73 },
  answer: { ...initial, frame: 'answer', seconds: 77, words: count(answer) },
}
export type Frame = keyof typeof frames
export type Playback = 'still' | 'play' | 'settle'
const rest = { x: 410, y: 680 }

function show(a: Act<Scene>, frame: Frame) {
  a.mark(frame)
  a.put({ frame, heard: 0 })
}

// Let the cadence follow the words, with room for a breath between speakers.
async function speak(a: Act<Scene>, frame: 'speaking' | 'caller' | 'model', pauses: number[]) {
  show(a, frame)
  for (const [i, pause] of pauses.entries()) {
    a.put({ heard: i + 1 })
    await a.wait(pause)
  }
}

async function call(a: Act<Scene>) {
  show(a, 'assist')
  await a.move({ x: 410, y: 124 }, { duration: 450 })
  a.place(rest)
  await a.wait(1080)
  await speak(a, 'speaking', [360, 260, 380, 480, 820])
  show(a, 'waiting')
  await a.wait(1350)
  await speak(a, 'caller', [600, 370, 430, 680, 570, 880])
  show(a, 'captured')
  await a.wait(1250)

  show(a, 'router')
  await a.wait(1180)
  await speak(a, 'model', [310, 280, 300, 240, 310, 470, 750])
  show(a, 'listening')
  await a.wait(1050)

  await a.enter({ at: 'question', x: .48, y: .55 }, { duration: 580 })
  await a.wait(140)
  await a.click()
  show(a, 'expanded')
  await a.move({ x: 404, y: a.center('question').y - 58 }, { duration: 510 })
  await a.wait(230)
  await a.type('draft', question, { interval: 82 })
  await a.wait(370)
  await a.enter('send', { duration: 450 })
  await a.wait(160)
  await a.click()
  a.put({ draft: '' })
  show(a, 'thinking')
  await a.move({ x: 410, y: a.center('question').y + 22 }, { duration: 400 })
  a.place(rest)
  await a.wait(1180)
  show(a, 'answer')
  await a.wait(140)
  for (let i = 1; i <= count(answer); i++) {
    a.put({ words: i })
    await a.wait(112)
  }
  await a.wait(4500)
}

// Start the call clock only after the agent accepts the detected call.
async function walkthrough(a: Act<Scene>) {
  show(a, 'ask')
  await a.wait(1350)
  show(a, 'detected')
  await a.wait(930)
  await a.enter('accept', { duration: 550 })
  await a.wait(180)
  await a.click()

  let finished = false
  await Promise.all([
    call(a).finally(() => { finished = true }),
    (async () => {
      while (!finished) {
        await a.wait(1000)
        if (!finished) a.put(s => ({ seconds: s.seconds + 1 }))
      }
    })(),
  ])
  a.mark('restart')
  await a.wait(190)
  a.put(initial)
  await a.wait(720)
}

const art = import.meta.glob<string>(
  './art/{back,phone,down,link,checked,intent,select,right,expand,circle,turn,bolt,ring,assist,hint,share,plus,mic,history,menu,fullscreen,edit,up,info}.svg',
  { eager: true, import: 'default' },
)
function Icon({ name }: { name: string }) {
  return <img className={'ea-icon ea-' + name} src={art['./art/' + name + '.svg']} alt="" draggable={false} />
}

// The original Ask surface and call banner, without the browser masthead.
function Intro() {
  return <div className="ea-intro">
    <div className="ea-top">
      <div className="ea-title">Ask</div>
      <span className="ea-idle">
        <svg width="130" height="32" fill="none" aria-hidden="true">
          <rect x=".5" y=".5" width="129" height="31" rx="15.5" stroke="currentColor" pathLength="72" strokeDasharray="1 1" />
        </svg>
        No interaction<Icon name="hint" />
      </span>
      <Icon name="edit" />
    </div>
    <div className="ea-alert">
      <span className="ea-avatar"><Icon name="ring" /></span>
      <div>Call detected<span>AudioBridge</span></div>
      <span className="ea-accept" data-target="accept" data-cursor="pointer">Assist<Icon name="assist" /></span>
    </div>
    <div className="ea-greeting">Hello David, what can<br />we help you with today?</div>
    <div className="ea-actions">
      {['Summarize case', 'Suggest next step', 'Draft reply', 'Find answer'].map(action =>
        <Row key={action} pad={7} lead={<Icon name="bolt" />} title={action}><Icon name="share" /></Row>)}
    </div>
  </div>
}

function Prompt({ text, heard }: { text: string; heard: number }) {
  return <span className="ea-prompt">
    {text.split(' ').map((word, i) =>
      <span key={i} data-heard={i < heard}>{i ? ' ' : ''}{word}</span>)}
  </span>
}

function Header({ seconds }: { seconds: number }) {
  const pad = (value: number) => String(value).padStart(2, '0')
  const digits = pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60)
  return <div className="ea-top">
    <div className="ea-title"><Icon name="back" />Assist</div>
    <div className="ea-call">
      <span><Icon name="phone" /></span>Call<b>∙</b>
      <time className="ea-clock" dateTime={'PT' + seconds + 'S'}>
        {Array.from(digits, (digit, i) => <Roll key={i}>{digit}</Roll>)}
      </time>
      <Icon name="down" />
    </div>
  </div>
}

function Manual() {
  return <span className="ea-source"><Icon name="link" />User manual</span>
}

function Wave() {
  return <span className="ea-wave"><i /><i /><i /><i /></span>
}

const statuses = {
  assist: 'Listening for this…',
  speaking: 'Agent speaking…',
  waiting: 'Awaiting reply…',
  caller: 'Caller speaking…',
  captured: 'Address captured',
}

function Listening({ frame }: { frame: Frame }) {
  const active = frame in statuses ? frame : 'assist'
  return <div className="ea-controls">
    <div className="ea-tools">
      <span className="ea-listening">
        <span className="ea-audio" data-captured={frame === 'captured'}>
          <Wave /><Icon name="checked" />
        </span>
        <span className="ea-status">
          {Object.entries(statuses).map(([step, text]) =>
            <span key={step} data-active={step === active}>{text}</span>)}
        </span>
      </span>
      <span>Skip</span>
    </div>
    <div className="ea-sources">
      <Manual /><span className="ea-source"><Icon name="link" />KB-2392</span>
    </div>
  </div>
}

function Guidance({ scene, next }: { scene: Scene; next: boolean }) {
  const captured = next || scene.frame === 'captured'
  const replying = scene.frame === 'caller'
  const routerStatus = scene.frame === 'model' ? 'speaking' : scene.frame === 'listening' ? 'waiting' : 'assist'
  return <div className="ea-guide">
    <div className="ea-row">Customer intent
      <div className="ea-topic"><Icon name="intent" />Internet issue<Icon name="select" /></div>
    </div>
    <div className="ea-row">Compliance checks
      <div className="ea-check"><span>2 required</span><Icon name="right" /></div>
    </div>
    <div className="ea-row">Next steps
      <div className="ea-progress"><span><Roll>{next ? '2' : '1'}</Roll>/4</span><Icon name="expand" /></div>
    </div>
    <div className="ea-step ea-address" data-done={captured} data-reply={replying || captured}>
      <Icon name="circle" /><Icon name="checked" />
      Service address
      <div className="ea-copy">
        <Prompt text={prompt} heard={scene.frame === 'speaking' ? scene.heard : 0} />
        <span className="ea-result">
          <Icon name="turn" />
          <Stream text={address} count={captured ? count(address) : replying ? scene.heard : 0} />
        </span>
      </div>
      <Listening frame={next ? 'captured' : scene.frame} />
    </div>
    <div className="ea-step ea-router">
      <Icon name="circle" />Ask for router model
      <div className="ea-copy">
        <Prompt text={routerPrompt} heard={scene.frame === 'model' ? scene.heard : 0} />
      </div>
      <Listening frame={routerStatus} />
    </div>
    <div className="ea-step">
      <Icon name="circle" />Connection status
      <div className="ea-copy">Can you verify the connection status on your router screen?</div>
    </div>
    <div className="ea-step">
      <Icon name="circle" />Signal diagnostics
      <div className="ea-copy">Can you check whether the router signal light is blinking red or staying solid white?</div>
    </div>
  </div>
}

function Composer({ scene }: { scene: Scene }) {
  const { frame, draft, words } = scene
  const sent = frame === 'thinking' || frame === 'answer'
  return <div className="ea-composer" data-sent={sent}>
    <div className="ea-field">
      <div className="ea-empty">
        Ask any question
        <div><Icon name="plus" /><Icon name="mic" /></div>
      </div>
      <div className="ea-toolbar">
        <Icon name="history" /><Icon name="menu" /><Icon name="fullscreen" /><Icon name="edit" />
      </div>
      <div className="ea-thread">
        <div className="ea-message">{question}</div>
        <div className="ea-reply">
          <div className="ea-search"><Icon name="intent" /><span>Checking the user manual…</span></div>
          <Stream text={answer} count={words} />
          <div className="ea-reference" data-ready={words === count(answer)}><Manual /></div>
        </div>
      </div>
      <div className="ea-question" data-target="question" data-cursor="ibeam" data-filled={!!draft}>
        <span className="ea-draft">{draft}</span>
        <span className="ea-placeholder">Ask about this issue…</span>
        <span className="ea-submit" data-target="send" data-cursor="pointer"><Icon name="up" /></span>
      </div>
    </div>
    <div className="ea-surface ea-voice"><Wave /></div>
  </div>
}

// Let an interrupted preview settle back to the Ask screen.
const settle = (a: Act<Scene>) => a.wait(720)
export function EverAssist({ playback, full = false, poster = playback === 'play' ? 'answer' : 'ask' }: {
  playback: Playback; full?: boolean; poster?: Frame
}) {
  return <Stage<Scene> width={360} height={full ? 894 : 756}
    initial={initial} poster={frames[poster]} script={playback === 'play' ? walkthrough : playback === 'settle' ? settle : undefined}
    cursor={{ at: rest, style: 'real', idle: false }} className="everassist"
    unframed fidelity="realistic" play={playback === 'play' ? 'loop' : 'once'} tokens={{ '--ss-font': 'EverInter, sans-serif', '--ss-text-strong': '#12123f' }}>
    {s => {
      const intro = s.frame === 'ask' || s.frame === 'detected'
      const open = ['expanded', 'thinking', 'answer'].includes(s.frame)
      const next = ['router', 'model', 'listening'].includes(s.frame) || open
      return <div className="ea-panel" data-full={full} data-frame={s.frame} data-intro={intro} data-next={next} data-open={open}>
        <Intro />
        <div className="ea-guided">
          <Header seconds={s.seconds} />
          <Guidance scene={s} next={next} />
        </div>
        <Composer scene={s} />
        <div className="ea-notice">AI-generated content may be incorrect.<Icon name="info" /></div>
      </div>
    }}
  </Stage>
}
