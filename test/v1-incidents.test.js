import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest'
import request from 'supertest'
import mongoose from 'mongoose'
import app from '../src/app.js'
import Incident from '../src/models/incidentModel.js'
import { signIn } from '../src/security/auth.js'

describe('CIRS v1 Incidents Mongoose API (Integration)', () => {
  let token

  beforeAll(() => {
    const session = signIn('admin@example.test', process.env.CIRS_DEMO_PASSWORD || 'CampusDemo2026!')
    token = session.token
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns 401 when Authorization header is missing', async () => {
    const res = await request(app).get('/api/v1/incidents')
    expect(res.status).toBe(401)
  })

  it('creates an incident and returns 201', async () => {
    const payload = {
      title: 'Phishing email reported',
      description: 'Credential harvesting link sent to finance',
      affectedSystem: 'mail-relay-02',
      severity: 'high'
    }
    vi.spyOn(Incident, 'create').mockResolvedValueOnce({ _id: '507f1f77bcf86cd799439011', ...payload, status: 'open' })

    const res = await request(app)
      .post('/api/v1/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)

    expect(res.status).toBe(201)
    expect(res.body.ok).toBe(true)
    expect(res.body.data.title).toBe(payload.title)
  })

  it('lists incidents with 200', async () => {
    const sample = [{ _id: '507f1f77bcf86cd799439011', title: 'Port scan', status: 'open' }]
    const sortMock = vi.fn().mockResolvedValueOnce(sample)
    vi.spyOn(Incident, 'find').mockReturnValueOnce({ sort: sortMock })

    const res = await request(app)
      .get('/api/v1/incidents?status=open')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
    expect(res.body.data).toHaveLength(1)
  })

  it('returns 400 for an invalid ObjectId', async () => {
    const res = await request(app)
      .get('/api/v1/incidents/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(400)
  })

  it('returns 404 when a valid ObjectId incident is not found', async () => {
    const validId = new mongoose.Types.ObjectId().toString()
    vi.spyOn(Incident, 'findById').mockResolvedValueOnce(null)

    const res = await request(app)
      .get(`/api/v1/incidents/${validId}`)
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(404)
  })
})
