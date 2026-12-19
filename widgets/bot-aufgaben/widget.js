// Bot-Aufgaben: open tasks and ideas of the Tech-Rotation bot from a Notion database, read through its saved view "Widget"
const VIEW = "https://www.notion.so/43b98304c7fa81c98ba5d327181360d1?v=43b98304c7fa815ca937000c44ecad2b";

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

const S = system({ ground: { light: "#6B2AA0", dark: "#451B69" }, well: { light: "#571F84", dark: "#331150" }, ink: { light: "#FFFFFF", dark: "#FFFFFF" }, gray: { light: "#FFFFFFC7", dark: "#FFFFFFB8" }, accent: { light: "#FFC9E1", dark: "#FFC9E1" }, muted: { light: "#FFFFFFBF", dark: "#FFFFFF9E" } });
const { gray, t, second, hero, tile, round, main, quiet, box, root } = S;
const EVERY = 30, KEEP = 40, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = { privacy: true };
const RANK = { "In Arbeit": 0, "Offen": 1, "Idee": 2 }, PRIO = { "Hoch": 0, "Mittel": 1, "Niedrig": 2 };
const str = v => (typeof v === "string" ? v.trim() : "");
const safe = u => (/^https:\/\/(app\.notion\.com|www\.notion\.so)\/[^\\\s]*$/.test(u) ? String(u) : "");
const idOf = u => (str(u).match(/[0-9a-f]{32}/i) || [""])[0];

// the main read, by tap if the iPhone allows it only there (copied as it is)
const read = async (ctx, tool, input) => { const s = ctx.state; if (s.byTap && !ctx.isTap) return null; if (s.tapUntil > ctx.now) input = s.tapInput; try { const r = await connector.call(tool, input); if (s.tapInput && !s.tapUntil) s.byTap = s.tapInput = null; s.tapUntil = 0; return s.byTap && !r.text && !r.data ? null : r; } catch (e) { if (e.confirm) { s.tapUntil = ctx.now + 20000; s.tapInput = input; } else if (!e.message.endsWith("only in an action, after a tap")) throw e; s.byTap = true; return null; } };

// another shape throws: an empty list would say "Alles erledigt"
const rowsOf = r => { let d = r.data; if (!d && r.text) { try { d = JSON.parse(r.text); } catch {} }
  if (!d || !Array.isArray(d.results)) throw new Error("notion-query-data-sources gave another shape");
  const rows = d.results.filter(x => x && idOf(x.url) && str(x.Status) !== "Erledigt").map(x => ({ id: idOf(x.url), name: str(x.Name) || "Ohne Titel", status: str(x.Status) || "Offen", prio: str(x["Priorität"]), open: safe(x.url) }));
  rows.sort((a, b) => (RANK[a.status] ?? 1) - (RANK[b.status] ?? 1) || (PRIO[a.prio] ?? 3) - (PRIO[b.prio] ?? 3));
  return { rows, more: !!d.has_more }; };

