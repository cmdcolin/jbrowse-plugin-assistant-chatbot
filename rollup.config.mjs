import packageJSON from './package.json' with { type: 'json' }

import { execSync } from 'node:child_process'
import globals from '@jbrowse/core/ReExports/list'
import { createRollupConfig } from '@jbrowse/development-tools'
import css from 'rollup-plugin-import-css'

function postcssTransform(code) {
  return execSync('npx postcss', {
    input: code,
    encoding: 'utf8',
  })
}

function stringToBoolean(string) {
  if (string === undefined) {
    return undefined
  }
  if (string === 'true') {
    return true
  }
  if (string === 'false') {
    return false
  }
  throw new Error('unknown boolean string')
}

const includeUMD = stringToBoolean(process.env.JB_UMD)
const includeCJS = stringToBoolean(process.env.JB_CJS)
const includeESMBundle = stringToBoolean(process.env.JB_ESM_BUNDLE)
const includeNPM = stringToBoolean(process.env.JB_NPM)

const configs = createRollupConfig(globals, {
  includeUMD,
  includeCJS,
  includeESMBundle,
  includeNPM,
})

const ignoreWarningCodes = [
  'MODULE_LEVEL_DIRECTIVE',  // removes 'use client' directives for bundling
  'THIS_IS_UNDEFINED',  // replaces top-level `this` with `undefined`
]
const ignoreWarningPrefixes = [
  'Circular dependency: node_modules/',  // 3rd party circulars not our problem
]

configs.forEach(config => {
  // Babel must skip node_modules, which the build excludes by path. Through a
  // symlinked node_modules the real paths miss that pattern, Babel rewrites
  // micromark, and tree shaking then drops its list and emphasis constructs.
  config.preserveSymlinks = true
  config.onwarn = (warning, warn) => {
    if (
      ignoreWarningCodes.includes(warning.code) ||
      ignoreWarningPrefixes.some(prefix => warning.message.startsWith(prefix))
    ) {
      return
    }
    warn(warning)
  }
  config.output.forEach(output => {
    if (output.format === 'umd') {
      const { name } = packageJSON['jbrowse-plugin']
      output.name = `JBrowsePlugin${name}`
      // JBrowse loads every plugin into its RPC workers too, and the chat UI's
      // dependencies read `document` at module scope, which throws there and
      // fails the worker's boot. The plugin adds nothing a worker uses, so a
      // worker gets an empty plugin of the same name.
      output.banner = `if (typeof document === 'undefined') {
  self.${output.name} = {
    default: class extends JBrowseExports['@jbrowse/core/Plugin'] {
      name = '${name}'
      install() {}
      configure() {}
    },
  }
} else {`
      output.footer = '}'
    }
  })
  config.plugins.push(
    css({
      transform: postcssTransform,
    })
  )
})

export default configs
