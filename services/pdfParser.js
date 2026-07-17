const fs = require('fs');
const pdfParse = require('pdf-parse');

/**
 * Parse PDF file and extract text content
 * @param {string} filePath - Path to PDF file
 * @returns {Promise<string>} Extracted text
 */
const parsePDF = async (filePath) => {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    // pdf-parse 1.1.1 returns a promise directly
    const data = await pdfParse(dataBuffer);
    return data.text;
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error('Failed to parse PDF file');
  }
};

module.exports = { parsePDF };