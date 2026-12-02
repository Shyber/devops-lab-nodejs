import { listIncidents, createIncident, updateIncident, deleteIncident, findIncident, assignIncident, listAssignedIncidents } from '../data/cirsStore.js'
import { check, fields, id, text, statuses, priorities } from '../utils/validation.js'
import { accessibleIncident } from '../security/access.js'

export async function list (req, res) {
  fields(req.query, ['status', 'priority', 'category', 'categoryId'])
  const { status, priority } = req.query
  if (status !== undefined) check(statuses.includes(status), 400, 'INVALID_STATUS', 'Unknown status')
  if (priority !== undefined) check(priorities.includes(priority), 400, 'INVALID_PRIORITY', 'Unknown priority')
  const categoryId = req.query.categoryId === undefined ? undefined : id(req.query.categoryId)
  check(req.query.category === undefined || categoryId === undefined, 400, 'INVALID_FILTER', 'Use category or categoryId, not both')
  const category = req.query.category === undefined ? undefined : text(req.query.category, 'category', 1, 100)
  res.json(await listIncidents({ status, priority, categoryId, category }))
}
export async function mine (req, res) {
  fields(req.query, [])
  res.json(await listIncidents({ reporterId: req.user.id }))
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
