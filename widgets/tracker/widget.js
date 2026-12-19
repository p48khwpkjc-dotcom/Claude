const HABITS = [
  { id: "water", name: "Wasser", icon: "drop", goal: 8, step: 1, unit: "Gläsern", plus: "Glas" },
  { id: "push", name: "Liegestütze", icon: "barbell", goal: 50, step: 10, unit: "", plus: "10" },
  { id: "read", name: "Lesen", icon: "book-open", goal: 20, step: 5, unit: "Min.", plus: "5 Min." },
];
const GREEN = "#34C759", GREEN_T = { light: "#1E7B34", dark: "#34C759" };

// dates, from start.js as they are
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const S = system({ ground: { light: "#FFFFFF", dark: "#1C1C1E" }, well: { light: "#F2F4F3", dark: "#2C2C2E" }, ink: { light: "#1A1A1A", dark: "#F2F2F2" }, gray: { light: "#1A1A1AB3", dark: "#F2F2F2B3" }, accent: GREEN_T, muted: { light: "#1A1A1A9E", dark: "#F2F2F28C" } });
const { t, second, hero, root } = S;
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, FAINT = { color: S.ink, opacity: 0.15 };

const todayOf = ctx => dayOf(ctx.now, ctx.timeZone);
const valueOn = (ctx, day, h) => ctx.state.log[String(day)]?.[h.id] ?? 0;
const shareOn = (ctx, day) => HABITS.reduce((s, h) => s + Math.min(valueOn(ctx, day, h) / h.goal, 1), 0) / HABITS.length;
const doneOn = (ctx, day) => HABITS.filter(h => valueOn(ctx, day, h) >= h.goal).length;
const say = (h, v) => v + " von " + h.goal + (h.unit ? " " + h.unit : "");
const runOf = ctx => { const today = todayOf(ctx); return streak(day => (doneOn(ctx, day) === HABITS.length ? true : day === today ? undefined : false), today); };

const plusBtn = (h, o = {}) => Button({ action: "add", args: { id: h.id } }, Icon("plus", { label: "Mehr " + h.name, font: 17, weight: "semibold", color: S.ground, width: 32, height: 32, background: S.ink, clip: "circle", ...o }));
const minusBtn = (h, v, o = {}) => Button({ action: "sub", args: { id: h.id }, hidden: v === 0 }, Icon("minus", { label: "Weniger " + h.name, font: 17, weight: "semibold", color: S.ink, width: 32, height: 32, border: { color: { color: S.ink, opacity: 0.2 }, width: 1 }, clip: "circle", ...o }));
const bar = (h, v) => Progress({ value: Math.min(v, h.goal), total: h.goal, tint: GREEN, maxWidth: "infinity" });
const mark = (h, v) => v >= h.goal ? Icon("check-circle", { label: "Ziel erreicht", font: 17, style: "fill", color: GREEN_T }) : null;

// a row: icon, name with count, bar, minus and plus
const row = (ctx, h, height, lines) => {
  const v = valueOn(ctx, todayOf(ctx), h);
  const words = lines === 1
    ? HStack({ spacing: 8, ...LEFT }, t(h.name, 15, "semibold", { fixedSize: true }), second(say(h, v), 15, { contentTransition: "numericText", minScale: 0.9 }), mark(h, v))
    : VStack({ align: "leading", spacing: 6, ...LEFT }, HStack({ spacing: 8, ...LEFT }, t(h.name, 15, "semibold"), second(say(h, v), 15, { contentTransition: "numericText", fixedSize: true }), mark(h, v)), bar(h, v));
  return HStack({ spacing: 8, height, maxWidth: "infinity" }, Icon(h.icon, { font: 17, style: "duotone", color: GREEN_T, fill: GREEN, width: 24 }), words, minusBtn(h, v), plusBtn(h));
};

// the week: 1 column a day, as full as the day's 3 goals were
const week = (ctx, h) => {
  const today = todayOf(ctx);
  return HStack({ spacing: 0, maxWidth: "infinity" }, weekOf(today, 1).map((day, i) => {
    const s = day > today ? 0 : shareOn(ctx, day), name = sayDay(day, ctx.locale, { weekday: "long" });
    return [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 6, width: 30 },
      ZStack({ align: "bottom", width: 14, height: h }, Capsule({ fill: s > 0 ? GREEN : day === today ? S.ink : { color: S.ink, opacity: 0.25 }, width: 14, height: Math.max(14, s * h) })),
      t(sayDay(day, ctx.locale, { weekday: "narrow" }), 13, day === today ? "semibold" : "regular", { color: day === today ? S.ink : S.gray, label: name + ", " + Math.round(s * 100) + " Prozent" }))];
  }));
};

// a new block for extra large: each habit's week as dots
const grid = ctx => {
  const today = todayOf(ctx), days = weekOf(today, 1);
  return VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, t("Diese Woche je Gewohnheit", 15, "semibold"),
    HABITS.map(h => HStack({ spacing: 12, height: 24, maxWidth: "infinity", frameAlign: "leading" }, second(h.name, 13, { width: 96, frameAlign: "leading" }),
      Dots({ data: days.map(day => (day > today ? 0 : Math.min(valueOn(ctx, day, h) / h.goal, 1))), columns: 7, gap: 0.5, color: GREEN, today: days.indexOf(today), maxWidth: "infinity", height: 24 }))));
};

