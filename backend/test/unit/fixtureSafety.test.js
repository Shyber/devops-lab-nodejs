import { describe, it, expect } from 'vitest'
import { assertFixtureDatabaseName, assertFixtureUri, assertFixtureDatabase } from '../../src/data/fixtureSafety.js'

describe('fixture database safety without a connection', () => {
  it.each(['cirs_demo_browser', 'cirs_test_123'])('accepts an explicitly isolated name: %s', name => {
    expect(() => assertFixtureDatabaseName(name)).not.toThrow()
    expect(() => assertFixtureUri(`mongodb://127.0.0.1:27017/${name}`)).not.toThrow()
  })
  it.each(['cirs_lab7', 'client', 'admin', '', undefined, 'prefix_cirs_demo_data'])('rejects a client or missing name: %s', name => {
    expect(() => assertFixtureDatabaseName(name)).toThrow(expect.objectContaining({ code: 'UNSAFE_FIXTURE_DATABASE' }))
  })
  it('rejects invalid and default-database URIs without revealing connection details', () => {
    expect(() => assertFixtureUri('invalid')).toThrow('separate MongoDB URI')
    expect(() => assertFixtureUri('mongodb://127.0.0.1:27017')).toThrow(expect.objectContaining({ code: 'UNSAFE_FIXTURE_DATABASE' }))
    expect(() => assertFixtureUri('mongodb://sample:private-fixture@127.0.0.1:27017/client')).toThrow(expect.not.stringContaining('private-fixture'))
  })
  it('refuses fixture writes before a connection exists', () => {
    expect(() => assertFixtureDatabase()).toThrow('Connect an isolated fixture database first')
  })
})
