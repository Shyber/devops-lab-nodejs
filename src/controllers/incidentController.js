import mongoose from 'mongoose'
import Incident from '../models/incidentModel.js'

export async function getIncidents (req, res, next) {
  try {
    const filter = {}
    if (req.query.status) filter.status = req.query.status
    if (req.query.severity) filter.severity = req.query.severity
    const incidents = await Incident.find(filter).sort({ createdAt: -1 })
    return res.status(200).json({ ok: true, data: incidents })
  } catch (err) {
    return next(err)
  }
}

export async function getIncidentById (req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: true, code: 'INVALID_ID', message: 'Invalid incident ID' })
    }
    const incident = await Incident.findById(req.params.id)
    if (!incident) {
      return res.status(404).json({ error: true, code: 'NOT_FOUND', message: 'Incident not found' })
    }
    return res.status(200).json({ ok: true, data: incident })
  } catch (err) {
    return next(err)
  }
}

export async function createIncident (req, res, next) {
  try {
    const incident = await Incident.create(req.body)
    return res.status(201).json({ ok: true, data: incident })
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: true, code: 'VALIDATION_ERROR', message: err.message })
    }
    return next(err)
  }
}

export async function updateIncident (req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: true, code: 'INVALID_ID', message: 'Invalid incident ID' })
    }
    const incident = await Incident.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    })
    if (!incident) {
      return res.status(404).json({ error: true, code: 'NOT_FOUND', message: 'Incident not found' })
    }
    return res.status(200).json({ ok: true, data: incident })
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: true, code: 'VALIDATION_ERROR', message: err.message })
    }
    return next(err)
  }
}

export async function deleteIncident (req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: true, code: 'INVALID_ID', message: 'Invalid incident ID' })
    }
    const incident = await Incident.findByIdAndDelete(req.params.id)
    if (!incident) {
      return res.status(404).json({ error: true, code: 'NOT_FOUND', message: 'Incident not found' })
    }
    return res.status(200).json({ ok: true, data: { id: incident._id } })
  } catch (err) {
    return next(err)
  }
}
