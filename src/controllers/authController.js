import { fields } from '../utils/validation.js'
import { signIn, signOut } from '../security/auth.js'
export async function login (req, res) {
  fields(req.body, ['email', 'password'])
  res.json(await signIn(req.body.email, req.body.password))
}
export const me = (req, res) => res.json(req.user)
export async function logout (req, res) {
  await signOut(req.sessionId)
  res.status(204).end()
}
