
const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    type: {
      type: String,
      default: 'Documentation',
      maxlength: 60
    }
  },
  { _id: false }
);

const weeklyPlanSchema = new mongoose.Schema(
  {
    weekNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 13
    },

    title: {
      type: String,
      required: true,
      maxlength: 150
    },

    focusSkills: {
      type: [String],
      default: []
    },

    learningGoals: {
      type: [String],
      default: []
    },

    tasks: {
      type: [String],
      default: []
    },

    project: {
      title: {
        type: String,
        required: true,
        maxlength: 150
      },
      description: {
        type: String,
        required: true,
        maxlength: 1000
      },
      deliverables: {
        type: [String],
        default: []
      }
    },

    resources: {
      type: [resourceSchema],
      default: []
    }
  },
  { _id: false }
);

const roadmapSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    analysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Analysis',
      required: true
    },

    targetJobRole: {
      type: String,
      required: true,
      trim: true
    },

    durationDays: {
      type: Number,
      enum: [30, 60, 90],
      required: true
    },

    overview: {
      type: String,
      required: true,
      maxlength: 1500
    },

    weeklyPlan: {
      type: [weeklyPlanSchema],
      required: true,
      validate: {
        validator: weeks => weeks.length > 0 && weeks.length <= 13,
        message: 'Roadmap must contain 1 to 13 weeks.'
      }
    }
  },
  {
    timestamps: true
  }
);

roadmapSchema.index({
  user: 1,
  analysis: 1,
  createdAt: -1
});

module.exports = mongoose.model('Roadmap', roadmapSchema);
