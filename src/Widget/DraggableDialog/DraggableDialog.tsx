import type React from 'react'
import { useRef } from 'react'
import { Box, BoxHeader, Icon, IconTypes, Tooltip } from '@pexip/components'
import { getIFramePosition, moveIFrame } from '../../iframe'
import { showDisconnectPrompt } from '../../prompts'
import { useInterpretationContext } from '../../InterpretationContext/InterpretationContext'
import { logger } from '../../logger'
import { useTranslation } from 'react-i18next'

import './DraggableDialog.scss'

const PRIMARY_BUTTON = 0
const PRIMARY_BUTTON_PRESSED = 1
const NO_DISTANCE = 0

interface DragStart {
  left: number
  top: number
  clientX: number
  clientY: number
  screenX: number
  screenY: number
  scale?: number
}

interface DraggableDialogProps {
  title: string
  children: React.JSX.Element
}

export const DraggableDialog = (
  props: DraggableDialogProps
): React.JSX.Element => {
  const { minimize } = useInterpretationContext()

  const { t } = useTranslation()

  const dragStart = useRef<DragStart>(null)

  // While a mouse button is held, the browser sends the events to the iframe
  // where the press started, even outside its bounds, and not to the parent.
  const startDragging = (
    event: React.PointerEvent<HTMLButtonElement>
  ): void => {
    // Only the primary button can start a drag operation
    if (event.button !== PRIMARY_BUTTON) return
    const { clientX, clientY, screenX, screenY } = event
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart.current = {
      ...getIFramePosition(),
      clientX,
      clientY,
      screenX,
      screenY
    }
  }

  // Use screen coordinates because the client ones are relative to the iframe
  // that is being moved, so they make it shake if they lag behind it.
  const drag = (event: React.PointerEvent<HTMLButtonElement>): void => {
    const { current: start } = dragStart
    if (
      start === null ||
      event.buttons !== PRIMARY_BUTTON_PRESSED ||
      !event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      return
    }
    const x = event.screenX - start.screenX
    const y = event.screenY - start.screenY
    if (start.scale === undefined) {
      // Some browsers don't apply the page zoom to the screen coordinates. The
      // iframe hasn't moved yet, so both distances are comparable.
      const screenDistance = Math.hypot(x, y)
      const clientDistance = Math.hypot(
        event.clientX - start.clientX,
        event.clientY - start.clientY
      )
      if (screenDistance === NO_DISTANCE || clientDistance === NO_DISTANCE) {
        return
      }
      start.scale = screenDistance / clientDistance
    }
    moveIFrame(start.left + x / start.scale, start.top + y / start.scale)
  }

  return (
    <Box className="DraggableDialog">
      <BoxHeader className="Header">
        <button
          className="DraggableButton"
          onPointerDown={startDragging}
          onPointerMove={drag}
        >
          <Icon source={IconTypes.IconDraggable} />
        </button>

        <span className="Title">{props.title}</span>

        <Tooltip text={t('hideDialog', 'Hide dialog')} position="bottomLeft">
          <Icon
            className="Minimize"
            source={IconTypes.IconMinus}
            onClick={() => {
              minimize(true)
            }}
          />
        </Tooltip>

        <Tooltip
          text={t('disconnectPrompt.title', 'Leave interpretation')}
          position="bottomLeft"
        >
          <Icon
            className="Close"
            source={IconTypes.IconClose}
            onClick={() => {
              showDisconnectPrompt().catch(logger.error)
            }}
          />
        </Tooltip>
      </BoxHeader>
      {props.children}
    </Box>
  )
}
