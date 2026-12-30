import React, { type ReactNode } from 'react'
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
  getIFramePosition: () => ({ left: 200, top: 100 }),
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

const pointerId = 1

describe('DraggableDialog', () => {
  let button: HTMLElement

  beforeEach(() => {
    vi.clearAllMocks()
    render(
      <DraggableDialog title="Interpretation">
        <div>Content</div>
      </DraggableDialog>
    )
    button = screen.getByRole('button')

    // jsdom doesn't implement pointer capture
    let captured: number | undefined
    button.setPointerCapture = (id) => {
      captured = id
    }
    button.hasPointerCapture = (id) => captured === id
  })

  const press = (): void => {
    fireEvent.pointerDown(button, {
      pointerId,
      button: 0,
      buttons: 1,
      clientX: 20,
      clientY: 10,
      screenX: 500,
      screenY: 300
    })
  }

  const move = (
    [clientX, clientY]: [number, number],
    [screenX, screenY]: [number, number],
    buttons = 1
  ): void => {
    fireEvent.pointerMove(button, {
      pointerId,
      buttons,
      clientX,
      clientY,
      screenX,
      screenY
    })
  }

  it('follows the mouse even if the iframe coordinates lag behind', () => {
    press()
    move([30, 10], [510, 300])
    expect(moveIFrame).toHaveBeenLastCalledWith(210, 100)

    move([999, -999], [540, 350])
    expect(moveIFrame).toHaveBeenLastCalledWith(240, 150)
  })

  it('compensates the page zoom in the screen coordinates', () => {
    press()
    move([30, 10], [515, 300])
    move([20, 10], [530, 360])

    expect(moveIFrame).toHaveBeenLastCalledWith(220, 140)
  })

  it('does not move the iframe once the button is released', () => {
    press()
    fireEvent.pointerUp(button, { pointerId, button: 0, buttons: 0 })
    move([30, 10], [510, 300], 0)

    expect(moveIFrame).not.toHaveBeenCalled()
  })

  it('does not move the iframe with a secondary button', () => {
    fireEvent.pointerDown(button, { pointerId, button: 2, buttons: 2 })
    move([30, 10], [510, 300], 2)

    expect(moveIFrame).not.toHaveBeenCalled()
  })

  it('does not move the iframe if the press started elsewhere', () => {
    move([30, 10], [510, 300])

    expect(moveIFrame).not.toHaveBeenCalled()
  })
})
