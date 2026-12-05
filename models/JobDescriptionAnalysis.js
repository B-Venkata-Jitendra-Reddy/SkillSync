const mongoose = require('mongoose')

const requirementSchema = new mongoose.Schema(
  {
    skill: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      required: true
    },
    status: {
      type: String,
      enum: ['Matched', 'Partially Matched', 'Missing'],
      required: true
    },
    matchedEvidence: {
      type: [String],
      default: []
    },
    explanation: {
      type: String,
      default: '',
      maxlength: 500
    }
  },
  { _id: false }
)

const jobDescriptionAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    analysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Analysis',
      required: true,
      index: true
    },
    fileName: {
      type: String,
      required: true,
      maxlength: 200
    },
    comparisonMode: {
      type: String,
      enum: ['Job Description Comparison', 'Role-Based Comparison'],
      default: 'Job Description Comparison'
    },
    jobTitle: {
      type: String,
      default: 'Not specified',
      maxlength: 150
    },
    company: {
      type: String,
      default: 'Not specified',
      maxlength: 150
    },
    matchScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    totalRequirements: {
      type: Number,
      default: 0
    },
    matchedCount: {
      type: Number,
      default: 0
    },
    partialCount: {
      type: Number,
      default: 0
    },
    missingCount: {
      type: Number,
      default: 0
    },
    requirements: {
      type: [requirementSchema],
      default: []
    },
    strengths: {
      type: [String],
      default: []
    },
    recommendations: {
      type: [String],
      default: []
    },
    summary: {
      type: String,
      default: '',
      maxlength: 2000
    }
  },
  { timestamps: true }
)

jobDescriptionAnalysisSchema.index({
  user: 1,
  analysis: 1,
  createdAt: -1
})

module.exports = mongoose.model(
  'JobDescriptionAnalysis',
  jobDescriptionAnalysisSchema
)
