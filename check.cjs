const fs = require('fs');
const content = fs.readFileSync('public/extensao-core.js', 'utf8');
let braces = 0;
let line = 1;
let inString = false;
let stringChar = null;
let inComment = false;
let inMultiComment = false;
let inTemplate = false;

for (let i = 0; i < content.length; i++) {
  let char = content[i];
  if (char === '\n') line++;

  if (inComment) {
    if (char === '\n') inComment = false;
    continue;
  }
  if (inMultiComment) {
    if (char === '*' && content[i+1] === '/') {
      inMultiComment = false;
      i++;
    }
    continue;
  }
  if (inString) {
    if (char === '\\') { i++; continue; }
    if (char === stringChar) inString = false;
    continue;
  }
  if (inTemplate) {
    if (char === '\\') { i++; continue; }
    if (char === '$' && content[i+1] === '{') {
      // Nested expression in template literal
      // This is complex, but let's just count braces
      braces++;
      i++;
    } else if (char === '`') {
      inTemplate = false;
    }
    continue;
  }

  // Normal code
  if (char === '/' && content[i+1] === '/') { inComment = true; i++; continue; }
  if (char === '/' && content[i+1] === '*') { inMultiComment = true; i++; continue; }
  if (char === '"' || char === "'") { inString = true; stringChar = char; continue; }
  if (char === '`') { inTemplate = true; continue; }
  if (char === '{') braces++;
  if (char === '}') {
    braces--;
    if (braces < 0) {
      console.log(`Extra } found at line ${line}`);
      process.exit(1);
    }
  }
}
console.log(`Final braces count: ${braces}`);
