const path = require('node:path')
const camelcase = require('camelcase')

module.exports = {
  process(_source, filename) {
    const basename = JSON.stringify(path.basename(filename))
    if (!filename.endsWith('.svg')) return `module.exports = ${basename}`
    const name = camelcase(path.parse(filename).name, { pascalCase: true })
    return `
      const React = require('react')
      exports.__esModule = true
      exports.default = ${basename}
      exports.ReactComponent = React.forwardRef(function Svg${name}(props, ref) {
        return React.createElement('svg', { ...props, ref }, ${basename})
      })
    `
  },
}
