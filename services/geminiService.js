const { GoogleGenerativeAI } = require('@google/generative-ai')

const API_KEY = process.env.GEMINI_API_KEY
const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-2.5-flash'

if (!API_KEY) {
  throw new Error('GEMINI_API_KEY is missing.')
}

const genAI = new GoogleGenerativeAI(API_KEY)

const model = genAI.getGenerativeModel({
  model: MODEL_NAME,
  generationConfig: {
    temperature: 0.2,
    responseMimeType: 'application/json',
    maxOutputTokens: 4096
  }
})

const cleanSkills = skills => {
  if (!Array.isArray(skills)) {
    throw new Error('AI returned an invalid skills list.')
  }

  return [
    ...new Set(
      skills
        .filter(skill => typeof skill === 'string')
        .map(skill => skill.trim())
        .filter(Boolean)
    )
  ].slice(0, 100)
}

const validateResult = result => {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('Invalid AI response format.')
  }

  const extractedSkills = cleanSkills(result.extractedSkills)
  const industrySkills = cleanSkills(result.industrySkills)

  if (!result.gapAnalysis || typeof result.gapAnalysis !== 'object') {
    throw new Error('AI gap analysis is missing.')
  }

  const missingSkills = cleanSkills(result.gapAnalysis.missingSkills)

  const recommendation = result.gapAnalysis.recommendation

  if (typeof recommendation !== 'string' || recommendation.trim().length < 10) {
    throw new Error('AI recommendations are incomplete.')
  }

  return {
    extractedSkills,
    industrySkills,
    gapAnalysis: {
      missingSkills,
      recommendation: recommendation.trim()
    }
  }
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

const analyzeWithGemini = async (syllabusText, targetJobRole) => {
  if (typeof targetJobRole !== 'string' || !targetJobRole.trim()) {
    throw new Error('Please select a target job role before analysis.')
  }

  // Keep request size controlled.
  const limitedText = syllabusText.slice(0, 20000)

  const prompt = `
You are an expert academic curriculum and technical
skills gap analyst.

TARGET CAREER ROLE:
${targetJobRole.trim()}

Analyze the supplied college syllabus specifically
for the selected target career role.

TASKS:

1. Extract technical and programming skills explicitly
   mentioned or clearly implied by the syllabus.

2. Identify technical skills generally expected
   for the selected target career role.

3. Compare the extracted syllabus skills with
   the selected role's expected industry skills.

4. Identify missing or underrepresented skills.

5. Prioritize the most important skill gaps
   for the selected career.

6. Provide practical recommendations tailored
   to the selected target career role.

IMPORTANT RULES:

- Do not invent syllabus topics.
- Avoid duplicate skills.
- Do not include unrelated career skills.
- Distinguish syllabus skills from industry skills.
- Industry requirements must not be presented
  as verified live job-market statistics.
- Recommendations must be relevant to the selected role.
- Return valid JSON only.

OUTPUT STRUCTURE:

{
  "extractedSkills": [
    "skill1",
    "skill2"
  ],

  "industrySkills": [
    "skill1",
    "skill2"
  ],

  "gapAnalysis": {
    "missingSkills": [
      "skill1",
      "skill2"
    ],

    "recommendation": "Detailed role-specific recommendations with headings, bullets and numbered steps."
  }
}

SYLLABUS CONTENT:

${limitedText}
`

  let lastError

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await model.generateContent(prompt)
      const response = result.response
      const responseText = response.text()

      if (!responseText) {
        throw new Error('Gemini returned an empty response.')
      }

      const parsed = JSON.parse(responseText)

      const validated = validateResult(parsed)

      return JSON.stringify(validated)
    } catch (error) {
      lastError = error

      const status = error.status || error.statusCode

      const retryable = [429, 500, 502, 503, 504].includes(Number(status))

      console.error(`Gemini attempt ${attempt + 1} failed:`, error.message)

      if (!retryable || attempt === 1) {
        break
      }

      await delay(1000 * (attempt + 1))
    }
  }

  throw new Error(
    `AI analysis failed: ${lastError?.message || 'Unknown Gemini error.'}`
  )
}

