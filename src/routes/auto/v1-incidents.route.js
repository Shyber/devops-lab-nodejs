import { Router } from 'express'
import {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident
} from '../../controllers/incidentController.js'

const router = Router()

router.get('/api/v1/incidents', getIncidents)
router.get('/api/v1/incidents/:id', getIncidentById)
router.post('/api/v1/incidents', createIncident)
router.patch('/api/v1/incidents/:id', updateIncident)
router.delete('/api/v1/incidents/:id', deleteIncident)

export default router
