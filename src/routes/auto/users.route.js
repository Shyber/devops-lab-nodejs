import express from 'express'
import { roles } from '../../security/auth.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import * as controller from '../../controllers/accountController.js'
const router = express.Router()
router.use('/api/users', roles('ADMIN'))
router.get('/api/users', asyncHandler(controller.list))
router.get('/api/users/:id', asyncHandler(controller.retrieve))
router.post('/api/users', asyncHandler(controller.create))
router.put('/api/users/:id', asyncHandler(controller.update))
router.delete('/api/users/:id', controller.remove)
export default router
