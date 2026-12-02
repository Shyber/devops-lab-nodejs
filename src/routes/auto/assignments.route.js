import express from 'express'
import { roles } from '../../security/auth.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { assignments, assign } from '../../controllers/incidentController.js'

const router = express.Router()
const paths = ['/api/assignments', '/api/responses']
router.use(paths, roles('ANALYST', 'ADMIN'))
router.get(paths, asyncHandler(assignments))
router.post(paths, asyncHandler(assign))
export default router
