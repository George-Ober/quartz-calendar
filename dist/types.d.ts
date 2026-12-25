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
  folder: string
  dailyNoteFormat: string
  weekStart: WeekStartOption
  showWeekNumbers: boolean
  title: string
  prefetch: boolean
  popovers: boolean
}
