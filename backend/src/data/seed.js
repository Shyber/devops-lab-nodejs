import { models, Setting } from '../models/index.js'
import { transact } from './db.js'
import { ensureSeeded, seedDomain } from './cirsStore.js'
import { seedAccounts } from '../security/auth.js'
import { demoMode } from '../config.js'
import { assertFixtureDatabase } from './fixtureSafety.js'

export async function initialiseData () {
  if (demoMode) assertFixtureDatabase()
  await ensureSeeded()
  if (demoMode) await seedAccounts()
}
/** Test fixture helper. CLI callers additionally require explicit demo mode. */
export async function resetDemoData () {
  assertFixtureDatabase()
  for (const model of Object.values(models)) {
    if (model !== Setting) await model.deleteMany({})
  }
  await transact(session => seedDomain(session))
  await seedAccounts()
}
