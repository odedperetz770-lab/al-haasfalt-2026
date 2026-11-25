function calculateUpcomingTargetDraw(nowDt = null) {
  let now = nowDt || new Date();
  let israelDateStr = now.toLocaleDateString('en-US', { timeZone: 'Asia/Jerusalem' });
  let israelTimeStr = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Jerusalem', hour12: false });
  let israelNow = new Date(israelDateStr + ' ' + israelTimeStr);
  if (isNaN(israelNow.getTime())) israelNow = now;
  
  const anchorYear = 2026, anchorMonth = 10, anchorDay = 8, anchorDrawEnd = 53878;
  let cur = new Date(anchorYear, anchorMonth, anchorDay + 1);
  let accDraws = anchorDrawEnd;
  
  const targetDateOnly = new Date(israelNow.getFullYear(), israelNow.getMonth(), israelNow.getDate());
  
  function getDayConfig(d) {
    if (d >= 0 && d <= 4) return { count: 7, time: '21:00', cutoff: '19:00', cutoffH: 19, cutoffM: 0, desc: "ימים א'-ה'" };
    if (d === 5) return { count: 3, time: '14:00', cutoff: '12:00', cutoffH: 12, cutoffM: 0, desc: "יום ו'" };
    return { count: 2, time: '23:30', cutoff: '21:30', cutoffH: 21, cutoffM: 30, desc: "מוצ''ש" };
  }

  let finalTarget = null;
  while (cur <= targetDateOnly) {
    const dConfig = getDayConfig(cur.getDay());
    accDraws += dConfig.count;
    if (cur.getTime() === targetDateOnly.getTime()) {
      const curH = israelNow.getHours(), curM = israelNow.getMinutes();
      const curTimeDec = curH + curM / 60;
      const targetTimeParts = dConfig.time.split(':').map(Number);
      const targetTimeDec = targetTimeParts[0] + targetTimeParts[1] / 60;
      
      if (curTimeDec >= targetTimeDec) {
        const nextDay = new Date(cur.getTime() + 86400000);
        const nextConfig = getDayConfig(nextDay.getDay());
        const nextTargetId = accDraws + nextConfig.count;
        const nextDateStr = String(nextDay.getDate()).padStart(2, '0') + '/' + String(nextDay.getMonth() + 1).padStart(2, '0') + '/' + nextDay.getFullYear();
        finalTarget = {
          drawId: '#' + nextTargetId,
          drawNumber: nextTargetId,
          date: nextDateStr,
          dateDisplay: 'מחר, ' + nextDateStr,
          time: nextConfig.time,
          cutoffTimeStr: nextConfig.cutoff,
          cutoffHour: nextConfig.cutoffH,
          cutoffMinute: nextConfig.cutoffM,
          scheduleDesc: nextConfig.desc,
          isPastCutoff: false,
          isResultKnown: false
        };
      } else {
        const cutoffTimeDec = dConfig.cutoffH + dConfig.cutoffM / 60;
        const isPastCutoff = curTimeDec >= cutoffTimeDec;
        const curDateStr = String(cur.getDate()).padStart(2, '0') + '/' + String(cur.getMonth() + 1).padStart(2, '0') + '/' + cur.getFullYear();
        finalTarget = {
          drawId: '#' + accDraws,
          drawNumber: accDraws,
          date: curDateStr,
          dateDisplay: 'היום, ' + curDateStr,
          time: dConfig.time,
          cutoffTimeStr: dConfig.cutoff,
          cutoffHour: dConfig.cutoffH,
          cutoffMinute: dConfig.cutoffM,
          scheduleDesc: dConfig.desc,
          isPastCutoff: isPastCutoff,
          isResultKnown: false
        };
      }
      break;
    }
    cur.setDate(cur.getDate() + 1);
  }
  return finalTarget;
}

console.log('Now (Monday 07:00):', calculateUpcomingTargetDraw(new Date('2026-11-09T05:00:00Z')));
console.log('Monday 18:30 (before cutoff):', calculateUpcomingTargetDraw(new Date('2026-11-09T16:30:00Z')));
console.log('Monday 19:30 (after cutoff):', calculateUpcomingTargetDraw(new Date('2026-11-09T17:30:00Z')));
console.log('Monday 21:15 (after draw):', calculateUpcomingTargetDraw(new Date('2026-11-09T19:15:00Z')));

