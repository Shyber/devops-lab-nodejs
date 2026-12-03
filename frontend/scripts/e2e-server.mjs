import crypto from 'node:crypto'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { createServer } from 'vite'

// The harness never reads .env and never accepts a caller's database URI.
const database = `cirs_e2e_${crypto.randomUUID().replaceAll('-', '')}`
const binary = { version: '8.2.6', ...(process.env.MONGOMS_SYSTEM_BINARY ? { systemBinary: process.env.MONGOMS_SYSTEM_BINARY } : {}) }
const replica = await MongoMemoryReplSet.create({ binary, replSet: { count: 1, storageEngine: 'wiredTiger' } })
process.env.CIRS_MODE = 'client'
process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex')
process.env.MONGO_URI = replica.getUri(database)
delete process.env.MONGODB_URI

const { connectDatabase, disconnectDatabase, connection } = await import('../../backend/src/data/db.js')
const { initialiseData } = await import('../../backend/src/data/seed.js')
const { default: app } = await import('../../backend/src/app.js')
await connectDatabase(process.env.MONGO_URI)
await initialiseData()
const backendPort = Number(process.env.CIRS_E2E_BACKEND_PORT || 3108)
const frontendPort = Number(process.env.CIRS_E2E_FRONTEND_PORT || 5188)
const backend = await new Promise((resolve, reject) => {
  const instance = app.listen(backendPort, '127.0.0.1', () => resolve(instance))
  instance.once('error', reject)
})
const vite = await createServer({ server: { host: '127.0.0.1', port: frontendPort, strictPort: true, proxy: { '/api': { target: `http://127.0.0.1:${backendPort}`, changeOrigin: false } } } })
await vite.listen()
console.log(`Isolated CIRS end-to-end server ready on http://127.0.0.1:${frontendPort}/ui/`)

let closing = false
async function close () {
  if (closing) return
  closing = true
  try {
    await vite.close()
    await new Promise(resolve => backend.close(resolve))
    if (!connection.name?.startsWith('cirs_e2e_')) throw new Error('Refusing to clean a non-test database')
    await connection.dropDatabase()
    await disconnectDatabase()
  } finally { await replica.stop() }
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { close().then(() => process.exit(0), () => process.exit(1)) })
