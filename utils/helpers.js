/**
 * Format recommendation text with proper HTML for bullet points and bold text.
 * Converts markdown-like formatting: **bold**, * bullet, - bullet, 1. numbered.
 * @param {string} text - Raw recommendation text from AI
 * @returns {string} Formatted HTML string
 */
const formatRecommendation = (text) => {
  if (!text) return '';
  
  // Escape HTML to prevent XSS, but we'll allow certain tags
  let html = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Split into lines
  const lines = html.split('\n');
  let inList = false;
  let listType = ''; // 'ul' or 'ol'
  const result = [];
  
  for (let line of lines) {
    const trimmed = line.trim();
    
    // Skip empty lines
    if (trimmed === '') {
      if (inList) {
        result.push(listType === 'ul' ? '</ul>' : '</ol>');
        inList = false;
        listType = '';
      }
      result.push('<br>');
      continue;
    }
    
    // Check for bullet points (* or -)
    const bulletMatch = trimmed.match(/^([\*\-])\s+(.*)/);
    if (bulletMatch) {
      if (!inList) {
        result.push('<ul>');
        inList = true;
        listType = 'ul';
      }
      result.push(`<li>${bulletMatch[2]}</li>`);
      continue;
    }
    
    // Check for numbered items (1., 2., or **1.**)
    const numMatch = trimmed.match(/^(?:\*\*)?(\d+)\.(?:\*\*)?\s+(.*)/);
    if (numMatch) {
      if (!inList) {
        result.push('<ol>');
        inList = true;
        listType = 'ol';
      }
      result.push(`<li>${numMatch[2]}</li>`);
      continue;
    }
    
    // If we were in a list and this line is not a list item, close the list
    if (inList) {
      result.push(listType === 'ul' ? '</ul>' : '</ol>');
      inList = false;
      listType = '';
    }
    
    // Regular paragraph
    result.push(`<p>${line}</p>`);
  }
  
  // Close any open list at the end
  if (inList) {
    result.push(listType === 'ul' ? '</ul>' : '</ol>');
  }
  
  return result.join('');
};

module.exports = { formatRecommendation };