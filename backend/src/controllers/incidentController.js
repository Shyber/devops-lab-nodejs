import { listIncidentPage, createIncident, updateIncident, deleteIncident, findIncident, assignIncident, listAssignedIncidents } from '../data/cirsStore.js'
import { check, fields, id, text, statuses, priorities } from '../utils/validation.js'
import { accessibleIncident } from '../security/access.js'

function pagination (query) {
  const page = query.page === undefined ? 1 : id(query.page)
  const pageSize = query.pageSize === undefined ? 20 : id(query.pageSize)
  check(pageSize <= 50 && Number.isSafeInteger((page - 1) * pageSize), 400, 'INVALID_PAGINATION', 'pageSize must be at most 50 and page must be in range')
  return { page, pageSize }
}

async function sendPage (res, filters, query) {
  const { page, pageSize } = pagination(query)
  const result = await listIncidentPage(filters, page, pageSize)
  res.set({ 'X-Total-Count': String(result.total), 'X-Page': String(page), 'X-Page-Size': String(pageSize), 'X-Total-Pages': String(result.totalPages) })
  res.json(result.items)
}

export async function list (req, res) {
  fields(req.query, ['status', 'priority', 'category', 'categoryId', 'page', 'pageSize'])
  const { status, priority } = req.query
  if (status !== undefined) check(statuses.includes(status), 400, 'INVALID_STATUS', 'Unknown status')
  if (priority !== undefined) check(priorities.includes(priority), 400, 'INVALID_PRIORITY', 'Unknown priority')
  const categoryId = req.query.categoryId === undefined ? undefined : id(req.query.categoryId)
  check(req.query.category === undefined || categoryId === undefined, 400, 'INVALID_FILTER', 'Use category or categoryId, not both')
  const category = req.query.category === undefined ? undefined : text(req.query.category, 'category', 1, 100)
  await sendPage(res, { status, priority, categoryId, category }, req.query)
}
export async function mine (req, res) {
  fields(req.query, ['page', 'pageSize'])
  await sendPage(res, { reporterId: req.user.id }, req.query)
}
export async function retrieve (req, res) { res.json(await accessibleIncident(req, req.params.id)) }

const editable = ['title', 'description', 'categoryId']
const rules = { title: value => text(value, 'title', 5, 120), description: value => text(value, 'description', 20, 5000), categoryId: id }
export async function create (req, res) {
  fields(req.body, editable)
  const values = Object.fromEntries(editable.map(key => [key, rules[key](req.body[key])]))
  const incident = await createIncident(values, req.user.id)
  res.location(`/api/incidents/${incident.id}`).status(201).json(incident)
}
export async function update (req, res) {
  const incident = await accessibleIncident(req, req.params.id)
  fields(req.body, editable)
  const keys = Object.keys(req.body)
  check(keys.length > 0, 400, 'INVALID_INPUT', `Provide at least one of: ${editable.join(', ')}`)
  const changes = Object.fromEntries(keys.map(key => [key, rules[key](req.body[key])]))
  res.json(await updateIncident(incident, changes, req.user.id))
}
export async function remove (req, res) {
  const incident = await accessibleIncident(req, req.params.id)
  await deleteIncident(incident.id)
  res.status(204).end()
}
const assignmentView = item => ({ incidentId: item.id, analystId: item.assignedAnalystId, status: item.status })
export async function assignments (req, res) {
  fields(req.query, ['incidentId'])
  const records = req.query.incidentId === undefined ? await listAssignedIncidents() : [await findIncident(req.query.incidentId)].filter(item => item.assignedAnalystId !== null)
  res.json(records.map(assignmentView))
}
export async function assign (req, res) {
  fields(req.body, ['incidentId', 'analystId'])
  const incident = await findIncident(req.body.incidentId)
  const outcome = await assignIncident(incident, id(req.body.analystId), req.user.id, true)
  res.status(outcome.firstAssignment ? 201 : 200).json(assignmentView(outcome.incident))
}
