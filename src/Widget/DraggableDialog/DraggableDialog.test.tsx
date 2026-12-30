import type { ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DraggableDialog } from './DraggableDialog'
import { moveIFrame } from '../../iframe'

vi.mock('@pexip/components', () => ({
  Box: (props: { children: ReactNode }) => <div>{props.children}</div>,
  BoxHeader: (props: { children: ReactNode }) => <div>{props.children}</div>,
  Tooltip: (props: { children: ReactNode }) => <div>{props.children}</div>,
  Icon: () => <span />,
  IconTypes: {}
}))

vi.mock('../../iframe', () => ({
  getIFramePosition: () => ({ left: IFRAME_LEFT, top: IFRAME_TOP }),
  moveIFrame: vi.fn()
}))

vi.mock('../../InterpretationContext/InterpretationContext', () => ({
  useInterpretationContext: () => ({ minimize: vi.fn() })
}))

vi.mock('../../prompts', () => ({ showDisconnectPrompt: vi.fn() }))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback: string) => fallback
  })
}))

interface Distance {
  x?: number
  y?: number
}

const IFRAME_LEFT = 200
const IFRAME_TOP = 100
const CLIENT_X = 20
const CLIENT_Y = 10
const SCREEN_X = 500
const SCREEN_Y = 300

const NO_DISTANCE = 0
const SHORT_DISTANCE = 10
const LONG_DISTANCE_X = 40
const LONG_DISTANCE_Y = 50

const PRIMARY_BUTTON = 0
const SECONDARY_BUTTON = 2
const NO_BUTTONS_PRESSED = 0
const PRIMARY_BUTTON_PRESSED = 1
const SECONDARY_BUTTON_PRESSED = 2

const pointerId = 1

describe('DraggableDialog', () => {
  let button: HTMLElement = document.createElement('button')

  beforeEach(() => {
    vi.clearAllMocks()
    render(
      <DraggableDialog title="Interpretation">
        <div>Content</div>
      </DraggableDialog>
    )
    button = screen.getByRole('button')

    // jsdom doesn't implement pointer capture
    const captured = new Set<number>()
    button.setPointerCapture = (id) => {
      captured.add(id)
    }
    button.hasPointerCapture = (id) => captured.has(id)
  })

  const press = (): void => {
    fireEvent.pointerDown(button, {
      pointerId,
      button: PRIMARY_BUTTON,
      buttons: PRIMARY_BUTTON_PRESSED,
      clientX: CLIENT_X,
      clientY: CLIENT_Y,
      screenX: SCREEN_X,
      screenY: SCREEN_Y
    })
  }

  // The distances are relative to the point where the button was pressed
  const move = (
    client: Distance,
    screen: Distance,
    buttons = PRIMARY_BUTTON_PRESSED
  ): void => {
    fireEvent.pointerMove(button, {
      pointerId,
      buttons,
      clientX: CLIENT_X + (client.x ?? NO_DISTANCE),
      clientY: CLIENT_Y + (client.y ?? NO_DISTANCE),
      screenX: SCREEN_X + (screen.x ?? NO_DISTANCE),
      screenY: SCREEN_Y + (screen.y ?? NO_DISTANCE)
    })
  }

  it('follows the mouse even if the iframe coordinates lag behind', () => {
    const lag = 999
    press()
    move({ x: SHORT_DISTANCE }, { x: SHORT_DISTANCE })
    expect(moveIFrame).toHaveBeenLastCalledWith(
      IFRAME_LEFT + SHORT_DISTANCE,
      IFRAME_TOP
    )

    move({ x: lag, y: -lag }, { x: LONG_DISTANCE_X, y: LONG_DISTANCE_Y })
    expect(moveIFrame).toHaveBeenLastCalledWith(
      IFRAME_LEFT + LONG_DISTANCE_X,
      IFRAME_TOP + LONG_DISTANCE_Y
    )
  })

  it('compensates the page zoom in the screen coordinates', () => {
    const zoom = 1.5
    press()
    move({ x: SHORT_DISTANCE }, { x: SHORT_DISTANCE * zoom })
    move({}, { x: LONG_DISTANCE_X * zoom, y: LONG_DISTANCE_Y * zoom })

    expect(moveIFrame).toHaveBeenLastCalledWith(
      IFRAME_LEFT + LONG_DISTANCE_X,
      IFRAME_TOP + LONG_DISTANCE_Y
    )
  })

  it('does not move the iframe once the button is released', () => {
    press()
    fireEvent.pointerUp(button, {
      pointerId,
      button: PRIMARY_BUTTON,
      buttons: NO_BUTTONS_PRESSED
    })
    move({ x: SHORT_DISTANCE }, { x: SHORT_DISTANCE }, NO_BUTTONS_PRESSED)

    expect(moveIFrame).not.toHaveBeenCalled()
  })

  it('does not move the iframe with a secondary button', () => {
    fireEvent.pointerDown(button, {
      pointerId,
      button: SECONDARY_BUTTON,
      buttons: SECONDARY_BUTTON_PRESSED
    })
    move({ x: SHORT_DISTANCE }, { x: SHORT_DISTANCE }, SECONDARY_BUTTON_PRESSED)

    expect(moveIFrame).not.toHaveBeenCalled()
  })

  it('does not move the iframe if the press started elsewhere', () => {
    move({ x: SHORT_DISTANCE }, { x: SHORT_DISTANCE })

    expect(moveIFrame).not.toHaveBeenCalled()
  })
})
