import esbuild from "esbuild"
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import * as sass from "sass"

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(rootDir, "dist")

const SINGLETON_EXTERNALS = [
  "preact",
  "preact/hooks",
  "preact/jsx-runtime",
  "preact/compat",
  "@jackyzha0/quartz",
  "@jackyzha0/quartz/*",
  "vfile",
  "vfile/*",
  "unified",
]

const inlineScriptPlugin = {
  name: "inline-script-loader",
  setup(build) {
    build.onLoad({ filter: /\.inline\.ts$/ }, async (args) => {
      const result = await esbuild.build({
        entryPoints: [args.path],
        write: false,
        bundle: true,
        minify: true,
        platform: "browser",
        format: "esm",
        target: "es2020",
      })
      return {
        contents: result.outputFiles[0].text,
        loader: "text",
      }
    })
  },
}

const scssTextPlugin = {
  name: "scss-text-loader",
  setup(build) {
    build.onLoad({ filter: /\.scss$/ }, async (args) => {
      const compiled = sass.compile(args.path, { style: "expanded" })
      return {
        contents: compiled.css,
        loader: "text",
      }
    })
  },
}

await fs.rm(distDir, { recursive: true, force: true })
await fs.mkdir(distDir, { recursive: true })

await esbuild.build({
  entryPoints: {
    index: path.join(rootDir, "src/index.ts"),
    "components/index": path.join(rootDir, "src/components/index.ts"),
  },
  outdir: distDir,
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node22",
  jsx: "automatic",
  jsxImportSource: "preact",
  external: SINGLETON_EXTERNALS,
  sourcemap: true,
  plugins: [inlineScriptPlugin, scssTextPlugin],
})

// Generate minimal, accurate declaration files for both package exports.
const indexDts = `export { Calendar } from "./components/index.js"
export type { CalendarOptions, WeekStartOption } from "./types.js"
export declare function init(options?: Partial<import("./types.js").CalendarOptions>): void
`

const componentsDts = `import type { QuartzComponentConstructor } from "@quartz-community/types"
import type { CalendarOptions } from "../types.js"
export declare const Calendar: QuartzComponentConstructor<Partial<CalendarOptions>>
export type { CalendarOptions, WeekStartOption } from "../types.js"
`

const typesDts = `export type WeekStartOption =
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
`

await fs.mkdir(path.join(distDir, "components"), { recursive: true })
await fs.writeFile(path.join(distDir, "index.d.ts"), indexDts)
await fs.writeFile(path.join(distDir, "components/index.d.ts"), componentsDts)
await fs.writeFile(path.join(distDir, "types.d.ts"), typesDts)

console.log("Built plugins/calendar -> dist/")
