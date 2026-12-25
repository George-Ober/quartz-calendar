// node_modules/@quartz-community/utils/dist/path.js
var own = Object.hasOwnProperty;
function simplifySlug(fp) {
  const res = stripSlashes(trimSuffix(fp, "index"), true);
  return res.length === 0 ? "/" : res;
}
function joinSegments(...args) {
  if (args.length === 0) {
    return "";
  }
  let joined = args.filter((segment) => segment !== "" && segment !== "/").map((segment) => stripSlashes(segment)).join("/");
  const first = args[0];
  const last = args[args.length - 1];
  if (first?.startsWith("/")) {
    joined = "/" + joined;
  }
  if (last?.endsWith("/")) {
    joined = joined + "/";
  }
  return joined;
}
function endsWith(s, suffix) {
  return s === suffix || s.endsWith("/" + suffix);
}
function trimSuffix(s, suffix) {
  if (endsWith(s, suffix)) {
    s = s.slice(0, -suffix.length);
  }
  return s;
}
function stripSlashes(s, onlyStripPrefix) {
  if (s.startsWith("/")) {
    s = s.substring(1);
  }
  if (!onlyStripPrefix && s.endsWith("/")) {
    s = s.slice(0, -1);
  }
  return s;
}
function pathToRoot(slug2) {
  let rootPath = slug2.split("/").filter((x) => x !== "").slice(0, -1).map((_) => "..").join("/");
  if (rootPath.length === 0) {
    rootPath = ".";
  }
  return rootPath;
}
function resolveRelative(current, target) {
  const res = joinSegments(pathToRoot(current), simplifySlug(target));
  return res;
}
var LATIN_FOLDS = {
  \u0142: "l",
  \u0141: "L",
  \u00F8: "o",
  \u00D8: "O",
  \u0111: "d",
  \u0110: "D",
  \u00F0: "d",
  \u00D0: "D",
  \u0127: "h",
  \u0126: "H",
  \u0167: "t",
  \u0166: "T",
  \u0140: "l",
  \u013F: "L",
  \u0131: "i",
  \u019A: "l",
  \u0180: "b",
  \u0268: "i",
  \u0289: "u",
  \u00DF: "ss",
  "\u1E9E": "SS",
  \u00E6: "ae",
  \u00C6: "AE",
  \u0153: "oe",
  \u0152: "OE",
  \u00FE: "th",
  \u00DE: "Th"
};
var LATIN_FOLD_RE = new RegExp(`[${Object.keys(LATIN_FOLDS).join("")}]`, "gu");
var LATIN_WITH_MARKS_RE = new RegExp("(\\p{Script=Latin})\\p{M}+", "gu");

