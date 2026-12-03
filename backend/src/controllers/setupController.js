import { setupRequired, setupAdministrator } from '../security/auth.js'
import { check, fields } from '../utils/validation.js'
export const status = async (req, res) => res.json({ required: await setupRequired() })
export async function create (req, res) {
  check(['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.ip), 403, 'LOCAL_SETUP_ONLY', 'Initial setup must be completed on this computer')
  const origin = req.get('origin')
  check(!origin || origin === `${req.protocol}://${req.get('host')}`, 403, 'INVALID_ORIGIN', 'Initial setup must use this application origin')
  check(req.is('application/json'), 415, 'JSON_REQUIRED', 'Initial setup requires application/json')
  fields(req.body, ['name', 'email', 'password'])
  res.status(201).json({ user: await setupAdministrator(req.body) })
}