const top = ctx => {
  const done = doneOn(ctx, todayOf(ctx)), run = runOf(ctx);
  return VStack({ align: "leading", spacing: 6, ...LEFT },
    hero("Ziele heute", done === 0 ? "3 offen" : done === HABITS.length ? "Alle geschafft" : done + " von " + HABITS.length, 34, { height: 41 }),
    second(run > 0 ? run + (run === 1 ? " Tag" : " Tage") + " in Folge alle Ziele" : "Alle 3 schaffen startet die Serie", 15));
};

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    add(ctx, args) {
      const h = HABITS.find(x => x.id === args?.id); if (!h) return;
      const today = todayOf(ctx), key = String(today), e = (ctx.state.log[key] ??= {});
      e[h.id] = Math.min(999, (e[h.id] ?? 0) + h.step);
      for (const k of Object.keys(ctx.state.log)) if (+k < today - 60) delete ctx.state.log[k];
    },
    sub(ctx, args) {
      const h = HABITS.find(x => x.id === args?.id); if (!h) return;
      const e = ctx.state.log[String(todayOf(ctx))];
      if (e && e[h.id] > 0) e[h.id] = Math.max(0, e[h.id] - h.step);
    },
  },
  render(ctx) {
    const f = ctx.family, H = ctx.height, today = todayOf(ctx);
    if (f === "small") {
      const h0 = Math.floor((H - 68));
      return VStack({ ...root, spacing: 0, padding: { top: 0, horizontal: 4, bottom: 4 } }, List({ id: "habits", spacing: 0 },
        Header({ height: 32 }, t("Heute", 17, "semibold", { ...LEFT, minScale: 0.8 })),
        HABITS.map(h => { const v = valueOn(ctx, today, h); return VStack({ align: "leading", spacing: 4, height: h0, ...LEFT },
          HStack({ spacing: 6, ...LEFT }, Icon(h.icon, { font: 17, style: "duotone", color: GREEN_T, fill: GREEN }), t(h.name, 15, "semibold", { minScale: 0.9 }), mark(h, v)),
          t(say(h, v).replace(" Gläsern", ""), 20, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.7, ...LEFT }),
          Spacer({ minLength: 0 }),
          HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, minusBtn(h, v, { width: 36, height: 36 }),
            Button({ action: "add", args: { id: h.id } }, HStack({ spacing: 0, maxWidth: "infinity", height: 36, background: S.ink, clip: "capsule" }, Icon("plus", { label: "Mehr " + h.name, font: 17, weight: "semibold", color: S.ground }))))); })));
    }
    if (f === "medium") {
      const rh = Math.floor((H - 40) / HABITS.length);
      return VStack({ ...root, spacing: 0 }, List({ id: "habits", spacing: 0 }, HABITS.map(h => row(ctx, h, rh, 1))));
    }
    if (f === "extraWide") {
      const rh = Math.floor((H - 40) / HABITS.length);
      return HStack({ ...root, spacing: 32, align: "top" },
        VStack({ spacing: 16, maxWidth: "infinity", maxHeight: "infinity" }, top(ctx), week(ctx, 56), Spacer({ minLength: 0 })),
        VStack({ spacing: 0, maxWidth: "infinity", maxHeight: "infinity" }, List({ id: "habits", spacing: 0 }, HABITS.map(h => row(ctx, h, rh, 2)))));
    }
    const big = f === "extraLarge", wh = big ? 72 : 30;
    const used = 85 + 16 + (wh + 22) + 16 + (big ? 18 + 8 + 3 * 24 + 2 * 8 + 16 : 0);
    const rh = Math.floor((H - 40 - used) / HABITS.length) - 1;
    return VStack({ ...root, spacing: 16 }, top(ctx), week(ctx, wh), big ? grid(ctx) : null, List({ id: "habits", spacing: 0 }, HABITS.map(h => row(ctx, h, rh, 2))));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const h = HABITS[0], v = valueOn(ctx, todayOf(ctx), h); return Gauge({ value: Math.min(v, h.goal), max: h.goal, valueLabel: String(v), label: "Wasser", style: "circularCapacity" }); },
    rectangular: ctx => { const d = todayOf(ctx), [w, p, r] = HABITS; return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("Wasser " + valueOn(ctx, d, w) + " von " + w.goal, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text("Liegestütze " + valueOn(ctx, d, p) + " von " + p.goal, { font: 15, lineLimit: 1, minScale: 0.6 }),
      Text("Lesen " + valueOn(ctx, d, r) + " von " + r.goal + " Min.", { font: 15, lineLimit: 1, minScale: 0.6 })); },
    inline: ctx => Text("Ziele heute: " + doneOn(ctx, todayOf(ctx)) + " von 3"),
  },
  control: ctx => ({ title: "Glas Wasser", value: valueOn(ctx, todayOf(ctx), HABITS[0]) + " von 8", icon: "drop", action: "add", args: { id: "water" } }),
};
