import { Account, Analyst, Category, Incident, Comment, History, Session, Counter } from '../models/index.js'
import { transact, nextId, guard } from './db.js'
import { check, id, isFinal } from '../utils/validation.js'
import { demoMode } from '../config.js'
import { assertFixtureDatabase } from './fixtureSafety.js'

export const demoReporter = { id: 100, name: 'Demo Campus User', role: 'USER' }
export const demoOperator = { id: 1, name: 'Maya Chen', role: 'ANALYST' }
const categoryNames = ['Phishing', 'Suspicious Link', 'Compromised Account', 'Malware', 'Other']

export async function seedDomain (session) {
  assertFixtureDatabase()
  for (const [index, name] of categoryNames.entries()) await Category.create([{ id: index + 1, name, active: true }], { session })
  await Category.create([{ id: 6, name: 'Retired training category', active: false }], { session })
  for (const [analystId, name, email, active] of [[1, 'Maya Chen', 'maya.chen@example.test', true], [2, 'Leo Martin', 'leo.martin@example.test', true], [3, 'Nora Silva', 'nora.silva@example.test', false]]) {
    await Analyst.updateOne({ id: analystId }, { $setOnInsert: { id: analystId, name, email, role: 'ANALYST', active } }, { upsert: true, session, runValidators: true })
  }
  if (await Incident.countDocuments({}).session(session) === 0) {
    const examples = [
      ['Suspicious campus email', 1, 'REPORTED', 'MEDIUM', null],
      ['Unexpected account access', 3, 'ASSIGNED', 'HIGH', 1],
      ['Malware warning in training VM', 4, 'IN_PROGRESS', 'CRITICAL', 2],
      ['Closed classroom demonstration', 5, 'CLOSED', 'LOW', 1],
      ['Rejected duplicate training report', 2, 'REJECTED', 'MEDIUM', null],
      ['Resolved training device incident', 4, 'RESOLVED', 'CRITICAL', 1]
    ]
    for (const [index, [title, categoryId, status, priority, assignedAnalystId]] of examples.entries()) {
      const at = `2026-11-01T10:0${index}:00.000Z`
      await Incident.create([{ id: index + 1, title, description: 'Fictional incident used for the local CIRS demonstration.', categoryId, reporterId: 100, status, priority, assignedAnalystId, createdAt: at, updatedAt: at }], { session })
    }
  }
  for (const [namespace, maximum] of [['categories', 6], ['incidents', 6], ['accounts', 3]]) {
    await Counter.updateOne({ _id: namespace }, { $max: { seq: maximum } }, { upsert: true, session })
  }
}

/** Explicit fixture reset; the clean client installation cannot call this. */
export async function resetStore () {
  assertFixtureDatabase()
  check(demoMode, 403, 'DEMO_ONLY', 'Fixture reset requires CIRS_MODE=demo')
  return transact(async session => {
    await guard('accounts', session)
    await guard('categories', session)
    await guard('incidents', session)
    for (const model of [Comment, History, Incident, Analyst, Category]) await model.deleteMany({}).session(session)
    await Counter.deleteMany({ _id: { $in: ['categories', 'incidents', 'comments', 'history'] } }).session(session)
    await seedDomain(session)
  })
}

export async function ensureSeeded () {
  if (demoMode) assertFixtureDatabase()
  return transact(async session => {
    await guard('accounts', session)
    await guard('categories', session)
    await guard('incidents', session)
    if (await Category.countDocuments({}).session(session)) return
    if (demoMode) return seedDomain(session)
    for (const name of categoryNames) await Category.create([{ id: await nextId('categories', session), name, active: true }], { session })
  })
}
export const analystView = row => row ? ({ id: row.id, name: row.name, email: row.email, role: row.role, active: row.active }) : undefined
export const categoryView = row => row ? ({ id: row.id, name: row.name, active: row.active }) : undefined
const historyView = row => ({ action: row.action, actorId: row.actorId, oldValue: row.oldValue, newValue: row.newValue, at: row.at })

export async function incidentView (row, session) {
  if (!row) return undefined
  const history = await History.find({ incidentId: row.id }).sort({ id: 1 }).session(session || null).lean()
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    categoryId: row.categoryId,
    reporterId: row.reporterId,
    status: row.status,
    priority: row.priority,
    assignedAnalystId: row.assignedAnalystId ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    history: history.map(historyView)
  }
}

