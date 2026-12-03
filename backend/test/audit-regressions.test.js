import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { describe, it, expect } from 'vitest'
import rawRequest from 'supertest'
import request from './helpers/request.js'
import { testUri } from './helpers/mongo.js'
import app from '../src/app.js'
import { Analyst, Incident } from '../src/models/index.js'
import { createAccount, updateAccount } from '../src/security/auth.js'

describe('Audit regression: fixture isolation', () => {
  it('refuses demo connection and every fixture writer on a client database without changing its records', async () => {
    const database = `cirs_audit_client_${crypto.randomUUID().replaceAll('-', '')}`
    const clientUri = testUri.replace(/\/[^/?]*(\?|$)/, `/${database}$1`)
    expect(clientUri).toContain(`/${database}`)
    // A separate process ensures demo mode is selected before module initialization.
    const output = execFileSync(process.execPath, ['test/helpers/client-fixture-probe.js', clientUri], { encoding: 'utf8', env: { ...process.env, CIRS_MODE: 'demo' } })
    expect(JSON.parse(output)).toEqual({ demoConnectionRejected: true, fixtureWritersRejected: 4, accountsPreserved: 1, categoriesPreserved: 1 })
  })
})

describe('Audit regression: assignable analyst directory', () => {
  it('keeps historical profiles readable but excludes demoted and orphan profiles from the active list', async () => {
    const analyst = await createAccount({ name: 'Analyst To Demote', email: 'demoted@example.test', password: 'IsolatedTestPassword123!', role: 'ANALYST', active: true })
    await updateAccount(analyst.id, { role: 'USER' })
    await Analyst.create({ id: 9999, name: 'Historical Orphan', email: 'orphan@example.test', role: 'ANALYST', active: true })
    const list = await request(app).get('/api/analysts').expect(200)
    expect(list.body.map(row => row.id)).toEqual([1, 2])
    expect((await request(app).get(`/api/analysts/${analyst.id}`).expect(200)).body.role).toBe('USER')
    await request(app).post('/api/assignments').send({ incidentId: 1, analystId: analyst.id }).expect(400)
    await Analyst.updateOne({ id: 2 }, { email: 'historical-mismatch@example.test' })
    expect((await request(app).get('/api/analysts').expect(200)).body.map(row => row.id)).toEqual([1])
  })
})

describe('Audit regression: paginated incident lists', () => {
  async function addReports () {
    const at = '2026-12-03T12:00:00.000Z'
    await Incident.insertMany(Array.from({ length: 55 }, (_, index) => ({
      id: 1000 + index,
      title: `Paginated incident ${index}`,
      description: 'Isolated pagination fixture with a meaningful incident description.',
      categoryId: 2,
      reporterId: index % 2 === 0 ? 100 : 102,
      status: 'REPORTED',
      priority: 'LOW',
      assignedAnalystId: null,
      createdAt: at,
      updatedAt: at
    })))
  }
  it('defaults to 20, supports up to 50, keeps stable ordering and reports totals before pagination', async () => {
    await addReports()
    const first = await request(app).get('/api/incidents').expect(200)
    expect(Array.isArray(first.body)).toBe(true)
    expect(first.body).toHaveLength(20)
    expect(first.headers).toMatchObject({ 'x-total-count': '61', 'x-page': '1', 'x-page-size': '20', 'x-total-pages': '4' })
    const second = await request(app).get('/api/incidents?page=2&pageSize=20').expect(200)
    expect(second.body).toHaveLength(20)
    expect(new Set([...first.body, ...second.body].map(row => row.id)).size).toBe(40)
    const filtered = await request(app).get('/api/incidents?categoryId=2&priority=LOW&page=2&pageSize=50').expect(200)
    expect(filtered.body).toHaveLength(5)
    expect(filtered.headers).toMatchObject({ 'x-total-count': '55', 'x-total-pages': '2' })
    expect(filtered.body.every(row => row.categoryId === 2 && row.priority === 'LOW')).toBe(true)
    const outside = await request(app).get('/api/incidents?page=5').expect(200)
    expect(outside.body).toEqual([])
    expect(outside.headers['x-total-count']).toBe('61')
  })
  it('paginates only the authenticated reporter data and recomputes totals after deletion', async () => {
    await addReports()
    const session = await rawRequest(app).post('/api/auth/login').send({ email: 'campus.user@example.test', password: process.env.CIRS_DEMO_PASSWORD || 'CampusDemo2026!' }).expect(200)
    const mine = await rawRequest(app).get('/api/incidents/my?pageSize=50').set('Authorization', `Bearer ${session.body.token}`).expect(200)
    expect(mine.body).toHaveLength(34)
    expect(mine.body.every(row => row.reporterId === 100)).toBe(true)
    expect(mine.headers['x-total-count']).toBe('34')
    await request(app).delete('/api/incidents/1000').expect(204)
    const after = await request(app).get('/api/incidents?page=4').expect(200)
    expect(after.body).toEqual([])
    expect(after.headers).toMatchObject({ 'x-total-count': '60', 'x-total-pages': '3' })
    await request(app).get('/api/incidents/my?reporterId=102').expect(400)
  })
  it.each(['page=0', 'page=-1', 'page=1.5', 'page=01', 'pageSize=0', 'pageSize=51', 'pageSize=abc', 'page=1&page=2', 'page=9007199254740991&pageSize=50'])('rejects invalid pagination: %s', async query => {
    await request(app).get(`/api/incidents?${query}`).expect(400)
    await request(app).get(`/api/incidents/my?${query}`).expect(400)
  })
  it('returns an empty array and zero pages when a filter has no matches', async () => {
    const response = await request(app).get('/api/incidents?category=Missing').expect(200)
    expect(response.body).toEqual([])
    expect(response.headers).toMatchObject({ 'x-total-count': '0', 'x-total-pages': '0' })
  })
})
