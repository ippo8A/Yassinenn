
const fs = require('fs');
const content = fs.readFileSync('c:/Users/youssef/Desktop/Yacinetech/client/src/pages/AdminDashboard.jsx', 'utf8');

const positions = [21092, 24276, 24291, 42167, 42201, 42231, 68724];

positions.forEach(pos => {
  const line = content.substring(0, pos).split('\n').length;
  const context = content.substring(pos - 50, pos + 50).replace(/\n/g, '\\n');
  console.log(`Pos ${pos} is around line ${line}: ...${context}...`);
});
