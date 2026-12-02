import mongoose from 'mongoose'

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium'
    },
    status: {
      type: String,
      enum: ['open', 'investigating', 'contained', 'resolved'],
      default: 'open'
    },
    affectedSystem: {
      type: String,
      required: [true, 'Affected system is required'],
      trim: true
    },
    reportedBy: {
      type: String,
      default: 'soc-analyst',
      trim: true
    }
  },
  { timestamps: true }
)

const Incident = mongoose.models.Incident || mongoose.model('Incident', incidentSchema)

export default Incident
