const PDFDocument = require('pdfkit')

const generatePDFReport = analysis => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: {
          top: 55,
          bottom: 65,
          left: 55,
          right: 55
        },
        bufferPages: true,
        info: {
          Title: 'SkillSync - Skills Gap Analysis',
          Author: 'SkillSync',
          Subject: 'Curriculum and Industry Skills Analysis'
        }
      })

      const chunks = []

      doc.on('data', chunk => chunks.push(chunk))

      doc.on('error', reject)

      doc.on('end', () => {
        resolve(Buffer.concat(chunks))
      })

      const gold = '#D4A853'
      const dark = '#1A1A1A'
      const text = '#333333'
      const muted = '#777777'

      const extracted = analysis.extractedSkills || []
      const industry = analysis.industrySkills || []
      const missing = analysis.gapAnalysis?.missingSkills || []
      const recommendation = analysis.gapAnalysis?.recommendation || ''

      // Header.
      doc.rect(0, 0, doc.page.width, 105).fill(dark)

      doc
        .fillColor(gold)
        .font('Helvetica-Bold')
        .fontSize(27)
        .text('SkillSync', 55, 30)

      doc
        .fillColor('#FFFFFF')
        .font('Helvetica')
        .fontSize(10)
        .text('AI-Powered Curriculum Gap Analysis', 55, 68)

      doc.y = 125

      // Metadata.
      doc
        .fillColor(text)
        .font('Helvetica')
        .fontSize(9)
        .text(`Report ID: ${analysis._id}`)

      doc.text(`File: ${analysis.fileName}`)
      doc.text(`Target Job Role: ${analysis.targetJobRole || 'Not selected'}`)
      doc.text(`Date: ${new Date(analysis.createdAt).toLocaleString()}`)

      doc.moveDown(1)

      const drawSection = title => {
        if (doc.y > 700) {
          doc.addPage()
        }

        doc.moveDown(0.5)

        doc.fillColor(gold).font('Helvetica-Bold').fontSize(13).text(title)

        doc.moveDown(0.3)

        doc
          .strokeColor('#E5D9C4')
          .lineWidth(0.7)
          .moveTo(55, doc.y)
          .lineTo(doc.page.width - 55, doc.y)
          .stroke()

        doc.moveDown(0.5)
      }

      const drawList = items => {
        if (!items.length) {
          doc
            .fillColor(muted)
            .font('Helvetica')
            .fontSize(9)
            .text('No data available.')

          return
        }

        items.forEach(item => {
          doc
            .fillColor(text)
            .font('Helvetica')
            .fontSize(9)
            .text(`• ${item}`, {
              width: doc.page.width - 115,
              indent: 8,
              paragraphGap: 3
            })
        })
      }

      // Summary.
      drawSection('Analysis Summary')

      doc
        .fillColor(text)
        .font('Helvetica')
        .fontSize(10)
        .text(`Skills extracted: ${extracted.length}`)

      doc.text(`Industry skills identified: ${industry.length}`)
      doc.text(`Missing skills: ${missing.length}`)

      // Extracted skills.
      drawSection('Extracted Skills')
      drawList(extracted)

      // Industry skills.
      drawSection('Industry Skills')
      drawList(industry)

      // Missing skills.
      drawSection('Missing Skills')
      drawList(missing)

      // Recommendations.
      drawSection('Recommendations')

      if (recommendation) {
        const cleanRecommendation = recommendation
          .replace(/\*\*/g, '')
          .replace(/[`*_]/g, '')

        doc
          .fillColor(text)
          .font('Helvetica')
          .fontSize(9)
          .text(cleanRecommendation, {
            width: doc.page.width - 110,
            lineGap: 3,
            paragraphGap: 4
          })
      } else {
        doc.fillColor(muted).fontSize(9).text('No recommendations available.')
      }

      // Add footer to every buffered page.
      const range = doc.bufferedPageRange()

      for (let page = range.start; page < range.start + range.count; page++) {
        doc.switchToPage(page)

        const footerY = doc.page.height - 40

        doc
          .strokeColor('#E5E5E5')
          .lineWidth(0.5)
          .moveTo(55, footerY - 10)
          .lineTo(doc.page.width - 55, footerY - 10)
          .stroke()

        doc
          .fillColor(muted)
          .font('Helvetica')
          .fontSize(8)
          .text(`SkillSync | Page ${page + 1} of ${range.count}`, 55, footerY, {
            width: doc.page.width - 110,
            align: 'center'
          })
      }

      doc.end()
    } catch (error) {
      reject(error)
    }
  })
}

module.exports = { generatePDFReport }

// const PDFDocument = require('pdfkit');

// /**
//  * Generate a professional PDF report for a given analysis
//  * @param {Object} analysis - Analysis document from MongoDB
//  * @returns {Promise<Buffer>} PDF buffer
//  */
// const generatePDFReport = (analysis) => {
//   return new Promise((resolve, reject) => {
//     try {
//       const doc = new PDFDocument({
//         size: 'A4',
//         margins: { top: 72, bottom: 72, left: 72, right: 72 },
//         info: {
//           Title: 'SkillSync Report',
//           Author: 'SkillSync',
//           Subject: 'Skills Gap Analysis'
//         }
//       });

//       const buffers = [];
//       doc.on('data', buffers.push.bind(buffers));
//       doc.on('end', () => {
//         const pdfData = Buffer.concat(buffers);
//         resolve(pdfData);
//       });
//       doc.on('error', reject);

//       // ----- Colors -----
//       const gold = '#D4A853';
//       const darkBg = '#1A1A1A';
//       const textDark = '#333333';
//       const borderColor = '#E0D5C0';

//       // ----- Helper: draw a horizontal line -----
//       const drawLine = (y, color = borderColor, thickness = 0.5) => {
//         doc.strokeColor(color).lineWidth(thickness).moveTo(50, y).lineTo(545, y).stroke();
//       };

//       // ----- HEADER (dark bar with logo) -----
//       doc.rect(0, 0, doc.page.width, 120).fill(darkBg);
//       doc.fillColor(gold).fontSize(28).font('Helvetica-Bold')
//         .text('SkillSync', 72, 40, { align: 'left' });
//       doc.fillColor('#FFFFFF').fontSize(12).font('Helvetica')
//         .text('AI-Powered Skills Gap Analysis', 72, 78, { align: 'left' });

//       // ----- Metadata -----
//       const metaY = 150;
//       doc.fillColor(textDark).fontSize(10).font('Helvetica');
//       doc.text(`Report ID: ${analysis._id}`, 72, metaY);
//       doc.text(`File: ${analysis.fileName}`, 72, metaY + 18);
//       doc.text(`Date: ${analysis.createdAt.toLocaleString()}`, 72, metaY + 36);

//       drawLine(metaY + 55);

//       // ----- STATS -----
//       const statsY = 210;
//       doc.fillColor(textDark).fontSize(14).font('Helvetica-Bold')
//         .text('Analysis Summary', 72, statsY);

//       const extractedCount = analysis.extractedSkills ? analysis.extractedSkills.length : 0;
//       const missingCount = analysis.gapAnalysis && analysis.gapAnalysis.missingSkills ? analysis.gapAnalysis.missingSkills.length : 0;

//       doc.fontSize(12).font('Helvetica');
//       doc.fillColor(gold).text('Skills Extracted', 72, statsY + 28);
//       doc.fillColor(textDark).fontSize(22).font('Helvetica-Bold')
//         .text(extractedCount, 72, statsY + 44);

//       doc.fillColor('#C0392B').text('Gaps Identified', 300, statsY + 28);
//       doc.fillColor(textDark).fontSize(22).font('Helvetica-Bold')
//         .text(missingCount, 300, statsY + 44);

//       drawLine(statsY + 80);

//       // ----- EXTRACTED SKILLS -----
//       let currentY = statsY + 110;
//       doc.fillColor(textDark).fontSize(14).font('Helvetica-Bold')
//         .text('Extracted Skills', 72, currentY);
//       currentY += 24;

//       const renderBulletList = (items, x, y, maxWidth) => {
//         let currentY = y;
//         if (!items || items.length === 0) {
//           doc.fontSize(10).font('Helvetica').text('None', x, currentY);
//           currentY += 16;
//           return currentY;
//         }
//         doc.fontSize(10).font('Helvetica');
//         for (let item of items) {
//           const bullet = '• ';
//           const text = bullet + item;
//           const textWidth = doc.widthOfString(text, { font: 'Helvetica', size: 10 });
//           if (textWidth > maxWidth) {
//             const words = text.split(' ');
//             let line = '';
//             const lines = [];
//             for (let w of words) {
//               if (doc.widthOfString(line + ' ' + w, { font: 'Helvetica', size: 10 }) > maxWidth) {
//                 lines.push(line);
//                 line = w;
//               } else {
//                 line += (line ? ' ' : '') + w;
//               }
//             }
//             if (line) lines.push(line);
//             lines.forEach((l, i) => {
//               doc.text(i === 0 ? l : '  ' + l, x, currentY, { width: maxWidth, align: 'left' });
//               currentY += 14;
//             });
//           } else {
//             doc.text(text, x, currentY, { width: maxWidth, align: 'left' });
//             currentY += 14;
//           }
//           if (currentY > 700) { doc.addPage(); currentY = 72; }
//         }
//         return currentY;
//       };

//       currentY = renderBulletList(analysis.extractedSkills, 72, currentY, 470);
//       currentY += 10;

//       // ----- MISSING SKILLS -----
//       if (currentY > 680) { doc.addPage(); currentY = 72; }
//       doc.fillColor(textDark).fontSize(14).font('Helvetica-Bold')
//         .text('Missing Skills (Gaps)', 72, currentY);
//       currentY += 24;

//       const missingSkills = analysis.gapAnalysis?.missingSkills || [];
//       currentY = renderBulletList(missingSkills, 72, currentY, 470);
//       currentY += 10;

//       // ----- RECOMMENDATIONS (parse and render sections) -----
//       if (currentY > 680) { doc.addPage(); currentY = 72; }
//       doc.fillColor(textDark).fontSize(14).font('Helvetica-Bold')
//         .text('Recommendations', 72, currentY);
//       currentY += 24;

//       const recText = analysis.gapAnalysis?.recommendation || '';
//       if (!recText) {
//         doc.fontSize(10).font('Helvetica')
//           .text('No recommendations available.', 72, currentY);
//         currentY += 20;
//       } else {
//         // ----- Parse recommendation into sections -----
//         // Section headings: **Domain**, **Covered Skills**, **Missing Skills**, **Roadmap**, **Must-Learn Technologies**
//         // They may appear as "- **Domain**:", "• **Domain**", or just "**Domain**"
//         const lines = recText.split('\n');
//         let sections = {
//           domain: [],
//           covered: [],
//           missing: [],
//           roadmap: [],
//           mustLearn: []
//         };
//         let currentSection = null;
//         let buffer = [];

//         const flushBuffer = () => {
//           if (buffer.length === 0) return;
//           const content = buffer.join('\n');
//           if (currentSection === 'domain') sections.domain.push(content);
//           else if (currentSection === 'covered') sections.covered.push(content);
//           else if (currentSection === 'missing') sections.missing.push(content);
//           else if (currentSection === 'roadmap') sections.roadmap.push(content);
//           else if (currentSection === 'mustLearn') sections.mustLearn.push(content);
//           buffer = [];
//         };

//         // Patterns to match section headings
//         const headingPatterns = {
//           domain: /^[\s\-•]*\*\*Domain\*\*/i,
//           covered: /^[\s\-•]*\*\*Covered Skills\*\*/i,
//           missing: /^[\s\-•]*\*\*Missing Skills\*\*/i,
//           roadmap: /^[\s\-•]*\*\*Roadmap\*\*/i,
//           mustLearn: /^[\s\-•]*\*\*Must-Learn Technologies\*\*/i
//         };

//         for (let line of lines) {
//           const trimmed = line.trim();
//           if (!trimmed) {
//             if (buffer.length > 0) buffer.push(''); // preserve empty lines within section
//             continue;
//           }
//           // Check if line starts a new section
//           let matched = false;
//           for (const [key, pattern] of Object.entries(headingPatterns)) {
//             if (pattern.test(trimmed)) {
//               flushBuffer();
//               currentSection = key;
//               // Remove the heading marker from the line to keep the rest as content
//               const cleaned = trimmed.replace(pattern, '').trim();
//               if (cleaned) buffer.push(cleaned);
//               matched = true;
//               break;
//             }
//           }
//           if (!matched && currentSection) {
//             buffer.push(trimmed);
//           }
//         }
//         flushBuffer();

//         // Helper to render a section with bullet/numbered content
//         const renderSectionContent = (contentLines, x, y, maxWidth) => {
//           let currentY = y;
//           if (!contentLines || contentLines.length === 0 || (contentLines.length === 1 && !contentLines[0].trim())) {
//             doc.font('Helvetica').fontSize(10).text('None', x, currentY);
//             currentY += 16;
//             return currentY;
//           }
//           // Join lines and split again to handle multi-line paragraphs
//           const fullText = contentLines.join('\n');
//           const paragraphs = fullText.split('\n').filter(p => p.trim());
//           for (let para of paragraphs) {
//             const trimmed = para.trim();
//             // Check if it's a numbered step (1., 2., etc.)
//             const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
//             if (numMatch) {
//               const num = numMatch[1];
//               const content = numMatch[2];
//               const prefix = `${num}. `;
//               const prefixWidth = doc.widthOfString(prefix, { font: 'Helvetica-Bold', size: 10 });
//               doc.font('Helvetica-Bold').fontSize(10)
//                 .text(prefix, x, currentY, { continued: true, width: maxWidth });
//               doc.font('Helvetica').fontSize(10)
//                 .text(content, x + prefixWidth, currentY, { width: maxWidth - prefixWidth, align: 'left' });
//               currentY += 16;
//               if (currentY > 700) { doc.addPage(); currentY = 72; }
//               continue;
//             }
//             // Check for bold heading within line (e.g., "**Strengthen ...**:")
//             const boldMatch = trimmed.match(/\*\*(.*?)\*\*/);
//             if (boldMatch) {
//               const parts = trimmed.split(/\*\*(.*?)\*\*/);
//               let xPos = x;
//               if (parts[0]) {
//                 doc.font('Helvetica-Bold').fontSize(10)
//                   .text(parts[0], xPos, currentY, { continued: true, width: maxWidth });
//                 xPos = doc.x;
//               }
//               if (boldMatch[1]) {
//                 doc.font('Helvetica-Bold').fontSize(10)
//                   .text(boldMatch[1], xPos, currentY, { continued: true, width: maxWidth });
//                 xPos = doc.x;
//               }
//               const rest = trimmed.replace(/\*\*.*?\*\*/, '').trim();
//               if (rest) {
//                 doc.font('Helvetica').fontSize(10)
//                   .text(rest, xPos, currentY, { width: maxWidth - (xPos - x), align: 'left' });
//               } else {
//                 doc.text('', x, currentY);
//               }
//               currentY += 16;
//               if (currentY > 700) { doc.addPage(); currentY = 72; }
//               continue;
//             }
//             // Bullet point: starts with "- " or "• " or "* "
//             const bulletMatch = trimmed.match(/^[\s\-•*]+\s+(.*)/);
//             if (bulletMatch) {
//               const content = bulletMatch[1];
//               const bullet = '• ';
//               const bulletWidth = doc.widthOfString(bullet, { font: 'Helvetica', size: 10 });
//               doc.font('Helvetica').fontSize(10)
//                 .text(bullet, x, currentY, { continued: true, width: maxWidth });
//               doc.text(content, x + bulletWidth, currentY, { width: maxWidth - bulletWidth, align: 'left' });
//               currentY += 14;
//               if (currentY > 700) { doc.addPage(); currentY = 72; }
//               continue;
//             }
//             // Plain text
//             doc.font('Helvetica').fontSize(10).text(trimmed, x, currentY, { width: maxWidth, align: 'left' });
//             currentY += 16;
//             if (currentY > 700) { doc.addPage(); currentY = 72; }
//           }
//           return currentY;
//         };

//         // ----- Render each section if it has content -----
//         const sectionMap = {
//           'Domain': sections.domain,
//           'Covered Skills': sections.covered,
//           'Missing Skills': sections.missing,
//           'Roadmap': sections.roadmap,
//           'Must-Learn Technologies': sections.mustLearn
//         };

//         for (const [title, content] of Object.entries(sectionMap)) {
//           // Skip if content is empty (or only whitespace)
//           const hasContent = content.some(line => line.trim().length > 0);
//           if (!hasContent) continue;
//           if (currentY > 680) { doc.addPage(); currentY = 72; }
//           doc.fillColor(textDark).fontSize(12).font('Helvetica-Bold')
//             .text(title, 72, currentY);
//           currentY += 18;
//           currentY = renderSectionContent(content, 72, currentY, 470);
//           currentY += 8;
//         }

//         // If no sections were parsed, render the raw text
//         if (Object.values(sectionMap).every(arr => arr.length === 0)) {
//           doc.font('Helvetica').fontSize(10)
//             .text(recText, 72, currentY, { width: 470, align: 'left' });
//           currentY += 20;
//         }
//       }

//       // ----- FOOTER (page numbers) -----
//       const pageCount = doc.page;
//       for (let i = 0; i < pageCount; i++) {
//         doc.switchToPage(i);
//         doc.fillColor('#999999').fontSize(8).font('Helvetica')
//           .text(`Page ${i + 1} of ${pageCount}`, 72, doc.page.height - 40, { align: 'center' });
//         doc.fillColor('#CCCCCC').fontSize(7)
//           .text('Generated by SkillSync', 72, doc.page.height - 25, { align: 'center' });
//       }

//       doc.end();

//     } catch (error) {
//       reject(error);
//     }
//   });
// };

// module.exports = { generatePDFReport };

// // const PDFDocument = require('pdfkit');
// // const { Readable } = require('stream');

// // /**
// //  * Generate a PDF report for a given analysis
// //  * @param {Object} analysis - Analysis document from MongoDB
// //  * @returns {Promise<Buffer>} PDF buffer
// //  */
// // const generatePDFReport = (analysis) => {
// //   return new Promise((resolve, reject) => {
// //     try {
// //       const doc = new PDFDocument({
// //         size: 'A4',
// //         margins: { top: 50, bottom: 50, left: 50, right: 50 }
// //       });

// //       const buffers = [];
// //       doc.on('data', buffers.push.bind(buffers));
// //       doc.on('end', () => {
// //         const pdfData = Buffer.concat(buffers);
// //         resolve(pdfData);
// //       });
// //       doc.on('error', reject);

// //       // Title
// //       doc.fontSize(24).text('SkillSync Report', { align: 'center' });
// //       doc.moveDown();

// //       // Metadata
// //       doc.fontSize(12);
// //       doc.text(`Analysis ID: ${analysis._id}`);
// //       doc.text(`File: ${analysis.fileName}`);
// //       doc.text(`Date: ${analysis.createdAt.toLocaleString()}`);
// //       doc.moveDown();

// //       // Extracted Skills
// //       doc.fontSize(16).text('Extracted Skills from Syllabus:', { underline: true });
// //       doc.moveDown(0.5);
// //       doc.fontSize(12);
// //       if (analysis.extractedSkills && analysis.extractedSkills.length) {
// //         analysis.extractedSkills.forEach(skill => {
// //           doc.text(`• ${skill}`);
// //         });
// //       } else {
// //         doc.text('No skills extracted.');
// //       }
// //       doc.moveDown();

// //       // Industry Skills
// //       doc.fontSize(16).text('Industry Required Skills:', { underline: true });
// //       doc.moveDown(0.5);
// //       doc.fontSize(12);
// //       if (analysis.industrySkills && analysis.industrySkills.length) {
// //         analysis.industrySkills.forEach(skill => {
// //           doc.text(`• ${skill}`);
// //         });
// //       } else {
// //         doc.text('No industry skills listed.');
// //       }
// //       doc.moveDown();

// //       // Gap Analysis
// //       doc.fontSize(16).text('Gap Analysis:', { underline: true });
// //       doc.moveDown(0.5);
// //       doc.fontSize(12);
// //       const missing = analysis.gapAnalysis?.missingSkills || [];
// //       if (missing.length) {
// //         doc.text('Missing Skills:');
// //         missing.forEach(skill => {
// //           doc.text(`• ${skill}`);
// //         });
// //       } else {
// //         doc.text('No missing skills identified.');
// //       }
// //       doc.moveDown();
// //       doc.text('Recommendations:');
// //       doc.text(analysis.gapAnalysis?.recommendation || 'No specific recommendations.');
// //       doc.moveDown();

// //       // Footer
// //       doc.fontSize(10).text('Generated by SkillSync - AI-powered skills analysis', { align: 'center' });

// //       doc.end();
// //     } catch (error) {
// //       reject(error);
// //     }
// //   });
// // };

// // module.exports = { generatePDFReport };
