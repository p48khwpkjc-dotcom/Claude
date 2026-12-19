const API = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=eur&ids=bitcoin,ethereum,solana,ripple&sparkline=true&price_change_percentage=24h,7d";
const COINS = [["bitcoin", "Bitcoin", "BTC"], ["ethereum", "Ether", "ETH"], ["solana", "Solana", "SOL"], ["ripple", "XRP", "XRP"]];
const UP = { light: "#075224", dark: "#7DF5B8" }, DOWN = { light: "#9B1C1C", dark: "#FFB3AB" };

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

const S = system({ ground: { light: "#C0D4FE", dark: "#152448" }, well: { light: "#A8C4FE", dark: "#21335E" }, ink: { light: "#111E3B", dark: "#ECF2FE" }, gray: { light: "#111E3BBF", dark: "#ECF2FEB8" }, accent: { light: "#1B3D9C", dark: "#ADC7FF" }, muted: { light: "#111E3BB8", dark: "#ECF2FE9E" } });
const { t, second, round, chip, root } = S;
const WIDE = { maxWidth: "infinity" }, LEFT = { ...WIDE, frameAlign: "leading" }, digits = { monospacedDigit: true };

const money = (ctx, v) => new Intl.NumberFormat(ctx.locale, { style: "currency", currency: "EUR", minimumFractionDigits: v >= 1000 ? 0 : 2, maximumFractionDigits: v >= 1000 ? 0 : 2 }).format(v);
const pct = (ctx, v) => new Intl.NumberFormat(ctx.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(v)) + " %";
const tone = v => (v >= 0 ? UP : DOWN);
const tag = (sym, h = 18, w = 40) => chip(sym, 13, { height: h, width: w, cornerRadius: 6, padding: 0 });
const move = (ctx, v, font = 13) => v == null
  ? second("–", font)
  : HStack({ spacing: 2 }, t(pct(ctx, v), font, "semibold", { color: tone(v), ...digits, fixedSize: true }), Icon(v >= 0 ? "arrow-up-right" : "arrow-down-right", { label: v >= 0 ? "Gestiegen" : "Gefallen", font: 17, weight: "bold", color: tone(v) }));
const spark = (c, w, h) => Chart({ type: "line", data: c.line, color: S.accent, lineWidth: 2, domain: [Math.min(...c.line), Math.max(...c.line)], xAxis: false, yAxis: false, width: w, height: h });
const price = (ctx, c, font = 15) => t(money(ctx, c.price), font, "semibold", { ...digits, minScale: 0.8, contentTransition: "numericText" });
const link = (c, ...kids) => Link("https://www.coingecko.com/en/coins/" + c.id, ...kids);
const empty = ctx => VStack({ ...FULL, spacing: 6, frameAlign: "center" }, Icon("coins", { font: 28, style: "duotone", color: S.accent, fill: S.well, label: "Krypto" }), second(ctx.loadError ? "Keine Kurse" : "Kurse laden", 15));
const again = round("arrow-clockwise", "Neu laden", "refresh", undefined, { frameAlign: "topTrailing" });

// a row of the List: ticker tag, name and change, 7-day line, price
const row = (ctx, c, h, w) => link(c, HStack({ spacing: 12, height: h, ...WIDE },
  tag(c.sym, 28, 44),
  VStack({ align: "leading", spacing: 4, ...LEFT }, t(c.name, 13, "semibold"), move(ctx, c.day)),
  spark(c, w, 24),
  VStack({ align: "trailing", spacing: 4, width: 92 }, price(ctx, c, 13), second("7 T " + (c.week == null ? "–" : (c.week >= 0 ? "+" : "−") + pct(ctx, c.week)), 13, { ...digits }))));

// the top of large: Bitcoin as the hero, its week as a filled line
const top = (ctx, c, chartH, button = true) => VStack({ spacing: 8, ...WIDE },
  HStack({ align: "top", spacing: 12, ...WIDE }, tag(c.sym, 36, 52), VStack({ align: "leading", spacing: 2, ...LEFT }, second(c.name), t(money(ctx, c.price), 34, "bold", { height: 41, minScale: 0.7, contentTransition: "numericText", accentable: true })), button ? again : null),
  HStack({ spacing: 8, ...LEFT }, move(ctx, c.day, 15), second("in 24 h", 15), Spacer({ minLength: 0 }), second("7 Tage " + (c.week == null ? "–" : (c.week >= 0 ? "+" : "−") + pct(ctx, c.week)), 15, { ...digits })),
  Chart({ type: "area", data: c.line, color: S.accent, lineWidth: 2.5, fill: { from: 0.3, to: 0 }, mark: { at: -1, dot: 8 }, domain: [Math.min(...c.line), Math.max(...c.line)], xAxis: false, yAxis: false, height: chartH, ...WIDE }));

// a new block: how the 4 coins did over 7 days, side by side
const week = (ctx, coins, h, button = false) => VStack({ align: "leading", spacing: 8, ...WIDE },
  HStack({ spacing: 8, height: button ? 32 : 18, ...WIDE }, t("7 Tage im Vergleich", 15, "semibold", LEFT), button ? again : null),
  Chart({ type: "bar", data: coins.map(c => ({ x: c.sym, y: Math.round((c.week ?? 0) * 100) / 100, color: (c.week ?? 0) >= 0 ? UP : DOWN })), barRadius: 4, barWidth: 0.5, yAxis: false, axisColor: S.gray, height: h, ...WIDE }));

