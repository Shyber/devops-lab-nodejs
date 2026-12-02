import { metricCounts } from '../data/cirsStore.js'
import { fields } from '../utils/validation.js'
export async function retrieve (req, res) {
  fields(req.query, [])
  res.json({ system: 'Cyber Incident Reporting System', status: 'Operational', ...await metricCounts(), systemUptime: process.uptime() })
}
export const rejectWrite = (req, res) => res.set('Allow', 'GET').status(405).json({ error: true, code: 'READ_ONLY_METRICS', message: 'Metrics are calculated from incidents and analysts' })
