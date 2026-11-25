import fs from 'node:fs';
import path from 'node:path';

const files = fs.readdirSync('src/content/blog-posts').filter(f => f.includes('ceramics'));
const imagesMap = {};

for (const file of files) {
  const content = fs.readFileSync(path.join('src/content/blog-posts', file), 'utf8');
  const heroMatch = content.match(/heroImage: "([^"]+)"/);
  const imagesMatch = content.match(/images: (\[[^\]]+\])/);
  const hero = heroMatch ? heroMatch[1] : null;
  const images = imagesMatch ? JSON.parse(imagesMatch[1]) : [];
  console.log(file, '--> Hero:', hero);
  if (hero) {
    imagesMap[hero] = (imagesMap[hero] || 0) + 1;
  }
}

console.log('\n--- Image Counts ---');
for (const [img, count] of Object.entries(imagesMap)) {
  console.log(`${count} times: ${img}`);
}
