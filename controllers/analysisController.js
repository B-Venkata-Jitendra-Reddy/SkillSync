const Analysis = require('../models/Analysis');
const { parsePDF } = require('../services/pdfParser');
const { parseDOCX } = require('../services/docxParser');
const { analyzeWithGemini } = require('../services/geminiService');
const { generatePDFReport } = require('../services/pdfGenerator');
const path = require('path');
const fs = require('fs');

// Render dashboard (upload form + recent result if any)
exports.getDashboard = async (req, res) => {
  try {
    // Get the most recent analysis for this user to display on dashboard
    const latestAnalysis = await Analysis.findOne({ user: req.session.user.id })
      .sort({ createdAt: -1 })
      .limit(1);
    
    res.render('dashboard', {
      title: 'Dashboard',
      analysis: latestAnalysis,
      error: null,
      success: null
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('dashboard', {
      title: 'Dashboard',
      analysis: null,
      error: 'Could not load dashboard data',
      success: null
    });
  }
};

// Handle file upload and analysis
exports.postAnalyze = async (req, res) => {
  try {
    if (!req.file) {
      return res.render('dashboard', {
        title: 'Dashboard',
        analysis: null,
        error: 'Please select a file to upload (PDF or DOCX)',
        success: null
      });
    }

    const file = req.file;
    const filePath = file.path;
    const fileType = file.mimetype === 'application/pdf' ? 'pdf' : 'docx';
    let extractedText = '';

    // Parse file
    if (fileType === 'pdf') {
      extractedText = await parsePDF(filePath);
    } else if (fileType === 'docx') {
      extractedText = await parseDOCX(filePath);
    } else {
      // Cleanup and error
      fs.unlinkSync(filePath);
      return res.render('dashboard', {
        title: 'Dashboard',
        analysis: null,
        error: 'Unsupported file type. Please upload PDF or DOCX.',
        success: null
      });
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    // Call Gemini AI
    const aiResult = await analyzeWithGemini(extractedText);

    // Parse AI response (expected JSON)
    let parsedResult;
    try {
      parsedResult = JSON.parse(aiResult);
    } catch (e) {
      // If not JSON, store raw and attempt to extract fields with regex
      parsedResult = {
        extractedSkills: [],
        industrySkills: [],
        gapAnalysis: {
          missingSkills: [],
          recommendation: 'Unable to parse AI response. Please try again.'
        }
      };
    }

    // Ensure fields exist
    const extractedSkills = parsedResult.extractedSkills || [];
    const industrySkills = parsedResult.industrySkills || [];
    const missingSkills = parsedResult.gapAnalysis?.missingSkills || [];
    const recommendation = parsedResult.gapAnalysis?.recommendation || 'No specific recommendations provided.';

    // Save to database
    const analysis = new Analysis({
      user: req.session.user.id,
      fileName: file.originalname,
      fileType: fileType,
      extractedSkills: extractedSkills,
      industrySkills: industrySkills,
      gapAnalysis: {
        missingSkills: missingSkills,
        recommendation: recommendation
      },
      fullResult: aiResult
    });
    await analysis.save();

    // Render dashboard with the new analysis result
    res.render('dashboard', {
      title: 'Dashboard',
      analysis: analysis,
      error: null,
      success: 'Analysis completed successfully!'
    });
  } catch (error) {
    console.error('Analysis error:', error);
    // Clean up file if exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.render('dashboard', {
      title: 'Dashboard',
      analysis: null,
      error: 'Analysis failed: ' + error.message,
      success: null
    });
  }
};

// Render history page
exports.getHistory = async (req, res) => {
  try {
    const analyses = await Analysis.find({ user: req.session.user.id })
      .sort({ createdAt: -1 });
    res.render('history', {
      title: 'History',
      analyses: analyses,
      error: null
    });
  } catch (error) {
    console.error('History error:', error);
    res.render('history', {
      title: 'History',
      analyses: [],
      error: 'Could not load history.'
    });
  }
};

// Download PDF report for a specific analysis
exports.downloadReport = async (req, res) => {
  try {
    const analysisId = req.params.id;
    const analysis = await Analysis.findOne({
      _id: analysisId,
      user: req.session.user.id
    });

    if (!analysis) {
      return res.status(404).send('Analysis not found');
    }

    const pdfBuffer = await generatePDFReport(analysis);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=skillsync_report_${analysis._id}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF download error:', error);
    res.status(500).send('Could not generate report');
  }
};