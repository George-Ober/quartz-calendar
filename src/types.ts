export type WeekStartOption =
  | "locale"
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | 0
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6

export interface CalendarOptions {
  /** Optional subfolder under content/ where daily notes live. Empty string matches anywhere. */
  folder: string
  /** Obsidian/Moment-style date pattern for daily notes (default: "YYYY-MM-DD"). */
  dailyNoteFormat: string
  /** First day of the week (default: "monday"). */
  weekStart: WeekStartOption
  /** Show ISO week number column on the left (default: false). */
  showWeekNumbers: boolean
  /** Optional heading shown above the calendar widget (empty string hides it). */
  title: string
  /** Allow Quartz to prefetch daily notes linked from the calendar (default: false). */
  prefetch: boolean
  /** Allow Quartz hover popover previews on calendar day links (default: false). */
  popovers: boolean
}

export const defaultCalendarOptions: CalendarOptions = {
  folder: "",
  dailyNoteFormat: "YYYY-MM-DD",
  weekStart: "monday",
  showWeekNumbers: false,
  title: "Calendar",
  prefetch: false,
  popovers: false,
}

export interface DailyNoteEntry {
  dateKey: string
  slug: string
  title?: string
}

export interface CalendarCell {
  dateKey: string
  year: number
  month: number // 0-indexed (0 = January)
  day: number
  isOutside: boolean
  isWeekend: boolean
}

export interface CalendarWeek {
  weekNumber: number
  days: CalendarCell[]
}
