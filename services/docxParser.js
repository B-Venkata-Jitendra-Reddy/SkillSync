const fs = require('fs');
const mammoth = require('mammoth');

/**
 * Parse DOCX file and extract text content
 * @param {string} filePath - Path to DOCX file
 * @returns {Promise<string>} Extracted text
 */
const parseDOCX = async (filePath) => {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const result = await mammoth.extractRawText({ buffer: dataBuffer });
    return result.value;
  } catch (error) {
    console.error('DOCX parsing error:', error);
    throw new Error('Failed to parse DOCX file');
  }
};

module.exports = { parseDOCX };