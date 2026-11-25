import fs from 'node:fs';
import path from 'node:path';

const dir = 'src/content/blog-posts';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));

let fixedCount = 0;

for (const file of files) {
  const filePath = path.join(dir, file);
  const raw = fs.readFileSync(filePath, 'utf8');

  // Split frontmatter and body
  const parts = raw.split(/^---$/m);
  if (parts.length < 3) continue;

  const frontmatter = parts[1];
  let body = parts.slice(2).join('---');

  // 1. Fix nested image links: [ ![](url) ](url) or [ ![alt](url) ](url) or [![alt](url)](url)
  body = body.replace(/\[\s*!\[([^\]]*)\]\(([^)]+)\)\s*\]\([^)]+\)/g, '![$1]($2)');
  body = body.replace(/\[\s*!\[([^\]]*)\]\(([^)]+)\)\s*\]/g, '![$1]($2)');

  // 2. Remove unclosed or broken image starts like `![\n` or isolated `![`
  body = body.replace(/!\[(?![^\]]*\]\([^)]+\))/g, '');

  // 3. Remove trailing orphan links: ](https://...) or (https://...) on its own line
  body = body.replace(/\]\(https?:\/\/[^)]+\)/g, '');
  body = body.replace(/^\s*\(https?:\/\/[^)]+\)\s*$/gm, '');
  body = body.replace(/^\s*https?:\/\/\S*(googleusercontent|bp\.blogspot)\S*\s*$/gm, '');

  // 4. Remove orphan brackets or parenthesis on lines by themselves
  body = body.replace(/^\s*(\[|\]|\(|\))\s*$/gm, '');

  // 5. Remove empty bold/italic artifacts: standalone *, **, ***, _, __ on their own lines
  body = body.replace(/^\s*[\*_]{1,}\s*$/gm, '');

  // 6. Remove empty markdown tables: | | \n | --- | \n | |
  body = body.replace(/\|\s*\|\s*\n\|\s*[-:]+\s*\|\s*\n\|\s*\|\s*/g, '');
  body = body.replace(/\|\s*\|\s*\n\|\s*[-:]+\s*\|\s*/g, '');

  // 7. Fix multiple consecutive asterisks like **** or *****
  body = body.replace(/\*{3,}/g, '**');

  // 8. Fix concatenated bold quotes like `)**"האם` -> `)**\n\n"האם` or `.**"האם` -> `."\n\n"האם`
  body = body.replace(/\)\*\*([A-Za-z\u0590-\u05FF"'])/g, ')\n\n$1');
  body = body.replace(/\.\*\*([A-Za-z\u0590-\u05FF"'])/g, '.\n\n$1');

  // 9. Fix dangling ** at end or beginning of lines, or odd counts of ** per line
  const lines = body.split('\n');
  const cleanLines = lines.map((line) => {
    let l = line.trimEnd();
    if (/^\s*[\*_]{1,}\s*$/.test(l)) return '';
    if (/^\s*(\[|\]|\(|\))\s*$/.test(l)) return '';
    
    // Count double asterisks
    const count = (l.match(/\*\*/g) || []).length;
    if (count % 2 !== 0) {
      if (l.endsWith('**')) {
        l = l.slice(0, -2).trimEnd();
      } else if (l.startsWith('**')) {
        l = l.slice(2).trimStart();
      }
    }
    // Also remove any stray ** if only 1 remains
    if ((l.match(/\*\*/g) || []).length % 2 !== 0) {
      l = l.replace(/\*\*/g, '');
    }
    return l;
  });
  body = cleanLines.join('\n');

  // 10. Clean up repetitive blank lines
  body = body.replace(/\n\s*\n\s*\n+/g, '\n\n');

  // 11. Ensure proper spacing around headings
  body = body.replace(/([^\n])\n(#{1,4}\s+[^\n]+)/g, '$1\n\n$2');
  body = body.replace(/(#{1,4}\s+[^\n]+)\n([^\n#])/g, '$1\n\n$2');

  const newContent = `---${frontmatter}---\n${body.trim()}\n`;

  if (newContent !== raw) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    fixedCount++;
    console.log(`Cleaned: ${file}`);
  }
}

console.log(`\nSuccessfully cleaned and polished ${fixedCount} blog posts.`);