// ===============================================
// FEATURE 2: PERSONALIZED LEARNING ROADMAP
// ===============================================

const generatePersonalizedRoadmap = async ({
  targetJobRole,
  durationDays,
  missingSkills,
  extractedSkills
}) => {
  const duration = Number(durationDays)

  const weekMap = {
    30: 5,
    60: 9,
    90: 13
  }

  if (!weekMap[duration]) {
    throw new Error('Invalid learning duration.')
  }

  if (typeof targetJobRole !== 'string' || !targetJobRole.trim()) {
    throw new Error('Target job role is required.')
  }

  if (!Array.isArray(missingSkills) || missingSkills.length === 0) {
    throw new Error('No missing skills available.')
  }

  const expectedWeeks = weekMap[duration]

  const cleanInput = values =>
    [
      ...new Set(
        values
          .filter(value => typeof value === 'string')
          .map(value => value.trim())
          .filter(Boolean)
      )
    ].slice(0, 50)

  const gaps = cleanInput(missingSkills)
  const existing = cleanInput(extractedSkills || [])

  const prompt = `
You are an expert technical career mentor.

Create a personalized learning roadmap for a student.

TARGET JOB ROLE:
${targetJobRole}

DURATION:
${duration} days

NUMBER OF WEEKS:
${expectedWeeks}

EXISTING SYLLABUS SKILLS:
${JSON.stringify(existing)}

MISSING SKILLS:
${JSON.stringify(gaps)}

INSTRUCTIONS:

1. Build the plan specifically for the target job role.
2. Prioritize foundational skills before advanced skills.
3. Cover all important missing skills progressively.
4. Use existing skills as the starting foundation.
5. Generate exactly ${expectedWeeks} weekly plans.
6. Provide 2-4 learning goals per week.
7. Provide 3-5 practical tasks per week.
8. Include one practical project per week.
9. Provide 1-4 relevant learning resources per week.
10. Include measurable project deliverables.
11. Avoid repetitive weekly content.
12. Make the final week focus on revision,
    integration and a final career-related project.
13. Keep the workload achievable for a student.

The final week may contain fewer than seven days
because the total duration must remain ${duration} days.

RESOURCE RULES:
- Recommend recognizable documentation,
  platforms and courses.
- Return resource names, not URLs.
- Do not invent links or claim a resource is free
  unless you know it is free.

Return ONLY valid JSON.

OUTPUT FORMAT:

{
  "overview": "Personalized learning plan overview",

  "weeklyPlan": [
    {
      "weekNumber": 1,
      "title": "Week title",

      "focusSkills": [
        "Skill 1"
      ],

      "learningGoals": [
        "Goal 1",
        "Goal 2"
      ],

      "tasks": [
        "Task 1",
        "Task 2",
        "Task 3"
      ],

      "project": {
        "title": "Project title",
        "description": "Project description",
        "deliverables": [
          "Deliverable 1",
          "Deliverable 2"
        ]
      },

      "resources": [
        {
          "name": "Resource name",
          "type": "Documentation"
        }
      ]
    }
  ]
}
`

  // Use the same Gemini client and model configured
  // at the top of this existing service.

  const ROADMAP_MODEL_NAME = process.env.GEMINI_ROADMAP_MODEL || 'gemini-3.5-flash-lite'

  const roadmapModel = genAI.getGenerativeModel({
    model: ROADMAP_MODEL_NAME,
    generationConfig: {
      temperature: 0.3,
      responseMimeType: 'application/json',
      maxOutputTokens: 8192
    }
  })
  // const roadmapModel = genAI.getGenerativeModel({
  //   model: MODEL_NAME,
  //   generationConfig: {
  //     temperature: 0.3,
  //     responseMimeType: 'application/json',
  //     maxOutputTokens: 8192
  //   }
  // });

  let lastError

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await roadmapModel.generateContent(prompt)

      const responseText = result.response.text()

      if (!responseText) {
        throw new Error('Empty Gemini roadmap response.')
      }

      const parsed = JSON.parse(responseText)

      if (
        !parsed ||
        typeof parsed.overview !== 'string' ||
        !Array.isArray(parsed.weeklyPlan)
      ) {
        throw new Error('Invalid roadmap response.')
      }

      if (parsed.weeklyPlan.length !== expectedWeeks) {
        throw new Error(
          `Expected ${expectedWeeks} weeks. Received ${parsed.weeklyPlan.length}.`
        )
      }

      const cleanStringArray = (value, field) => {
        if (!Array.isArray(value)) {
          throw new Error(`Invalid ${field} in roadmap.`)
        }

        return [
          ...new Set(
            value
              .filter(item => typeof item === 'string')
              .map(item => item.trim())
              .filter(Boolean)
          )
        ].slice(0, 15)
      }

      const weeklyPlan = parsed.weeklyPlan.map((week, index) => {
        if (
          Number(week.weekNumber) !== index + 1 ||
          typeof week.title !== 'string' ||
          !week.project ||
          typeof week.project.title !== 'string' ||
          typeof week.project.description !== 'string'
        ) {
          throw new Error(`Invalid structure in week ${index + 1}.`)
        }

        const focusSkills = cleanStringArray(week.focusSkills, 'focusSkills')

        const learningGoals = cleanStringArray(
          week.learningGoals,
          'learningGoals'
        )

        const tasks = cleanStringArray(week.tasks, 'tasks')

        const deliverables = cleanStringArray(
          week.project.deliverables,
          'deliverables'
        )

        if (
          !focusSkills.length ||
          !learningGoals.length ||
          !tasks.length ||
          !deliverables.length
        ) {
          throw new Error(`Incomplete learning plan in week ${index + 1}.`)
        }

        const resources = Array.isArray(week.resources)
          ? week.resources
              .filter(
                resource =>
                  resource &&
                  typeof resource.name === 'string' &&
                  resource.name.trim()
              )
              .slice(0, 4)
              .map(resource => ({
                name: resource.name.trim().slice(0, 150),
                type: String(resource.type || 'Learning Resource')
                  .trim()
                  .slice(0, 60)
              }))
          : []

        return {
          weekNumber: index + 1,
          title: week.title.trim().slice(0, 150),
          focusSkills,
          learningGoals,
          tasks,

          project: {
            title: week.project.title.trim().slice(0, 150),
            description: week.project.description.trim().slice(0, 1000),
            deliverables
          },

          resources
        }
      })

      return {
        overview: parsed.overview.trim().slice(0, 1500),
        weeklyPlan
      }
    } catch (error) {
      lastError = error

      const status = Number(error.status || error.statusCode)

      const retryable = [429, 500, 502, 503, 504].includes(status)

      console.error(`Roadmap attempt ${attempt + 1}:`, error.message)

      if (!retryable || attempt === 1) {
        break
      }

      await delay(1000 * (attempt + 1))
    }
  }

  throw new Error(
    `Roadmap generation failed: ${lastError?.message || 'Unknown error.'}`
  )
}