widget = {
  layout: 2,
  initialState: { coins: [], at: 0 },
  refreshMinutes: 15,
  async load(ctx) {
    const r = await fetch(API);
    if (!r.ok) throw new Error("HTTP " + r.status + " for coin prices: " + (await r.text()).slice(0, 200));
    const list = await r.json();
    if (!Array.isArray(list)) throw new Error("coin prices: no list");
    const coins = COINS.map(([id, name, sym]) => {
      const c = list.find(x => x && x.id === id);
      if (!c || typeof c.current_price !== "number") return null;
      const raw = (c.sparkline_in_7d?.price ?? []).filter(v => typeof v === "number");
      const pts = raw.filter((_, i) => i % 4 === 0 || i === raw.length - 1).map(v => Number(v.toPrecision(5)));
      return { id, name, sym, price: c.current_price, day: c.price_change_percentage_24h_in_currency ?? c.price_change_percentage_24h ?? null, week: c.price_change_percentage_7d_in_currency ?? null, line: pts.length > 1 ? pts : [c.current_price, c.current_price] };
    }).filter(Boolean);
    if (!coins.length) throw new Error("coin prices: none of the 4 coins");
    ctx.state.coins = coins;
    ctx.state.at = ctx.now;
  },
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const coins = ctx.state.coins, f = ctx.family, H = ctx.height, W = ctx.width;
    if (f === "small") {
      const h = Math.floor((H - 68) / 2);
      const top0 = { ...root, spacing: 0, padding: { top: 0, horizontal: 4, bottom: 4 } };
      if (!coins.length) return VStack(top0, t("Krypto", 17, "semibold", { ...LEFT, height: 32 }), empty(ctx));
      return VStack(top0, List({ id: "coins", spacing: 0 },
        Header({ height: 32 }, t("Krypto", 17, "semibold", { ...LEFT, minScale: 0.8 })),
        coins.map(c => VStack({ align: "leading", spacing: 4, height: h, ...LEFT },
          HStack({ spacing: 8, ...WIDE }, tag(c.sym), Spacer({ minLength: 0 }), move(ctx, c.day)),
          price(ctx, c)))));
    }
    if (f === "medium") {
      const [b, ...rest] = coins;
      if (!b) return VStack({ ...root, spacing: 0 }, HStack({ spacing: 8, height: 32, ...WIDE }, t("Krypto in Euro", 17, "semibold", LEFT), again), empty(ctx));
      const cell = c => link(c, VStack({ align: "leading", spacing: 4, ...LEFT },
        HStack({ spacing: 6 }, t(c.sym, 13, "bold", { color: S.accent }), c.day == null ? second("–", 13) : t((c.day >= 0 ? "+" : "−") + pct(ctx, c.day), 13, "semibold", { color: tone(c.day), ...digits, fixedSize: true })),
        price(ctx, c, 13)));
      return VStack({ ...root, spacing: 12 },
        HStack({ align: "top", spacing: 8, ...WIDE },
          link(b, VStack({ align: "leading", spacing: 2 }, HStack({ spacing: 8 }, second(b.name), move(ctx, b.day, 15)), t(money(ctx, b.price), 28, "bold", { height: 34, minScale: 0.8, contentTransition: "numericText", accentable: true }))),
          Spacer({ minLength: 0 }), spark(b, 84, 40), again),
        Spacer({ minLength: 0 }), HStack({ spacing: 8, ...WIDE }, rest.map(cell)));
    }
    const lead = coins[0], rest = coins.slice(1);
    if (!coins.length) return VStack({ ...root, spacing: 0 }, HStack({ spacing: 8, height: 32, ...WIDE }, t("Krypto in Euro", 17, "semibold", LEFT), again), empty(ctx));
    if (f === "extraWide") {
      const colW = (W - 40 - 32) / 2, rowH = Math.floor((H - 40 - 140 - 16) / Math.max(rest.length, 1));
      return HStack({ ...root, spacing: 32, align: "top" },
        VStack({ spacing: 0, width: colW, maxHeight: "infinity" }, top(ctx, lead, H - 40 - 100, false)),
        VStack({ spacing: 16, width: colW, maxHeight: "infinity" }, week(ctx, coins, 100, true), List({ id: "rest", spacing: 0 }, rest.map(c => row(ctx, c, rowH, 56)))));
    }
    const big = f === "extraLarge", chartH = big ? 110 : 56, blockH = big ? 130 : 0;
    const rowH = Math.floor((H - 40 - (100 + chartH) - 12 - (big ? blockH + 12 : 0)) / Math.max(rest.length, 1));
    return VStack({ ...root, spacing: 12 }, top(ctx, lead, chartH), big ? week(ctx, coins, blockH - 31) : null, List({ id: "rest", spacing: 0 }, rest.map(c => row(ctx, c, rowH, 64))));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const c = ctx.state.coins[0]; return VStack({ spacing: 0 }, Text("BTC", { font: 13, color: "secondary" }), Text(c ? new Intl.NumberFormat(ctx.locale, { maximumFractionDigits: 0 }).format(c.price) : "–", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const [b, e] = ctx.state.coins; return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(b ? "Bitcoin " + (b.day == null ? "" : (b.day >= 0 ? "+" : "−") + pct(ctx, b.day)) : "Krypto", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(b ? money(ctx, b.price) : "Kurse laden", { font: 15, lineLimit: 1, minScale: 0.6 }),
      Text(e ? "ETH " + money(ctx, e.price) : "", { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const b = ctx.state.coins[0]; return Text(b ? "BTC " + money(ctx, b.price) + (b.day == null ? "" : " " + (b.day >= 0 ? "+" : "−") + pct(ctx, b.day)) : "Krypto: Kurse laden"); },
  },
};
