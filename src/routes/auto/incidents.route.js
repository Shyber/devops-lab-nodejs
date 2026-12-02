import express from 'express'
import { roles } from '../../security/auth.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as controller from '../../controllers/incidentController.js'

const router = express.Router()
router.get('/api/incidents', roles('ANALYST', 'ADMIN'), asyncHandler(controller.list))
router.get('/api/incidents/my', asyncHandler(controller.mine))
router.get('/api/incidents/:id', asyncHandler(controller.retrieve))
router.post('/api/incidents', roles('USER'), asyncHandler(controller.create))
router.put('/api/incidents/:id', asyncHandler(controller.update))
router.delete('/api/incidents/:id', asyncHandler(controller.remove))
export default router
