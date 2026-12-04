const fs = require('fs/promises')
const path = require('path')
const mongoose = require('mongoose')

const Analysis = require('../models/Analysis')

const User = require('../models/User')

const { JOB_ROLES, JOB_ROLE_SET } = require('../config/jobRoles')

const { parsePDF } = require('../services/pdfParser')
const { parseDOCX } = require('../services/docxParser')
const { analyzeWithGemini } = require('../services/geminiService')
const { generatePDFReport } = require('../services/pdfGenerator')

const removeFile = async filePath => {
  if (!filePath) return

  try {
    await fs.unlink(filePath)
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('File cleanup failed:', error.message)
    }
  }
}

const validateFileSignature = async (filePath, fileType) => {
  const handle = await fs.open(filePath, 'r')

  try {
    const buffer = Buffer.alloc(8)
    const { bytesRead } = await handle.read(buffer, 0, 8, 0)

    if (fileType === 'pdf') {
      return bytesRead >= 5 && buffer.subarray(0, 5).toString() === '%PDF-'
    }

    if (fileType === 'docx') {
      return (
        bytesRead >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        [0x03, 0x05, 0x07].includes(buffer[2]) &&
        [0x04, 0x06, 0x08].includes(buffer[3])
      )
    }

    return false
  } finally {
    await handle.close()
  }
}

const getDashboard = async (req, res, next) => {
  try {
    const [analysis, account] = await Promise.all([
      Analysis.findOne({
        user: req.session.user.id
      })
        .sort({ createdAt: -1 })
        .lean(),

      User.findById(req.session.user.id).select('preferredTargetRole').lean()
    ])

    const savedRole = account?.preferredTargetRole

    const targetJobRole = JOB_ROLE_SET.has(savedRole)
      ? savedRole
      : JOB_ROLE_SET.has(analysis?.targetJobRole)
      ? analysis.targetJobRole
      : ''

    res.render('dashboard', {
      title: 'Dashboard',
      analysis,
      jobRoles: JOB_ROLES,
      targetJobRole,
      error: null,
      success: null
    })
  } catch (error) {
    next(error)
  }
}


const postAnalyze = async (req, res, next) => {
  const file = req.file;

  try {
    // Validate the selected career role.
    const targetJobRole = String(
      req.body.targetJobRole || ''
    ).trim();

    if (!JOB_ROLE_SET.has(targetJobRole)) {
      return res.status(400).render('dashboard', {
        title: 'Dashboard',
        analysis: null,
        jobRoles: JOB_ROLES,
        targetJobRole: '',
        error: 'Please select a valid target job role.',
        success: null
      });
    }

    if (!file) {
      return res.status(400).render('dashboard', {
        title: 'Dashboard',
        analysis: null,
        jobRoles: JOB_ROLES,
        targetJobRole,
        error: 'Please select a PDF or DOCX file.',
        success: null
      });
    }

    const extension = path.extname(
      file.originalname
    ).toLowerCase();

    const fileType =
      extension === '.pdf'
        ? 'pdf'
        : extension === '.docx'
          ? 'docx'
          : null;

    if (!fileType) {
      return res.status(400).render('dashboard', {
        title: 'Dashboard',
        analysis: null,
        jobRoles: JOB_ROLES,
        targetJobRole,
        error: 'Only PDF and DOCX documents are supported.',
        success: null
      });
    }

    // Validate uploaded file signature.
    const validSignature = await validateFileSignature(
      file.path,
      fileType
    );

    if (!validSignature) {
      return res.status(400).render('dashboard', {
        title: 'Dashboard',
        analysis: null,
        jobRoles: JOB_ROLES,
        targetJobRole,
        error: 'The uploaded file is invalid or corrupted.',
        success: null
      });
    }

    // Extract syllabus content.
    const extractedText =
      fileType === 'pdf'
        ? await parsePDF(file.path)
        : await parseDOCX(file.path);

    if (extractedText.length > 200000) {
      throw new Error(
        'The extracted document is too large to process.'
      );
    }

    // Perform role-specific AI analysis.
    const aiResult = await analyzeWithGemini(
      extractedText,
      targetJobRole
    );

    const parsedResult = JSON.parse(aiResult);

    // Save the analysis in MongoDB.
    const analysis = await Analysis.create({
      user: req.session.user.id,

      fileName: path.basename(
        file.originalname
      ).slice(0, 200),

      fileType,
      targetJobRole,

      extractedSkills: parsedResult.extractedSkills,
      industrySkills: parsedResult.industrySkills,
      gapAnalysis: parsedResult.gapAnalysis,

      fullResult: JSON.stringify(parsedResult)
    });

    // Remember the student's last selected role.
    // Preference failure should not invalidate a saved analysis.
    await User.updateOne(
      { _id: req.session.user.id },
      {
        $set: {
          preferredTargetRole: targetJobRole
        }
      }
    ).catch(error => {
      console.error(
        'Could not save preferred career role:',
        error.message
      );
    });

    res.render('dashboard', {
      title: 'Dashboard',
      analysis,
      jobRoles: JOB_ROLES,
      targetJobRole,

      error: null,

      success:
        'Your role-specific syllabus analysis was completed successfully.'
    });

  } catch (error) {
    console.error(
      'Analysis failed:',
      error.message
    );

    res.status(500).render('dashboard', {
      title: 'Dashboard',
      analysis: null,
      jobRoles: JOB_ROLES,

      targetJobRole: String(
        req.body.targetJobRole || ''
      ),

      error: error.message.startsWith('AI analysis failed')
        ? 'AI analysis is temporarily unavailable. Please try again.'
        : error.message,

      success: null
    });

  } finally {
    // Always clean up uploaded files.
    if (file?.path) {
      await removeFile(file.path);
    }
  }
};


