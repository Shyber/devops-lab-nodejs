// Extends Kandarp Pandya's tests from PR #16 with data consistency checks.
import { describe, it, expect } from 'vitest'
import request from './helpers/request.js'
import app from '../src/app.js'
import { Incident, History, Account, Analyst, Session } from '../src/models/index.js'
import supertest from 'supertest'

async function analystLogin (email = 'maya.chen@example.test') {
  const response = await supertest(app).post('/api/auth/login')
    .send({ email, password: process.env.CIRS_DEMO_PASSWORD || 'CampusDemo2026!' }).expect(200)
  return response.body.token
}

describe('CIRS Metrics API - SCRUM-14 and SCRUM-15', () => {
  it('returns incident counts and zero analysts before an analyst signs in', async () => {
    const response = await request(app).get('/api/metrics').expect(200)
    expect(Object.keys(response.body).sort()).toEqual(['activeIncidents', 'criticalAlerts', 'onlineAnalysts', 'status', 'system', 'systemUptime'])
    expect(response.body).toMatchObject({ system: 'Cyber Incident Reporting System', status: 'Operational', activeIncidents: 4, criticalAlerts: 2, onlineAnalysts: 0 })
    expect(response.body.systemUptime).toBeGreaterThanOrEqual(0)
    for (const name of ['activeIncidents', 'criticalAlerts', 'onlineAnalysts']) expect(Number.isInteger(response.body[name])).toBe(true)
  })
  it('updates counts when fixture data changes instead of returning constants', async () => {
    await Incident.create({ id: 50, title: 'Extra critical incident', description: 'Fictional extra incident for metrics.', categoryId: 1, reporterId: 100, status: 'REPORTED', priority: 'CRITICAL', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
    await analystLogin()
    await analystLogin('leo.martin@example.test')
    const response = await request(app).get('/api/metrics')
    expect(response.body).toMatchObject({ activeIncidents: 5, criticalAlerts: 3, onlineAnalysts: 2 })
  })
  it('excludes final incidents and accounts no longer active analysts', async () => {
    await analystLogin()
    await analystLogin('leo.martin@example.test')
    await Incident.updateMany({}, { status: 'CLOSED' })
    await Account.updateOne({ id: 1 }, { role: 'USER' })
    await Account.updateOne({ id: 2 }, { active: false })
    const response = await request(app).get('/api/metrics')
    expect(response.body).toMatchObject({ activeIncidents: 0, criticalAlerts: 0, onlineAnalysts: 0 })
  })
  it('handles empty fixtures without fabricated counts', async () => {
    await History.deleteMany({})
    await Incident.deleteMany({})
    await Analyst.deleteMany({})
    expect((await request(app).get('/api/metrics')).body).toMatchObject({ activeIncidents: 0, criticalAlerts: 0, onlineAnalysts: 0 })
  })
  it('counts each signed-in analyst once and drops revoked or expired sessions', async () => {
    const first = await analystLogin()
    const second = await analystLogin()
    expect((await request(app).get('/api/metrics')).body.onlineAnalysts).toBe(1)
    await supertest(app).post('/api/auth/logout').auth(first, { type: 'bearer' }).send({}).expect(204)
    expect((await request(app).get('/api/metrics')).body.onlineAnalysts).toBe(1)
    await supertest(app).post('/api/auth/logout').auth(second, { type: 'bearer' }).send({}).expect(204)
    expect((await request(app).get('/api/metrics')).body.onlineAnalysts).toBe(0)
    await analystLogin()
    await Session.updateMany({ accountId: 1 }, { expiresAt: 1 })
    expect((await request(app).get('/api/metrics')).body.onlineAnalysts).toBe(0)
  })
  it('rejects unsupported filters and refuses POST on computed metrics', async () => {
    await request(app).get('/api/metrics?priority=HIGH').expect(400)
    const response = await request(app).post('/api/metrics').send({ activeIncidents: 900 }).expect(405)
    expect(response.headers.allow).toBe('GET')
    expect(response.body.code).toBe('READ_ONLY_METRICS')
    expect((await request(app).get('/api/metrics')).body.activeIncidents).toBe(4)
  })
})
