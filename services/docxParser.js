const fs = require('fs/promises');
const mammoth = require('mammoth');

const parseDOCX = async (filePath) => {
  try {
    const buffer = await fs.readFile(filePath);

    const result = await mammoth.extractRawText({
      buffer
    });

    const text = result.value
      .replace(/\u0000/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();

    if (!text || text.length < 30) {
      throw new Error(
        'No readable text found in the DOCX document.'
      );
    }

    return text;
  } catch (error) {
    console.error('DOCX parsing error:', error.message);

    throw new Error(
      error.message.includes('No readable text')
        ? error.message
        : 'Unable to read this DOCX document.'
    );
  }
};

module.exports = { parseDOCX };


// const fs = require('fs');
// const mammoth = require('mammoth');

// /**
//  * Parse DOCX file and extract text content
//  * @param {string} filePath - Path to DOCX file
//  * @returns {Promise<string>} Extracted text
//  */
// const parseDOCX = async (filePath) => {
//   try {
//     const dataBuffer = fs.readFileSync(filePath);
//     const result = await mammoth.extractRawText({ buffer: dataBuffer });
//     return result.value;
//   } catch (error) {
//     console.error('DOCX parsing error:', error);
//     throw new Error('Failed to parse DOCX file');
//   }
// };

// module.exports = { parseDOCX };