const getHistory = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1)

    const limit = 10
    const skip = (page - 1) * limit

    const filter = {
      user: req.session.user.id
    }

    const [analyses, total] = await Promise.all([
      Analysis.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Analysis.countDocuments(filter)
    ])

    res.render('history', {
      title: 'History',
      analyses,
      error: null,
      page,
      totalPages: Math.ceil(total / limit)
    })
  } catch (error) {
    next(error)
  }
}

const downloadReport = async (req, res, next) => {
  try {
    const analysisId = req.params.id

    if (!mongoose.isValidObjectId(analysisId)) {
      return res.status(400).send('Invalid report ID.')
    }

    // Users can only access their own reports.
    const analysis = await Analysis.findOne({
      _id: analysisId,
      user: req.session.user.id
    })

    if (!analysis) {
      return res.status(404).send('Analysis not found.')
    }

    const pdfBuffer = await generatePDFReport(analysis)

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': pdfBuffer.length,
      'Content-Disposition': `attachment; filename="skillsync_report_${analysis._id}.pdf"`,
      'Cache-Control': 'private, no-store'
    })

    res.send(pdfBuffer)
  } catch (error) {
    console.error('Report generation failed:', error.message)
    next(error)
  }
}

module.exports = {
  getDashboard,
  postAnalyze,
  getHistory,
  downloadReport
}

// const Analysis = require('../models/Analysis');
// const { parsePDF } = require('../services/pdfParser');
// const { parseDOCX } = require('../services/docxParser');
// const { analyzeWithGemini } = require('../services/geminiService');
// const { generatePDFReport } = require('../services/pdfGenerator');
// const path = require('path');
// const fs = require('fs');

// // Render dashboard (upload form + recent result if any)
// exports.getDashboard = async (req, res) => {
//   try {
//     // Get the most recent analysis for this user to display on dashboard
//     const latestAnalysis = await Analysis.findOne({ user: req.session.user.id })
//       .sort({ createdAt: -1 })
//       .limit(1);

//     res.render('dashboard', {
//       title: 'Dashboard',
//       analysis: latestAnalysis,
//       error: null,
//       success: null
//     });
//   } catch (error) {
//     console.error('Dashboard error:', error);
//     res.render('dashboard', {
//       title: 'Dashboard',
//       analysis: null,
//       error: 'Could not load dashboard data',
//       success: null
//     });
//   }
// };

