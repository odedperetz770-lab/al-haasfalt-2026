/**
 * Fetch real historical football match & Over/Under 2.5 odds CSVs
 * from https://www.football-data.co.uk/data.php (seasons 2015/16 - 2024/25)
 * for 6 leagues: E0, SP1, D1, I1, F1, N1.
 * Saves parsed records to public/odeon/data/football_history.json.
 * Never generates mock data on failure.
 */
const fs = require('fs');
const path = require('path');

const LEAGUES = [
  { code: 'E0', name: 'England Premier League' },
  { code: 'SP1', name: 'Spain La Liga' },
  { code: 'D1', name: 'Germany Bundesliga' },
  { code: 'I1', name: 'Italy Serie A' },
  { code: 'F1', name: 'France Ligue 1' },
  { code: 'N1', name: 'Netherlands Eredivisie' }
];

const SEASONS = [
  '1516', '1617', '1718', '1819', '1920',
  '2021', '2122', '2223', '2324', '2425'
];

const OUT_PATH = path.join(__dirname, '..', 'public', 'odeon', 'data', 'football_history.json');

function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function toNumOrNull(val) {
  if (val === undefined || val === null || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function parseFootballCsv(csvText, leagueCode, seasonCode) {
  const lines = csvText.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);
  const idx = (name) => headers.indexOf(name);

  const iDate = idx('Date');
  const iHome = idx('HomeTeam');
  const iAway = idx('AwayTeam');
  const iFthg = idx('FTHG');
  const iFtag = idx('FTAG');
  const iB365O = idx('B365>2.5');
  const iB365U = idx('B365<2.5');
  const iPO = idx('P>2.5');
  const iPU = idx('P<2.5');

  if (iDate < 0 || iHome < 0 || iAway < 0 || iFthg < 0 || iFtag < 0) {
    return [];
  }

  const matches = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvLine(lines[r]);
    const date = cols[iDate];
    const homeTeam = cols[iHome];
    const awayTeam = cols[iAway];
    const homeGoals = toNumOrNull(cols[iFthg]);
    const awayGoals = toNumOrNull(cols[iFtag]);
    if (!date || !homeTeam || !awayTeam || homeGoals === null || awayGoals === null) continue;

    const pOver = iPO >= 0 ? toNumOrNull(cols[iPO]) : null;
    const pUnder = iPU >= 0 ? toNumOrNull(cols[iPU]) : null;
    const b365Over = iB365O >= 0 ? toNumOrNull(cols[iB365O]) : null;
    const b365Under = iB365U >= 0 ? toNumOrNull(cols[iB365U]) : null;

    matches.push({
      date,
      league: leagueCode,
      season: seasonCode,
      homeTeam,
      awayTeam,
      homeGoals,
      awayGoals,
      totalGoals: homeGoals + awayGoals,
      pinnacleOver25Odds: pOver !== null ? pOver : b365Over,
      pinnacleUnder25Odds: pUnder !== null ? pUnder : b365Under,
      b365Over25Odds: b365Over,
      b365Under25Odds: b365Under
    });
  }
  return matches;
}

async function main() {
  const allMatches = [];
  const failedUrls = [];

  for (const season of SEASONS) {
    for (const league of LEAGUES) {
      const url = `https://www.football-data.co.uk/mmz4281/${season}/${league.code}.csv`;
      try {
        const res = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ODEON-Football-Research/1.0'
          }
        });
        if (!res.ok) {
          failedUrls.push(`${url} (HTTP ${res.status})`);
          continue;
        }
        const text = await res.text();
        const parsed = parseFootballCsv(text, league.code, season);
        allMatches.push(...parsed);
        console.log(`[OK] ${league.code} ${season}: ${parsed.length} matches`);
      } catch (err) {
        failedUrls.push(`${url} (${err.message})`);
      }
    }
  }

  if (allMatches.length === 0) {
    console.error('\n[BLOCKED] Could not download CSVs automatically from football-data.co.uk.');
    console.error('Manual download instructions (NO mock data will be generated):');
    console.error('1. Open https://www.football-data.co.uk/data.php in your browser.');
    console.error('2. Download the CSV files for leagues E0, SP1, D1, I1, F1, N1 (seasons 2015/16 - 2024/25):');
    for (const url of failedUrls.slice(0, 12)) {
      console.error(`   - ${url}`);
    }
    console.error(`3. Save parsed output to ${OUT_PATH}`);
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(allMatches, null, 2), 'utf8');
  console.log(`\n[DONE] Saved ${allMatches.length} real matches to ${OUT_PATH}`);
  if (failedUrls.length > 0) {
    console.warn(`[WARN] ${failedUrls.length} files failed:`);
    failedUrls.forEach(u => console.warn('  -', u));
  }
}

main();
