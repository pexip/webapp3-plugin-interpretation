import type { Plugin } from '@pexip/plugin-api'
import { PluginError } from './PluginError'

let pluginInstance: Plugin | null = null

export const setPlugin = (plugin: Plugin): void => {
  pluginInstance = plugin
}

export const getPlugin = (): Plugin => {
  if (pluginInstance === null) {
    throw new PluginError('Plugin not set')
  }
  return pluginInstance
}