export async function listAnalysts (active) {
  const filter = active === 'all' ? {} : { active: Boolean(active) }
  let eligibleEmails
  if (active === true) {
    const accounts = await Account.find({ active: true, role: 'ANALYST' }).select('id email').lean()
    eligibleEmails = new Map(accounts.map(row => [row.id, row.email.toLowerCase()]))
    Object.assign(filter, { role: 'ANALYST', id: { $in: [...eligibleEmails.keys()] } })
  }
  const rows = await Analyst.find(filter).sort({ id: 1 }).lean()
  return rows.filter(row => !eligibleEmails || eligibleEmails.get(row.id) === row.email.toLowerCase()).map(analystView)
}
export const getAnalyst = async analystId => analystView(await Analyst.findOne({ id: analystId }).lean())
export const emailExists = async email => Boolean(await Analyst.exists({ email }))

export async function createAnalyst ({ name, email, active }) {
  return transact(async session => {
    await guard('accounts', session)
    const analystId = await nextId('accounts', session)
    const [row] = await Analyst.create([{ id: analystId, name, email, active: Boolean(active), role: 'ANALYST' }], { session })
    return analystView(row)
  })
}

export const listActiveCategories = async () => (await Category.find({}).activeOnly().sort({ id: 1 }).lean()).map(categoryView)
export const listCategories = async () => (await Category.find({}).sort({ id: 1 }).lean()).map(categoryView)
export const getCategory = async categoryId => categoryView(await Category.findOne({ id: categoryId }).lean())

export async function requireActiveCategory (categoryId, session) {
  const category = await Category.findOne({ id: categoryId }).session(session || null).lean()
  check(category, 404, 'CATEGORY_NOT_FOUND', 'Category not found')
  check(category.active, 400, 'INACTIVE_CATEGORY', 'Choose an active category')
  return category
}

async function incidentFilter ({ status, priority, categoryId, category, reporterId } = {}) {
  const filter = {}
  if (status !== undefined) filter.status = status
  if (priority !== undefined) filter.priority = priority
  if (categoryId !== undefined) filter.categoryId = categoryId
  if (reporterId !== undefined) filter.reporterId = reporterId
  if (category !== undefined) {
    const matched = await Category.findOne({ name: category }).lean()
    filter.categoryId = matched ? matched.id : -1
  }
  return filter
}

export async function listIncidents (options = {}) {
  const filter = await incidentFilter(options)
  const records = await Incident.find(filter).sort({ createdAt: -1, id: -1 }).lean()
  return Promise.all(records.map(row => incidentView(row)))
}

