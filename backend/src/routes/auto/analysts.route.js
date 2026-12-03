import express from 'express'
import { roles } from '../../security/auth.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as controller from '../../controllers/analystController.js'
const router = express.Router()
router.get('/api/analysts', roles('ANALYST', 'ADMIN'), asyncHandler(controller.list))
router.get('/api/analysts/:id', roles('ANALYST', 'ADMIN'), asyncHandler(controller.retrieve))
router.post('/api/analysts', roles('ADMIN'), asyncHandler(controller.create))
export default router
