import { listActiveCategories, listCategories } from '../data/cirsStore.js'
import { categoryById, createCategory, updateCategory } from '../data/workflow.js'
import { check, fields, id, text } from '../utils/validation.js'

export async function list (req, res) {
  fields(req.query, ['active'])
  if (req.query.active === undefined) return res.json(await listActiveCategories())
  check(req.query.active === 'all', 400, 'INVALID_FILTER', 'Only active=all is supported')
  check(req.user.role === 'ADMIN', 403, 'FORBIDDEN', 'Only administrators can list inactive categories')
  res.json(await listCategories())
}
export async function create (req, res) {
  fields(req.body, ['name'])
  const category = await createCategory(text(req.body.name, 'name', 1, 100))
  res.location(`/api/categories/${category.id}`).status(201).json(category)
}
export async function update (req, res) {
  const category = await categoryById(id(req.params.id))
  fields(req.body, ['name', 'active'])
  check(Object.keys(req.body).length > 0, 400, 'INVALID_INPUT', 'Provide name or active')
  const values = { ...req.body }
  if (values.name !== undefined) values.name = text(values.name, 'name', 1, 100)
  if (values.active !== undefined) check(typeof values.active === 'boolean', 400, 'INVALID_INPUT', 'active must be a boolean')
  res.json(await updateCategory(category, values))
}