export async function listIncidentPage (options, page, pageSize) {
  const filter = await incidentFilter(options)
  const [total, records] = await Promise.all([
    Incident.countDocuments(filter),
    Incident.find(filter).sort({ createdAt: -1, id: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean()
  ])
  return { items: await Promise.all(records.map(row => incidentView(row))), total, page, pageSize, totalPages: Math.ceil(total / pageSize) }
}

export const getIncident = async (incidentId, session) => incidentView(await Incident.findOne({ id: incidentId }).session(session || null).lean(), session)
export async function findIncident (value, session) {
  const incident = await getIncident(id(value), session)
  check(incident, 404, 'INCIDENT_NOT_FOUND', 'Incident not found')
  return incident
}

export function assertMutable (incident) {
  check(!isFinal(incident.status), 409, 'FINAL_INCIDENT', 'Closed and Rejected incidents are read-only')
}

export async function recordChange (incidentId, action, oldValue, newValue, actorId, session) {
  check(Number.isSafeInteger(actorId), 400, 'INVALID_ACTOR', 'An authenticated actor is required')
  const write = async currentSession => {
    const historyId = await nextId('history', currentSession)
    await History.create([{ id: historyId, incidentId, action, actorId, oldValue, newValue, at: new Date().toISOString() }], { session: currentSession })
  }
  if (session) return write(session)
  return transact(write)
}

export async function createIncident ({ title, description, categoryId }, reporterId) {
  return transact(async session => {
    await guard('categories', session)
    await guard('incidents', session)
    await requireActiveCategory(categoryId, session)
    check(Number.isSafeInteger(reporterId), 400, 'INVALID_ACTOR', 'An authenticated reporter is required')
    const incidentId = await nextId('incidents', session)
    const now = new Date().toISOString()
    await Incident.create([{ id: incidentId, title, description, categoryId, reporterId, status: 'REPORTED', priority: 'MEDIUM', assignedAnalystId: null, createdAt: now, updatedAt: now }], { session })
    await recordChange(incidentId, 'CREATED', null, 'REPORTED', reporterId, session)
    return getIncident(incidentId, session)
  })
}

export async function assignIncident (previous, analystId, actorId, includeOutcome = false) {
  return transact(async session => {
    await guard('accounts', session)
    await guard('incidents', session)
    const incident = await findIncident(previous.id, session)
    assertMutable(incident)
    const analyst = await Analyst.findOne({ id: analystId }).session(session).lean()
    check(analyst, 404, 'ANALYST_NOT_FOUND', 'Analyst not found')
    const account = await Account.findOne({ id: analystId }).session(session).lean()
    check(analyst.active && analyst.role === 'ANALYST' && account?.active && account.role === 'ANALYST' && account.email.toLowerCase() === analyst.email.toLowerCase(),
      400, 'INVALID_ANALYST', 'Choose an active ANALYST account')
    if (incident.assignedAnalystId === analystId) return includeOutcome ? { incident, firstAssignment: false } : incident
    await recordChange(incident.id, 'ASSIGNED', incident.assignedAnalystId, analystId, actorId, session)
    const status = incident.status === 'REPORTED' ? 'ASSIGNED' : incident.status
    if (status !== incident.status) await recordChange(incident.id, 'STATUS_CHANGED', incident.status, status, actorId, session)
    await Incident.updateOne({ id: incident.id }, { $set: { assignedAnalystId: analystId, status, updatedAt: new Date().toISOString() } }, { session, runValidators: true })
    const updated = await getIncident(incident.id, session)
    return includeOutcome ? { incident: updated, firstAssignment: incident.assignedAnalystId === null } : updated
  })
}

export async function updateIncident (previous, changes, actorId) {
  return transact(async session => {
    await guard('categories', session)
    await guard('incidents', session)
    const incident = await findIncident(previous.id, session)
    assertMutable(incident)
    if (changes.categoryId !== undefined) await requireActiveCategory(changes.categoryId, session)
    const changed = Object.keys(changes).filter(key => incident[key] !== changes[key])
    if (!changed.length) return incident
    const oldValue = Object.fromEntries(changed.map(key => [key, incident[key]]))
    const newValue = Object.fromEntries(changed.map(key => [key, changes[key]]))
    await Incident.updateOne({ id: incident.id }, { $set: { ...newValue, updatedAt: new Date().toISOString() } }, { session, runValidators: true })
    await recordChange(incident.id, 'UPDATED', oldValue, newValue, actorId, session)
    return getIncident(incident.id, session)
  })
}

export async function deleteIncident (incidentId) {
  return transact(async session => {
    await guard('incidents', session)
    const incident = await findIncident(incidentId, session)
    check(incident.status === 'REPORTED' && incident.assignedAnalystId === null, 409, 'INCIDENT_LOCKED', 'Only unassigned Reported incidents can be deleted')
    await Comment.deleteMany({ incidentId }).session(session)
    await History.deleteMany({ incidentId }).session(session)
    return (await Incident.deleteOne({ id: incidentId }).session(session)).deletedCount === 1
  })
}
export async function listAssignedIncidents () {
  const rows = await Incident.find({ assignedAnalystId: { $ne: null } }).sort({ id: 1 }).lean()
  return Promise.all(rows.map(row => incidentView(row)))
}

export async function metricCounts () {
  const signedIn = await Session.distinct('accountId', { revoked: false, expiresAt: { $gt: Math.floor(Date.now() / 1000) } })
  const [activeIncidents, criticalAlerts, onlineAnalysts] = await Promise.all([
    Incident.countDocuments({}).openOnly(), Incident.countDocuments({ priority: 'CRITICAL' }).openOnly(),
    Account.countDocuments({ id: { $in: signedIn }, active: true, role: 'ANALYST' })
  ])
  return { activeIncidents, criticalAlerts, onlineAnalysts }
}
