const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileType: {
    type: String,
    enum: ['pdf', 'docx'],
    required: true
  },
  extractedSkills: {
    type: [String],
    default: []
  },
  industrySkills: {
    type: [String],
    default: []
  },
  gapAnalysis: {
    missingSkills: [String],
    recommendation: String
  },
  fullResult: {
    type: String, // raw JSON response from Gemini
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Analysis', analysisSchema);