import assert from 'node:assert/strict'
import test from 'node:test'

import { polishOperationIds, toOperationId } from '../src/operation-id.mjs'

test('converts OpenAPI path refs into stable camelCase operation IDs', () => {
  assert.equal(
    toOperationId('GET::/files/{file_key}'),
    'getFileByFileKey',
  )
  assert.equal(
    toOperationId('POST::/projects/{project_id}/files'),
    'postProjectIdFiles',
  )
  assert.equal(
    toOperationId('DELETE::/teams/{team_id}/projects/{project_id}'),
    'deleteTeamIdProjectByProjectId',
  )
})

test('falls back to generic camelCase conversion for non path-ref names', () => {
  assert.equal(toOperationId('Get File Nodes'), 'getFileNodes')
  assert.equal(toOperationId('alreadyCamel'), 'alreadycamel')
})

test('polishes operation IDs in an OpenAPI document', () => {
  const document = {
    openapi: '3.1.0',
    paths: {
      '/files/{file_key}': {
        get: {
          operationId: 'GET::/files/{file_key}',
        },
      },
    },
  }

  polishOperationIds(document)

  assert.equal(
    document.paths['/files/{file_key}'].get.operationId,
    'getFileByFileKey',
  )
})
