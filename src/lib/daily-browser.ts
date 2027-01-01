export function browserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
let memorySeed = '';
export function browserSeed() {
  try {
    const previous = localStorage.getItem('wenbu.daily.seed');
    if (previous && /^[a-f\d-]{36}$/i.test(previous)) return previous;
    const seed = crypto.randomUUID();
    localStorage.setItem('wenbu.daily.seed', seed);
    return seed;
  } catch {
    return (memorySeed ||= crypto.randomUUID());
  }
}