// Preserve Feature 1 and export Feature 2.
module.exports = {
  analyzeWithGemini,
  generatePersonalizedRoadmap
}

// const { GoogleGenerativeAI } = require('@google/generative-ai');

// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// // Ordered list of models to try (latest first, but fallback to stable)
// const MODEL_NAMES = [
//   'gemini-2.5-flash',
//   'gemini-1.5-flash',
//   'gemini-1.5-pro',
//   'gemini-pro'
// ];

// let cachedModel = null;

// /**
//  * Get an available model, trying each until one works.
//  * Caches the successful model for subsequent requests.
//  */
// const getAvailableModel = async (skipModel = null) => {
//   // If we have a cached model and it's not the one to skip, return it
//   if (cachedModel && cachedModel.modelName !== skipModel) {
//     return cachedModel;
//   }

//   // Otherwise, try models in order
//   const modelsToTry = skipModel ? MODEL_NAMES.filter(name => name !== skipModel) : MODEL_NAMES;

//   for (const name of modelsToTry) {
//     try {
//       // Just create the model; actual validation will happen on first generateContent
//       const model = genAI.getGenerativeModel({ model: name });
//       console.log(`✅ Attempting to use model: ${name}`);
//       // Optionally test with a minimal call to verify availability?
//       // We'll rely on the generateContent call to test.
//       cachedModel = model;
//       cachedModel.modelName = name; // store name for skip logic
//       return cachedModel;
//     } catch (err) {
//       console.warn(`⚠️ Model "${name}" not available: ${err.message}`);
//     }
//   }
//   throw new Error('❌ No Gemini model available. Please check your API key and region.');
// };

