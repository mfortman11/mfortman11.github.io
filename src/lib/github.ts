// GitHub contribution calendar, fetched at build time.
//
// Reads the public calendar fragment GitHub serves for profile pages (no auth
// needed) and returns one entry per day for roughly the last year. Browsers
// never call GitHub — the result is baked into the page at build.

export type ContributionDay = {
  /** ISO date, e.g. "2026-11-04". */
  date: string;
  /** GitHub's 0–4 intensity bucket. */
  level: number;
  /** Exact contribution count for the day. */
  count: number;
};

const cache = new Map<string, Promise<ContributionDay[]>>();

/** Returns the user's last-year calendar sorted by date, or [] on any failure. */
export function fetchContributions(user: string): Promise<ContributionDay[]> {
  let pending = cache.get(user);
  if (!pending) {
    pending = load(user);
    cache.set(user, pending);
  }
  return pending;
}

async function load(user: string): Promise<ContributionDay[]> {
  let days: ContributionDay[] = [];
  for (let attempt = 1; attempt <= 2 && days.length === 0; attempt++) {
    try {
      const res = await fetch(`https://github.com/users/${user}/contributions`, {
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      days = parse(await res.text());
      if (days.length === 0) throw new Error('no days parsed (format change?)');
    } catch (err) {
      console.warn(`[github] contribution fetch attempt ${attempt} failed for ${user}:`, err);
    }
  }
  // The daily scheduled deploy exists only to refresh this graph. If it can't,
  // fail that run so the last good deploy stays live instead of the fallback.
  if (days.length === 0 && process.env.GITHUB_EVENT_NAME === 'schedule') {
    throw new Error('[github] no contribution data on scheduled build; keeping last deploy');
  }
  return days;
}

function parse(html: string): ContributionDay[] {
  // Tooltip text carries the exact count: "12 contributions on …" or
  // "No contributions on …". Keyed by the day cell's id.
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = m[2].match(/^\s*([\d,]+) contribution/);
    counts.set(m[1], n ? Number(n[1].replace(/,/g, '')) : 0);
  }

  const days: ContributionDay[] = [];
  for (const m of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const tag = m[0];
    const date = tag.match(/data-date="([\d-]+)"/)?.[1];
    const level = tag.match(/data-level="(\d)"/)?.[1];
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    if (!date || level === undefined) continue;
    days.push({ date, level: Number(level), count: (id && counts.get(id)) || 0 });
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}
