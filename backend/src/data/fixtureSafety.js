import { MongoClient } from 'mongodb'
import { connection } from '../models/index.js'
import { check } from '../utils/validation.js'

const isolatedName = /^cirs_(demo|test)_/

export function assertFixtureDatabaseName (name) {
  check(typeof name === 'string' && isolatedName.test(name), 403, 'UNSAFE_FIXTURE_DATABASE',
    'Fixtures require an explicitly named cirs_demo_* or cirs_test_* database; client databases cannot be seeded or reset')
}

export function assertFixtureUri (uri) {
  let name
  try { name = new MongoClient(uri).db().databaseName } catch {
    check(false, 403, 'UNSAFE_FIXTURE_DATABASE', 'Set a valid, separate MongoDB URI for isolated demonstration data')
  }
  assertFixtureDatabaseName(name)
}

export function assertFixtureDatabase () {
  check(connection.readyState === 1, 403, 'UNSAFE_FIXTURE_DATABASE', 'Connect an isolated fixture database first')
  assertFixtureDatabaseName(connection.name)
}
