const mongoose = require('mongoose')

const Analysis = require('../models/Analysis')
const Roadmap = require('../models/Roadmap')

const { generatePersonalizedRoadmap } = require('../services/geminiService')

const VALID_DURATIONS = [30, 60, 90]

const getRoadmapPage = async (req, res, next) => {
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
      return res.status(404).send('Analysis not found.')
    }

    const roadmaps = await Roadmap.find({
      analysis: analysisId,
      user: userId
    })
      .sort({ createdAt: -1 })
      .lean()

    let selectedRoadmap = null

    if (req.query.roadmapId) {
      if (!mongoose.isValidObjectId(req.query.roadmapId)) {
        return res.status(400).send('Invalid roadmap ID.')
      }

      selectedRoadmap =
        roadmaps.find(item => item._id.toString() === req.query.roadmapId) ||
        null
    } else if (roadmaps.length) {
      selectedRoadmap = roadmaps[0]
    }

    return res.render('roadmap', {
      title: 'Personalized Learning Roadmap',
      analysis,
      roadmaps,
      selectedRoadmap,
      error: req.query.error || null,
      success: null
    })
  } catch (error) {
    next(error)
  }
}


const generateRoadmap = async (req, res, next) => {
  const { analysisId } = req.params

  try {
    const userId = req.session.user.id
    const durationDays = Number(req.body.durationDays)

    // Validate analysis ID.
    if (!mongoose.isValidObjectId(analysisId)) {
      return res.status(400).send('Invalid analysis ID.')
    }

    // Validate selected duration.
    if (!VALID_DURATIONS.includes(durationDays)) {
      return res.redirect(
        `/roadmap/${analysisId}?error=${encodeURIComponent(
          'Please select a valid duration.'
        )}`
      )
    }

    // Confirm ownership of the analysis.
    const analysis = await Analysis.findOne({
      _id: analysisId,
      user: userId
    }).lean()

    if (!analysis) {
      return res.status(404).send('Analysis not found.')
    }

    // Get target job role.
    const targetJobRole = analysis.targetJobRole

    if (!targetJobRole || targetJobRole === 'Not selected') {
      return res.redirect(
        `/roadmap/${analysisId}?error=${encodeURIComponent(
          'Target job role is missing.'
        )}`
      )
    }

    // Get missing skills.
    const missingSkills = analysis.gapAnalysis?.missingSkills || []

    if (!missingSkills.length) {
      return res.redirect(
        `/roadmap/${analysisId}?error=${encodeURIComponent(
          'No missing skills found.'
        )}`
      )
    }

    // Generate personalized roadmap using Gemini.
    const roadmapData = await generatePersonalizedRoadmap({
      targetJobRole,
      durationDays,
      missingSkills,
      extractedSkills: analysis.extractedSkills || []
    })

    // Validate Gemini response.
    if (
      !roadmapData ||
      !roadmapData.overview ||
      !Array.isArray(roadmapData.weeklyPlan) ||
      roadmapData.weeklyPlan.length === 0
    ) {
      throw new Error(
        'Gemini returned an invalid roadmap. Please try again.'
      )
    }

    // Save roadmap in MongoDB.
    const roadmap = await Roadmap.create({
      user: userId,
      analysis: analysis._id,
      targetJobRole,
      durationDays,
      overview: roadmapData.overview,
      weeklyPlan: roadmapData.weeklyPlan
    })

    console.log(
      `SkillSync roadmap generated: ${durationDays} days | ${targetJobRole}`
    )

    return res.redirect(
      `/roadmap/${analysisId}?roadmapId=${roadmap._id}`
    )

  } catch (error) {
    console.error('Roadmap generation error:', error)

    const message =
      error.message || 'Unable to generate your learning roadmap.'

    return res.redirect(
      `/roadmap/${analysisId}?error=${encodeURIComponent(message)}`
    )
  }
}


// const generateRoadmap = async (req, res, next) => {
//   const { analysisId } = req.params

//   try {
//     //
//     const userId = req.session.user.id

//     const durationDays = Number(req.body.durationDays)

//     if (!VALID_DURATIONS.includes(durationDays)) {
//       return res.redirect(
//         `/roadmap/${analysisId}?error=Please+select+a+valid+duration`
//       )
//     }

//     if (!mongoose.isValidObjectId(analysisId)) {
//       return res.status(400).send('Invalid analysis ID.')
//     }

//     // Confirm ownership of the analysis.
//     const analysis = await Analysis.findOne({
//       _id: analysisId,
//       user: userId
//     }).lean()

//     if (!analysis) {
//       return res.status(404).send('Analysis not found.')
//     }

//     const targetJobRole = analysis.targetJobRole

//     if (!targetJobRole || targetJobRole === 'Not selected') {
//       return res.redirect(
//         `/roadmap/${analysisId}?error=Target+job+role+is+missing`
//       )
//     }

//     const missingSkills = analysis.gapAnalysis?.missingSkills || []

//     if (!missingSkills.length) {
//       return res.redirect(
//         `/roadmap/${analysisId}?error=No+missing+skills+found`
//       )
//     }

//     // Generate personalized roadmap using Gemini.
//     const roadmapData = await generatePersonalizedRoadmap({
//       targetJobRole,
//       durationDays,
//       missingSkills,
//       extractedSkills: analysis.extractedSkills || []
//     })

//     // Store roadmap separately; don't overwrite old roadmaps.
//     const roadmap = await Roadmap.create({
//       user: userId,
//       analysis: analysis._id,
//       targetJobRole,
//       durationDays,
//       overview: roadmapData.overview,
//       weeklyPlan: roadmapData.weeklyPlan
//     })

//     console.log(
//       `SkillSync roadmap generated: ${durationDays} days | ${targetJobRole}`
//     )

//     return res.redirect(`/roadmap/${analysisId}?roadmapId=${roadmap._id}`)
//   } catch (error) {
//     console.error('Roadmap generation error:', error)

//     const message = error.message || 'Unable to generate your learning roadmap.'

//     return res.redirect(
//       `/roadmap/${analysisId}?error=${encodeURIComponent(message)}`
//     )
//   }
//   // catch (error) {
//   //   console.error('Roadmap generation error:', error.message)

//   //   // Keep the existing global error-handling architecture.
//   //   next(error)
//   // }
// }

module.exports = {
  getRoadmapPage,
  generateRoadmap
}
