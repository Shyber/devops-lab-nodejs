import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { Account, Analyst, Incident, Session, Setting, Counter } from '../models/index.js'
import { transact, guard, nextId } from '../data/db.js'
import { check, text, id } from '../utils/validation.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { demoMode } from '../config.js'
import { assertFixtureDatabase } from '../data/fixtureSafety.js'

const lifetime = 30 * 60
const issuer = 'cirs-local'
const audience = 'cirs-web'
const dummyHash = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10)
export const accountById = (accountId, session) => Account.findOne({ id: accountId }).session(session || null).lean()
export const publicAccount = row => row && ({ id: row.id, name: row.name, email: row.email, role: row.role, active: row.active })
export const listAccounts = async () => (await Account.find().sort({ id: 1 }).lean()).map(publicAccount)
async function signingSecret () {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET
  const row = await Setting.findOneAndUpdate({ _id: 'jwt_secret' }, { $setOnInsert: { value: crypto.randomBytes(48).toString('hex') } }, { upsert: true, returnDocument: 'after' }).lean()
  return row.value
}
/** Only explicit fixture initialisation calls this function. */
export async function seedAccounts () {
  assertFixtureDatabase()
  const passwordHash = await bcrypt.hash(process.env.CIRS_DEMO_PASSWORD || 'CampusDemo2026!', 10)
  const entries = [
    [1, 'Maya Chen', 'maya.chen@example.test', 'ANALYST', true],
    [2, 'Leo Martin', 'leo.martin@example.test', 'ANALYST', true],
    [3, 'Nora Silva', 'nora.silva@example.test', 'ANALYST', false],
    [100, 'Demo Campus User', 'campus.user@example.test', 'USER', true],
    [101, 'Demo Administrator', 'admin@example.test', 'ADMIN', true],
    [102, 'Other Campus User', 'other.user@example.test', 'USER', true]
  ]
  for (const [accountId, name, email, role, active] of entries) {
    await Account.updateOne({ id: accountId }, { $setOnInsert: { name, email, passwordHash, role, active } }, { upsert: true, runValidators: true })
  }
  await Counter.updateOne({ _id: 'accounts' }, { $max: { seq: 102 } }, { upsert: true })
}
export async function resetAccounts () {
  assertFixtureDatabase()
  await Session.deleteMany({})
  await Account.deleteMany({})
  await seedAccounts()
}
export async function signIn (email, suppliedPassword) {
  const row = typeof email === 'string' ? await Account.findOne({ email: email.trim().toLowerCase() }).lean() : null
  const matches = typeof suppliedPassword === 'string' && await bcrypt.compare(suppliedPassword, row?.passwordHash || dummyHash)
  check(row && matches && row.active, 401, 'INVALID_CREDENTIALS', 'Invalid email or password')
  const sessionId = crypto.randomUUID()
  const token = jwt.sign({}, await signingSecret(), { algorithm: 'HS256', subject: String(row.id), jwtid: sessionId, expiresIn: lifetime, issuer, audience })
  await Session.create({ id: sessionId, accountId: row.id, expiresAt: jwt.decode(token).exp, revoked: false })
  return { token, user: publicAccount(row), expiresIn: lifetime }
}
export const requireAuth = asyncHandler(async (req, res, next) => {
  const authorization = req.get('authorization') || ''
  check(/^Bearer [^ ]+$/.test(authorization), 401, 'UNAUTHENTICATED', 'Please log in')
  let decoded
  try { decoded = jwt.verify(authorization.slice(7), await signingSecret(), { algorithms: ['HS256'], issuer, audience }) } catch {
    check(false, 401, 'UNAUTHENTICATED', 'Session expired or invalid; please log in')
  }
  const session = await Session.findOne({ id: decoded.jti }).lean()
  const account = await accountById(Number(decoded.sub))
  check(session && session.accountId === account?.id && !session.revoked && session.expiresAt > Math.floor(Date.now() / 1000) && account.active,
    401, 'UNAUTHENTICATED', 'Session expired or invalid; please log in')
  req.user = publicAccount(account)
  req.sessionId = session.id
  next()
})
export const roles = (...allowed) => (req, res, next) => {
  try { check(req.user && allowed.includes(req.user.role), 403, 'FORBIDDEN', 'This action is not permitted for your role'); next() } catch (error) { next(error) }
}
export const signOut = async sessionId => { await Session.updateOne({ id: sessionId }, { $set: { revoked: true } }) }
async function accountValues (body, existing, session) {
  const name = body.name === undefined ? existing?.name : text(body.name, 'name', 2, 100)
  const email = body.email === undefined ? existing?.email : text(body.email, 'email', 3, 254).toLowerCase()
  check(typeof name === 'string' && typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 400, 'INVALID_INPUT', 'Provide a name and valid email')
  const role = body.role === undefined ? existing?.role : body.role
  check(['USER', 'ANALYST', 'ADMIN'].includes(role), 400, 'INVALID_INPUT', 'Choose USER, ANALYST or ADMIN')
  const active = body.active === undefined ? (existing ? existing.active : true) : body.active
  check(typeof active === 'boolean', 400, 'INVALID_INPUT', 'active must be a boolean')
  const filter = { email, id: { $ne: existing?.id || -1 } }
  check(!await Account.exists(filter).session(session) && !await Analyst.exists(filter).session(session), 409, 'DUPLICATE_EMAIL', 'Email already exists')
  let passwordHash = existing?.passwordHash
  if (body.password !== undefined) {
    check(typeof body.password === 'string' && body.password.length >= 12 && Buffer.byteLength(body.password, 'utf8') <= 72,
      400, 'INVALID_PASSWORD', 'Password must contain at least 12 characters and at most 72 UTF-8 bytes')
    passwordHash = await bcrypt.hash(body.password, 10)
  }
  check(passwordHash, 400, 'INVALID_PASSWORD', 'An initial password is required')
  return { name, email, role, active, passwordHash }
}
async function syncAnalyst (accountId, values, session) {
  const exists = await Analyst.exists({ id: accountId }).session(session)
  const data = { name: values.name, email: values.email, role: values.role, active: values.active }
  if (exists || values.role === 'ANALYST') await Analyst.updateOne({ id: accountId }, { $set: data }, { session, upsert: !exists, runValidators: true })
}
async function insertAccount (body, session) {
  const values = await accountValues(body, null, session)
  const accountId = await nextId('accounts', session)
  const [account] = await Account.create([{ id: accountId, ...values }], { session })
  await syncAnalyst(accountId, values, session)
  return publicAccount(account)
}
export const createAccount = body => transact(async session => {
  await guard('accounts', session)
  return insertAccount(body, session)
})
export const setupRequired = async () => !demoMode && await Account.countDocuments({}) === 0
export const setupAdministrator = body => transact(async session => {
  await guard('accounts', session)
  check(!demoMode && await Account.countDocuments({}).session(session) === 0, 409, 'SETUP_COMPLETE', 'Initial setup is already complete')
  return insertAccount({ ...body, role: 'ADMIN', active: true }, session)
})
export const updateAccount = (value, body) => transact(async session => {
  await guard('accounts', session)
  const accountId = id(value)
  const existing = await accountById(accountId, session)
  check(existing, 404, 'ACCOUNT_NOT_FOUND', 'Account not found')
  const values = await accountValues(body, existing, session)
  if (existing.role === 'ADMIN' && existing.active && (values.role !== 'ADMIN' || !values.active)) {
    check(await Account.countDocuments({ role: 'ADMIN', active: true, id: { $ne: accountId } }).session(session) > 0, 409, 'LAST_ADMIN', 'The last active administrator cannot be deactivated or demoted')
  }
  if ((values.role !== 'ANALYST' || !values.active) && existing.role === 'ANALYST') {
    check(await Incident.countDocuments({ assignedAnalystId: accountId, status: { $nin: ['CLOSED', 'REJECTED'] } }).session(session) === 0,
      409, 'OPEN_ASSIGNMENTS', 'Reassign open incidents before changing this analyst')
  }
  await Account.updateOne({ id: accountId }, { $set: values, $inc: { revision: 1 } }, { session, runValidators: true })
  await syncAnalyst(accountId, values, session)
  if (body.password !== undefined) await Session.updateMany({ accountId }, { $set: { revoked: true } }, { session })
  return publicAccount({ id: accountId, ...values })
})
