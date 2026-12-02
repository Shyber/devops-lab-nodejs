import { accessibleIncident } from '../security/access.js'
import { check, fields, text, priorities, statuses } from '../utils/validation.js'
import { listComments, addComment, setPriority, setStatus } from '../data/workflow.js'

const isIT = user => ['ANALYST', 'ADMIN'].includes(user.role)
export async function comments (req, res) {
  fields(req.query, [])
  const incident = await accessibleIncident(req, req.params.id)
  res.json(await listComments(incident.id, isIT(req.user)))
}
export async function comment (req, res) {
  const incident = await accessibleIncident(req, req.params.id)
  fields(req.body, ['text', 'isInternal'])
  const content = text(req.body.text, 'text', 1, 2000)
  const internal = req.body.isInternal === undefined ? false : req.body.isInternal
  check(typeof internal === 'boolean', 400, 'INVALID_INPUT', 'isInternal must be a boolean')
  check(!internal || isIT(req.user), 403, 'FORBIDDEN', 'Only IT roles can add internal notes')
  res.status(201).json(await addComment(incident.id, req.user.id, content, internal))
}
export async function history (req, res) {
  fields(req.query, [])
  res.json((await accessibleIncident(req, req.params.id)).history)
}
export async function priority (req, res) {
  const incident = await accessibleIncident(req, req.params.id)
  fields(req.body, ['priority'])
  check(priorities.includes(req.body.priority), 400, 'INVALID_PRIORITY', 'Unknown priority')
  res.json(await setPriority(incident, req.body.priority, req.user.id))
}
export async function status (req, res) {
  const incident = await accessibleIncident(req, req.params.id)
  fields(req.body, ['status', 'reason'])
  check(statuses.includes(req.body.status), 400, 'INVALID_STATUS', 'Unknown status')
  const needsReason = ['RESOLVED', 'REJECTED'].includes(req.body.status)
  const reason = needsReason || req.body.reason !== undefined ? text(req.body.reason, 'reason', 1, 2000) : undefined
  res.json(await setStatus(incident, req.body.status, reason, req.user.id))
}
