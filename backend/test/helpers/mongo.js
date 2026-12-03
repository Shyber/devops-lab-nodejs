import crypto from 'node:crypto'
import { beforeAll, beforeEach, afterAll, inject } from 'vitest'
import { connectDatabase, disconnectDatabase, connection } from '../../src/data/db.js'
import { resetDemoData } from '../../src/data/seed.js'
const needsDatabase = true
const database = `cirs_test_${crypto.randomUUID().replaceAll('-', '')}`
export let testUri
beforeAll(async () => {
  if (!needsDatabase) return
  const base = inject('mongoTestUri')
  if (!base || !database.startsWith('cirs_test_')) throw new Error('An isolated MongoDB test database is required')
  testUri = base.replace(/\/[^/?]*(\?|$)/, `/${database}$1`)
  await connectDatabase(testUri)
})
beforeEach(async () => { if (needsDatabase) await resetDemoData() })
afterAll(async () => {
  if (!needsDatabase) return
  if (!connection.name?.startsWith('cirs_test_')) throw new Error('Refusing cleanup outside a test database')
  await connection.dropDatabase()
  await disconnectDatabase()
})
