const mongoose = require('mongoose')

const Analysis = require('../models/Analysis')
const { calculateCoverage } = require('../services/coverageService')

const getCoveragePage = async (req, res, next) => {
  try {
    const { analysisId } = req.params
    const userId = req.session.user.id

    if (!mongoose.isValidObjectId(analysisId)) {
      return res.status(400).send('Invalid analysis ID.')
    }

    // Only allow users to access their own analysis.
    const analysis = await Analysis.findOne({
      _id: analysisId,
      user: userId
    }).lean()

    if (!analysis) {
      return res.status(404).send('Analysis not found.')
    }

    const coverage = calculateCoverage(analysis)

    return res.render('coverage', {
      title: 'Curriculum Coverage Score',
      analysis,
      coverage
    })
  } catch (error) {
    console.error('Coverage calculation error:', error)
    next(error)
  }
}

module.exports = {
  getCoveragePage
}