// plugins/calendar/src/dates.ts
var WEEKDAY_NAME_MAP = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6
};
var TOKEN_REGEX = /\[([^\]]*)\]|YYYY|YY|MM|M|DD|D/g;
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`;
}
function toDateKey(year, monthIndex, day) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}
function dateToKey(date) {
  return toDateKey(date.getFullYear(), date.getMonth(), date.getDate());
}
function parseDateKey(dateKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (!isValidCalendarDate(year, month, day)) return null;
  return { year, month, day };
}
function isValidCalendarDate(year, monthIndex, day) {
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return false;
  const candidate = new Date(year, monthIndex, day);
  return candidate.getFullYear() === year && candidate.getMonth() === monthIndex && candidate.getDate() === day;
}
function normalizeFolder(folder) {
  return folder.replace(/\\/g, "/").trim().replace(/^(\.\/)+/, "").replace(/^\/+|\/+$/g, "");
}
function compileDailyNoteFormat(format) {
  const cleanFormat = (format || "YYYY-MM-DD").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  const groups = [];
  let pattern = "";
  let lastIndex = 0;
  TOKEN_REGEX.lastIndex = 0;
  let match;
  while ((match = TOKEN_REGEX.exec(cleanFormat)) !== null) {
    if (match.index > lastIndex) {
      pattern += escapeRegex(cleanFormat.slice(lastIndex, match.index));
    }
    const token = match[0];
    const literal = match[1];
    if (literal !== void 0) {
      pattern += escapeRegex(literal);
    } else {
      groups.push(token);
      switch (token) {
        case "YYYY":
          pattern += "(\\d{4})";
          break;
        case "YY":
          pattern += "(\\d{2})";
          break;
        case "MM":
          pattern += "(\\d{2})";
          break;
        case "M":
          pattern += "(\\d{1,2})";
          break;
        case "DD":
          pattern += "(\\d{2})";
          break;
        case "D":
          pattern += "(\\d{1,2})";
          break;
      }
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < cleanFormat.length) {
    pattern += escapeRegex(cleanFormat.slice(lastIndex));
  }
  return {
    regex: new RegExp(`^${pattern}$`),
    groups,
    hasSlash: cleanFormat.includes("/")
  };
}
function extractDateKeyFromText(candidate, compiled) {
  const match = compiled.regex.exec(candidate);
  if (!match) return null;
  let year = null;
  let month = null;
  let day = null;
  for (let i = 0; i < compiled.groups.length; i++) {
    const num = Number(match[i + 1]);
    const kind = compiled.groups[i];
    if (kind === "YYYY") year = num;
    else if (kind === "YY") year = 2e3 + num;
    else if (kind === "MM" || kind === "M") month = num - 1;
    else if (kind === "DD" || kind === "D") day = num;
  }
  if (year === null || month === null || day === null) return null;
  if (!isValidCalendarDate(year, month, day)) return null;
  return toDateKey(year, month, day);
}
function stripMarkdownExt(fp) {
  return fp.replace(/\\/g, "/").replace(/^\/+/, "").replace(/\.md$/i, "");
}
function matchDailyNoteDate(entry, folder, compiled) {
  const normalizedFolder = normalizeFolder(folder);
  const rawPaths = [];
  if (entry.filePath) rawPaths.push(stripMarkdownExt(entry.filePath));
  if (entry.slug) rawPaths.push(entry.slug.replace(/^\/+/, ""));
  for (const rawPath of rawPaths) {
    if (!rawPath) continue;
    if (normalizedFolder) {
      const prefix = `${normalizedFolder.toLowerCase()}/`;
      if (!rawPath.toLowerCase().startsWith(prefix)) continue;
      const remainder = rawPath.slice(prefix.length);
      const hit = extractDateKeyFromText(remainder, compiled);
      if (hit) return hit;
      if (!compiled.hasSlash) {
        const base = remainder.split("/").pop() ?? remainder;
        const baseHit = extractDateKeyFromText(base, compiled);
        if (baseHit) return baseHit;
      }
    } else {
      const hit = extractDateKeyFromText(rawPath, compiled);
      if (hit) return hit;
      if (!compiled.hasSlash) {
        const base = rawPath.split("/").pop() ?? rawPath;
        const baseHit = extractDateKeyFromText(base, compiled);
        if (baseHit) return baseHit;
      }
    }
  }
  return null;
}
function buildDailyNoteMap(entries, folder, dailyNoteFormat) {
  const compiled = compileDailyNoteFormat(dailyNoteFormat);
  const map = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    if (!entry.slug) continue;
    const dateKey = matchDailyNoteDate(entry, folder, compiled);
    if (!dateKey) continue;
    if (!map.has(dateKey)) {
      map.set(dateKey, {
        dateKey,
        slug: entry.slug,
        title: entry.title
      });
    }
  }
  return map;
}
function resolveWeekStart(weekStart, locale) {
  if (typeof weekStart === "number" && weekStart >= 0 && weekStart <= 6) {
    return weekStart;
  }
  if (typeof weekStart === "string") {
    const lower = weekStart.trim().toLowerCase();
    if (lower in WEEKDAY_NAME_MAP) {
      return WEEKDAY_NAME_MAP[lower];
    }
    if (lower === "locale") {
      try {
        const loc = new Intl.Locale(locale);
        const info = loc.getWeekInfo?.() ?? loc.weekInfo;
        if (info?.firstDay) {
          return info.firstDay % 7;
        }
      } catch {
      }
      return locale.toLowerCase() === "en-us" ? 0 : 1;
    }
  }
  return 1;
}
function getISOWeekNumber(year, monthIndex, day) {
  const date = new Date(Date.UTC(year, monthIndex, day));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 864e5 + 1) / 7);
}
function buildMonthGrid(year, monthIndex, weekStart) {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = (firstOfMonth.getDay() - weekStart + 7) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const weeks = [];
  for (let i = 0; i < totalCells; i += 7) {
    const days = [];
    for (let j = 0; j < 7; j++) {
      const cellDate = new Date(year, monthIndex, 1 - startOffset + i + j);
      const y = cellDate.getFullYear();
      const m = cellDate.getMonth();
      const d = cellDate.getDate();
      const dow = cellDate.getDay();
      days.push({
        dateKey: toDateKey(y, m, d),
        year: y,
        month: m,
        day: d,
        isOutside: m !== monthIndex || y !== year,
        isWeekend: dow === 0 || dow === 6
      });
    }
    const refDay = days[3] ?? days[0];
    weeks.push({
      weekNumber: getISOWeekNumber(refDay.year, refDay.month, refDay.day),
      days
    });
  }
  return weeks;
}
function getWeekdayLabels(weekStart, locale) {
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat(locale, { weekday: "short" });
  } catch {
    formatter = new Intl.DateTimeFormat("en-US", { weekday: "short" });
  }
  const labels = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(2023, 0, 1 + (weekStart + i) % 7);
    labels.push(formatter.format(d).slice(0, 2));
  }
  return labels;
}
function formatMonthTitle(year, monthIndex, locale) {
  const date = new Date(year, monthIndex, 1);
  try {
    return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(date);
  }
}

// plugins/calendar/src/scripts/calendar.inline.ts
var calendar_inline_default = 'var $={sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6},P=/\\[([^\\]]*)\\]|YYYY|YY|MM|M|DD|D/g;function L(e){return e.replace(/[.*+?^${}()|[\\]\\\\]/g,"\\\\$&")}function R(e){return e<10?`0${e}`:`${e}`}function F(e,t,r){return`${e}-${R(t+1)}-${R(r)}`}function O(e){return F(e.getFullYear(),e.getMonth(),e.getDate())}function A(e){let t=/^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(e);if(!t)return null;let r=Number(t[1]),n=Number(t[2])-1,a=Number(t[3]);return H(r,n,a)?{year:r,month:n,day:a}:null}function H(e,t,r){if(t<0||t>11||r<1||r>31)return!1;let n=new Date(e,t,r);return n.getFullYear()===e&&n.getMonth()===t&&n.getDate()===r}function Z(e){return e.replace(/\\\\/g,"/").trim().replace(/^(\\.\\/)+/,"").replace(/^\\/+|\\/+$/g,"")}function E(e){let t=(e||"YYYY-MM-DD").trim().replace(/\\\\/g,"/").replace(/^\\/+|\\/+$/g,""),r=[],n="",a=0;P.lastIndex=0;let o;for(;(o=P.exec(t))!==null;){o.index>a&&(n+=L(t.slice(a,o.index)));let i=o[0],l=o[1];if(l!==void 0)n+=L(l);else switch(r.push(i),i){case"YYYY":n+="(\\\\d{4})";break;case"YY":n+="(\\\\d{2})";break;case"MM":n+="(\\\\d{2})";break;case"M":n+="(\\\\d{1,2})";break;case"DD":n+="(\\\\d{2})";break;case"D":n+="(\\\\d{1,2})";break}a=o.index+i.length}return a<t.length&&(n+=L(t.slice(a))),{regex:new RegExp(`^${n}$`),groups:r,hasSlash:t.includes("/")}}function k(e,t){let r=t.regex.exec(e);if(!r)return null;let n=null,a=null,o=null;for(let i=0;i<t.groups.length;i++){let l=Number(r[i+1]),s=t.groups[i];s==="YYYY"?n=l:s==="YY"?n=2e3+l:s==="MM"||s==="M"?a=l-1:(s==="DD"||s==="D")&&(o=l)}return n===null||a===null||o===null||!H(n,a,o)?null:F(n,a,o)}function ee(e){return e.replace(/\\\\/g,"/").replace(/^\\/+/,"").replace(/\\.md$/i,"")}function Y(e,t,r){let n=Z(t),a=[];e.filePath&&a.push(ee(e.filePath)),e.slug&&a.push(e.slug.replace(/^\\/+/,""));for(let o of a)if(o)if(n){let i=`${n.toLowerCase()}/`;if(!o.toLowerCase().startsWith(i))continue;let l=o.slice(i.length),s=k(l,r);if(s)return s;if(!r.hasSlash){let u=l.split("/").pop()??l,d=k(u,r);if(d)return d}}else{let i=k(o,r);if(i)return i;if(!r.hasSlash){let l=o.split("/").pop()??o,s=k(l,r);if(s)return s}}return null}function U(e,t,r){let n=E(r),a=new Map;for(let o of e){if(!o.slug)continue;let i=Y(o,t,n);i&&(a.has(i)||a.set(i,{dateKey:i,slug:o.slug,title:o.title}))}return a}function B(e,t){if(typeof e=="number"&&e>=0&&e<=6)return e;if(typeof e=="string"){let r=e.trim().toLowerCase();if(r in $)return $[r];if(r==="locale"){try{let n=new Intl.Locale(t),a=n.getWeekInfo?.()??n.weekInfo;if(a?.firstDay)return a.firstDay%7}catch{}return t.toLowerCase()==="en-us"?0:1}}return 1}function te(e,t,r){let n=new Date(Date.UTC(e,t,r)),a=n.getUTCDay()||7;n.setUTCDate(n.getUTCDate()+4-a);let o=new Date(Date.UTC(n.getUTCFullYear(),0,1));return Math.ceil(((n.getTime()-o.getTime())/864e5+1)/7)}function q(e,t,r){let a=(new Date(e,t,1).getDay()-r+7)%7,o=new Date(e,t+1,0).getDate(),i=Math.ceil((a+o)/7)*7,l=[];for(let s=0;s<i;s+=7){let u=[];for(let g=0;g<7;g++){let f=new Date(e,t,1-a+s+g),b=f.getFullYear(),y=f.getMonth(),p=f.getDate(),w=f.getDay();u.push({dateKey:F(b,y,p),year:b,month:y,day:p,isOutside:y!==t||b!==e,isWeekend:w===0||w===6})}let d=u[3]??u[0];l.push({weekNumber:te(d.year,d.month,d.day),days:u})}return l}function j(e,t){let r;try{r=new Intl.DateTimeFormat(t,{weekday:"short"})}catch{r=new Intl.DateTimeFormat("en-US",{weekday:"short"})}let n=[];for(let a=0;a<7;a++){let o=new Date(2023,0,1+(e+a)%7);n.push(r.format(o).slice(0,2))}return n}function G(e,t,r){let n=new Date(e,t,1);try{return new Intl.DateTimeFormat(r,{month:"long",year:"numeric"}).format(n)}catch{return new Intl.DateTimeFormat("en-US",{month:"long",year:"numeric"}).format(n)}}function ne(e){let t=e.replace(/^\\/+|\\/+$/g,"");return t==="index"||t===""?"":t.replace(/\\/index$/,"/")}function z(e,t){let n=(e.replace(/^\\/+|\\/+$/g,"")||"index").split("/").filter(Boolean),a=n.length<=1?".":n.slice(0,-1).map(()=>"..").join("/"),o=ne(t);return o?`${a}/${o}`:a==="."?"./":`${a}/`}var _=new WeakMap,K=new WeakSet,N=null,T=null;function re(){if(N)return Promise.resolve(N);if(!T){let e=typeof fetchData<"u"?fetchData:window.fetchData;e&&typeof e.then=="function"?T=e.then(t=>(N=t&&typeof t=="object"?t:{},N)).catch(()=>({})):T=Promise.resolve({})}return T}function ae(e){return e?/^[0-6]$/.test(e)?Number(e):e:"monday"}function X(){return document.body.dataset.slug??"index"}function S(e,t){let r=e.dataset.locale||"en-US",n=B(ae(e.dataset.weekStart),r),a=e.dataset.showWeekNumbers==="true",o=e.dataset.prefetch==="true",i=e.dataset.popovers==="true",l=e.dataset.folder??"",s=e.dataset.format||"YYYY-MM-DD",u=X(),d=O(new Date),g=E(s),f=Y({slug:u},l,g),b=t.notes.get(f??"")?.slug===u?f:null,y=e.querySelector(".calendar-month-label");y&&(y.textContent=G(t.year,t.month,r));let p=e.querySelector("thead tr");if(p){if(p.replaceChildren(),a){let h=document.createElement("th");h.className="calendar-week-col",h.scope="col",h.textContent="W",h.setAttribute("aria-label","Week"),p.appendChild(h)}for(let h of j(n,r)){let C=document.createElement("th");C.scope="col",C.textContent=h,p.appendChild(C)}}let w=e.querySelector("tbody");if(!w)return;w.replaceChildren();let J=q(t.year,t.month,n);for(let h of J){let C=document.createElement("tr");if(a){let m=document.createElement("td");m.className="calendar-week-num",m.textContent=String(h.weekNumber),C.appendChild(m)}for(let m of h.days){let v=document.createElement("td"),x=t.notes.get(m.dateKey),W=m.dateKey===d,Q=!!(x&&(m.dateKey===b||x.slug===u)),D=["calendar-day"];if(m.isOutside&&D.push("is-outside"),m.isWeekend&&D.push("is-weekend"),W&&D.push("is-today"),Q&&D.push("is-active"),x){D.push("internal","has-note");let c=document.createElement("a");c.className=D.join(" "),c.href=z(u,x.slug),c.dataset.date=m.dateKey,c.dataset.slug=x.slug,o||(c.dataset.noPrefetch=""),i||(c.dataset.noPopover="true"),c.title=x.title?`${m.dateKey}: ${x.title}`:m.dateKey,c.setAttribute("aria-label",c.title),W&&c.setAttribute("aria-current","date");let M=document.createElement("span");M.className="calendar-day-num",M.textContent=String(m.day),c.appendChild(M);let I=document.createElement("span");I.className="calendar-dot",I.setAttribute("aria-hidden","true"),c.appendChild(I),v.appendChild(c)}else{D.push("is-empty");let c=document.createElement("span");c.className=D.join(" "),c.dataset.date=m.dateKey,c.title=`${m.dateKey} (no note)`,c.setAttribute("aria-disabled","true"),W&&c.setAttribute("aria-current","date");let M=document.createElement("span");M.className="calendar-day-num",M.textContent=String(m.day),c.appendChild(M),v.appendChild(c)}C.appendChild(v)}w.appendChild(C)}(o||i)&&document.dispatchEvent(new CustomEvent("render",{detail:{}}))}function V(e,t){let r=new Date(e.year,e.month+t,1);e.year=r.getFullYear(),e.month=r.getMonth()}function oe(e){let t=e.dataset.folder??"",r=e.dataset.format||"YYYY-MM-DD",n=X(),a=E(r),o=Y({slug:n},t,a),i=o?A(o):null,l=new Date,s=_.get(e);if(s)i&&(s.year=i.year,s.month=i.month);else{let u=Number.parseInt(e.dataset.initialYear??"",10),d=Number.parseInt(e.dataset.initialMonth??"",10);s={year:i?i.year:Number.isFinite(u)?u:l.getFullYear(),month:i?i.month:Number.isFinite(d)?d:l.getMonth(),notes:new Map},_.set(e,s)}if(!K.has(e)){K.add(e);let u=e.querySelector(".calendar-prev-btn"),d=e.querySelector(".calendar-next-btn"),g=e.querySelector(".calendar-today-btn"),f=()=>{V(s,-1),S(e,s)},b=()=>{V(s,1),S(e,s)},y=()=>{let p=new Date;s.year=p.getFullYear(),s.month=p.getMonth(),S(e,s)};u?.addEventListener("click",f),d?.addEventListener("click",b),g?.addEventListener("click",y),window.addCleanup(()=>{u?.removeEventListener("click",f),d?.removeEventListener("click",b),g?.removeEventListener("click",y),K.delete(e)})}re().then(u=>{if(!e.isConnected)return;let d=[];for(let[g,f]of Object.entries(u))d.push({slug:f.slug??g,filePath:f.filePath,title:f.title});s.notes=U(d,t,r),S(e,s)})}document.addEventListener("nav",()=>{let e=document.querySelectorAll(".calendar[data-calendar]");for(let t of e)oe(t)});\n';

// plugins/calendar/src/styles/calendar.scss
var calendar_default = ".calendar {\n  display: flex;\n  flex-direction: column;\n  flex: 0 0 auto;\n  width: 100%;\n  min-width: 0;\n  max-width: 100%;\n  box-sizing: border-box;\n}\n.calendar > h3 {\n  font-size: 1rem;\n  margin: 0 0 0.6rem 0;\n  color: var(--dark);\n}\n\n.calendar-card {\n  border: 1px solid var(--lightgray);\n  border-radius: 6px;\n  padding: 0.65rem 0.7rem;\n  background-color: var(--light);\n  box-sizing: border-box;\n  width: 100%;\n}\n\n.calendar-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 0.35rem;\n  margin-bottom: 0.5rem;\n}\n\n.calendar-month-label {\n  font-family: var(--headerFont);\n  font-size: 0.9rem;\n  font-weight: 600;\n  color: var(--dark);\n  text-transform: capitalize;\n  text-align: center;\n  flex: 1 1 auto;\n  min-width: 0;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.calendar-nav {\n  display: flex;\n  align-items: center;\n  gap: 0.2rem;\n  flex: 0 0 auto;\n}\n\n.calendar-nav-btn {\n  appearance: none;\n  border: 1px solid transparent;\n  background: transparent;\n  color: var(--darkgray);\n  font-family: var(--bodyFont);\n  font-size: 0.75rem;\n  line-height: 1;\n  padding: 0.28rem 0.42rem;\n  border-radius: 4px;\n  cursor: pointer;\n  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;\n}\n.calendar-nav-btn:hover {\n  background-color: var(--highlight);\n  color: var(--secondary);\n}\n.calendar-nav-btn:focus-visible {\n  outline: 2px solid var(--secondary);\n  outline-offset: 1px;\n}\n\n.calendar-today-btn {\n  font-size: 0.72rem;\n  font-weight: 600;\n  padding: 0.28rem 0.45rem;\n}\n\n.calendar-table {\n  width: 100%;\n  border-collapse: collapse;\n  table-layout: fixed;\n  margin: 0;\n  border: none;\n}\n.calendar-table thead th {\n  font-size: 0.68rem;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.03em;\n  color: var(--gray);\n  text-align: center;\n  padding: 0.2rem 0 0.35rem 0;\n  border: none;\n}\n.calendar-table tbody td {\n  text-align: center;\n  padding: 1px;\n  border: none;\n  vertical-align: middle;\n}\n.calendar-table th.calendar-week-col,\n.calendar-table td.calendar-week-num {\n  width: 1.6rem;\n  font-size: 0.65rem;\n  color: var(--gray);\n  opacity: 0.75;\n  border-right: 1px solid var(--lightgray);\n  padding-right: 0.25rem;\n  font-variant-numeric: tabular-nums;\n}\n\n.calendar-day {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  width: 100%;\n  height: 1.95rem;\n  border-radius: 4px;\n  font-size: 0.78rem;\n  font-variant-numeric: tabular-nums;\n  line-height: 1;\n  color: var(--gray);\n  text-decoration: none;\n  box-sizing: border-box;\n  position: relative;\n  user-select: none;\n  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;\n}\n.calendar-day.is-outside {\n  opacity: 0.4;\n}\n.calendar-day.is-weekend {\n  color: var(--gray);\n}\n.calendar-day.is-empty {\n  cursor: default;\n}\n.calendar-day.has-note {\n  color: var(--dark);\n  font-weight: 600;\n  cursor: pointer;\n}\n.calendar-day.has-note:hover {\n  background-color: var(--highlight);\n  color: var(--secondary);\n}\n.calendar-day.has-note:focus-visible {\n  outline: 2px solid var(--secondary);\n  outline-offset: -1px;\n}\n.calendar-day.is-today {\n  border: 1px solid var(--secondary);\n  color: var(--secondary);\n  font-weight: 700;\n}\n.calendar-day.is-active {\n  background-color: var(--secondary);\n  color: var(--light);\n  font-weight: 700;\n}\n.calendar-day.is-active:hover {\n  background-color: var(--tertiary);\n  color: var(--light);\n}\n.calendar-day.is-active .calendar-dot {\n  background-color: var(--light);\n}\n\n.calendar-dot {\n  width: 4px;\n  height: 4px;\n  border-radius: 50%;\n  background-color: var(--secondary);\n  margin-top: 2px;\n  display: block;\n}\n\n.calendar-day.is-today:not(.is-active) .calendar-dot {\n  background-color: var(--secondary);\n}\n\n.calendar-day.is-outside .calendar-dot {\n  opacity: 0.65;\n}\n\n.calendar-hint {\n  margin: 0.45rem 0 0 0;\n  font-size: 0.7rem;\n  color: var(--gray);\n  text-align: center;\n  line-height: 1.3;\n}\n\n/* Tablet and mobile (<= 1200px): right sidebar becomes a wrapped horizontal row below content */\n@media all and (width <= 1200px) {\n  .calendar {\n    flex: 1 1 260px;\n    min-width: 240px;\n    max-width: 100%;\n  }\n}\n@media all and (width <= 800px) {\n  .calendar {\n    flex: 1 1 100%;\n    min-width: 0;\n    width: 100%;\n  }\n  .calendar-day {\n    height: 2.15rem;\n    font-size: 0.82rem;\n  }\n}";

// plugins/calendar/src/types.ts
var defaultCalendarOptions = {
  folder: "",
  dailyNoteFormat: "YYYY-MM-DD",
  weekStart: "monday",
  showWeekNumbers: false,
  title: "Calendar",
  prefetch: false,
  popovers: false
};

// plugins/calendar/src/components/Calendar.tsx
import { jsx, jsxs } from "preact/jsx-runtime";
function classNames(...classes) {
  return classes.filter(Boolean).join(" ");
}
var Calendar = (userOpts) => {
  const opts = { ...defaultCalendarOptions, ...userOpts };
  const CalendarComponent = ({
    cfg,
    fileData,
    allFiles,
    displayClass
  }) => {
    const locale = cfg.locale ?? "en-US";
    const weekStart = resolveWeekStart(opts.weekStart, locale);
    const currentSlug = fileData.slug ?? "index";
    const noteEntries = allFiles.map((f) => ({
      slug: f.slug,
      filePath: f.filePath ?? f.relativePath,
      title: f.frontmatter?.title
    }));
    const dailyNotes = buildDailyNoteMap(noteEntries, opts.folder, opts.dailyNoteFormat);
    const compiled = compileDailyNoteFormat(opts.dailyNoteFormat);
    const currentNoteDateKey = matchDailyNoteDate(
      {
        slug: fileData.slug,
        filePath: fileData.filePath ?? fileData.relativePath
      },
      opts.folder,
      compiled
    );
    const parsedCurrent = currentNoteDateKey ? parseDateKey(currentNoteDateKey) : null;
    const now = /* @__PURE__ */ new Date();
    const todayKey = dateToKey(now);
    const viewYear = parsedCurrent ? parsedCurrent.year : now.getFullYear();
    const viewMonth = parsedCurrent ? parsedCurrent.month : now.getMonth();
    const weeks = buildMonthGrid(viewYear, viewMonth, weekStart);
    const weekdayLabels = getWeekdayLabels(weekStart, locale);
    const monthTitle = formatMonthTitle(viewYear, viewMonth, locale);
    return /* @__PURE__ */ jsxs(
      "div",
      {
        class: classNames("calendar", displayClass),
        "data-calendar": "",
        "data-folder": opts.folder,
        "data-format": opts.dailyNoteFormat,
        "data-week-start": String(opts.weekStart),
        "data-show-week-numbers": String(opts.showWeekNumbers),
        "data-locale": locale,
        "data-initial-year": String(viewYear),
        "data-initial-month": String(viewMonth),
        "data-prefetch": String(opts.prefetch),
        "data-popovers": String(opts.popovers),
        children: [
          opts.title ? /* @__PURE__ */ jsx("h3", { children: opts.title }) : null,
          /* @__PURE__ */ jsxs("div", { class: "calendar-card", children: [
            /* @__PURE__ */ jsxs("div", { class: "calendar-header", children: [
              /* @__PURE__ */ jsx("span", { class: "calendar-month-label", "aria-live": "polite", children: monthTitle }),
              /* @__PURE__ */ jsxs("div", { class: "calendar-nav", children: [
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    class: "calendar-nav-btn calendar-prev-btn",
                    "aria-label": "Previous month",
                    title: "Previous month",
                    children: "\u2039"
                  }
                ),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    class: "calendar-nav-btn calendar-today-btn",
                    "aria-label": "Go to today",
                    title: "Go to today",
                    children: "Today"
                  }
                ),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    class: "calendar-nav-btn calendar-next-btn",
                    "aria-label": "Next month",
                    title: "Next month",
                    children: "\u203A"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxs("table", { class: "calendar-table", role: "grid", "aria-label": monthTitle, children: [
              /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
                opts.showWeekNumbers ? /* @__PURE__ */ jsx("th", { scope: "col", class: "calendar-week-col", "aria-label": "Week", children: "W" }) : null,
                weekdayLabels.map((label) => /* @__PURE__ */ jsx("th", { scope: "col", children: label }))
              ] }) }),
              /* @__PURE__ */ jsx("tbody", { children: weeks.map((week) => /* @__PURE__ */ jsxs("tr", { children: [
                opts.showWeekNumbers ? /* @__PURE__ */ jsx("td", { class: "calendar-week-num", children: week.weekNumber }) : null,
                week.days.map((cell) => {
                  const note = dailyNotes.get(cell.dateKey);
                  const isToday = cell.dateKey === todayKey;
                  const isActive = Boolean(note && note.slug === currentSlug);
                  const classes = classNames(
                    "calendar-day",
                    cell.isOutside && "is-outside",
                    cell.isWeekend && "is-weekend",
                    isToday && "is-today",
                    isActive && "is-active",
                    note ? "internal has-note" : "is-empty"
                  );
                  return /* @__PURE__ */ jsx("td", { children: note ? /* @__PURE__ */ jsxs(
                    "a",
                    {
                      class: classes,
                      href: resolveRelative(currentSlug, note.slug),
                      "data-date": cell.dateKey,
                      "data-slug": note.slug,
                      "data-no-prefetch": opts.prefetch ? void 0 : "",
                      "data-no-popover": opts.popovers ? void 0 : "true",
                      title: note.title ? `${cell.dateKey}: ${note.title}` : cell.dateKey,
                      "aria-label": note.title ? `${cell.dateKey}: ${note.title}` : cell.dateKey,
                      "aria-current": isToday ? "date" : void 0,
                      children: [
                        /* @__PURE__ */ jsx("span", { class: "calendar-day-num", children: cell.day }),
                        /* @__PURE__ */ jsx("span", { class: "calendar-dot", "aria-hidden": "true" })
                      ]
                    }
                  ) : /* @__PURE__ */ jsx(
                    "span",
                    {
                      class: classes,
                      "data-date": cell.dateKey,
                      title: `${cell.dateKey} (no note)`,
                      "aria-disabled": "true",
                      "aria-current": isToday ? "date" : void 0,
                      children: /* @__PURE__ */ jsx("span", { class: "calendar-day-num", children: cell.day })
                    }
                  ) });
                })
              ] })) })
            ] })
          ] })
        ]
      }
    );
  };
  CalendarComponent.css = calendar_default;
  CalendarComponent.afterDOMLoaded = calendar_inline_default;
  return CalendarComponent;
};

// plugins/calendar/src/index.ts
var currentOptions = {};
function init(options) {
  currentOptions = options ? { ...options } : {};
}
function getCalendarOptions() {
  return currentOptions;
}
export {
  Calendar,
  getCalendarOptions,
  init
};
//# sourceMappingURL=index.js.map
