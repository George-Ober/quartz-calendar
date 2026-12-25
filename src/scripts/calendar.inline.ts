import {
  buildDailyNoteMap,
  buildMonthGrid,
  compileDailyNoteFormat,
  dateToKey,
  formatMonthTitle,
  getWeekdayLabels,
  matchDailyNoteDate,
  parseDateKey,
  resolveRelativeClient,
  resolveWeekStart,
} from "../dates"
import type { DailyNoteEntry, WeekStartOption } from "../types"

interface ContentIndexItem {
  slug?: string
  filePath?: string
  title?: string
}

interface WidgetState {
  year: number
  month: number
  notes: Map<string, DailyNoteEntry>
}

const widgetStates = new WeakMap<HTMLElement, WidgetState>()
const initialized = new WeakSet<HTMLElement>()

let cachedIndex: Record<string, ContentIndexItem> | null = null
let cachedIndexPromise: Promise<Record<string, ContentIndexItem>> | null = null

declare const fetchData: Promise<Record<string, ContentIndexItem>> | undefined

function loadContentIndex(): Promise<Record<string, ContentIndexItem>> {
  if (cachedIndex) return Promise.resolve(cachedIndex)
  if (!cachedIndexPromise) {
    // Quartz defines `const fetchData = fetch(...)` at script scope, which is a
    // global lexical binding rather than a property on `window`.
    const fetchGlobal =
      typeof fetchData !== "undefined"
        ? fetchData
        : (window as Window & { fetchData?: Promise<Record<string, ContentIndexItem>> }).fetchData
    if (fetchGlobal && typeof fetchGlobal.then === "function") {
      cachedIndexPromise = fetchGlobal
        .then((data) => {
          cachedIndex = data && typeof data === "object" ? data : {}
          return cachedIndex
        })
        .catch(() => ({}))
    } else {
      cachedIndexPromise = Promise.resolve({})
    }
  }
  return cachedIndexPromise
}

function parseWeekStartAttr(raw: string | undefined): WeekStartOption {
  if (!raw) return "monday"
  if (/^[0-6]$/.test(raw)) return Number(raw) as WeekStartOption
  return raw as WeekStartOption
}

function getCurrentSlug(): string {
  return document.body.dataset.slug ?? "index"
}

function renderCalendar(el: HTMLElement, state: WidgetState): void {
  const locale = el.dataset.locale || "en-US"
  const weekStart = resolveWeekStart(parseWeekStartAttr(el.dataset.weekStart), locale)
  const showWeekNumbers = el.dataset.showWeekNumbers === "true"
  const allowPrefetch = el.dataset.prefetch === "true"
  const allowPopovers = el.dataset.popovers === "true"
  const folder = el.dataset.folder ?? ""
  const dailyNoteFormat = el.dataset.format || "YYYY-MM-DD"
  const currentSlug = getCurrentSlug()
  const todayKey = dateToKey(new Date())

  const compiled = compileDailyNoteFormat(dailyNoteFormat)
  const activeDateKey = matchDailyNoteDate({ slug: currentSlug }, folder, compiled)
  const activeEntry = state.notes.get(activeDateKey ?? "")?.slug === currentSlug
    ? activeDateKey
    : null

  const labelEl = el.querySelector<HTMLElement>(".calendar-month-label")
  if (labelEl) {
    labelEl.textContent = formatMonthTitle(state.year, state.month, locale)
  }

  const headRow = el.querySelector<HTMLTableRowElement>("thead tr")
  if (headRow) {
    headRow.replaceChildren()
    if (showWeekNumbers) {
      const th = document.createElement("th")
      th.className = "calendar-week-col"
      th.scope = "col"
      th.textContent = "W"
      th.setAttribute("aria-label", "Week")
      headRow.appendChild(th)
    }
    for (const dayLabel of getWeekdayLabels(weekStart, locale)) {
      const th = document.createElement("th")
      th.scope = "col"
      th.textContent = dayLabel
      headRow.appendChild(th)
    }
  }

  const tbody = el.querySelector<HTMLTableSectionElement>("tbody")
  if (!tbody) return
  tbody.replaceChildren()

  const weeks = buildMonthGrid(state.year, state.month, weekStart)
  for (const week of weeks) {
    const tr = document.createElement("tr")
    if (showWeekNumbers) {
      const wtd = document.createElement("td")
      wtd.className = "calendar-week-num"
      wtd.textContent = String(week.weekNumber)
      tr.appendChild(wtd)
    }

    for (const cell of week.days) {
      const td = document.createElement("td")
      const note = state.notes.get(cell.dateKey)
      const isToday = cell.dateKey === todayKey
      const isActive = Boolean(
        note && (cell.dateKey === activeEntry || note.slug === currentSlug),
      )

      const classes = ["calendar-day"]
      if (cell.isOutside) classes.push("is-outside")
      if (cell.isWeekend) classes.push("is-weekend")
      if (isToday) classes.push("is-today")
      if (isActive) classes.push("is-active")

      if (note) {
        classes.push("internal", "has-note")
        const a = document.createElement("a")
        a.className = classes.join(" ")
        a.href = resolveRelativeClient(currentSlug, note.slug)
        a.dataset.date = cell.dateKey
        a.dataset.slug = note.slug
        if (!allowPrefetch) a.dataset.noPrefetch = ""
        if (!allowPopovers) a.dataset.noPopover = "true"
        a.title = note.title ? `${cell.dateKey}: ${note.title}` : cell.dateKey
        a.setAttribute("aria-label", a.title)
        if (isToday) a.setAttribute("aria-current", "date")

        const num = document.createElement("span")
        num.className = "calendar-day-num"
        num.textContent = String(cell.day)
        a.appendChild(num)

        const dot = document.createElement("span")
        dot.className = "calendar-dot"
        dot.setAttribute("aria-hidden", "true")
        a.appendChild(dot)

        td.appendChild(a)
      } else {
        classes.push("is-empty")
        const span = document.createElement("span")
        span.className = classes.join(" ")
        span.dataset.date = cell.dateKey
        span.title = `${cell.dateKey} (no note)`
        span.setAttribute("aria-disabled", "true")
        if (isToday) span.setAttribute("aria-current", "date")

        const num = document.createElement("span")
        num.className = "calendar-day-num"
        num.textContent = String(cell.day)
        span.appendChild(num)

        td.appendChild(span)
      }

      tr.appendChild(td)
    }

    tbody.appendChild(tr)
  }

  // Only trigger Quartz prefetching/popovers scan when explicitly enabled on the calendar.
  if (allowPrefetch || allowPopovers) {
    document.dispatchEvent(new CustomEvent("render", { detail: {} }))
  }
}

