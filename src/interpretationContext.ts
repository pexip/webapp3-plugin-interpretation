import type { InterpretationContextType } from './InterpretationContext/InterpretationContext'
import { PluginError } from './PluginError'

let context: InterpretationContextType | null = null

export const setInterpretationContext = (
  interpretationContext: InterpretationContextType
): void => {
  context = interpretationContext
}

export const getInterpretationContext = (): InterpretationContextType => {
  if (context === null) {
    throw new PluginError('Interpretation context not set')
  }
  return context
}
