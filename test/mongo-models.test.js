import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { connection, connectDatabase, disconnectDatabase, verifyNativeConnection } from '../src/data/db.js'
import { Account, Analyst, Category, Incident, History } from '../src/models/index.js'
import app from '../src/app.js'
import { testUri } from './helpers/mongo.js'

const password = 'CampusDemo2026!'
const login = async (email = 'admin@example.test') => (await request(app).post('/api/auth/login').send({ email, password }).expect(200)).body.token
const api = (token, method, path) => request(app)[method](path).auth(token, { type: 'bearer' })

describe('MongoDB persistence, ODM and concurrency', () => {
  it('verifies the native driver and reconnects Mongoose without losing saved data', async () => {
    expect(await verifyNativeConnection(testUri)).toMatchObject({ driver: 'MongoClient', ok: true })
    const token = await login('campus.user@example.test')
    const created = (await api(token, 'post', '/api/incidents').send({ title: 'Persistent MongoDB report', description: 'Isolated persistence verification without client data.', categoryId: 1 }).expect(201)).body
    const database = connection.name
    await disconnectDatabase()
    await connectDatabase(testUri)
    expect(connection.name).toBe(database)
    const saved = (await api(token, 'get', `/api/incidents/${created.id}`).expect(200)).body
    expect(saved).toEqual(created)
    expect(await History.countDocuments({ incidentId: created.id, action: 'CREATED' })).toBe(1)
  })
  it('uses a validation middleware and activeOnly query helper on categories', async () => {
    const open = await Incident.find().openOnly().lean()
    expect(open.map(item => item.id).sort()).toEqual([1, 2, 3, 6])
    const category = await Category.create({ id: 700, name: '  New Specific Category  ', active: true })
    expect(category.name).toBe('New Specific Category')
    expect(category.nameKey).toBe('new specific category')
    const active = await Category.find().activeOnly().lean()
    expect(active.length).toBe(6)
    expect(active.every(item => item.active)).toBe(true)
    await expect(Category.create({ id: 701, name: 'NEW SPECIFIC CATEGORY' })).rejects.toMatchObject({ code: 11000 })
  })
  it('allocates distinct numeric public IDs during concurrent report creation', async () => {
    const token = await login('campus.user@example.test')
    const responses = await Promise.all(Array.from({ length: 5 }, (_, i) => api(token, 'post', '/api/incidents').send({ title: `Concurrent report ${i}`, description: 'An isolated report for numeric identifier contention verification.', categoryId: 1 })))
    expect(responses.map(response => response.status)).toEqual([201, 201, 201, 201, 201])
    const ids = responses.map(response => response.body.id)
    expect(new Set(ids).size).toBe(5)
    expect(ids.every(Number.isSafeInteger)).toBe(true)
    for (const response of responses) {
      expect(response.body).not.toHaveProperty('_id')
      expect(response.body).not.toHaveProperty('__v')
    }
  })
  it('preserves one active administrator under concurrent deactivations', async () => {
    const token = await login()
    const second = (await api(token, 'post', '/api/users').send({ name: 'Concurrency Admin', email: 'race.admin@example.test', password, role: 'ADMIN' }).expect(201)).body
    const responses = await Promise.all([101, second.id].map(id => api(token, 'put', `/api/users/${id}`).send({ active: false })))
    expect(responses.filter(response => response.status === 200)).toHaveLength(1)
    expect(responses.every(response => [200, 409, 401].includes(response.status))).toBe(true)
    expect(await Account.countDocuments({ role: 'ADMIN', active: true })).toBe(1)
  })
  it('does not assign open work to an analyst deactivated concurrently', async () => {
    const token = await login()
    const analyst = (await api(token, 'post', '/api/users').send({ name: 'Concurrency Analyst', email: 'race.analyst@example.test', password, role: 'ANALYST' }).expect(201)).body
    const [assignment, deactivation] = await Promise.all([
      api(token, 'post', '/api/assignments').send({ incidentId: 1, analystId: analyst.id }),
      api(token, 'put', `/api/users/${analyst.id}`).send({ active: false })
    ])
    expect([200, 201, 400, 409]).toContain(assignment.status)
    expect([200, 409]).toContain(deactivation.status)
    expect(assignment.status < 300 && deactivation.status < 300).toBe(false)
    const savedAnalyst = await Analyst.findOne({ id: analyst.id }).lean()
    const open = await Incident.countDocuments({ assignedAnalystId: analyst.id, status: { $nin: ['CLOSED', 'REJECTED'] } })
    expect(savedAnalyst.active || open === 0).toBe(true)
  })
  it('keeps ID allocation shared between accounts and analyst directory entries', async () => {
    const token = await login()
    const account = (await api(token, 'post', '/api/users').send({ name: 'New Account', email: 'counter.account@example.test', password, role: 'USER' }).expect(201)).body
    const analyst = (await api(token, 'post', '/api/analysts').send({ name: 'New Directory Analyst', email: 'counter.analyst@example.test' }).expect(201)).body
    expect(analyst.id).not.toBe(account.id)
    expect((await Account.findOne({ id: analyst.id }).lean()).email).toBe(analyst.email)
  })
})
