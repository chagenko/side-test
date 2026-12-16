/** Local calendar day (YYYY-MM-DD) in an IANA timezone; falls back to UTC for unknown zones. */
export function localDayIn(timeZone: string | undefined | null, date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
