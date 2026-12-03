import 'dotenv/config'
import { verifyNativeConnection } from '../src/data/db.js'

const uri = process.env.MONGO_URI || process.env.MONGODB_URI
try {
  if (!uri) throw new Error('MONGO_URI is required')
  const database = new URL(uri).pathname.slice(1)
  if (!database || !/^[A-Za-z0-9_-]+$/.test(database)) throw new Error('Specify the intended database name in MONGO_URI')
  const result = await verifyNativeConnection(uri)
  console.log(`Connected to MongoDB: ${result.databaseName}`)
} catch (error) {
  // Never print the URI or driver connection options, which may contain secrets.
  console.error(`[CIRS] Native connection verification failed (${error.name}); check MONGO_URI, network access and credentials locally.`)
  process.exitCode = 1
}
