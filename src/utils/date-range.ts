// Small date-range helpers shared by the Reports pages, each of which
// defaults its "from" filter to a trailing window ending today.

// "2026-08-22" for today, in the browser's local timezone — matches what an
// <input type="date"> field itself would produce for "today".
export const todayIso = (): string => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
};

export const daysAgoIso = (days: number): string => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  local.setDate(local.getDate() - days);
  return local.toISOString().slice(0, 10);
};
