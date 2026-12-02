import { describe, it, expect } from 'vitest'
import Incident from '../../src/models/incidentModel.js'

describe('Incident Mongoose Model (Unit)', () => {
  it('applies default values for valid incident data', () => {
    const doc = new Incident({
      title: 'Suspicious SSH brute force',
      description: 'Multiple failed root login attempts detected',
      affectedSystem: 'auth-gateway-01'
    })

    const err = doc.validateSync()
    expect(err).toBeUndefined()
    expect(doc.severity).toBe('medium')
    expect(doc.status).toBe('open')
    expect(doc.reportedBy).toBe('soc-analyst')
  })

  it('fails validation when required fields are missing', () => {
    const doc = new Incident({})
    const err = doc.validateSync()
    expect(err).toBeDefined()
    expect(err.errors.title).toBeDefined()
    expect(err.errors.description).toBeDefined()
    expect(err.errors.affectedSystem).toBeDefined()
  })

  it('rejects invalid severity or status enum values', () => {
    const doc = new Incident({
      title: 'Unauthorized outbound beacon',
      description: 'Beaconing to unknown external IP',
      affectedSystem: 'workstation-14',
      severity: 'extreme',
      status: 'archived'
    })
    const err = doc.validateSync()
    expect(err).toBeDefined()
    expect(err.errors.severity).toBeDefined()
    expect(err.errors.status).toBeDefined()
  })
})
