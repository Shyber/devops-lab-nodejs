import { Analyst, Category, Incident, History } from '../../src/models/index.js'
const tables = { analysts: Analyst, categories: Category, incidents: Incident, incident_history: History }
export const snapshot = async () => JSON.stringify(await Promise.all(Object.values(tables).map(model => model.find().sort({ id: 1 }).select('-_id -__v').lean())))
export const count = table => tables[table].countDocuments()
