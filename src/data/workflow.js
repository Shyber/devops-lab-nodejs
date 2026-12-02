import { Category, Comment, Incident } from '../models/index.js'
import { transact, nextId, guard } from './db.js'
import { findIncident, getIncident, recordChange, assertMutable, categoryView } from './cirsStore.js'
import { check, isFinal } from '../utils/validation.js'

const commentView = row => ({ id: row.id, incidentId: row.incidentId, authorId: row.authorId, text: row.text, isInternal: row.isInternal, createdAt: row.createdAt })
export async function listComments (incidentId, includeInternal) {
  const filter = { incidentId }
  if (!includeInternal) filter.isInternal = false
  return (await Comment.find(filter).sort({ id: 1 }).lean()).map(commentView)
}

async function writeComment (incidentId, authorId, content, isInternal, session) {
  const comment = { id: await nextId('comments', session), incidentId, authorId, text: content, isInternal, createdAt: new Date().toISOString() }
  await Comment.create([comment], { session })
  return commentView(comment)
}

export async function addComment (incidentId, authorId, content, isInternal) {
  return transact(async session => {
    await guard('incidents', session)
    assertMutable(await findIncident(incidentId, session))
    return writeComment(incidentId, authorId, content, isInternal, session)
  })
}

export async function setPriority (previous, priority, actorId) {
  return transact(async session => {
    await guard('incidents', session)
    const incident = await findIncident(previous.id, session)
    assertMutable(incident)
    if (incident.priority === priority) return incident
    await Incident.updateOne({ id: incident.id }, { $set: { priority, updatedAt: new Date().toISOString() } }, { session, runValidators: true })
    await recordChange(incident.id, 'PRIORITY_CHANGED', incident.priority, priority, actorId, session)
    return getIncident(incident.id, session)
  })
}

const transitions = { REPORTED: ['REJECTED'], ASSIGNED: ['IN_PROGRESS', 'REJECTED'], IN_PROGRESS: ['RESOLVED', 'REJECTED'], RESOLVED: ['CLOSED'], CLOSED: [], REJECTED: [] }
export function validateTransition (incident, status) {
  check(!isFinal(incident.status), 409, 'FINAL_INCIDENT', 'Closed and Rejected incidents are read-only')
  check(transitions[incident.status].includes(status), 409, 'INVALID_TRANSITION', 'This status transition is not allowed')
  if (status === 'IN_PROGRESS') check(incident.assignedAnalystId !== null, 409, 'ASSIGNEE_REQUIRED', 'Assign an analyst before starting work')
}

export async function setStatus (previous, status, reason, actorId) {
  return transact(async session => {
    await guard('incidents', session)
    const incident = await findIncident(previous.id, session)
    validateTransition(incident, status)
    await Incident.updateOne({ id: incident.id }, { $set: { status, updatedAt: new Date().toISOString() } }, { session, runValidators: true })
    if (status === 'RESOLVED' || status === 'REJECTED') await writeComment(incident.id, actorId, reason, false, session)
    await recordChange(incident.id, 'STATUS_CHANGED', incident.status, status, actorId, session)
    return getIncident(incident.id, session)
  })
}

export async function categoryById (categoryId) {
  const row = await Category.findOne({ id: categoryId }).lean()
  check(row, 404, 'CATEGORY_NOT_FOUND', 'Category not found')
  return categoryView(row)
}
export async function categoryNameExists (name, excludedId = -1, session) {
  const rows = await Category.find({ id: { $ne: excludedId } }).session(session || null).lean()
  return rows.some(category => category.name.toLowerCase() === name.toLowerCase())
}
export async function createCategory (name) {
  return transact(async session => {
    await guard('categories', session)
    check(!await categoryNameExists(name, -1, session), 409, 'DUPLICATE_CATEGORY', 'Category name already exists')
    const category = { id: await nextId('categories', session), name, active: true }
    await Category.create([category], { session })
    return categoryView(category)
  })
}
export async function updateCategory (previous, values) {
  return transact(async session => {
    await guard('categories', session)
    const current = await Category.findOne({ id: previous.id }).session(session).lean()
    check(current, 404, 'CATEGORY_NOT_FOUND', 'Category not found')
    if (values.name !== undefined) check(!await categoryNameExists(values.name, current.id, session), 409, 'DUPLICATE_CATEGORY', 'Category name already exists')
    const changes = values.name === undefined ? values : { ...values, nameKey: values.name.trim().toLowerCase() }
    const category = await Category.findOneAndUpdate({ id: current.id }, { $set: changes }, { session, returnDocument: 'after', runValidators: true }).lean()
    return categoryView(category)
  })
}