// /**
//  * Analyze syllabus text using Gemini AI, with automatic fallback on 503.
//  * @param {string} syllabusText - Extracted text from syllabus
//  * @returns {Promise<string>} JSON string response from Gemini
//  */
// const analyzeWithGemini = async (syllabusText) => {
//   let lastError = null;
//   let triedModels = [];

//   // Keep trying models until we run out
//   for (let attempt = 0; attempt < MODEL_NAMES.length; attempt++) {
//     try {
//       // Get a model (skip those we've already tried)
//       const model = await getAvailableModel(triedModels.length > 0 ? triedModels[triedModels.length - 1] : null);
//       const modelName = model.modelName || 'unknown';

//       console.log(`🔄 Attempt ${attempt + 1}: using model "${modelName}"`);

//       const prompt = `
// You are an expert career advisor. Given the following syllabus text, perform a skills gap analysis and provide personalized recommendations.

// **Instructions:**
// 1. Extract the skills mentioned in the syllabus.
// 2. Compare with current industry requirements.
// 3. Identify missing skills (gaps).
// 4. Provide **structured recommendations** using bullet points and numbered lists.

// **Recommendation Format:**
// - Use **bold** for section headings (e.g., **1. Master Spring Boot**).
// - Use bullet points (‑) for sub‑items.
// - Use numbered lists (1., 2., etc.) for step‑by‑step advice.
// - Keep each point concise but informative.

// **Output JSON structure:**
// {
//   "extractedSkills": ["skill1", ...],
//   "industrySkills": ["skillA", ...],
//   "gapAnalysis": {
//     "missingSkills": ["skillX", ...],
//     "recommendation": "Your structured recommendation here using bullet points and numbered lists."
//   }
// }

// Syllabus text:
// ${syllabusText.substring(0, 15000)}
// `;

//       const result = await model.generateContent(prompt);
//       const response = await result.response;
//       const text = response.text();

//       const jsonMatch = text.match(/\{[\s\S]*\}/);
//       if (jsonMatch) {
//         return jsonMatch[0];
//       }
//       return text;

//     } catch (error) {
//       // If error is 503, try next model
//       if (error.status === 503) {
//         console.warn(`⚠️ Model "${error.modelName || 'unknown'}" is overloaded (503). Trying next model...`);
//         // Mark this model as failed by clearing cache and adding to skip list
//         cachedModel = null;
//         triedModels.push(error.modelName || MODEL_NAMES[attempt]);
//         lastError = error;
//         continue;
//       }
//       // Other errors (e.g., 404) – also try next model
//       console.warn(`⚠️ Model failed with error: ${error.message}. Trying next model...`);
//       cachedModel = null;
//       triedModels.push(error.modelName || MODEL_NAMES[attempt]);
//       lastError = error;
//     }
//   }

//   // If all models failed, throw the last error
//   console.error('All models failed. Last error:', lastError);
//   throw new Error('AI analysis failed: ' + (lastError ? lastError.message : 'No model available.'));
// };

// module.exports = { analyzeWithGemini };

// this is an correct code

// const { GoogleGenerativeAI } = require('@google/generative-ai');

// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
// let cachedModel = null;

// /**
//  * Get the first available model that supports generateContent.
//  * Caches the result so we only call listModels once.
//  */
// const getAvailableModel = async () => {
//   if (cachedModel) return cachedModel;

//   try {
//     const models = await genAI.listModels();
//     const generateModels = models.models.filter(m =>
//       m.supportedMethods && m.supportedMethods.includes('generateContent')
//     );

//     if (generateModels.length === 0) {
//       throw new Error('No model found that supports generateContent. Check your API key permissions.');
//     }

