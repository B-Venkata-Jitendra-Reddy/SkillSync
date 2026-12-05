const mongoose = require('mongoose')

const Analysis = require('../models/Analysis')
const JobDescriptionAnalysis = require('../models/JobDescriptionAnalysis')

const {
  analyzeJobDescriptionWithGemini
} = require('../services/geminiService')

const getJobDescriptionPage = async (req, res, next) => {
  try {
    const { analysisId } = req.params
    const userId = req.session.user.id

    if (!mongoose.isValidObjectId(analysisId)) {
      return res.status(400).send('Invalid analysis ID.')
    }

    const analysis = await Analysis.findOne({
      _id: analysisId,
      user: userId
    }).lean()

    if (!analysis) {
      return res.status(404).send('Syllabus analysis not found.')
    }

    const comparisons = await JobDescriptionAnalysis.find({
      analysis: analysisId,
      user: userId
    })
      .sort({ createdAt: -1 })
      .lean()

    let selectedComparison = null

    if (req.query.comparisonId) {
      if (!mongoose.isValidObjectId(req.query.comparisonId)) {
        return res.status(400).send('Invalid comparison ID.')
      }

      selectedComparison =
        comparisons.find(
          item => item._id.toString() === req.query.comparisonId
        ) || null

      if (!selectedComparison) {
        return res.status(404).send('Comparison not found.')
      }
    } else if (comparisons.length) {
      selectedComparison = comparisons[0]
    }

    return res.render('job-description', {
      title: 'Job Description Analyzer',
      analysis,
      comparisons,
      selectedComparison,
      error: req.query.error || null
    })
  } catch (error) {
    console.error('Job description page error:', error)
    next(error)
  }
}

const analyzeJobDescription = async (req, res, next) => {
  const { analysisId } = req.params

  try {
    const userId = req.session.user.id

    if (!mongoose.isValidObjectId(analysisId)) {
      return res.status(400).send('Invalid analysis ID.')
    }

    // Verify that the syllabus belongs to this user.
    const analysis = await Analysis.findOne({
      _id: analysisId,
      user: userId
    }).lean()

    if (!analysis) {
      return res.status(404).send('Syllabus analysis not found.')
    }

    const jobDescriptionText = String(
      req.body.jobDescription || ''
    ).trim()

    if (jobDescriptionText.length > 18000) {
      return res.redirect(
        `/job-description/${analysisId}?error=${encodeURIComponent(
          'Job description must not exceed 18,000 characters.'
        )}`
      )
    }

    const industrySkills = analysis.industrySkills || []

    // If the student leaves the description blank,
    // use the existing industry skills for role-based comparison.
    if (!jobDescriptionText && !industrySkills.length) {
      return res.redirect(
        `/job-description/${analysisId}?error=${encodeURIComponent(
          'No job description or industry skills are available for comparison.'
        )}`
      )
    }

    const result = await analyzeJobDescriptionWithGemini({
      jobDescriptionText,
      targetJobRole: analysis.targetJobRole,
      extractedSkills: analysis.extractedSkills || [],
      industrySkills,
      missingSkills: analysis.gapAnalysis?.missingSkills || []
    })

    const priorityWeights = {
      High: 3,
      Medium: 2,
      Low: 1
    }

    const statusCredits = {
      Matched: 1,
      'Partially Matched': 0.5,
      Missing: 0
    }

    let totalWeight = 0
    let earnedWeight = 0

    let matchedCount = 0
    let partialCount = 0
    let missingCount = 0

    for (const requirement of result.requirements) {
      const weight = priorityWeights[requirement.priority]
      const credit = statusCredits[requirement.status]

      totalWeight += weight
      earnedWeight += weight * credit

      if (requirement.status === 'Matched') matchedCount++
      if (requirement.status === 'Partially Matched') partialCount++
      if (requirement.status === 'Missing') missingCount++
    }

    const matchScore = totalWeight > 0
      ? Math.round((earnedWeight / totalWeight) * 100)
      : 0

    const comparison = await JobDescriptionAnalysis.create({
      user: userId,
      analysis: analysis._id,

      // Preserve the existing required fileName field in the model.
      fileName: jobDescriptionText
        ? 'Typed job description'
        : 'Role-based industry skill comparison',

      comparisonMode: result.comparisonMode,

      jobTitle: result.jobTitle,
      company: result.company,

      matchScore,
      totalRequirements: result.requirements.length,
      matchedCount,
      partialCount,
      missingCount,

      requirements: result.requirements,
      strengths: result.strengths,
      recommendations: result.recommendations,
      summary: result.summary
    })

    console.log(
      `Job comparison completed: ${matchScore}% | ${result.comparisonMode}`
    )

    return res.redirect(
      `/job-description/${analysisId}?comparisonId=${comparison._id}`
    )
  } catch (error) {
    console.error('Job description analysis error:', error)

    return res.redirect(
      `/job-description/${analysisId}?error=${encodeURIComponent(
        error.message || 'Unable to compare job requirements.'
      )}`
    )
  }
}

module.exports = {
  getJobDescriptionPage,
  analyzeJobDescription
}
