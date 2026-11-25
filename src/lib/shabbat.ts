/**
 * Oded's rule (2.10.2026): no agents on Shabbat — scheduled work runs Sunday to Friday only.
 * Saturday is taken as the whole Israel calendar day (Asia/Jerusalem), so work that comes due
 * on Saturday simply waits for Sunday 00:00.
 */
export function isShabbatInIsrael(now = new Date()): boolean {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", weekday: "short" }).format(now);
  return day === "Sat";
}
