import { execSync } from 'node:child_process'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import mkcert from 'vite-plugin-mkcert'
import pkg from './package.json' with { type: 'json' }

const DEFAULT_DEV_SERVER_INTERPRETER_PORT = 5173
const DEFAULT_DEV_SERVER_LISTENER_PORT = 5174
const DEFAULT_DEV_SERVER_INTERPRETER_BIDIRECTIONAL_PORT = 5175
const DEFAULT_DEV_SERVER_LISTENER_BIDIRECTIONAL_PORT = 5176

const MIN_PORT = 1
const MAX_PORT = 65535
const mainFloorVolume = 0.2

const getGitHash = (): string => {
  try {
    return execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore']
    })
      .toString()
      .trim()
  } catch {
    return 'unknown'
  }
}

const buildInfo = {
  name: pkg.name,
  version: pkg.version,
  gitHash: getGitHash(),
  buildDate: new Date().toISOString()
}

const pluginVariants = {
  interpreter: {
    role: 'interpreter',
    bidirectional: false,
    defaultPort: DEFAULT_DEV_SERVER_INTERPRETER_PORT
  },
  listener: {
    role: 'listener',
    bidirectional: false,
    defaultPort: DEFAULT_DEV_SERVER_LISTENER_PORT
  },
  'interpreter-bidirectional': {
    role: 'interpreter',
    bidirectional: true,
    defaultPort: DEFAULT_DEV_SERVER_INTERPRETER_BIDIRECTIONAL_PORT
  },
  'listener-bidirectional': {
    role: 'listener',
    bidirectional: true,
    defaultPort: DEFAULT_DEV_SERVER_LISTENER_BIDIRECTIONAL_PORT
  }
}

const {
  env: { PLUGIN_VARIANT: pluginVariant }
} = process

const isPluginVariant = (value: string): value is keyof typeof pluginVariants =>
  Object.hasOwn(pluginVariants, value)

if (pluginVariant !== undefined && !isPluginVariant(pluginVariant)) {
  throw new Error(`Unknown PLUGIN_VARIANT "${pluginVariant}"`)
}

const variant =
  pluginVariant === undefined ? undefined : pluginVariants[pluginVariant]
const defaultPort = variant?.defaultPort ?? DEFAULT_DEV_SERVER_INTERPRETER_PORT
const role = variant?.role

const reusePin = true

const interpreter =
  variant !== undefined &&
  (variant.role === 'interpreter' || variant.bidirectional)
    ? { allowChangeDirection: variant.bidirectional }
    : undefined
const listener =
  variant?.role === 'listener'
    ? { mainFloorVolume, speakToInterpretationRoom: variant.bidirectional }
    : undefined

/**
 * Languages used by explicit development variants. Without PLUGIN_VARIANT,
 * development uses public/config.json, which is also copied to production.
 *
 * Each language has its own audio conference, separate from the main room. They
 * are unrelated to the UI translations, which live in `public/locales/` and
 * follow the language selected in the web app.
 *
 * - `code`: suffix appended to the main conference alias to get the alias of the
 *   interpretation room, e.g. main room `01` + `0033` = `010033`. Infinity must
 *   accept the resulting alias, and the policies in the README expect 4 digits.
 * - `name`: label displayed in the language selector (capitalized, but not
 *   translated). It is also used to limit the languages per VMR: with the call
 *   tag `<id>?french,spanish` only those are offered. If there is no list, or
 *   none of its names match, all the languages are offered.
 */
const languages = [
  {
    code: '0033',
    name: 'french'
  },
  {
    code: '0034',
    name: 'spanish'
  }
]

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env: Partial<Record<string, string>> = loadEnv(mode, process.cwd(), '')
  const {
    VITE_DEV_SERVER_PORT: devServerPort,
    VITE_INFINITY_TARGET: infinityTarget
  } = env

  const port =
    devServerPort === undefined || devServerPort === ''
      ? defaultPort
      : Number(devServerPort)

  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new Error(
      'VITE_DEV_SERVER_PORT must be an integer between 1 and 65535'
    )
  }

  const manifestContent = {
    images: {},
    translations: {},
    plugins: [
      {
        id: pkg.name,
        src: `https://localhost:${port}`,
        sandboxValues: ['allow-same-origin']
      }
    ]
  }
  const manifest = JSON.stringify(manifestContent)

  const configContent = {
    role,
    reusePin,
    interpreter,
    listener,
    languages
  }
  const config = JSON.stringify(configContent)

  if (mode === 'development') {
    if (infinityTarget === undefined || infinityTarget === '') {
      console.error('\n❌ Configuration Error: Missing Pexip Infinity URL ❌\n')
      console.error(
        'To run the dev server, create a .env file in the project root with:\n'
      )
      console.error(
        'VITE_INFINITY_TARGET=https://your-pexip-infinity-server.com\n'
      )
      console.error(
        'See .env.example for reference or README.md for details.\n'
      )
      throw new Error('VITE_INFINITY_TARGET is not defined in .env file')
    }
  }

  return {
    base: './',
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/testSetup.ts']
    },
    build: {
      target: 'esnext'
    },

    define: {
      'import.meta.env.VITE_PLUGIN_NAME': JSON.stringify(buildInfo.name),
      'import.meta.env.VITE_PLUGIN_VERSION': JSON.stringify(buildInfo.version),
      'import.meta.env.VITE_GIT_HASH': JSON.stringify(buildInfo.gitHash),
      'import.meta.env.VITE_BUILD_DATE': JSON.stringify(buildInfo.buildDate)
    },

    plugins: [
      mkcert(),
      {
        name: 'version-file',
        apply: 'build',
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'version.json',
            source: JSON.stringify(buildInfo, null, '\t')
          })
        }
      },
      // Inline manifest.json: serve in dev
      {
        name: 'inline-manifest',
        apply: 'serve', // only during dev
        configureServer(server) {
          server.middlewares.use(
            '/webapp3/branding/manifest.json',
            (req, res) => {
              res.setHeader('Content-Type', 'application/json')
              res.end(manifest)
            }
          )
        }
      },
      // Only explicit variants override public/config.json during development.
      {
        name: 'inline-config',
        apply: 'serve', // only during dev
        configureServer(server) {
          if (variant === undefined) {
            return
          }
          server.middlewares.use('/config.json', (req, res) => {
            res.setHeader('Content-Type', 'application/json')
            res.end(config)
          })
        }
      }
    ],

    server: {
      open: '/webapp3/',
      allowedHosts: ['localhost'],
      port,
      strictPort: true,
      proxy: {
        '/api': {
          target: infinityTarget,
          changeOrigin: true,
          secure: false
        },
        '/webapp3': {
          target: infinityTarget,
          changeOrigin: true,
          secure: false
        }
      }
    }
  }
})
