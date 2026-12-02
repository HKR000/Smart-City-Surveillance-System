const fs = require('fs');
const code = fs.readFileSync('src/App.tsx', 'utf8');
let stack = [];
for (let i = 0; i < code.length; i++) {
  if (code[i] === '(') {
    stack.push(i);
  } else if (code[i] === ')') {
    stack.pop();
  }
}
stack.forEach(idx => {
  const line = code.substring(0, idx).split('\n').length;
  console.log('Unclosed at line:', line, code.substring(Math.max(0, idx - 50), idx + 50));
});
