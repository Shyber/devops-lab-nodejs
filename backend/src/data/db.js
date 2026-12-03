import { MongoClient } from 'mongodb'
import { connection, models, Counter, Setting } from '../models/index.js'
import { demoMode } from '../config.js'
import { assertFixtureUri } from './fixtureSafety.js'
export { connection }

/** Native driver verification is separate from the awaited ODM connection. */
export async function verifyNativeConnection (uri) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 })
  try {
    await client.connect()
    const result = await client.db().command({ ping: 1 })
    return { driver: 'MongoClient', ok: result.ok === 1, databaseName: client.db().databaseName }
  } finally { await client.close() }
}
export async function connectDatabase (uri = process.env.MONGO_URI || process.env.MONGODB_URI) {
  if (connection.readyState === 1) return connection
  if (!uri) throw new Error('Set MONGO_URI before starting CIRS')
  if (demoMode) assertFixtureUri(uri)
  await verifyNativeConnection(uri)
  await connection.openUri(uri, { serverSelectionTimeoutMS: 10000, autoIndex: true })
  try {
    for (const model of Object.values(models)) await model.init()
    for (const name of ['accounts', 'categories', 'incidents', 'setup']) {
      await Setting.updateOne({ _id: `guard:${name}` }, { $setOnInsert: { revision: 0 } }, { upsert: true })
    }
    return connection
  } catch (error) { await connection.close(); throw error }
}
export async function disconnectDatabase () { await connection.close() }
export async function transact (callback) {
  const session = await connection.startSession()
  try { return await session.withTransaction(() => callback(session), { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } }) } finally { await session.endSession() }
}
export async function nextId (namespace, session) {
  const row = await Counter.findOneAndUpdate({ _id: namespace }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after', session })
  if (!Number.isSafeInteger(row.seq)) throw new Error('Identifier range exhausted')
  return row.seq
}
export async function guard (name, session) {
  await Setting.updateOne({ _id: `guard:${name}` }, { $inc: { revision: 1 } }, { upsert: true, session })
}
