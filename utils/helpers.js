
const escapeHTML = (value) => {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const formatRecommendation = (text) => {
  if (!text || typeof text !== 'string') {
    return '';
  }

  const lines = escapeHTML(text).split(/\r?\n/);
  const output = [];

  let listType = null;

  const closeList = () => {
    if (listType) {
      output.push(listType === 'ul' ? '</ul>' : '</ol>');
      listType = null;
    }
  };

  const formatInline = (value) => {
    return value.replace(
      /\*\*(.*?)\*\*/g,
      '<strong>$1</strong>'
    );
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      closeList();
      continue;
    }

    const numbered = line.match(/^\d+\.\s+(.+)/);
    const bullet = line.match(/^[-*•]\s+(.+)/);

    if (numbered) {
      if (listType !== 'ol') {
        closeList();
        output.push('<ol>');
        listType = 'ol';
      }

      output.push(`<li>${formatInline(numbered[1])}</li>`);
      continue;
    }

    if (bullet) {
      if (listType !== 'ul') {
        closeList();
        output.push('<ul>');
        listType = 'ul';
      }

      output.push(`<li>${formatInline(bullet[1])}</li>`);
      continue;
    }

    closeList();

    output.push(`<p>${formatInline(line)}</p>`);
  }

  closeList();

  return output.join('');
};

module.exports = {
  escapeHTML,
  formatRecommendation
};


// /**
//  * Format recommendation text with proper HTML for bullet points and bold text.
//  * Converts markdown-like formatting: **bold**, * bullet, - bullet, 1. numbered.
//  * @param {string} text - Raw recommendation text from AI
//  * @returns {string} Formatted HTML string
//  */
// const formatRecommendation = (text) => {
//   if (!text) return '';
  
//   // Escape HTML to prevent XSS, but we'll allow certain tags
//   let html = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
//   // Split into lines
//   const lines = html.split('\n');
//   let inList = false;
//   let listType = ''; // 'ul' or 'ol'
//   const result = [];
  
//   for (let line of lines) {
//     const trimmed = line.trim();
    
//     // Skip empty lines
//     if (trimmed === '') {
//       if (inList) {
//         result.push(listType === 'ul' ? '</ul>' : '</ol>');
//         inList = false;
//         listType = '';
//       }
//       result.push('<br>');
//       continue;
//     }
    
//     // Check for bullet points (* or -)
//     const bulletMatch = trimmed.match(/^([\*\-])\s+(.*)/);
//     if (bulletMatch) {
//       if (!inList) {
//         result.push('<ul>');
//         inList = true;
//         listType = 'ul';
//       }
//       result.push(`<li>${bulletMatch[2]}</li>`);
//       continue;
//     }
    
//     // Check for numbered items (1., 2., or **1.**)
//     const numMatch = trimmed.match(/^(?:\*\*)?(\d+)\.(?:\*\*)?\s+(.*)/);
//     if (numMatch) {
//       if (!inList) {
//         result.push('<ol>');
//         inList = true;
//         listType = 'ol';
//       }
//       result.push(`<li>${numMatch[2]}</li>`);
//       continue;
//     }
    
//     // If we were in a list and this line is not a list item, close the list
//     if (inList) {
//       result.push(listType === 'ul' ? '</ul>' : '</ol>');
//       inList = false;
//       listType = '';
//     }
    
//     // Regular paragraph
//     result.push(`<p>${line}</p>`);
//   }
  
//   // Close any open list at the end
//   if (inList) {
//     result.push(listType === 'ul' ? '</ul>' : '</ol>');
//   }
  
//   return result.join('');
// };

// module.exports = { formatRecommendation };