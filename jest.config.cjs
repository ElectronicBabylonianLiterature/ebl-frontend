const {
  coverageThreshold,
  sitemapScriptPaths,
} = require('./config/jest-coverage.cjs')

module.exports = {
  roots: ['<rootDir>/src', '<rootDir>/scripts'],
  modulePaths: ['<rootDir>/src'],
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    ...sitemapScriptPaths,
  ],
  coverageThreshold,
  setupFiles: ['react-app-polyfill/jsdom'],
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  testMatch: [
    '**/src/**/__tests__/**/*.{js,jsx,ts,tsx}',
    '**/src/**/*.{spec,test}.{js,jsx,ts,tsx}',
    '**/scripts/**/*.{spec,test}.{js,jsx,ts,tsx}',
  ],
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.(js|jsx|mjs|cjs|ts|tsx)$': [
      'babel-jest',
      {
        presets: [['babel-preset-react-app', { runtime: 'automatic' }]],
        babelrc: false,
        configFile: false,
      },
    ],
    '^.+\\.css$': '<rootDir>/config/jest-css.cjs',
    '^(?!.*\\.(js|jsx|mjs|cjs|ts|tsx|css|json)$)':
      '<rootDir>/config/jest-file.cjs',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-markdown|remark-.*|rehype-.*|unified|bail|is-plain-obj|trough|vfile|vfile-message|unist-.*|mdast-.*|hast-.*|property-information|space-separated-tokens|comma-separated-tokens|web-namespaces|zwitch|html-void-elements|ccount|escape-string-regexp|markdown-table|trim-lines|micromark.*|decode-named-character-reference|character-entities|devlop|iobuffer|fast-png|query-string|decode-uri-component|filter-obj|split-on-first)/)',
  ],
  moduleNameMapper: {
    '^react-native$': 'react-native-web',
    '^.+\\.module\\.(css|sass|scss)$': 'identity-obj-proxy',
    '^maplibre-gl/dist/maplibre-gl\\.css$': 'identity-obj-proxy',
    '^maplibre-gl/dist/maplibre-gl-worker\\.mjs(?:\\?url)?$':
      '<rootDir>/src/map/testSupport/maplibreWorkerUrlStub.ts',
    // Jest 27 does not resolve React Router's ./dom package export.
    '^react-router/dom$':
      '<rootDir>/node_modules/react-router/dist/development/dom-export.js',
  },
  moduleFileExtensions: [
    'web.js',
    'js',
    'web.ts',
    'ts',
    'web.tsx',
    'tsx',
    'json',
    'web.jsx',
    'jsx',
    'node',
  ],
  watchPlugins: [
    'jest-watch-typeahead/filename',
    'jest-watch-typeahead/testname',
  ],
  resetMocks: true,
}
