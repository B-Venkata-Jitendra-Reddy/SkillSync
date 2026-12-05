
const mongoose = require('mongoose')

const Analysis = require('../models/Analysis')
const JobDescriptionAnalysis = require('../models/JobDescriptionAnalysis')
const SkillProgress = require('../models/SkillProgress')

const VALID_STATUSES = ['Learning', 'Completed', 'Mastered']

const normalizeSkill = value =>
  String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()

const getSkillProgressPage = async (req, res, next) => {
  try {
    const userId = req.session.user.id

    const [skills, latestAnalysis, latestJobAnalysis] =
      await Promise.all([
        SkillProgress.find({ user: userId })
          .sort({ updatedAt: -1 })
          .lean(),

        Analysis.findOne({ user: userId })
          .sort({ createdAt: -1 })
          .lean(),

        JobDescriptionAnalysis.findOne({ user: userId })
          .sort({ createdAt: -1 })
          .lean()
      ])

    // Suggestions from the latest syllabus analysis.
    const suggestions = new Map()

    if (latestAnalysis) {
      const syllabusSkills = latestAnalysis.extractedSkills || []
      const industrySkills = latestAnalysis.industrySkills || []
      const missingSkills =
        latestAnalysis.gapAnalysis?.missingSkills || []

      syllabusSkills.forEach(skill => {
        suggestions.set(normalizeSkill(skill), {
          skillName: skill,
          source: 'Syllabus'
        })
      })

      industrySkills.forEach(skill => {
        const key = normalizeSkill(skill)

        if (!suggestions.has(key)) {
          suggestions.set(key, {
            skillName: skill,
            source: 'Industry'
          })
        }
      })

      missingSkills.forEach(skill => {
        const key = normalizeSkill(skill)

        if (!suggestions.has(key)) {
          suggestions.set(key, {
            skillName: skill,
            source: 'Industry'
          })
        }
      })
    }

    // Include requirements from the latest JD comparison.
    if (latestJobAnalysis) {
      ;(latestJobAnalysis.requirements || []).forEach(item => {
        const key = normalizeSkill(item.skill)

        if (!suggestions.has(key)) {
          suggestions.set(key, {
            skillName: item.skill,
            source: 'Job Description'
          })
        }
      })
    }

    const trackedNames = new Set(
      skills.map(skill => skill.normalizedName)
    )

    const suggestedSkills = [...suggestions.values()]
      .filter(item => {
        return !trackedNames.has(normalizeSkill(item.skillName))
      })
      .slice(0, 40)

    const totalSkills = skills.length

    const learningCount = skills.filter(
      item => item.status === 'Learning'
    ).length

    const completedCount = skills.filter(
      item => item.status === 'Completed'
    ).length

    const masteredCount = skills.filter(
      item => item.status === 'Mastered'
    ).length

    // Progress points: Learning = 0, Completed = 70, Mastered = 100.
    const progressPoints = skills.reduce((total, item) => {
      if (item.status === 'Mastered') return total + 100
      if (item.status === 'Completed') return total + 70
      return total
    }, 0)

    const progressPercentage = totalSkills
      ? Math.round(progressPoints / totalSkills)
      : 0

    return res.render('skill-progress', {
      title: 'Skill Progress Tracker',
      skills,
      suggestedSkills,
      stats: {
        totalSkills,
        learningCount,
        completedCount,
        masteredCount,
        progressPercentage
      },
      error: req.query.error || null,
      success: req.query.success || null
    })
  } catch (error) {
    console.error('Skill progress page error:', error)
    next(error)
  }
}

const addSkill = async (req, res, next) => {
  try {
    const userId = req.session.user.id
    const skillName = String(req.body.skillName || '')
      .trim()
      .replace(/\s+/g, ' ')

    const source = req.body.source || 'Manual'

    if (!skillName || skillName.length > 120) {
      return res.redirect(
        '/skill-progress?error=' +
        encodeURIComponent('Enter a skill name up to 120 characters.')
      )
    }

    const allowedSources = [
      'Manual',
      'Syllabus',
      'Industry',
      'Job Description'
    ]

    if (!allowedSources.includes(source)) {
      return res.redirect(
        '/skill-progress?error=' +
        encodeURIComponent('Invalid skill source.')
      )
    }

    const normalizedName = normalizeSkill(skillName)

    try {
      await SkillProgress.create({
        user: userId,
        skillName,
        normalizedName,
        source,
        status: 'Learning'
      })
    } catch (error) {
      // MongoDB unique index prevents duplicate skills.
      if (error.code === 11000) {
        return res.redirect(
          '/skill-progress?error=' +
          encodeURIComponent('This skill is already in your tracker.')
        )
      }

      throw error
    }

    return res.redirect(
      '/skill-progress?success=' +
      encodeURIComponent('Skill added successfully.')
    )
  } catch (error) {
    console.error('Add skill error:', error)
    next(error)
  }
}

const updateSkillStatus = async (req, res, next) => {
  try {
    const userId = req.session.user.id
    const { skillId } = req.params
    const { status } = req.body

    if (!mongoose.isValidObjectId(skillId)) {
      return res.status(400).send('Invalid skill ID.')
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.redirect(
        '/skill-progress?error=' +
        encodeURIComponent('Invalid skill status.')
      )
    }

    // Ownership check: users can only update their own skills.
    const skill = await SkillProgress.findOne({
      _id: skillId,
      user: userId
    })

    if (!skill) {
      return res.status(404).send('Skill not found.')
    }

    if (skill.status !== status) {
      const now = new Date()

      skill.status = status

      if (status === 'Completed') {
        skill.completedAt = now
        skill.masteredAt = null
      } else if (status === 'Mastered') {
        skill.completedAt = skill.completedAt || now
        skill.masteredAt = now
      } else {
        // Moving back to Learning clears later milestones.
        skill.completedAt = null
        skill.masteredAt = null
      }

      skill.history.push({
        status,
        changedAt: now
      })

      // Keep the latest 50 status changes.
      if (skill.history.length > 50) {
        skill.history = skill.history.slice(-50)
      }

      await skill.save()
    }

    return res.redirect(
      '/skill-progress?success=' +
      encodeURIComponent('Skill progress updated.')
    )
  } catch (error) {
    console.error('Update skill status error:', error)
    next(error)
  }
}

const deleteSkill = async (req, res, next) => {
  try {
    const userId = req.session.user.id
    const { skillId } = req.params

    if (!mongoose.isValidObjectId(skillId)) {
      return res.status(400).send('Invalid skill ID.')
    }

    const deleted = await SkillProgress.findOneAndDelete({
      _id: skillId,
      user: userId
    })

    if (!deleted) {
      return res.status(404).send('Skill not found.')
    }

    return res.redirect(
      '/skill-progress?success=' +
      encodeURIComponent('Skill removed from your tracker.')
    )
  } catch (error) {
    console.error('Delete skill error:', error)
    next(error)
  }
}

module.exports = {
  getSkillProgressPage,
  addSkill,
  updateSkillStatus,
  deleteSkill
}
