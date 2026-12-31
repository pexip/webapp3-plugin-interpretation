import type React from 'react'
import { useEffect } from 'react'
import { Widget } from './Widget/Widget'
import { useInterpretationContext } from './InterpretationContext/InterpretationContext'
import { setInterpretationContext } from './interpretationContext'

export const App = (): React.JSX.Element => {
  const interpretationContext = useInterpretationContext()
  const { state } = interpretationContext
  const { connected, minimized } = state

  useEffect(() => {
    setInterpretationContext(interpretationContext)
  }, [interpretationContext])

  return (
    <div data-testid="App">{connected && !minimized ? <Widget /> : null}</div>
  )
}
