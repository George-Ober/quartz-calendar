import type {
  FullSlug,
  QuartzComponent,
  QuartzComponentConstructor,
  QuartzComponentProps,
} from "@quartz-community/types"
import { resolveRelative } from "@quartz-community/utils/path"
import {
  buildDailyNoteMap,
  buildMonthGrid,
  compileDailyNoteFormat,
  dateToKey,
  formatMonthTitle,
  getWeekdayLabels,
  matchDailyNoteDate,
  parseDateKey,
  resolveWeekStart,
} from "../dates"
// @ts-expect-error esbuild inlineScriptPlugin loads .inline.ts as a string
import script from "../scripts/calendar.inline.ts"
import styles from "../styles/calendar.scss"
import { defaultCalendarOptions, type CalendarOptions } from "../types"

function classNames(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(" ")
}

export const Calendar: QuartzComponentConstructor<Partial<CalendarOptions>> = (userOpts) => {
  const opts: CalendarOptions = { ...defaultCalendarOptions, ...userOpts }

  const CalendarComponent: QuartzComponent = ({
    cfg,
    fileData,
    allFiles,
    displayClass,
  }: QuartzComponentProps) => {
    const locale = cfg.locale ?? "en-US"
    const weekStart = resolveWeekStart(opts.weekStart, locale)
    const currentSlug = (fileData.slug ?? "index") as FullSlug

    const noteEntries = allFiles.map((f) => ({
      slug: f.slug,
      filePath: (f.filePath ?? f.relativePath) as string | undefined,
      title: f.frontmatter?.title as string | undefined,
    }))
    const dailyNotes = buildDailyNoteMap(noteEntries, opts.folder, opts.dailyNoteFormat)

    const compiled = compileDailyNoteFormat(opts.dailyNoteFormat)
    const currentNoteDateKey = matchDailyNoteDate(
      {
        slug: fileData.slug,
        filePath: (fileData.filePath ?? fileData.relativePath) as string | undefined,
      },
      opts.folder,
      compiled,
    )
    const parsedCurrent = currentNoteDateKey ? parseDateKey(currentNoteDateKey) : null
    const now = new Date()
    const todayKey = dateToKey(now)
    const viewYear = parsedCurrent ? parsedCurrent.year : now.getFullYear()
    const viewMonth = parsedCurrent ? parsedCurrent.month : now.getMonth()

    const weeks = buildMonthGrid(viewYear, viewMonth, weekStart)
    const weekdayLabels = getWeekdayLabels(weekStart, locale)
    const monthTitle = formatMonthTitle(viewYear, viewMonth, locale)

    return (
      <div
        class={classNames("calendar", displayClass)}
        data-calendar=""
        data-folder={opts.folder}
        data-format={opts.dailyNoteFormat}
        data-week-start={String(opts.weekStart)}
        data-show-week-numbers={String(opts.showWeekNumbers)}
        data-locale={locale}
        data-initial-year={String(viewYear)}
        data-initial-month={String(viewMonth)}
        data-prefetch={String(opts.prefetch)}
        data-popovers={String(opts.popovers)}
      >
        {opts.title ? <h3>{opts.title}</h3> : null}
        <div class="calendar-card">
          <div class="calendar-header">
            <span class="calendar-month-label" aria-live="polite">
              {monthTitle}
            </span>
            <div class="calendar-nav">
              <button
                type="button"
                class="calendar-nav-btn calendar-prev-btn"
                aria-label="Previous month"
                title="Previous month"
              >
                ‹
              </button>
              <button
                type="button"
                class="calendar-nav-btn calendar-today-btn"
                aria-label="Go to today"
                title="Go to today"
              >
                Today
              </button>
              <button
                type="button"
                class="calendar-nav-btn calendar-next-btn"
                aria-label="Next month"
                title="Next month"
              >
                ›
              </button>
            </div>
          </div>

          <table class="calendar-table" role="grid" aria-label={monthTitle}>
            <thead>
              <tr>
                {opts.showWeekNumbers ? (
                  <th scope="col" class="calendar-week-col" aria-label="Week">
                    W
                  </th>
                ) : null}
                {weekdayLabels.map((label) => (
                  <th scope="col">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week) => (
                <tr>
                  {opts.showWeekNumbers ? (
                    <td class="calendar-week-num">{week.weekNumber}</td>
                  ) : null}
                  {week.days.map((cell) => {
                    const note = dailyNotes.get(cell.dateKey)
                    const isToday = cell.dateKey === todayKey
                    const isActive = Boolean(note && note.slug === currentSlug)
                    const classes = classNames(
                      "calendar-day",
                      cell.isOutside && "is-outside",
                      cell.isWeekend && "is-weekend",
                      isToday && "is-today",
                      isActive && "is-active",
                      note ? "internal has-note" : "is-empty",
                    )

                    return (
                      <td>
                        {note ? (
                          <a
                            class={classes}
                            href={resolveRelative(currentSlug, note.slug as FullSlug)}
                            data-date={cell.dateKey}
                            data-slug={note.slug}
                            data-no-prefetch={opts.prefetch ? undefined : ""}
                            data-no-popover={opts.popovers ? undefined : "true"}
                            title={note.title ? `${cell.dateKey}: ${note.title}` : cell.dateKey}
                            aria-label={note.title ? `${cell.dateKey}: ${note.title}` : cell.dateKey}
                            aria-current={isToday ? "date" : undefined}
                          >
                            <span class="calendar-day-num">{cell.day}</span>
                            <span class="calendar-dot" aria-hidden="true" />
                          </a>
                        ) : (
                          <span
                            class={classes}
                            data-date={cell.dateKey}
                            title={`${cell.dateKey} (no note)`}
                            aria-disabled="true"
                            aria-current={isToday ? "date" : undefined}
                          >
                            <span class="calendar-day-num">{cell.day}</span>
                          </span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  CalendarComponent.css = styles
  CalendarComponent.afterDOMLoaded = script

  return CalendarComponent
}

export default Calendar
