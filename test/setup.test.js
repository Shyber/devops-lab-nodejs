import { beforeEach, describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { models } from '../src/models/index.js'
import { initialiseData } from '../src/data/seed.js'
const administrator = { name: 'Setup Test Administrator', email: 'setup@example.test', password: 'SetupValidation2026!' }
beforeEach(async () => {
  for (const model of Object.values(models)) await model.deleteMany({})
  await initialiseData()
})

describe('Clean client installation and initial administrator', () => {
  it('allows only one first administrator when two setup requests race', async () => {
    const responses = await Promise.all([administrator, { ...administrator, email: 'other.setup@example.test' }].map(body => request(app).post('/api/setup').send(body)))
    expect(responses.map(response => response.status).sort()).toEqual([201, 409])
    expect(await models.Account.countDocuments()).toBe(1)
  })
  it('starts without fabricated accounts, analysts, incidents or presence', async () => {
    for (const model of [models.Account, models.Analyst, models.Incident]) expect(await model.countDocuments()).toBe(0)
    expect((await request(app).get('/api/setup/status').expect(200)).body).toEqual({ required: true })
    await request(app).post('/api/auth/login').send({ email: 'admin@example.test', password: 'CampusDemo2026!' }).expect(401)
    await request(app).get('/api/incidents').expect(401)
  })
  it('creates only one administrator with chosen credentials and persists it', async () => {
    const result = await request(app).post('/api/setup').send(administrator).expect(201)
    expect(result.body.user).toMatchObject({ name: administrator.name, email: administrator.email, role: 'ADMIN', active: true })
    expect(result.body.user).not.toHaveProperty('password_hash')
    expect((await request(app).get('/api/setup/status')).body).toEqual({ required: false })
    await request(app).post('/api/setup').send({ ...administrator, email: 'second@example.test' }).expect(409)
    const login = await request(app).post('/api/auth/login').send({ email: administrator.email, password: administrator.password }).expect(200)
    await request(app).get('/api/users').auth(login.body.token, { type: 'bearer' }).expect(200)
    await initialiseData()
    expect(await models.Account.countDocuments()).toBe(1)
    expect(await models.Incident.countDocuments()).toBe(0)
  })
  it('rejects a foreign origin, non-JSON requests and invalid input without creating accounts', async () => {
    await request(app).post('/api/setup').set('Origin', 'https://outside.example').send(administrator).expect(403)
    await request(app).post('/api/setup').type('form').send(administrator).expect(415)
    await request(app).post('/api/setup').send({ ...administrator, password: 'short' }).expect(400)
    await request(app).post('/api/setup').send({ ...administrator, role: 'ADMIN' }).expect(400)
    expect(await models.Account.countDocuments()).toBe(0)
  })
  it('does not erase existing records when categories are initially empty', async () => {
    await models.Account.create({ id: 50, name: 'Existing Administrator', email: 'existing@example.test', passwordHash: 'retained-hash', role: 'ADMIN', active: true })
    await models.Category.deleteMany({})
    await initialiseData()
    expect((await models.Account.findOne({ id: 50 }).lean()).name).toBe('Existing Administrator')
    expect(await models.Category.countDocuments()).toBe(5)
    expect(await models.Incident.countDocuments()).toBe(0)
  })
})
