/** Validasi URL http/https aman (menolak javascript:, data:, dll.). */
export function isSafeHttpUrl(raw: string): boolean {
  const s = raw.trim()
  if (!s) return false
  try {
    const u = new URL(s)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

/** Validasi URL embed peta aman (Google Maps / OpenStreetMap lewat HTTPS). */
export function isSafeMapEmbedUrl(raw: string): boolean {
  const s = raw.trim()
  if (!s) return false
  try {
    const u = new URL(s)
    if (u.protocol !== 'https:') return false
    const host = u.hostname.toLowerCase()
    const isGoogleMaps =
      host === 'maps.google.com' ||
      /^([a-z0-9-]+\.)?google\.[a-z.]+$/.test(host)
    if (isGoogleMaps && u.pathname.startsWith('/maps/embed')) return true
    if (
      (host === 'www.openstreetmap.org' || host === 'openstreetmap.org') &&
      u.pathname.startsWith('/export/embed')
    ) {
      return true
    }
    return false
  } catch {
    return false
  }
}

/** URL embed YouTube dari tautan share / watch; mengembalikan string kosong jika bukan URL YouTube valid. */
export function toYouTubeEmbedUrl(raw: string): string {
  const s = raw.trim()
  if (!s) return ''
  try {
    const u = new URL(s.startsWith('http://') || s.startsWith('https://') ? s : `https://${s}`)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return ''
    const host = u.hostname.toLowerCase()
    let id = ''
    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      id = u.pathname.replace(/^\//, '').split('/')[0] ?? ''
    } else if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      const v = u.searchParams.get('v')
      if (v) {
        id = v
      } else {
        const m = u.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)
        if (m?.[1]) id = m[1]
      }
    }
    if (!id || !/^[a-zA-Z0-9_-]{6,20}$/.test(id)) return ''
    return `https://www.youtube.com/embed/${id}`
  } catch {
    return ''
  }
}

/** Bangun konten .ics sederhana (satu acara). */
export function buildEventICS(opts: {
  title: string
  description?: string
  location?: string
  start: Date
  durationMinutes?: number
}): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const fmt = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  const end = new Date(opts.start.getTime() + (opts.durationMinutes ?? 120) * 60 * 1000)
  const uid = `${fmt(opts.start)}-${Math.random().toString(36).slice(2)}@undangan`
  const esc = (t: string) =>
    t
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Undangan Digital//ID',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(opts.start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${esc(opts.title)}`,
    opts.description ? `DESCRIPTION:${esc(opts.description)}` : '',
    opts.location ? `LOCATION:${esc(opts.location)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean)
  return lines.join('\r\n')
}