widget = {
  layout: 2,
  initialState: { tasks: [], more: false, at: 0, armed: null, byTap: null, tapUntil: 0, tapInput: null },
  refreshMinutes: EVERY,
  async load(ctx) {
    const r = await read(ctx, "notion-query-data-sources", { data: { mode: "view", view_url: VIEW, page_size: 50, filter_properties: ["Name", "Status", "Priorität"] } });
    if (!r) return;
    const { rows, more } = rowsOf(r);
    ctx.state.tasks = rows.slice(0, KEEP); ctx.state.more = more || rows.length > KEEP; ctx.state.at = ctx.now;
  },
  timeline(ctx) { return [ctx.state.armed?.until, ctx.state.tapUntil].filter(x => x > ctx.now).sort((x, y) => x - y).map(at => ({ at, state: { armed: null } })); },
  actions: {
    async refresh(ctx) { ctx.isTap = true; return widget.load(ctx); },
    // the first call can send nothing and throw with confirm: true
    async done(ctx, a) { const s = ctx.state;
      if (!s.tasks.some(x => x.id === a.id)) return;
      try { await connector.call("notion-update-page", { page_id: a.id, command: "update_properties", properties: { Status: "Erledigt" } }); } catch (e) { if (!e.confirm) throw e; s.armed = { id: a.id, until: ctx.now + 20000 }; return; }
      s.tasks = s.tasks.filter(x => x.id !== a.id); s.armed = null;
    },
  },
  render(ctx) {
    const f = ctx.family, s = ctx.state, list = s.tasks, small = f === "small", two = f === "medium" && list.every(x => x.name.length < 34), medium = f === "medium" && !two, xl = f === "extraLarge";
    const again = o => s.tapUntil > ctx.now ? quiet(small ? "Nochmal" : "Nochmal tippen", "refresh", {}, { height: 32, padding: { horizontal: 10 }, font: 13, fixedSize: true }) : round("arrow-clockwise", "Neu laden", "refresh", {}, o);
    const corner = small || s.byTap ? [] : [again({ frameAlign: "trailing" })];
    // by tap: a bar of its own over the List, with the age of the data and the button
    const age = s.byTap && s.at ? HStack({ spacing: 8, height: 32, maxWidth: "infinity" }, small && s.tapUntil > ctx.now ? Spacer({ minLength: 0 }) : Text({ date: s.at, style: "relative" }, { font: 13, color: S.muted, lineLimit: 1, ...LEFT }), again({ frameAlign: "trailing" })) : null;
    if (!list.length) {
      if (s.byTap && !s.at) return VStack({ ...root, align: "leading", spacing: 8 }, HStack({ align: "top", maxWidth: "infinity" }, tile("terminal-window"), Spacer()), Spacer(), second("Bot-Aufgaben", 15), main(s.tapUntil > ctx.now ? (small ? "Nochmal" : "Nochmal tippen") : "Laden", "refresh", {},{ maxWidth: "infinity", height: small ? 36 : 40, margin: { horizontal: -4, bottom: -4 } }));
      const [big, note, icon] = !s.at ? [ctx.loadError ? "Keine Daten" : "Lädt", "Bot-Aufgaben", "terminal-window"] : ["Alles erledigt", s.more ? "Bot-Aufgaben, mehr in Notion" : "Bot-Aufgaben", "check-circle"];
      return VStack({ ...root, align: "leading", spacing: 2 }, HStack({ align: "top", maxWidth: "infinity" }, tile(icon), Spacer(), corner), Spacer(), age, hero(note, big, small ? 17 : 28));
    }
    const size = medium ? 15 : 13;
    const mark = x => x.status === "Idee" ? Icon("lightbulb", { label: "Idee", font: 17, color: S.accent, width: 20 }) : Icon(x.status === "In Arbeit" ? "play" : "caret-right", { label: x.status, font: 17, weight: "bold", color: S.ink, width: 20 });
    const meta = x => second([x.status, x.prio ? x.prio : ""].filter(Boolean).join(" · "), size, { color: x.prio === "Hoch" && x.status !== "Idee" ? S.accent : gray, fixedSize: true });
    const key = x => { const on = s.armed?.id === x.id && s.armed.until > ctx.now; const word = on ? "Nochmal" : "Erledigt";
      // from large on a Toggle: a Button on each row runs the iPhone out of memory
      if (!small && f !== "medium") return Toggle({ isOn: false, style: "check", action: "done", args: { id: x.id }, font: 17, width: 108, height: 44, frameAlign: "trailing", padding: { trailing: 4 } }, t(word, size, "semibold"));
      return (on || medium ? main : quiet)(word, "done", { id: x.id }, { width: medium ? 96 : 84, height: medium ? 36 : 32, padding: 0, font: size }); };
    const title = (x, o) => t(x.name, size, "semibold", { ...P, lineLimit: 2, textAlign: "leading", ...LEFT, ...o });
    const words = (x, height) => (x.open ? kid => Link(x.open, kid) : kid => kid)(VStack({ align: "leading", spacing: medium ? 6 : 4, height, ...LEFT }, title(x), meta(x)));
    const room = ctx.height - (xl ? 156 : 64) - (age ? 44 : 0), h = small || medium ? room : Math.min(96, Math.floor(room / Math.min(xl ? 5 : two ? 2 : 4, list.length)));
    const row = x => small ? VStack({ align: "leading", spacing: 0, height: h, ...LEFT }, title(x, { lineLimit: 3, padding: { trailing: 4 } }), Spacer({ minLength: 0 }), HStack({ spacing: 2 }, second(x.status, 13, LEFT), key(x)))
      : HStack({ spacing: 8, align: medium ? "bottom" : "center" }, medium ? null : mark(x), words(x, h), key(x));
    const tasks = list.filter(x => x.status !== "Idee").length, ideas = list.length - tasks, plus = s.more ? "+" : "";
    const head = list.length + plus + " offen";
    const pages = List({ id: "tasks", spacing: 0, padding: { leading: 4 } }, Header({ height: 32, padding: { trailing: corner.length ? 36 : 0 } },t(head, 15, "semibold", { contentTransition: "numericText", accentable: true, minScale: 0.8, ...LEFT })), list.map(row));
    const all = ZStack({ align: "topTrailing", ...FULL }, pages, corner.length ? HStack({ spacing: 4, height: 32, padding: { trailing: 4 } }, corner) : null);
    const split = [["Offen", list.filter(x => x.status !== "Idee").length], ["Ideen", ideas], ["Hoch", list.filter(x => x.prio === "Hoch").length]].map(([word, k], i) =>
      box({ height: 80, ...LEFT }, hero(word, k + plus, 28, i === 2 && k ? { color: S.accent } : {})));
    return VStack({ ...root, padding: 0, spacing: 12 }, xl ? HStack({ spacing: 8 }, split) : null, age ? HStack({ padding: { horizontal: 4 } }, age) : null, all);
  },
  extraWide: ctx => widget.render(ctx),
  leftOut: { small: ["refresh"] },
};
