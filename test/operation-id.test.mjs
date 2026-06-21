import assert from 'node:assert/strict'
import test from 'node:test'

import { polishOperationIds, toOperationId } from '../src/operation-id.mjs'

test('converts OpenAPI path refs into stable camelCase operation IDs', () => {
  assert.equal(
    toOperationId('GET::/api/v1/resources/{resource_path}'),
    'getResourceByResourcePath',
  )
  assert.equal(
    toOperationId('POST::/api/v1/sessions/{session_id}/commit'),
    'postSessionIdCommit',
  )
  assert.equal(
    toOperationId('DELETE::/api/v1/admin/{account_id}/users/{user_id}'),
    'deleteAdminUserByAccountIdAndUserId',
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
      '/api/v1/resources/{resource_path}': {
        get: {
          operationId: 'GET::/api/v1/resources/{resource_path}',
        },
      },
    },
  }

  polishOperationIds(document)

  assert.equal(
    document.paths['/api/v1/resources/{resource_path}'].get.operationId,
    'getResourceByResourcePath',
  )
})
