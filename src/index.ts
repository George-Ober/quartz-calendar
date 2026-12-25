import type { CalendarOptions } from "./types"

export { Calendar } from "./components"
export type { CalendarOptions, WeekStartOption } from "./types"

let currentOptions: Partial<CalendarOptions> = {}

export function init(options?: Partial<CalendarOptions>): void {
  currentOptions = options ? { ...options } : {}
}

export function getCalendarOptions(): Partial<CalendarOptions> {
  return currentOptions
}
