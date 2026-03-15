
const fs = require('fs');
const content = fs.readFileSync('c:/Users/youssef/Desktop/Yacinetech/client/src/pages/AdminDashboard.jsx', 'utf8');

const lines = content.split('\n');
const stack = [];

lines.forEach((line, idx) => {
  const lineNum = idx + 1;
  
  // Find all <div (not self closing) and all </div>
  const tags = line.match(/<div|<\/div>/g);
  if (tags) {
    tags.forEach(tag => {
      if (tag === '<div') {
        stack.push(lineNum);
      } else {
        if (stack.length === 0) {
          console.log(`Extra </div> at line ${lineNum}`);
        } else {
          stack.pop();
        }
      }
    });
  }
});

if (stack.length > 0) {
  console.log(`Unclosed <div> tags started at lines: ${stack.join(', ')}`);
} else {
  console.log("<div> tags are balanced");
}
