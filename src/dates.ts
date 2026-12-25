import type { CalendarCell, CalendarWeek, DailyNoteEntry, WeekStartOption } from "./types"

const WEEKDAY_NAME_MAP: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
}

const TOKEN_REGEX = /\[([^\]]*)\]|YYYY|YY|MM|M|DD|D/g

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

export function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`
}

export function dateToKey(date: Date): string {
  return toDateKey(date.getFullYear(), date.getMonth(), date.getDate())
}

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2]) - 1
  const day = Number(m[3])
  if (!isValidCalendarDate(year, month, day)) return null
  return { year, month, day }
}

export function isValidCalendarDate(year: number, monthIndex: number, day: number): boolean {
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return false
  const candidate = new Date(year, monthIndex, day)
  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === monthIndex &&
    candidate.getDate() === day
  )
}

export function normalizeFolder(folder: string): string {
  return folder
    .replace(/\\/g, "/")
    .trim()
    .replace(/^(\.\/)+/, "")
    .replace(/^\/+|\/+$/g, "")
}

type TokenKind = "YYYY" | "YY" | "MM" | "M" | "DD" | "D"

export interface CompiledFormat {
  regex: RegExp
  groups: TokenKind[]
  hasSlash: boolean
}

export function compileDailyNoteFormat(format: string): CompiledFormat {
  const cleanFormat = (format || "YYYY-MM-DD").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")
  const groups: TokenKind[] = []
  let pattern = ""
  let lastIndex = 0
  TOKEN_REGEX.lastIndex = 0

  let match: RegExpExecArray | null
  while ((match = TOKEN_REGEX.exec(cleanFormat)) !== null) {
    if (match.index > lastIndex) {
      pattern += escapeRegex(cleanFormat.slice(lastIndex, match.index))
    }
    const token = match[0]
    const literal = match[1]
    if (literal !== undefined) {
      pattern += escapeRegex(literal)
    } else {
      groups.push(token as TokenKind)
      switch (token) {
        case "YYYY":
          pattern += "(\\d{4})"
          break
        case "YY":
          pattern += "(\\d{2})"
          break
        case "MM":
          pattern += "(\\d{2})"
          break
        case "M":
          pattern += "(\\d{1,2})"
          break
        case "DD":
          pattern += "(\\d{2})"
          break
        case "D":
          pattern += "(\\d{1,2})"
          break
      }
    }
    lastIndex = match.index + token.length
  }

  if (lastIndex < cleanFormat.length) {
    pattern += escapeRegex(cleanFormat.slice(lastIndex))
  }

  return {
    regex: new RegExp(`^${pattern}$`),
    groups,
    hasSlash: cleanFormat.includes("/"),
  }
}

export function extractDateKeyFromText(candidate: string, compiled: CompiledFormat): string | null {
  const match = compiled.regex.exec(candidate)
  if (!match) return null

  let year: number | null = null
  let month: number | null = null
  let day: number | null = null

  for (let i = 0; i < compiled.groups.length; i++) {
    const num = Number(match[i + 1])
    const kind = compiled.groups[i]
    if (kind === "YYYY") year = num
    else if (kind === "YY") year = 2000 + num
    else if (kind === "MM" || kind === "M") month = num - 1
    else if (kind === "DD" || kind === "D") day = num
  }

  if (year === null || month === null || day === null) return null
  if (!isValidCalendarDate(year, month, day)) return null
  return toDateKey(year, month, day)
}

function stripMarkdownExt(fp: string): string {
  return fp.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\.md$/i, "")
}

export function matchDailyNoteDate(
  entry: { slug?: string; filePath?: string },
  folder: string,
  compiled: CompiledFormat,
): string | null {
  const normalizedFolder = normalizeFolder(folder)
  const rawPaths: string[] = []
  if (entry.filePath) rawPaths.push(stripMarkdownExt(entry.filePath))
  if (entry.slug) rawPaths.push(entry.slug.replace(/^\/+/, ""))

  for (const rawPath of rawPaths) {
    if (!rawPath) continue
    if (normalizedFolder) {
      const prefix = `${normalizedFolder.toLowerCase()}/`
      if (!rawPath.toLowerCase().startsWith(prefix)) continue
      const remainder = rawPath.slice(prefix.length)
      const hit = extractDateKeyFromText(remainder, compiled)
      if (hit) return hit
      if (!compiled.hasSlash) {
        const base = remainder.split("/").pop() ?? remainder
        const baseHit = extractDateKeyFromText(base, compiled)
        if (baseHit) return baseHit
      }
    } else {
      const hit = extractDateKeyFromText(rawPath, compiled)
      if (hit) return hit
      if (!compiled.hasSlash) {
        const base = rawPath.split("/").pop() ?? rawPath
        const baseHit = extractDateKeyFromText(base, compiled)
        if (baseHit) return baseHit
      }
    }
  }

  return null
}

export function buildDailyNoteMap(
  entries: Iterable<{ slug?: string; filePath?: string; title?: string }>,
  folder: string,
  dailyNoteFormat: string,
): Map<string, DailyNoteEntry> {
  const compiled = compileDailyNoteFormat(dailyNoteFormat)
  const map = new Map<string, DailyNoteEntry>()

  for (const entry of entries) {
    if (!entry.slug) continue
    const dateKey = matchDailyNoteDate(entry, folder, compiled)
    if (!dateKey) continue
    if (!map.has(dateKey)) {
      map.set(dateKey, {
        dateKey,
        slug: entry.slug,
        title: entry.title,
      })
    }
  }

  return map
}

export function resolveWeekStart(weekStart: WeekStartOption, locale: string): number {
  if (typeof weekStart === "number" && weekStart >= 0 && weekStart <= 6) {
    return weekStart
  }
  if (typeof weekStart === "string") {
    const lower = weekStart.trim().toLowerCase()
    if (lower in WEEKDAY_NAME_MAP) {
      return WEEKDAY_NAME_MAP[lower]
    }
    if (lower === "locale") {
      try {
        const loc = new Intl.Locale(locale) as Intl.Locale & {
          getWeekInfo?: () => { firstDay: number }
          weekInfo?: { firstDay: number }
        }
        const info = loc.getWeekInfo?.() ?? loc.weekInfo
        if (info?.firstDay) {
          // Intl uses 1=Monday..7=Sunday; JS Date uses 0=Sunday..6=Saturday
          return info.firstDay % 7
        }
      } catch {
        // Fallback below
      }
      return locale.toLowerCase() === "en-us" ? 0 : 1
    }
  }
  return 1
}

export function getISOWeekNumber(year: number, monthIndex: number, day: number): number {
  const date = new Date(Date.UTC(year, monthIndex, day))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  weekStart: number,
): CalendarWeek[] {
  const firstOfMonth = new Date(year, monthIndex, 1)
  const startOffset = (firstOfMonth.getDay() - weekStart + 7) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7
  const weeks: CalendarWeek[] = []

  for (let i = 0; i < totalCells; i += 7) {
    const days: CalendarCell[] = []
    for (let j = 0; j < 7; j++) {
      const cellDate = new Date(year, monthIndex, 1 - startOffset + i + j)
      const y = cellDate.getFullYear()
      const m = cellDate.getMonth()
      const d = cellDate.getDate()
      const dow = cellDate.getDay()
      days.push({
        dateKey: toDateKey(y, m, d),
        year: y,
        month: m,
        day: d,
        isOutside: m !== monthIndex || y !== year,
        isWeekend: dow === 0 || dow === 6,
      })
    }
    // Thursday of the displayed week (or first in-month day) gives a consistent ISO week label
    const refDay = days[3] ?? days[0]
    weeks.push({
      weekNumber: getISOWeekNumber(refDay.year, refDay.month, refDay.day),
      days,
    })
  }

  return weeks
}

export function getWeekdayLabels(weekStart: number, locale: string): string[] {
  let formatter: Intl.DateTimeFormat
  try {
    formatter = new Intl.DateTimeFormat(locale, { weekday: "short" })
  } catch {
    formatter = new Intl.DateTimeFormat("en-US", { weekday: "short" })
  }
  const labels: string[] = []
  // 2023-01-01 was a Sunday
  for (let i = 0; i < 7; i++) {
    const d = new Date(2023, 0, 1 + ((weekStart + i) % 7))
    labels.push(formatter.format(d).slice(0, 2))
  }
  return labels
}

export function formatMonthTitle(year: number, monthIndex: number, locale: string): string {
  const date = new Date(year, monthIndex, 1)
  try {
    return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date)
  } catch {
    return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(date)
  }
}

export function simplifySlugClient(slug: string): string {
  const trimmed = slug.replace(/^\/+|\/+$/g, "")
  if (trimmed === "index" || trimmed === "") return ""
  return trimmed.replace(/\/index$/, "/")
}

export function resolveRelativeClient(currentSlug: string, targetSlug: string): string {
  const cleanCurrent = currentSlug.replace(/^\/+|\/+$/g, "") || "index"
  const parts = cleanCurrent.split("/").filter(Boolean)
  const prefix = parts.length <= 1 ? "." : parts.slice(0, -1).map(() => "..").join("/")
  const target = simplifySlugClient(targetSlug)
  if (!target) return prefix === "." ? "./" : `${prefix}/`
  return `${prefix}/${target}`
}
