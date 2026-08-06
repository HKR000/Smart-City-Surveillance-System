const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Find the position of 'const saved = localStorage.getItem("metropolis_lang");'
const match = /const saved = localStorage\.getItem\("metropolis_lang"\);\s*return \(\s*<div /;
const pos = code.match(match);
if (pos) {
  const reconstruct = fs.readFileSync('reconstruct.ts', 'utf8');
  code = code.replace(match, reconstruct);
  fs.writeFileSync('src/App.tsx', code);
  console.log("Spliced successfully");
} else {
  console.log("Could not find match");
}