function shiftMonth(state: WidgetState, delta: number): void {
  const next = new Date(state.year, state.month + delta, 1)
  state.year = next.getFullYear()
  state.month = next.getMonth()
}

function setupCalendarWidget(el: HTMLElement): void {
  const folder = el.dataset.folder ?? ""
  const dailyNoteFormat = el.dataset.format || "YYYY-MM-DD"
  const currentSlug = getCurrentSlug()
  const compiled = compileDailyNoteFormat(dailyNoteFormat)
  const currentNoteDateKey = matchDailyNoteDate({ slug: currentSlug }, folder, compiled)
  const parsedNoteDate = currentNoteDateKey ? parseDateKey(currentNoteDateKey) : null

  const now = new Date()
  let state = widgetStates.get(el)
  if (!state) {
    const initialYear = Number.parseInt(el.dataset.initialYear ?? "", 10)
    const initialMonth = Number.parseInt(el.dataset.initialMonth ?? "", 10)
    state = {
      year: parsedNoteDate
        ? parsedNoteDate.year
        : Number.isFinite(initialYear)
          ? initialYear
          : now.getFullYear(),
      month: parsedNoteDate
        ? parsedNoteDate.month
        : Number.isFinite(initialMonth)
          ? initialMonth
          : now.getMonth(),
      notes: new Map(),
    }
    widgetStates.set(el, state)
  } else if (parsedNoteDate) {
    state.year = parsedNoteDate.year
    state.month = parsedNoteDate.month
  }

  if (!initialized.has(el)) {
    initialized.add(el)

    const prevBtn = el.querySelector<HTMLButtonElement>(".calendar-prev-btn")
    const nextBtn = el.querySelector<HTMLButtonElement>(".calendar-next-btn")
    const todayBtn = el.querySelector<HTMLButtonElement>(".calendar-today-btn")

    const onPrev = () => {
      shiftMonth(state!, -1)
      renderCalendar(el, state!)
    }
    const onNext = () => {
      shiftMonth(state!, 1)
      renderCalendar(el, state!)
    }
    const onToday = () => {
      const today = new Date()
      state!.year = today.getFullYear()
      state!.month = today.getMonth()
      renderCalendar(el, state!)
    }

    prevBtn?.addEventListener("click", onPrev)
    nextBtn?.addEventListener("click", onNext)
    todayBtn?.addEventListener("click", onToday)

    window.addCleanup(() => {
      prevBtn?.removeEventListener("click", onPrev)
      nextBtn?.removeEventListener("click", onNext)
      todayBtn?.removeEventListener("click", onToday)
      initialized.delete(el)
    })
  }

  loadContentIndex().then((index) => {
    if (!el.isConnected) return
    const items: ContentIndexItem[] = []
    for (const [slug, item] of Object.entries(index)) {
      items.push({
        slug: item.slug ?? slug,
        filePath: item.filePath,
        title: item.title,
      })
    }
    state!.notes = buildDailyNoteMap(items, folder, dailyNoteFormat)
    renderCalendar(el, state!)
  })
}

document.addEventListener("nav", () => {
  const widgets = document.querySelectorAll<HTMLElement>(".calendar[data-calendar]")
  for (const el of widgets) {
    setupCalendarWidget(el)
  }
})
