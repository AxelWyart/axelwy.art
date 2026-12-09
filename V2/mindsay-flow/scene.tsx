import { createRoot } from 'react-dom/client'
import { Stage, type StageProps } from '@stageshow/stage'
import type { Act } from '@stageshow/act'
import './scene.source.css'

type Position = { x: number; y: number }
type Step = { phase: 'idle' | 'ready' | 'dragging' | 'placed' | 'resetting'; position: Position }

// Match the builder's 1440px coordinate system. The inset is the center of the step icon.
const pickup = { left: 145, top: 339, width: 32, height: 32 }
const insertion = { x: 1040, y: 411 }
const placedStep = { left: 896, top: 473 }
const gripInset = 32
const landed = { x: placedStep.left + gripInset, y: placedStep.top + gripInset }
const resting: Step = { phase: 'idle', position: landed }

const entry = { x: -40, y: 465 }
const cursor: StageProps<Step>['cursor'] = {
  at: entry, style: 'circle',
}

async function walkthrough(a: Act<Step>) {
  await a.wait(220)
  await a.enter('verification', { duration: 540 })
  await a.set({ phase: 'ready' })
  await a.wait(260)

  await a.drag({ x: landed.x, y: insertion.y }, (position) => {
    a.put({ phase: 'dragging', position })
  }, { duration: 1280 })

  await a.set({ phase: 'placed', position: landed })
  await a.wait(750)
  await a.move({ x: 1480, y: 618 }, { duration: 650 })
  await a.wait(1550)

  await a.set({ phase: 'resetting' })
  await a.wait(200)
  await a.set(resting)
  await a.wait(420)
  a.place(entry)
}

export function mountMindsayFlow(element: HTMLElement) {
  const root = createRoot(element)
  root.render(
    <Stage width={1440} height={960} initial={resting} poster={resting}
      script={walkthrough} cursor={cursor} play="loop" unframed accent="#2866d2">
      {({ phase, position }) => {
        const dragging = phase === 'dragging'
        const resetting = phase === 'resetting'
        const placed = phase === 'placed' || resetting

        return (
          <>
            <span className="mindsay-flow-pickup" data-target="verification" data-cursor="open"
              data-ready={phase === 'ready' || dragging || undefined} style={pickup} />
            {placed && (
              <svg className="mindsay-flow-connection" viewBox="0 0 1440 960" aria-hidden="true">
                <path d="M1040 349V473 M1040 561V685" />
              </svg>
            )}
            <svg className="mindsay-flow-insert" data-active={dragging || undefined}
              viewBox="0 0 34 34" style={{ left: insertion.x, top: insertion.y }} aria-hidden="true">
              <circle cx="17" cy="17" r="6" />
              <path d="M17 11V23M11 17H23" />
            </svg>
            {(dragging || placed) && (
              <div className="mindsay-flow-step" data-dragging={dragging || undefined}
                data-placed={placed || undefined} data-resetting={resetting || undefined}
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
