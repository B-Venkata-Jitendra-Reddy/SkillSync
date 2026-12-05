const mongoose = require('mongoose')
const { JOB_ROLES } = require('../config/jobRoles')

const analysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    fileName: {
      type: String,
      required: true,
      maxlength: 200
    },

    fileType: {
      type: String,
      enum: ['pdf', 'docx'],
      required: true
    },

    // Career selected for this particular analysis.
    targetJobRole: {
      type: String,
      enum: [...JOB_ROLES, 'Not selected'],
      default: 'Not selected',
      trim: true
    },

    extractedSkills: {
      type: [
        {
          type: String,
          trim: true
        }
      ],
      default: []
    },

    industrySkills: {
      type: [
        {
          type: String,
          trim: true
        }
      ],
      default: []
    },

    industrySkillPriorities: {
      type: [
        {
          skill: {
            type: String,
            required: true,
            trim: true
          },
          priority: {
            type: String,
            enum: ['High', 'Medium', 'Low'],
            required: true
          },
          reason: {
            type: String,
            default: '',
            trim: true,
            maxlength: 300
          }
        }
      ],
      default: []
    },

    gapAnalysis: {
      missingSkills: {
        type: [
          {
            type: String,
            trim: true
          }
        ],
        default: []
      },

      recommendation: {
        type: String,
        default: ''
      }
    },

    fullResult: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true
  }
)

// Optimized user history queries.
analysisSchema.index({
  user: 1,
  createdAt: -1
})

module.exports = mongoose.model('Analysis', analysisSchema)

// const mongoose = require('mongoose');

// const analysisSchema = new mongoose.Schema({
//   user: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true
//   },
//   fileName: {
//     type: String,
//     required: true
//   },
//   fileType: {
//     type: String,
//     enum: ['pdf', 'docx'],
//     required: true
//   },
//   extractedSkills: {
//     type: [String],
//     default: []
//   },
//   industrySkills: {
//     type: [String],
//     default: []
//   },
//   gapAnalysis: {
//     missingSkills: [String],
//     recommendation: String
//   },
//   fullResult: {
//     type: String, // raw JSON response from Gemini
//     required: true
//   },
//   createdAt: {
//     type: Date,
//     default: Date.now
//   }
// });

// module.exports = mongoose.model('Analysis', analysisSchema);
