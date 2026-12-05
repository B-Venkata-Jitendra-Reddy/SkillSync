
const mongoose = require('mongoose')

const historySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['Learning', 'Completed', 'Mastered'],
      required: true
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
)

const skillProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    skillName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },

    normalizedName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },

    source: {
      type: String,
      enum: [
        'Manual',
        'Syllabus',
        'Industry',
        'Job Description'
      ],
      default: 'Manual'
    },

    status: {
      type: String,
      enum: ['Learning', 'Completed', 'Mastered'],
      default: 'Learning'
    },

    startedAt: {
      type: Date,
      default: Date.now
    },

    completedAt: {
      type: Date,
      default: null
    },

    masteredAt: {
      type: Date,
      default: null
    },

    history: {
      type: [historySchema],
      default: function () {
        return [{ status: 'Learning', changedAt: new Date() }]
      }
    }
  },
  {
    timestamps: true
  }
)

// One record for each skill per student.
skillProgressSchema.index(
  { user: 1, normalizedName: 1 },
  { unique: true }
)

// Efficiently retrieve a student's skills.
skillProgressSchema.index({
  user: 1,
  status: 1,
  updatedAt: -1
})

module.exports = mongoose.model('SkillProgress', skillProgressSchema)
