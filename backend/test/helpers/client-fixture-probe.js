import assert from 'node:assert/strict'
import { connection, connectDatabase } from '../../src/data/db.js'
import { Account, Category, models } from '../../src/models/index.js'
import { initialiseData, resetDemoData } from '../../src/data/seed.js'
import { seedAccounts } from '../../src/security/auth.js'
import { seedDomain } from '../../src/data/cirsStore.js'

const uri = process.argv[2]
const name = new URL(uri).pathname.slice(1)
assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:/)
assert.match(name, /^cirs_audit_client_[a-f0-9]+$/)
assert.equal(process.env.CIRS_MODE, 'demo')
await assert.rejects(connectDatabase(uri), { code: 'UNSAFE_FIXTURE_DATABASE' })
assert.equal(connection.readyState, 0)
try {
  // Raw connection only to construct this disposable client-like regression fixture.
  await connection.openUri(uri)
  await Promise.all(Object.values(models).map(model => model.init()))
  await Account.create({ id: 1, name: 'Existing Client Admin', email: 'client-admin@example.test', passwordHash: 'unusable-audit-sentinel', role: 'ADMIN', active: true })
  await Category.create({ id: 1, name: 'Existing client category', active: true })
  const snapshot = async () => JSON.stringify(await Promise.all(Object.values(models).map(model => model.find({}).sort({ _id: 1 }).lean())))
  const before = await snapshot()
  for (const writer of [initialiseData, seedAccounts, seedDomain, resetDemoData]) {
    await assert.rejects(writer(), { code: 'UNSAFE_FIXTURE_DATABASE' })
    assert.equal(await snapshot(), before)
  }
  console.log(JSON.stringify({ demoConnectionRejected: true, fixtureWritersRejected: 4, accountsPreserved: await Account.countDocuments(), categoriesPreserved: await Category.countDocuments() }))
} finally {
  if (connection.readyState === 1 && connection.name === name) await connection.dropDatabase()
  await connection.close()
}
