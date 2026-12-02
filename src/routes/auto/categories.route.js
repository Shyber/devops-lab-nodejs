import express from 'express'
import { roles } from '../../security/auth.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as controller from '../../controllers/categoryController.js'

const router = express.Router()
router.get('/api/categories', asyncHandler(controller.list))
router.post('/api/categories', roles('ADMIN'), asyncHandler(controller.create))
router.put('/api/categories/:id', roles('ADMIN'), asyncHandler(controller.update))
export default router
