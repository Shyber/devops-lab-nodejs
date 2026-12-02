import { MongoMemoryReplSet } from 'mongodb-memory-server'
export default async function setup ({ provide }) {
  // Real transactions, without Atlas credentials or access to client data.
  const replica = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })
  provide('mongoTestUri', replica.getUri())
  return async () => { await replica.stop() }
}