//     const selected = generateModels[0];
//     console.log(`✅ Selected Gemini model: ${selected.name} (auto-discovered)`);
//     cachedModel = genAI.getGenerativeModel({ model: selected.name });
//     return cachedModel;
//   } catch (error) {
//     console.warn('⚠️ Could not list models, using fallback list.');
//     const fallbackNames = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro'];
//     for (const name of fallbackNames) {
//       try {
//         const fallback = genAI.getGenerativeModel({ model: name });
//         console.log(`✅ Using fallback model: ${name}`);
//         cachedModel = fallback;
//         return fallback;
//       } catch (e) {
//         // ignore and try next
//       }
//     }
//     throw new Error('No Gemini model available. Please verify your API key and region.');
//   }
// };

// /**
//  * Analyze syllabus text using Gemini AI.
//  * @param {string} syllabusText - Extracted text from syllabus
//  * @returns {Promise<string>} JSON string response from Gemini
//  */
// const analyzeWithGemini = async (syllabusText) => {
//   try {
//     const model = await getAvailableModel();

//     const prompt = `
// You are an expert career advisor and skills analyst. Given the following college syllabus text, provide a detailed skills gap analysis and a step‑by‑step career roadmap.

// Your response must be a valid JSON object with the following structure:

// {
//   "extractedSkills": ["skill1", "skill2", ...],
//   "industrySkills": ["skillA", "skillB", ...],
//   "gapAnalysis": {
//     "missingSkills": ["skillX", "skillY", ...],
//     "recommendation": "A comprehensive recommendation text that includes:\n- **Domain**: <detected domain name>\n- **Covered Skills**: bullet list of skills covered in the syllabus\n- **Missing Skills**: bullet list of skills missing\n- **Roadmap**: numbered steps (1., 2., ...) with bullet sub‑steps for each step, detailing a clear path to become industry‑ready\n- **Must‑Learn Technologies**: bullet list of specific technologies/frameworks/tools to learn"
//   }
// }

// **Important formatting rules for the recommendation field:**
// - Use **bold** for section titles (e.g., **Domain**, **Covered Skills**, **Roadmap**, **Must‑Learn Technologies**).
// - Use bullet points (‑ or *) for lists.
// - Use numbered lists (1., 2., …) for the roadmap steps.
// - Keep the roadmap practical, actionable, and tailored to the domain.

// Syllabus text:
// ${syllabusText.substring(0, 15000)}
// `;

//     const result = await model.generateContent(prompt);
//     const response = await result.response;
//     const text = response.text();

//     const jsonMatch = text.match(/\{[\s\S]*\}/);
//     if (jsonMatch) {
//       return jsonMatch[0];
//     }
//     return text;
//   } catch (error) {
//     console.error('Gemini API error:', error);
//     throw new Error('AI analysis failed: ' + error.message);
//   }
// };

// module.exports = { analyzeWithGemini };

// const { GoogleGenerativeAI } = require('@google/generative-ai');

// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
// let cachedModel = null;

// /**
//  * Get the first available model that supports generateContent.
//  * Caches the result so we only call listModels once.
//  */
// const getAvailableModel = async () => {
//   if (cachedModel) return cachedModel;

//   try {
//     // List all models the API key can access
//     const models = await genAI.listModels();
//     const generateModels = models.models.filter(m =>
//       m.supportedMethods && m.supportedMethods.includes('generateContent')
//     );

//     if (generateModels.length === 0) {
//       throw new Error('No model found that supports generateContent. Check your API key permissions.');
//     }

//     // Pick the first one (usually the most recent)
//     const selected = generateModels[0];
//     console.log(`✅ Selected Gemini model: ${selected.name} (auto-discovered)`);
//     cachedModel = genAI.getGenerativeModel({ model: selected.name });
//     return cachedModel;
//   } catch (error) {
//     // If listModels fails (e.g., network issues), fall back to a hardcoded list
//     console.warn('⚠️ Could not list models, using fallback list.');
//     const fallbackNames = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro'];
//     for (const name of fallbackNames) {
//       try {
//         const fallback = genAI.getGenerativeModel({ model: name });
//         console.log(`✅ Using fallback model: ${name}`);
//         cachedModel = fallback;
//         return fallback;
//       } catch (e) {
//         // ignore and try next
//       }
//     }
//     throw new Error('No Gemini model available. Please verify your API key and region.');
//   }
// };

