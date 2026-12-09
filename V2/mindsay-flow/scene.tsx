import { createRoot } from 'react-dom/client'
import { Stage, type StageProps } from '@stageshow/stage'
import type { Act } from '@stageshow/act'
import './scene.source.css'

type Step = { active: '' | 'api' | 'condition' | 'answer'; trace: number }
const resting: Step = { active: '', trace: 0 }

// Coordinates use the same 1440px design width as the HTML builder.
const boxes = {
  test: { left: 1244, top: 32, width: 75, height: 36 },
  api: { left: 896, top: 129, width: 288, height: 219 },
  condition: { left: 896, top: 473, width: 288, height: 112 },
  answer: { left: 434, top: 709, width: 288, height: 112 },
}

const cursor: StageProps<Step>['cursor'] = {
  at: { x: 1210, y: 81 }, style: 'circle', ripple: true,
}

async function walkthrough(a: Act<Step>) {
  a.mark('poster')
  await a.wait(500)
  await a.enter('test', { duration: 540 })
  await a.click()
  a.mark('api-check')
  await a.set({ active: 'api', trace: 1 })
  await a.wait(720)
  a.mark('condition')
  await a.set({ active: 'condition', trace: 2 })
  await a.wait(690)
  await a.set({ trace: 3 })
  await a.wait(420)
  await a.set({ active: 'answer' })
  a.mark('reply')
  await a.wait(1350)
  await a.move({ x: 1210, y: 840 }, { duration: 480 })
  await a.set(resting)
  await a.wait(240)
  a.mark('settled')
}

export function mountMindsayFlow(element: HTMLElement) {
  const root = createRoot(element)
  root.render(
    <Stage width={1440} height={960} initial={resting} poster={resting}
      script={walkthrough} cursor={cursor} play="once" unframed accent="#2866d2">
      {(step) => (
        <>
          <svg className="mindsay-flow-trace" viewBox="0 0 1440 960" aria-hidden="true">
            <path pathLength="1" data-on={step.trace >= 1 || undefined} d="M1040 349V473" />
            <path pathLength="1" data-on={step.trace >= 2 || undefined} d="M1040 585V593Q1040 599 1032 599H590Q578 599 578 611V615" />
            <path pathLength="1" data-on={step.trace >= 3 || undefined} d="M578 655V709" />
          </svg>
          {Object.entries(boxes).map(([name, box]) => (
            <span className="mindsay-flow-target" data-target={name}
              data-active={step.active === name || undefined} key={name}
              style={box} />
          ))}
        </>
      )}
    </Stage>
  )
  return () => root.unmount()
}
