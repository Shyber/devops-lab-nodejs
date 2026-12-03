/**
 * Integration test for GET /health.
 */
import request from 'supertest'
import app from '../src/app.js'
import { describe, it, expect } from 'vitest'

describe('GET /health', () => {
  it('returns 200', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
  })
})

describe('GET /api', () => {
  it('exposes the public React connection checkpoint without granting resource access', async () => {
    const res = await request(app).get('/api')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true, message: 'Cyber Incident Reporting System API' })
    await request(app).get('/api/users').expect(401)
  })
})
