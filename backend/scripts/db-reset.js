// Restores the demonstration data in the local database: npm run db:reset
if (process.env.CIRS_MODE !== 'demo') throw new Error('Fixture reset is available only with CIRS_MODE=demo and a separate test database. Client data was not changed.')
const { connectDatabase, disconnectDatabase, connection } = await import('../src/data/db.js')
const { resetDemoData } = await import('../src/data/seed.js')
await connectDatabase()
try {
  if (!/^cirs_(demo|test)_/.test(connection.name)) throw new Error('Use an explicitly named cirs_demo_* or cirs_test_* database; client databases cannot be reset')
  await resetDemoData()
  console.log('[CIRS] Isolated demonstration fixtures restored; previous sessions revoked')
} finally { await disconnectDatabase() }
