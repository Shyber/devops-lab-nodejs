import { check, fields, id } from '../utils/validation.js'
import { listAccounts, accountById, publicAccount, createAccount, updateAccount } from '../security/auth.js'
export const list = async (req, res) => res.json(await listAccounts())
export async function retrieve (req, res) {
  const account = await accountById(id(req.params.id))
  check(account, 404, 'ACCOUNT_NOT_FOUND', 'Account not found')
  res.json(publicAccount(account))
}
export async function create (req, res) {
  fields(req.body, ['name', 'email', 'password', 'role', 'active'])
  const user = await createAccount(req.body)
  res.location(`/api/users/${user.id}`).status(201).json(user)
}
export async function update (req, res) {
  fields(req.body, ['name', 'email', 'password', 'role', 'active'])
  check(Object.keys(req.body).length > 0, 400, 'INVALID_INPUT', 'Provide at least one account field')
  res.json(await updateAccount(req.params.id, req.body))
}
export const remove = (req, res) => res.status(405).set('Allow', 'GET, PUT').json({ error: true, code: 'METHOD_NOT_ALLOWED', message: 'Accounts are deactivated, not deleted, to preserve reports and comments' })
