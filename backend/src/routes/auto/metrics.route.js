import express from 'express'
import { roles } from '../../security/auth.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as controller from '../../controllers/metricsController.js'
const router = express.Router()
router.use('/api/metrics', roles('ANALYST', 'ADMIN'))
router.get('/api/metrics', asyncHandler(controller.retrieve))
router.post('/api/metrics', controller.rejectWrite)
export default router
