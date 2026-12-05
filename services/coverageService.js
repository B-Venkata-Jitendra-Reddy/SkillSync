const normalizeSkill = value =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const calculateCoverage = analysis => {
  const extractedSkills = analysis.extractedSkills || []
  const industrySkills = analysis.industrySkills || []
  const missingSkills = analysis.gapAnalysis?.missingSkills || []
  const priorities = analysis.industrySkillPriorities || []

  const extractedSet = new Set(extractedSkills.map(normalizeSkill))
  const missingSet = new Set(missingSkills.map(normalizeSkill))

  // Industry skills already represented in the syllabus.
  const coveredIndustrySkills = industrySkills.filter(
    skill => !missingSet.has(normalizeSkill(skill))
  )

  // Industry-relevant skills found in the extracted syllabus.
  const relevantSyllabusSkills = extractedSkills.filter(
    skill => industrySkills.some(
      industrySkill =>
        normalizeSkill(industrySkill) === normalizeSkill(skill)
    )
  )

  const percentage = (numerator, denominator) =>
    denominator > 0
      ? Math.round((numerator / denominator) * 100)
      : 0

  // Score 1: Industry expectations covered by the syllabus.
  const syllabusCoverage = percentage(
    coveredIndustrySkills.length,
    industrySkills.length
  )

  // Score 2: Extracted syllabus skills relevant to the target role.
  const industryAlignment = percentage(
    relevantSyllabusSkills.length,
    extractedSkills.length
  )

  // Score 3: Coverage weighted by the priority of each industry skill.
  const priorityMap = new Map(
    priorities.map(item => [
      normalizeSkill(item.skill),
      item
    ])
  )

  const priorityWeights = {
    High: 3,
    Medium: 2,
    Low: 1
  }

  const hasCompletePriorities =
    industrySkills.length > 0 &&
    industrySkills.every(skill =>
      priorityMap.has(normalizeSkill(skill))
    )

  let skillPriorityScore = null
  let totalPriorityWeight = 0
  let coveredPriorityWeight = 0

  if (hasCompletePriorities) {
    for (const skill of industrySkills) {
      const item = priorityMap.get(normalizeSkill(skill))
      const weight = priorityWeights[item.priority]

      totalPriorityWeight += weight

      if (!missingSet.has(normalizeSkill(skill))) {
        coveredPriorityWeight += weight
      }
    }

    skillPriorityScore = percentage(
      coveredPriorityWeight,
      totalPriorityWeight
    )
  }

  const priorityBreakdown = {
    High: priorities.filter(item => item.priority === 'High'),
    Medium: priorities.filter(item => item.priority === 'Medium'),
    Low: priorities.filter(item => item.priority === 'Low')
  }

  return {
    targetJobRole: analysis.targetJobRole,
    totalExtractedSkills: extractedSkills.length,
    totalIndustrySkills: industrySkills.length,
    totalMissingSkills: missingSkills.length,

    coveredIndustrySkills,
    missingSkills,
    relevantSyllabusSkills,

    syllabusCoverage,
    industryAlignment,
    skillPriorityScore,

    hasCompletePriorities,
    priorityBreakdown,

    totalPriorityWeight,
    coveredPriorityWeight
  }
}

module.exports = {
  calculateCoverage
}
