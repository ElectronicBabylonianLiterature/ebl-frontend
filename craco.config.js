const fs = require('fs')
const path = require('path')

const isFastDev = process.env.FAST_DEV === 'true'
const sourceDirectory = path.resolve(__dirname, 'src')

const {
  sitemapScriptPaths,
  coverageThreshold,
} = require('./config/jest-coverage.cjs')

function configureResolve(webpackConfig) {
  webpackConfig.resolve = webpackConfig.resolve || {}
  webpackConfig.resolve.fallback = {
    ...(webpackConfig.resolve.fallback || {}),
    stream: require.resolve('stream-browserify'),
  }
  webpackConfig.resolve.modules = Array.from(
    new Set([
      ...(webpackConfig.resolve.modules || ['node_modules']),
      sourceDirectory,
    ]),
  )
}

function pluginName(plugin) {
  return plugin?.constructor?.name
}

function configurePlugins(webpackConfig) {
  if (!Array.isArray(webpackConfig.plugins)) {
    return
  }
  webpackConfig.plugins = webpackConfig.plugins
    .filter(
      (plugin) =>
        !isFastDev || pluginName(plugin) !== 'ForkTsCheckerWebpackPlugin',
    )
    .map((plugin) => {
      if (pluginName(plugin) === 'MiniCssExtractPlugin') {
        plugin.options = { ...(plugin.options || {}), ignoreOrder: true }
      }
      return plugin
    })
}

function isSourceMapPreLoader(rule) {
  return (
    rule.enforce === 'pre' &&
    typeof rule.loader === 'string' &&
    rule.loader.includes('source-map-loader')
  )
}

function withNodeModulesExcluded(exclude) {
  if (!exclude) {
    return /node_modules/
  }
  return [...(Array.isArray(exclude) ? exclude : [exclude]), /node_modules/]
}

function isSassLoader(loaderEntry) {
  return (
    Boolean(loaderEntry) &&
    typeof loaderEntry === 'object' &&
    typeof loaderEntry.loader === 'string' &&
    loaderEntry.loader.includes('sass-loader')
  )
}

function quietSassLoader(loaderEntry) {
  loaderEntry.options = loaderEntry.options || {}
  loaderEntry.options.sassOptions = {
    ...(loaderEntry.options.sassOptions || {}),
    quietDeps: true,
    silenceDeprecations: ['legacy-js-api'],
  }
}

const maplibreWorkerAssetRule = {
  test: /[\\/]maplibre-gl[\\/]dist[\\/]maplibre-gl-worker\.mjs$/,
  type: 'asset/resource',
}

function configureRule(rule) {
  if (Array.isArray(rule.oneOf)) {
    rule.oneOf.unshift(maplibreWorkerAssetRule)
  }
  if (isSourceMapPreLoader(rule)) {
    rule.exclude = withNodeModulesExcluded(rule.exclude)
  }
  ;(Array.isArray(rule.oneOf) ? rule.oneOf : [])
    .flatMap((oneOfRule) => (Array.isArray(oneOfRule.use) ? oneOfRule.use : []))
    .filter(isSassLoader)
    .forEach(quietSassLoader)
}

function configureDevServer(devServerConfig) {
  const { https, onBeforeSetupMiddleware, onAfterSetupMiddleware, ...config } =
    devServerConfig
  if (process.env.REACT_APP_ENABLE_HISTORICAL_MAPS === 'true') {
    config.static = [
      ...[config.static].flat().filter(Boolean),
      {
        directory: path.resolve(__dirname, '.historical-map-assets'),
        publicPath: '/historical-maps',
        serveIndex: false,
        watch: false,
      },
    ]
  }
  return {
    ...config,
    server: https
      ? { type: 'https', options: https === true ? {} : https }
      : 'http',
    setupMiddlewares: (middlewares, devServer) => {
      onBeforeSetupMiddleware(devServer)
      onAfterSetupMiddleware({
        app: { use: (middleware) => middlewares.push(middleware) },
      })
      return middlewares
    },
  }
}

module.exports = {
  ...(isFastDev ? { eslint: { enable: false } } : {}),
  devServer: configureDevServer,
  jest: {
    configure: (jestConfig) => {
      jestConfig.modulePaths = Array.from(
        new Set([...(jestConfig.modulePaths || []), sourceDirectory]),
      )
      jestConfig.roots = [...(jestConfig.roots || []), '<rootDir>/scripts']
      jestConfig.testMatch = [
        ...(jestConfig.testMatch || []),
        '<rootDir>/scripts/**/*.{spec,test}.{js,jsx,ts,tsx}',
      ]
      jestConfig.collectCoverageFrom = [
        ...(jestConfig.collectCoverageFrom || []),
        ...sitemapScriptPaths,
      ]
      jestConfig.coverageThreshold = coverageThreshold
      return jestConfig
    },
  },
  webpack: {
    configure: (webpackConfig) => {
      configureResolve(webpackConfig)
      configurePlugins(webpackConfig)
      ;(webpackConfig.module?.rules || []).forEach(configureRule)
      webpackConfig.ignoreWarnings = [
        ...(webpackConfig.ignoreWarnings || []),
        /Failed to parse source map/,
        /Deprecation .* legacy JS API/,
        {
          module: /node_modules[\\/]maplibre-gl[\\/]/,
          message: /the request of a dependency is an expression/,
        },
      ]
      return webpackConfig
    },
  },
}
