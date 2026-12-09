import { createRoot } from 'react-dom/client'
import { Stage, type StageProps } from '@stageshow/stage'
import { Connector } from '@stageshow/motion/Connector'
import type { Act } from '@stageshow/act'
import './scene.source.css'

type Step = { active: '' | 'api' | 'condition' | 'answer'; trace: number }
const resting: Step = { active: '', trace: 0 }

// These targets register the walkthrough against the existing 832px builder artwork.
const boxes = {
  test: { left: 603, top: 135, width: 27, height: 14 },
  api: { left: 478, top: 171, width: 103, height: 77 },
  condition: { left: 478, top: 293, width: 103, height: 40 },
  answer: { left: 312, top: 378, width: 104, height: 41 },
  apiOut: { left: 529, top: 249, width: 0, height: 0 },
  conditionIn: { left: 529, top: 293, width: 0, height: 0 },
  branchStart: { left: 529, top: 338, width: 0, height: 0 },
  branchLabel: { left: 364, top: 345, width: 0, height: 0 },
  branchEnd: { left: 364, top: 358, width: 0, height: 0 },
  answerIn: { left: 364, top: 378, width: 0, height: 0 },
}

const cursor: StageProps<Step>['cursor'] = {
  at: { x: 694, y: 145 }, style: 'circle', ripple: true,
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
  await a.move({ x: 708, y: 426 }, { duration: 480 })
  await a.set(resting)
  await a.wait(240)
  a.mark('settled')
}

export function mountMindsayFlow(element: HTMLElement) {
  const root = createRoot(element)
  root.render(
    <Stage width={832} height={592.5} initial={resting} poster={resting}
      script={walkthrough} cursor={cursor} play="once" unframed accent="#2866d2">
      {(step, rect) => {
        const point = (name: keyof typeof boxes) => {
          const box = rect(name)
          return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
        }
        return (
          <>
            {Object.entries(boxes).map(([name, box]) => (
              <span className="mindsay-flow-target" data-target={name}
                data-active={step.active === name || undefined} key={name}
                style={box} />
            ))}
            <Connector className="mindsay-flow-connector" show={step.trace >= 1}
              from={point('apiOut')} to={point('conditionIn')} route="straight" dots="none" />
            <Connector className="mindsay-flow-connector" show={step.trace >= 2}
              from={point('branchStart')} to={point('branchLabel')} route="h" radius={5} dots="none" />
            <Connector className="mindsay-flow-connector" show={step.trace >= 3}
              from={point('branchEnd')} to={point('answerIn')} route="straight" dots="end" />
          </>
        )
      }}
    </Stage>
  )
  return () => root.unmount()
}