// // Handle file upload and analysis
// exports.postAnalyze = async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.render('dashboard', {
//         title: 'Dashboard',
//         analysis: null,
//         error: 'Please select a file to upload (PDF or DOCX)',
//         success: null
//       });
//     }

//     const file = req.file;
//     const filePath = file.path;
//     const fileType = file.mimetype === 'application/pdf' ? 'pdf' : 'docx';
//     let extractedText = '';

//     // Parse file
//     if (fileType === 'pdf') {
//       extractedText = await parsePDF(filePath);
//     } else if (fileType === 'docx') {
//       extractedText = await parseDOCX(filePath);
//     } else {
//       // Cleanup and error
//       fs.unlinkSync(filePath);
//       return res.render('dashboard', {
//         title: 'Dashboard',
//         analysis: null,
//         error: 'Unsupported file type. Please upload PDF or DOCX.',
//         success: null
//       });
//     }

//     // Clean up uploaded file
//     fs.unlinkSync(filePath);

//     // Call Gemini AI
//     const aiResult = await analyzeWithGemini(extractedText);

//     // Parse AI response (expected JSON)
//     let parsedResult;
//     try {
//       parsedResult = JSON.parse(aiResult);
//     } catch (e) {
//       // If not JSON, store raw and attempt to extract fields with regex
//       parsedResult = {
//         extractedSkills: [],
//         industrySkills: [],
//         gapAnalysis: {
//           missingSkills: [],
//           recommendation: 'Unable to parse AI response. Please try again.'
//         }
//       };
//     }

//     // Ensure fields exist
//     const extractedSkills = parsedResult.extractedSkills || [];
//     const industrySkills = parsedResult.industrySkills || [];
//     const missingSkills = parsedResult.gapAnalysis?.missingSkills || [];
//     const recommendation = parsedResult.gapAnalysis?.recommendation || 'No specific recommendations provided.';

//     // Save to database
//     const analysis = new Analysis({
//       user: req.session.user.id,
//       fileName: file.originalname,
//       fileType: fileType,
//       extractedSkills: extractedSkills,
//       industrySkills: industrySkills,
//       gapAnalysis: {
//         missingSkills: missingSkills,
//         recommendation: recommendation
//       },
//       fullResult: aiResult
//     });
//     await analysis.save();

//     // Render dashboard with the new analysis result
//     res.render('dashboard', {
//       title: 'Dashboard',
//       analysis: analysis,
//       error: null,
//       success: 'Analysis completed successfully!'
//     });
//   } catch (error) {
//     console.error('Analysis error:', error);
//     // Clean up file if exists
//     if (req.file && fs.existsSync(req.file.path)) {
//       fs.unlinkSync(req.file.path);
//     }
//     res.render('dashboard', {
//       title: 'Dashboard',
//       analysis: null,
//       error: 'Analysis failed: ' + error.message,
//       success: null
//     });
//   }
// };

// // Render history page
// exports.getHistory = async (req, res) => {
//   try {
//     const analyses = await Analysis.find({ user: req.session.user.id })
//       .sort({ createdAt: -1 });
//     res.render('history', {
//       title: 'History',
//       analyses: analyses,
//       error: null
//     });
//   } catch (error) {
//     console.error('History error:', error);
//     res.render('history', {
//       title: 'History',
//       analyses: [],
//       error: 'Could not load history.'
//     });
//   }
// };

// // Download PDF report for a specific analysis
// exports.downloadReport = async (req, res) => {
//   try {
//     const analysisId = req.params.id;
//     const analysis = await Analysis.findOne({
//       _id: analysisId,
//       user: req.session.user.id
//     });

//     if (!analysis) {
//       return res.status(404).send('Analysis not found');
//     }

//     const pdfBuffer = await generatePDFReport(analysis);

//     res.setHeader('Content-Type', 'application/pdf');
//     res.setHeader('Content-Disposition', `attachment; filename=skillsync_report_${analysis._id}.pdf`);
//     res.send(pdfBuffer);
//   } catch (error) {
//     console.error('PDF download error:', error);
//     res.status(500).send('Could not generate report');
//   }
// };
