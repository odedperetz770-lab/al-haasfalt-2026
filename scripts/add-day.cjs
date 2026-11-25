/**
 * THE ODEON - Quick Day Ingestion Tool
 * כלי מהיר להוספת יום הגרלות חדש ל-real_history.json
 * 
 * שימוש:
 * 1. הרצה ידנית: node scripts/add-day.cjs
 * 2. הרצה עם פרמטרים:
 *    node scripts/add-day.cjs --date 08/11/2026 --draws "♣9,♦A,♥K,♠10;♣A,♦7,♥A,♠10;..." --actual "♣9,♦9,♥9,♠7"
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const CARD_CHARS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUIT_SYMBOLS = ['♣', '♦', '♥', '♠']; // תלתן, יהלום, לב, עלה

const TARGET_FILES = [
  path.join(__dirname, '..', 'src', 'data', 'real_history.json'),
  path.join(__dirname, '..', 'public', 'odeon', 'data', 'real_history.json'),
  path.join('c:', 'Users', 'USER', 'the-odeon', 'src', 'data', 'real_history.json'),
  path.join('c:', 'Users', 'USER', 'the-odeon', 'public', 'data', 'real_history.json')
];

function cleanCard(c) {
  if (!c) return 'A';
  const trimmed = c.trim().toUpperCase().replace(/^[♣♦♥♠]/, '');
  return CARD_CHARS.includes(trimmed) ? trimmed : 'A';
}

function formatDrawString(c1, c2, c3, c4) {
  return `♣${cleanCard(c1)},♦${cleanCard(c2)},♥${cleanCard(c3)},♠${cleanCard(c4)}`;
}

function parseFlexibleDraw(str) {
  if (!str) return '♣A,♦K,♥Q,♠J';
  const parts = str.replace(/[|;\t]/g, ',').split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length >= 4) {
    return formatDrawString(parts[0], parts[1], parts[2], parts[3]);
  }
  const spaceParts = str.trim().split(/\s+/).filter(Boolean);
  if (spaceParts.length >= 4) {
    return formatDrawString(spaceParts[0], spaceParts[1], spaceParts[2], spaceParts[3]);
  }
  return formatDrawString('A', 'K', 'Q', 'J');
}

function saveNewDay(newDay) {
  let savedCount = 0;
  TARGET_FILES.forEach(filePath => {
    try {
      let list = [];
      if (fs.existsSync(filePath)) {
        list = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      }
      if (!Array.isArray(list)) list = [];

      // Check if day already exists, update or prepend
      const existingIdx = list.findIndex(d => d.date === newDay.date);
      if (existingIdx !== -1) {
        list[existingIdx] = newDay;
        console.log(`[התעדכן] יום קיים עבור ${newDay.date} עודכן ב-${filePath}`);
      } else {
        list.unshift(newDay);
        console.log(`[נוסף] יום חדש ${newDay.date} נוסף בראש הקובץ ${filePath}`);
      }

      fs.writeFileSync(filePath, JSON.stringify(list, null, 2), 'utf8');
      savedCount++;
    } catch (err) {
      console.error(`שגיאה בשמירה ל-${filePath}:`, err.message);
    }
  });

  return savedCount;
}

// CLI interactive mode if run directly without arguments
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--help')) {
    console.log(`
שימוש בכלי הוספת יום הגרלות צ'אנס:
node scripts/add-day.cjs
או:
node scripts/add-day.cjs --date DD/MM/YYYY --draws "♣9,♦A,♥K,♠10;..." --actual "♣9,♦9,♥9,♠7"
    `);
    process.exit(0);
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const todayStr = new Intl.DateTimeFormat('he-IL', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    timeZone: 'Asia/Jerusalem'
  }).format(new Date()).replace(/\./g, '/');

  console.log('================================================================');
  console.log('  THE ODEON // כלי קליטת הגרלות צ\'אנס יומיות (30 שניות ביום)');
  console.log('================================================================\n');

  rl.question(`הזן תאריך הגרלה [ברירת מחדל: ${todayStr}]: `, (dateInput) => {
    const finalDate = dateInput.trim() || todayStr;
    console.log(`\nהזן את 6 הגרלות הקלט של היום (לפי סדר: תלתן, יהלום, לב, עלה)`);
    console.log(`ניתן להזין מופרד בפסיקים או רווחים, למשל: 9 A K 10 או ♣9,♦A,♥K,♠10\n`);

    const times = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00'];
    const draws = [];

    function askDraw(index) {
      if (index < 6) {
        rl.question(`הגרלה #${index + 1} (${times[index]}): `, (ans) => {
          draws.push(parseFlexibleDraw(ans));
          askDraw(index + 1);
        });
      } else {
        rl.question(`\nהגרלה #7 (יעד הסיום 21:00 / actualLastDraw): `, (targetAns) => {
          const actualLastDraw = parseFlexibleDraw(targetAns);
          const newEntry = {
            date: finalDate,
            draws,
            actualLastDraw
          };

          console.log('\n--- אובייקט ה-JSON שנוצר ---');
          console.log(JSON.stringify(newEntry, null, 2));

          const count = saveNewDay(newEntry);
          console.log(`\n✅ נשמר בהצלחה ב-${count} מיקומי נתונים!`);
          console.log('המערכת מעודכנת לחלוטין עם נתוני האמת של היום.\n');
          rl.close();
        });
      }
    }

    askDraw(0);
  });
}

module.exports = { saveNewDay, parseFlexibleDraw, formatDrawString };

