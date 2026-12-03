import mongoose from 'mongoose'

export const connection = mongoose.createConnection()
const { Schema } = mongoose
const identifier = { type: Number, required: true, min: 1, validate: Number.isSafeInteger, unique: true }
const isoDate = { type: String, required: true, validate: value => !Number.isNaN(Date.parse(value)) }
const options = { versionKey: false, id: false, bufferCommands: false, strict: 'throw' }
const role = { type: String, enum: ['USER', 'ANALYST', 'ADMIN'], required: true }
const email = { type: String, required: true, trim: true, lowercase: true, unique: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ }
function model (name, definition, configure) {
  const schema = new Schema(definition, options)
  if ('active' in definition) schema.query.activeOnly = function () { return this.where({ active: true }) }
  if (configure) configure(schema)
  return connection.model(name, schema)
}
export const Account = model('Account', { id: identifier, name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 }, email, passwordHash: { type: String, required: true }, role, active: { type: Boolean, default: true }, revision: { type: Number, default: 0 } })
export const Analyst = model('Analyst', { id: identifier, name: { type: String, required: true, trim: true }, email, role, active: { type: Boolean, default: true } })
export const Session = model('Session', { id: { type: String, required: true, unique: true }, accountId: { type: Number, required: true, index: true }, expiresAt: { type: Number, required: true }, revoked: { type: Boolean, default: false } })
export const Category = model('Category', { id: identifier, name: { type: String, required: true, trim: true, maxlength: 100 }, nameKey: { type: String, required: true, unique: true }, active: { type: Boolean, default: true } }, schema => {
  schema.pre('validate', function () { if (typeof this.name === 'string') this.nameKey = this.name.trim().toLowerCase() })
})
export const Incident = model('Incident', {
  id: identifier,
  title: { type: String, required: true, minlength: 5, maxlength: 120 },
  description: { type: String, required: true, minlength: 20, maxlength: 5000 },
  categoryId: { type: Number, required: true, index: true },
  reporterId: { type: Number, required: true, index: true },
  status: { type: String, enum: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED'], required: true },
  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], required: true },
  assignedAnalystId: { type: Number, default: null },
  createdAt: isoDate,
  updatedAt: isoDate,
  revision: { type: Number, default: 0 }
}, schema => {
  schema.query.openOnly = function () { return this.where({ status: { $nin: ['CLOSED', 'REJECTED'] } }) }
})
export const Comment = model('Comment', { id: identifier, incidentId: { type: Number, required: true, index: true }, authorId: { type: Number, required: true }, text: { type: String, required: true, maxlength: 2000 }, isInternal: { type: Boolean, default: false }, createdAt: isoDate })
export const History = model('History', { id: identifier, incidentId: { type: Number, required: true, index: true }, action: { type: String, required: true }, actorId: { type: Number, required: true }, oldValue: { type: Schema.Types.Mixed, default: null }, newValue: { type: Schema.Types.Mixed, default: null }, at: isoDate })
export const Counter = model('Counter', { _id: String, seq: { type: Number, default: 0 } })
export const Setting = model('Setting', { _id: String, value: Schema.Types.Mixed, revision: { type: Number, default: 0 } })
export const models = { Account, Analyst, Session, Category, Incident, Comment, History, Counter, Setting }
