import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import serveStatic from 'serve-static'
import { defineConfig, normalizePath } from 'vite'

const require = createRequire(import.meta.url)
const { loadEnv } = require('./config/load-env.cjs')
const browserTargets = [
  'chrome109',
  'edge119',
  'firefox120',
  'safari15.6',
  'ios15.6',
]
const browserSettings = [
  'REACT_APP_AUTH0_DOMAIN',
  'REACT_APP_AUTH0_CLIENT_ID',
  'REACT_APP_AUTH0_AUDIENCE',
  'REACT_APP_DICTIONARY_API_URL',
  'REACT_APP_ENABLE_HISTORICAL_MAPS',
  'REACT_APP_MEDIA_GALLERY_ENABLED',
  'REACT_APP_CORRECTIONS_EMAIL',
  'REACT_APP_INFO_EMAIL',
  'REACT_APP_SENTRY_DSN',
  'REACT_APP_GA_TRACKING_ID',
] as const satisfies readonly `REACT_APP_${string}`[]

export default defineConfig(({ mode, command }) => {
  const env: NodeJS.ProcessEnv = loadEnv(mode)
  const useHttps = command === 'serve' && env.HTTPS === 'true'
  if (useHttps && Boolean(env.SSL_CRT_FILE) !== Boolean(env.SSL_KEY_FILE)) {
    throw new Error('Set both SSL_CRT_FILE and SSL_KEY_FILE for local HTTPS.')
  }
  const port = Number(env.PORT ?? 3000)
  const allowedHosts: string[] = []
  if (env.HOST) allowedHosts.push(env.HOST)
  if (env.CODESPACE_NAME && env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN) {
    allowedHosts.push(
      `${env.CODESPACE_NAME}-${port}.${env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`,
    )
  }
  const define = Object.fromEntries(
    browserSettings.map((key) => [
      `process.env.${key}`,
      JSON.stringify(env[key]) ?? 'undefined',
    ]),
  )
  return {
    envPrefix: [],
    define: { ...define, 'process.env.PUBLIC_URL': '""' },
    plugins: [
      react(),
      useHttps && !env.SSL_CRT_FILE && basicSsl(),
      env.REACT_APP_ENABLE_HISTORICAL_MAPS === 'true' && {
        name: 'ebl-dev-historical-maps',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use(
            '/historical-maps',
            serveStatic(resolve('public/historical-maps'), {
              index: false,
              dotfiles: 'deny',
            }),
          )
          server.middlewares.use(
            '/historical-maps',
            serveStatic(resolve('.historical-map-assets'), {
              index: false,
              dotfiles: 'deny',
            }),
          )
        },
      },
    ],
    resolve: {
      tsconfigPaths: true,
      alias: [
        { find: /^stream$/, replacement: require.resolve('stream-browserify') },
        { find: /^events$/, replacement: require.resolve('events/') },
      ],
    },
    css: {
      preprocessorOptions: {
        sass: { quietDeps: true, loadPaths: [process.cwd()] },
      },
    },
    server: {
      host: env.HOST ?? '0.0.0.0',
      allowedHosts,
      port,
      strictPort: true,
      https:
        useHttps && env.SSL_CRT_FILE && env.SSL_KEY_FILE
          ? {
              cert: readFileSync(env.SSL_CRT_FILE),
              key: readFileSync(env.SSL_KEY_FILE),
            }
          : undefined,
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem,key,p12,pfx,cer,der}',
          '.npmrc',
          '.yarnrc.yml',
          '**/.git/**',
          '**/.historical-map-assets/**',
          ...[env.SSL_CRT_FILE, env.SSL_KEY_FILE]
            .filter((file): file is string => Boolean(file))
            .map((file) => normalizePath(resolve(file))),
        ],
      },
    },
    build: {
      license: { fileName: 'third-party-licenses.md' },
      outDir: 'build',
      assetsDir: 'static',
      assetsInlineLimit: 0,
      target: browserTargets,
      cssTarget: browserTargets,
      sourcemap: env.GENERATE_SOURCEMAP === 'true',
    },
  }
})
