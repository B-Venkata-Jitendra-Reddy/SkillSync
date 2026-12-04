const fs = require('fs/promises');
const pdfParse = require('pdf-parse');

const parsePDF = async (filePath) => {
  try {
    const dataBuffer = await fs.readFile(filePath);

    const data = await pdfParse(dataBuffer);

    const text = data.text
      .replace(/\u0000/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();

    if (!text || text.length < 30) {
      throw new Error(
        'No readable text found. The PDF may be scanned or empty.'
      );
    }

    return text;
  } catch (error) {
    console.error('PDF parsing error:', error.message);
    throw new Error(
      error.message.includes('No readable text')
        ? error.message
        : 'Unable to read this PDF document.'
    );
  }
};

module.exports = { parsePDF };


// const fs = require('fs');
// const pdfParse = require('pdf-parse');

// /**
//  * Parse PDF file and extract text content
//  * @param {string} filePath - Path to PDF file
//  * @returns {Promise<string>} Extracted text
//  */
// const parsePDF = async (filePath) => {
//   try {
//     const dataBuffer = fs.readFileSync(filePath);
//     // pdf-parse 1.1.1 returns a promise directly
//     const data = await pdfParse(dataBuffer);
//     return data.text;
//   } catch (error) {
//     console.error('PDF parsing error:', error);
//     throw new Error('Failed to parse PDF file');
//   }
// };

// module.exports = { parsePDF };