#!/usr/bin/env node

import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  DEFAULT_CACHE_DIR,
  DEFAULT_CLIENT,
  DEFAULT_OPERATION_ID_MODE,
  DEFAULT_OUT_DIR,
  generateServerClient,
} from '../src/generate.mjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function usage() {
  return `Usage:
  gen-server-client [input] [options]

Options:
  -i, --input <url-or-file>       OpenAPI URL or local file.
                                  Required unless provided as positional input.
  -o, --out <dir>                 Generated TypeScript client output directory.
                                  Default: ${DEFAULT_OUT_DIR}
      --cache-dir <dir>           Intermediate OpenAPI file directory.
                                  Default: ${DEFAULT_CACHE_DIR}
  -c, --client <name>             @hey-api/openapi-ts client.
                                  Default: ${DEFAULT_CLIENT}
      --operation-id <mode>       path-ref or preserve.
                                  Default: ${DEFAULT_OPERATION_ID_MODE}
      --clean                     Remove output directory before generation.
  -h, --help                      Show this help.
  -v, --version                   Show package version.

Examples:
  gen-server-client --input https://raw.githubusercontent.com/figma/rest-api-spec/refs/heads/main/openapi/openapi.yaml --out src/gen/api-client
  gen-server-client http://localhost:3000/openapi.json -o src/gen/api-client
`
}

function readValue(args, index, flag) {
  const value = args[index + 1]
  if (!value || value.startsWith('-')) {
    throw new Error(`Missing value for ${flag}.`)
  }
  return value
}

function parseArgs(args) {
  const options = {}
  let positionalInput = ''

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]

    switch (arg) {
      case '-h':
      case '--help':
        options.help = true
        break
      case '-v':
      case '--version':
        options.version = true
        break
      case '-i':
      case '--input':
        options.input = readValue(args, index, arg)
        index += 1
        break
      case '-o':
      case '--out':
        options.outDir = readValue(args, index, arg)
        index += 1
        break
      case '--cache-dir':
        options.cacheDir = readValue(args, index, arg)
        index += 1
        break
      case '-c':
      case '--client':
        options.client = readValue(args, index, arg)
        index += 1
        break
      case '--operation-id':
        options.operationIdMode = readValue(args, index, arg)
        index += 1
        break
      case '--clean':
        options.clean = true
        break
      default:
        if (arg.startsWith('-')) {
          throw new Error(`Unknown option: ${arg}`)
        }
        if (positionalInput) {
          throw new Error(`Unexpected positional argument: ${arg}`)
        }
        positionalInput = arg
        break
    }
  }

  if (positionalInput && !options.input) {
    options.input = positionalInput
  }

  return options
}

async function readPackageVersion() {
  const packageJsonPath = path.resolve(__dirname, '..', 'package.json')
  const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'))
  return packageJson.version
}

async function main() {
  const options = parseArgs(process.argv.slice(2))

  if (options.help) {
    console.log(usage())
    return
  }

  if (options.version) {
    console.log(await readPackageVersion())
    return
  }

  const result = await generateServerClient(options)
  console.log(`Generated client: ${result.outDir}`)
  console.log(`Formatted OpenAPI: ${result.formattedOpenApiPath}`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
