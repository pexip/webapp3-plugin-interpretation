import type { InfinityParticipant } from '@pexip/plugin-api'
import { PluginError } from './PluginError'

let user: InfinityParticipant | null = null

export const setUser = (participant: InfinityParticipant): void => {
  user = participant
}

export const getUser = (): InfinityParticipant => {
  if (user === null) {
    throw new PluginError('User not set')
  }
  return user
}
