import { createRoot } from 'react-dom/client'
import { Stage, type StageProps } from '@stageshow/stage'
import type { Act } from '@stageshow/act'
import './scene.source.css'

type Position = { x: number; y: number }
type Step = { phase: 'idle' | 'ready' | 'dragging' | 'placed'; position: Position }

// Match the builder's 1440px coordinate system. The inset is the center of the step icon.
const pickup = { left: 145, top: 339, width: 32, height: 32 }
const slot = { left: 896, top: 367, width: 288, height: 88 }
const gripInset = 32
const destination = { x: slot.left + gripInset, y: slot.top + gripInset }
const resting: Step = { phase: 'idle', position: destination }

const cursor: StageProps<Step>['cursor'] = {
  at: { x: -40, y: 465 }, style: 'circle',
}

async function walkthrough(a: Act<Step>) {
  await a.wait(220)
  await a.enter('verification', { duration: 540 })
  await a.set({ phase: 'ready' })
  await a.wait(260)

  await a.drag(destination, (position) => {
    a.put({ phase: 'dragging', position })
  }, { duration: 1280 })

  await a.set({ phase: 'placed', position: destination })
  await a.wait(750)
  await a.move({ x: 1480, y: 518 }, { duration: 650 })
}

export function mountMindsayFlow(element: HTMLElement) {
  const root = createRoot(element)
  root.render(
    <Stage width={1440} height={960} initial={resting} poster={resting}
      script={walkthrough} cursor={cursor} play="once" unframed accent="#2866d2">
      {({ phase, position }) => {
        const dragging = phase === 'dragging'
        const placed = phase === 'placed'
        const hovering = dragging && Math.abs(position.x - destination.x) < 110

        return (
          <>
            <span className="mindsay-flow-pickup" data-target="verification" data-cursor="open"
              data-ready={phase === 'ready' || dragging || undefined} style={pickup} />
            <span className="mindsay-flow-slot" data-visible={dragging || undefined}
              data-hovering={hovering || undefined} style={slot} />
            {placed && (
              <svg className="mindsay-flow-connection" viewBox="0 0 1440 960" aria-hidden="true">
                <path d="M1040 349V367 M1040 455V473" />
              </svg>
            )}
            {(dragging || placed) && (
              <div className="mindsay-flow-step" data-dragging={dragging || undefined}
                data-placed={placed || undefined}
                style={{ left: position.x - gripInset, top: position.y - gripInset }}>
                <div className="mindsay-flow-step-header">
                  <svg width="32" height="32" aria-hidden="true">
                    <use href="/V2/mindsay-flow/icons.svg#verify" />
                  </svg>
                  <span>Data verification</span>
                </div>
                <p>Verify the order details</p>
              </div>
            )}
          </>
        )
      }}
    </Stage>
  )
  return () => root.unmount()
}
