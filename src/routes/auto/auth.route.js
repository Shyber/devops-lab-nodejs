import express from 'express'
import { requireAuth } from '../../security/auth.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as controller from '../../controllers/authController.js'
const router = express.Router()
router.post('/api/auth/login', asyncHandler(controller.login))
router.get('/api/auth/me', requireAuth, controller.me)
router.post('/api/auth/logout', requireAuth, asyncHandler(controller.logout))
export default router
