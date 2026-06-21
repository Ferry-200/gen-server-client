import { existsSync, readFileSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { polishOpenApiFile } from './operation-id.mjs'

const require = createRequire(import.meta.url)

export const DEFAULT_OUT_DIR = 'src/gen/api-client'
export const DEFAULT_CACHE_DIR = '.gen-server-client'
export const DEFAULT_CLIENT = '@hey-api/client-axios'
export const DEFAULT_OPERATION_ID_MODE = 'path-ref'

const OPERATION_ID_MODES = new Set(['path-ref', 'preserve'])

function isUrlLike(value) {
  return /^https?:\/\//i.test(value)
}

function resolveFromCwd(value, cwd) {
  return path.isAbsolute(value) ? value : path.resolve(cwd, value)
}

function normalizeInput(input, cwd) {
  if (isUrlLike(input)) {
    return input
  }

  if (input.startsWith('file://')) {
    return fileURLToPath(input)
  }

  return resolveFromCwd(input, cwd)
}

function resolvePackageBin(packageName, binName) {
  const packageJsonPath = require.resolve(`${packageName}/package.json`)
  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
  const bin =
    typeof packageJson.bin === 'string'
      ? packageJson.bin
      : packageJson.bin?.[binName]

  if (!bin) {
    throw new Error(`Package ${packageName} does not expose bin ${binName}.`)
  }

  return path.join(path.dirname(packageJsonPath), bin)
}

function runNodeScript(scriptPath, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: options.cwd,
      env: process.env,
      stdio: 'inherit',
    })

    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) {
        resolve()
        return
      }

      reject(
        new Error(
          `${path.basename(scriptPath)} failed with exit code ${code ?? 'null'}`,
        ),
      )
    })
  })
}

function createFormatConfig(outputPath, operationIdMode) {
  const config = {
    output: outputPath,
    sort: true,
  }

  if (operationIdMode === 'path-ref') {
    config.generateSet = {
      operationIdTemplate: '<pathRef>',
      overwriteExisting: true,
    }
  }

  return config
}

export async function generateServerClient(options = {}) {
  const cwd = path.resolve(options.cwd ?? process.cwd())
  if (!options.input) {
    throw new Error(
      'Missing OpenAPI input. Pass --input <url-or-file> or a positional input.',
    )
  }

  const input = normalizeInput(options.input, cwd)
  const outDir = resolveFromCwd(options.outDir ?? DEFAULT_OUT_DIR, cwd)
  const cacheDir = resolveFromCwd(options.cacheDir ?? DEFAULT_CACHE_DIR, cwd)
  const client = options.client ?? DEFAULT_CLIENT
  const operationIdMode = options.operationIdMode ?? DEFAULT_OPERATION_ID_MODE

  if (!OPERATION_ID_MODES.has(operationIdMode)) {
    throw new Error(
      `Unsupported operation ID mode "${operationIdMode}". Expected one of: ${[
        ...OPERATION_ID_MODES,
      ].join(', ')}.`,
    )
  }

  if (!isUrlLike(input) && !existsSync(input)) {
    throw new Error(`OpenAPI input file does not exist: ${input}`)
  }

  if (options.clean) {
    await rm(outDir, { recursive: true, force: true })
  }

  await mkdir(cacheDir, { recursive: true })

  const formattedOpenApiPath = path.join(cacheDir, 'openapi-formatted.json')
  const formatConfigPath = path.join(cacheDir, 'openapi-format.config.json')
  const formatConfig = createFormatConfig(formattedOpenApiPath, operationIdMode)

  await writeFile(
    formatConfigPath,
    `${JSON.stringify(formatConfig, null, 2)}\n`,
    'utf8',
  )

  const openapiFormatBin = resolvePackageBin('openapi-format', 'openapi-format')
  const openapiTsBin = resolvePackageBin('@hey-api/openapi-ts', 'openapi-ts')

  await runNodeScript(
    openapiFormatBin,
    [input, '--configFile', formatConfigPath],
    { cwd },
  )

  if (operationIdMode === 'path-ref') {
    await polishOpenApiFile(formattedOpenApiPath)
  }

  await runNodeScript(
    openapiTsBin,
    ['-i', formattedOpenApiPath, '-o', outDir, '-c', client],
    { cwd },
  )

  return {
    cacheDir,
    client,
    formattedOpenApiPath,
    input,
    operationIdMode,
    outDir,
  }
}
