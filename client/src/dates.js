const pad = (n) => String(n).padStart(2, '0');
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toKey(new Date());

export const niceDate = (key) =>
  new Date(`${key}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

// The date an event falls on in a given year. Birthdays repeat; 29 Feb moves to 28 Feb.
export function dateInYear(event, year) {
  if (event.type !== 'birthday') return event.date;
  if (year < Number(event.date.slice(0, 4))) return null;
  const [, m, d] = event.date.split('-').map(Number);
  const last = new Date(year, m, 0).getDate();
  return `${year}-${pad(m)}-${pad(Math.min(d, last))}`;
}

export function upcoming(events, limit = 5) {
  const now = today();
  const year = new Date().getFullYear();
  return events
    .map((e) => {
      let on = dateInYear(e, year);
      if (e.type === 'birthday' && (!on || on < now))
        on = dateInYear(e, Math.max(year + 1, Number(e.date.slice(0, 4))));
      return { ...e, on };
    })
    .filter((e) => e.on >= now)
    .sort((a, b) => (a.on + a.time).localeCompare(b.on + b.time))
    .slice(0, limit);
}

export const ago = (ms) => {
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.round(mins / 60)} h ago`;
  return new Date(ms).toLocaleDateString();
};
