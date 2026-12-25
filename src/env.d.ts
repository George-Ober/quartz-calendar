/// <reference path="../../../node_modules/@quartz-community/types/globals.d.ts" />

declare module "*.inline.ts" {
  const script: string
  export default script
}

declare module "*.scss" {
  const styles: string
  export default styles
}
