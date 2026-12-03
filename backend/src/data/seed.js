import { models, Setting } from '../models/index.js'
import { transact } from './db.js'
import { ensureSeeded, seedDomain } from './cirsStore.js'
import { seedAccounts } from '../security/auth.js'
import { demoMode } from '../config.js'

export async function initialiseData () {
  await ensureSeeded()
  if (demoMode) await seedAccounts()
}
/** Test fixture helper. CLI callers additionally require explicit demo mode. */
export async function resetDemoData () {
  for (const model of Object.values(models)) {
    if (model !== Setting) await model.deleteMany({})
  }
  await transact(session => seedDomain(session))
  await seedAccounts()
}
