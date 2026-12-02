import express from 'express'
import { roles } from '../../security/auth.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as controller from '../../controllers/workflowController.js'

const router = express.Router()
router.get('/api/incidents/:id/comments', asyncHandler(controller.comments))
router.post('/api/incidents/:id/comments', asyncHandler(controller.comment))
router.get('/api/incidents/:id/history', asyncHandler(controller.history))
router.patch('/api/incidents/:id/priority', roles('ANALYST', 'ADMIN'), asyncHandler(controller.priority))
router.patch('/api/incidents/:id/status', roles('ANALYST', 'ADMIN'), asyncHandler(controller.status))
export default router
