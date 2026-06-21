# @ferry-200/gen-server-client

Generate a TypeScript API client from an OpenAPI document.

The package wraps the same pipeline that was originally used by OpenViking Web
Studio:

1. format and normalize the OpenAPI document with `openapi-format`
2. optionally rewrite operation IDs from path refs into stable camelCase names
3. generate a TypeScript client with `@hey-api/openapi-ts`

## Install

```bash
npm install -D @ferry-200/gen-server-client
```

The default generated client is `@hey-api/client-axios`, so projects using the
generated code should also install `axios`:

```bash
npm install axios
```

## Usage

Generate from a remote OpenAPI YAML file:

```bash
npx gen-server-client \
  --input https://raw.githubusercontent.com/figma/rest-api-spec/refs/heads/main/openapi/openapi.yaml \
  --out src/gen/api-client
```

Generate from a running server:

```bash
npx gen-server-client \
  --input http://127.0.0.1:1933/openapi.json \
  --out src/gen/ov-client
```

Local OpenAPI files are also supported:

```bash
npx gen-server-client --input ./path/to/spec.yaml --out src/gen/api-client
```

## Options

```text
--input, -i <url-or-file>       OpenAPI URL or local file.
--out, -o <dir>                 Generated TypeScript client output directory.
--cache-dir <dir>               Intermediate OpenAPI file directory.
--client, -c <name>             @hey-api/openapi-ts client.
--operation-id <mode>           openviking or preserve.
--clean                         Remove output directory before generation.
--help, -h                      Show help.
--version, -v                   Show package version.
```

Defaults:

```text
--input http://127.0.0.1:1933/openapi.json
--out src/gen/ov-client
--cache-dir .openviking/gen-server-client
--client @hey-api/client-axios
--operation-id openviking
```

`--operation-id openviking` makes `openapi-format` generate path-ref operation
IDs, then rewrites names such as:

```text
GET::/api/v1/resources/{resource_path}
```

into:

```text
getResourceByResourcePath
```

Use `--operation-id preserve` if the input OpenAPI document already has the
operation IDs you want.

## Remote Test Fixture

This repository uses the Figma REST API OpenAPI YAML as a remote URL fixture:

```bash
npm run gen:test-url
```

The generated fixture client is written to:

```text
.tmp/figma-client
```
