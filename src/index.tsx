import ReactDOM from 'react-dom/client'
import { registerPlugin } from '@pexip/plugin-api'
import { App } from './App'
import { ThemeProvider } from '@pexip/components'
import { InterpretationContextProvider } from './InterpretationContext/InterpretationContext'
import { PluginError } from './PluginError'
import { setPlugin } from './plugin'
import { initializeEvents } from './events'
import { initializeButton } from './button'
import { initializeIFrame } from './iframe'
import { logger } from './logger'

import '@pexip/components/src/fonts.css'
import '@pexip/components/dist/components.css'

import './i18n'

const {
  VITE_PLUGIN_NAME: pluginName,
  VITE_PLUGIN_VERSION: pluginVersion,
  VITE_GIT_HASH: gitHash,
  VITE_BUILD_DATE: buildDate
} = import.meta.env

const [majorVersion] = pluginVersion.split('.')
const version = Number(majorVersion)

logger.info(
  `Webapp3 plugin ${pluginName} v${pluginVersion} (${gitHash}, ${buildDate})`
)

const root = document.getElementById('root')
if (root === null) {
  throw new PluginError('Not found element with id=root')
}
ReactDOM.createRoot(root).render(
  <ThemeProvider colorScheme="light">
    <InterpretationContextProvider>
      <App />
    </InterpretationContextProvider>
  </ThemeProvider>
)

try {
  const plugin = await registerPlugin({
    id: pluginName,
    version
  })

  setPlugin(plugin)
  initializeEvents()
  await initializeButton()
  initializeIFrame()
} catch (error) {
  logger.error(error)
}
