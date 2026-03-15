
const fs = require('fs');
const content = fs.readFileSync('c:/Users/youssef/Desktop/Yacinetech/client/src/pages/AdminDashboard.jsx', 'utf8');

const bracesOpen = (content.match(/\{/g) || []).length;
const bracesClose = (content.match(/\}/g) || []).length;
const parensOpen = (content.match(/\(/g) || []).length;
const parensClose = (content.match(/\)/g) || []).length;
const divsOpen = (content.match(/<div/g) || []).length;
const divsClose = (content.match(/<\/div>/g) || []).length;
const mainOpen = (content.match(/<main/g) || []).length;
const mainClose = (content.match(/<\/main>/g) || []).length;

console.log(`Braces: { : ${bracesOpen}, } : ${bracesClose}`);
console.log(`Parens: ( : ${parensOpen}, ) : ${parensClose}`);
console.log(`Divs: <div : ${divsOpen}, </div> : ${divsClose}`);
console.log(`Main: <main : ${mainOpen}, </main> : ${mainClose}`);

// Stack based tag check
function checkTags(text) {
  const stack = [];
  const tagRegex = /<\/?[a-zA-Z0-9]+(?:\s+[a-zA-Z0-9]+(?:=(?:"[^"]*"|'[^']*'|{[^}]*}|[^\s>]+))?)*\s*\/?>/g;
  let match;
  while ((match = tagRegex.exec(text)) !== null) {
    const tagFull = match[0];
    if (tagFull.endsWith('/>')) continue; // self-closing
    if (tagFull.startsWith('</')) {
      const tagName = tagFull.substring(2, tagFull.length - 1);
      if (stack.length === 0) {
        console.log(`Extra closing tag: ${tagFull} at pos ${match.index}`);
        continue;
      }
      const last = stack.pop();
      if (last !== tagName) {
        console.log(`Mismatched tag: open=${last}, close=${tagName} at pos ${match.index}`);
      }
    } else {
      const tagName = tagFull.split(/[ >]/)[0].substring(1);
      // skip common self-closing and special tags
      if (!['img', 'input', 'br', 'hr', 'meta', 'link'].includes(tagName.toLowerCase())) {
        stack.push(tagName);
      }
    }
  }
  if (stack.length > 0) console.log(`Unclosed tags: ${stack.join(', ')}`);
  else console.log("Tags balanced (simplified check)");
}

checkTags(content);