// /**
//  * Analyze syllabus text using Gemini AI.
//  * @param {string} syllabusText - Extracted text from syllabus
//  * @returns {Promise<string>} JSON string response from Gemini
//  */
// const analyzeWithGemini = async (syllabusText) => {
//   try {
//     const model = await getAvailableModel(); // ensures we have a valid model

//     const prompt = `
// You are an expert career advisor and skills analyst. Given the following college syllabus text, provide a detailed skills gap analysis and a step-by-step career roadmap.

// Your response must be a valid JSON object with the following structure:
// {
//   "extractedSkills": ["skill1", "skill2", ...],
//   "industrySkills": ["skillA", "skillB", ...],
//   "gapAnalysis": {
//     "missingSkills": ["skillX", ...],
//     "recommendation": "A comprehensive recommendation text that includes: \n- **Domain**: detected domain name\n- **Covered Skills**: bullet list\n- **Missing Skills**: bullet list\n- **Roadmap**: numbered steps (1., 2., ...) with bullet sub-steps for each step\n- **Must-Learn Technologies**: bullet list"
//   }
// }

// Make sure the recommendation is detailed, practical, and tailored to make the student industry-ready.
// Format the recommendation with clear headings using **bold** for section titles, bullet points for lists, and numbered steps for the roadmap.

// Syllabus text:
// ${syllabusText.substring(0, 15000)}
// `;

// //     const prompt = `
// // You are an expert career advisor. Given the following syllabus text, perform a skills gap analysis and provide personalized recommendations.

// // **Instructions:**
// // 1. Extract the skills mentioned in the syllabus.
// // 2. Compare with current industry requirements.
// // 3. Identify missing skills (gaps).
// // 4. Provide **structured recommendations** using bullet points and numbered lists.

// // **Recommendation Format:**
// // - Use **bold** for section headings (e.g., **1. Master Spring Boot**).
// // - Use bullet points (‑) for sub‑items.
// // - Use numbered lists (1., 2., etc.) for step‑by‑step advice.
// // - Keep each point concise but informative.

// // **Output JSON structure:**
// // {
// //   "extractedSkills": ["skill1", ...],
// //   "industrySkills": ["skillA", ...],
// //   "gapAnalysis": {
// //     "missingSkills": ["skillX", ...],
// //     "recommendation": "Your structured recommendation here using bullet points and numbered lists."
// //   }
// // }

// // Syllabus text:
// // ${syllabusText.substring(0, 15000)}
// // `;

// //     const prompt = `
// // You are an expert career advisor and skills analyst. Given the following college syllabus text, perform the following tasks:

// // 1. Extract a list of technical and soft skills mentioned or implied in the syllabus.
// // 2. Compare these skills with current industry requirements for similar roles (assume the student is pursuing a degree in a relevant field; use your knowledge of typical industry demands).
// // 3. Identify gaps: which skills are missing or underrepresented compared to industry standards.
// // 4. Provide personalized recommendations on how the student can acquire the missing skills (courses, projects, certifications, etc.).

// // Return your response as a **valid JSON object** with the following structure:
// // {
// //   "extractedSkills": ["skill1", "skill2", ...],
// //   "industrySkills": ["skillA", "skillB", ...],
// //   "gapAnalysis": {
// //     "missingSkills": ["skillX", "skillY", ...],
// //     "recommendation": "Detailed recommendation text here."
// //   }
// // }

// // Do not include any additional text outside the JSON. Ensure the JSON is valid.

// // Syllabus text:
// // ${syllabusText.substring(0, 15000)}
// //     `;

//     const result = await model.generateContent(prompt);
//     const response = await result.response;
//     const text = response.text();

//     const jsonMatch = text.match(/\{[\s\S]*\}/);
//     if (jsonMatch) {
//       return jsonMatch[0];
//     }
//     return text;
//   } catch (error) {
//     console.error('Gemini API error:', error);
//     throw new Error('AI analysis failed: ' + error.message);
//   }
// };

// module.exports = { analyzeWithGemini };
