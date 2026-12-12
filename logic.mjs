// FamilyStable Planner — pure calculation logic.
// No network, no DOM, no keys. Imported by index.html and tested in Node.

function safeNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Tokens needed to cover a monthly need in IDR, including a safety buffer.
 * Returns 0 when price or need is not positive (caller shows a gentle prompt).
 */
export function neededTokens({ monthlyNeedIdr, priceIdr, bufferPct = 0 } = {}) {
  const need = safeNumber(monthlyNeedIdr);
  const price = safeNumber(priceIdr);
  const buffer = Math.max(0, safeNumber(bufferPct));
  if (need <= 0 || price <= 0) return 0;
  return (need * (1 + buffer / 100)) / price;
}

/** IDR value of tokens already held. */
export function heldValueIdr({ held = 0, priceIdr } = {}) {
  const amount = Math.max(0, safeNumber(held));
  const price = safeNumber(priceIdr);
  if (price <= 0) return 0;
  return amount * price;
}

/**
 * Gap (still to save) or surplus, in tokens and IDR.
 * tokens > 0 means still needed; tokens < 0 means surplus.
 */
export function gap({ held = 0, needed = 0, priceIdr } = {}) {
  const heldAmount = Math.max(0, safeNumber(held));
  const neededAmount = Math.max(0, safeNumber(needed));
  const price = safeNumber(priceIdr);
  const tokens = neededAmount - heldAmount;
  return {
    tokens,
    idr: price > 0 ? tokens * price : 0,
    isSurplus: tokens < 0,
    isCovered: neededAmount > 0 && heldAmount >= neededAmount,
  };
}

/** Coverage percentage (uncapped), plus a 0–100 value for progress bars. */
export function progress({ held = 0, needed = 0 } = {}) {
  const heldAmount = Math.max(0, safeNumber(held));
  const neededAmount = safeNumber(needed);
  if (neededAmount <= 0) return { pct: 0, barPct: 0 };
  const pct = (heldAmount / neededAmount) * 100;
  return { pct, barPct: Math.min(100, Math.max(0, pct)) };
}

/**
 * What-if scenarios: tokens needed if price moves -10%, stays, or rises +10%.
 * Note the inverse relationship: a lower price means more tokens needed.
 */
export function scenarios({ monthlyNeedIdr, priceIdr, bufferPct = 0 } = {}) {
  const price = safeNumber(priceIdr);
  const make = (label, changePct) => {
    const scenarioPrice = price * (1 + changePct / 100);
    return {
      label,
      changePct,
      priceIdr: scenarioPrice,
      needed: neededTokens({ monthlyNeedIdr, priceIdr: scenarioPrice, bufferPct }),
    };
  };
  return [make('Price −10%', -10), make('Price now', 0), make('Price +10%', 10)];
}

/** Plain-language verdict, e.g. "You're 62% covered". No promises, no advice. */
export function verdict({ held = 0, needed = 0 } = {}) {
  const { pct } = progress({ held, needed });
  if (safeNumber(needed) <= 0) return 'Enter your monthly need to see your plan.';
  if (pct >= 100) return `You're fully covered (${Math.round(pct)}%) for this month's plan.`;
  if (pct <= 0) return "You haven't set anything aside yet — every bit counts.";
  return `You're ${Math.round(pct)}% covered for this month's plan.`;
}

/** Sum a simple monthly-need breakdown (medicine, groceries, utilities, other). */
export function breakdownTotal(parts = {}) {
  const values = Array.isArray(parts) ? parts : Object.values(parts || {});
  return values.reduce((sum, v) => sum + Math.max(0, safeNumber(v)), 0);
}

/** Whole days from `today` until `dueDate` (YYYY-MM-DD). Negative = past due. */
export function daysUntil(dueDate, today = new Date()) {
  if (!dueDate) return null;
  const due = new Date(`${dueDate}T00:00:00Z`);
  if (Number.isNaN(due.getTime())) return null;
  const start = new Date(today);
  start.setUTCHours(0, 0, 0, 0);
  return Math.round((due - start) / 86_400_000);
}

/**
 * Gentle savings pace toward the due date: how much per week / per day
 * closes the remaining gap. Amounts are plain divisions of the real gap —
 * no interest, no yield, no promise.
 */
export function savingsPlan({ gapIdr = 0, gapTokens = 0, dueDate, today = new Date() } = {}) {
  const idr = safeNumber(gapIdr);
  const tokens = safeNumber(gapTokens);
  const days = daysUntil(dueDate, today);
  if (idr <= 0 || tokens <= 0) {
    return { status: 'covered', daysLeft: days, weeksLeft: 0, perWeekIdr: 0, perDayIdr: 0, perWeekTokens: 0 };
  }
  if (days == null) return { status: 'no-date', daysLeft: null, weeksLeft: 0, perWeekIdr: 0, perDayIdr: 0, perWeekTokens: 0 };
  if (days < 0) return { status: 'overdue', daysLeft: days, weeksLeft: 0, perWeekIdr: idr, perDayIdr: idr, perWeekTokens: tokens };
  if (days === 0) return { status: 'due-today', daysLeft: 0, weeksLeft: 0, perWeekIdr: idr, perDayIdr: idr, perWeekTokens: tokens };
  const weeks = Math.max(1, Math.ceil(days / 7));
  return {
    status: 'on-track',
    daysLeft: days,
    weeksLeft: weeks,
    perWeekIdr: idr / weeks,
    perDayIdr: idr / days,
    perWeekTokens: tokens / weeks,
  };
}

/**
 * Side-by-side USDC vs SOL for the same family need.
 * `heldValueIdrAmount` is the rupiah value already set aside; it is converted
 * at each token's price so both columns describe the same real money.
 */
export function compareTokens({ monthlyNeedIdr, bufferPct = 0, heldValueIdrAmount = 0, prices = {} } = {}) {
  const heldIdr = Math.max(0, safeNumber(heldValueIdrAmount));
  const make = (id, symbol, note) => {
    const priceIdr = safeNumber(prices[id]);
    const needed = neededTokens({ monthlyNeedIdr, priceIdr, bufferPct });
    const neededIfDown10 = neededTokens({ monthlyNeedIdr, priceIdr: priceIdr * 0.9, bufferPct });
    const heldTokens = priceIdr > 0 ? heldIdr / priceIdr : 0;
    return {
      id, symbol, note, priceIdr, needed, neededIfDown10,
      extraIfDown10: Math.max(0, neededIfDown10 - needed),
      stillToSave: Math.max(0, needed - heldTokens),
      covered: needed > 0 && heldTokens >= needed,
    };
  };
  return [
    make('usd-coin', 'USDC', 'Steadier — follows the US dollar, so the target barely moves.'),
    make('solana', 'SOL', 'Price moves more — the target can grow or shrink before the due date.'),
  ];
}

/**
 * Turn a price series into SVG polyline points for a mini sparkline.
 * Returns null for fewer than 2 usable points (caller shows an honest
 * "chart unavailable" note instead of inventing a line).
 */
export function sparklinePoints(values, { width = 260, height = 64, pad = 4 } = {}) {
  const series = (Array.isArray(values) ? values : []).map((v) => safeNumber(v, NaN)).filter((v) => Number.isFinite(v) && v > 0);
  if (series.length < 2) return null;
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const stepX = (width - pad * 2) / (series.length - 1);
  const points = series.map((v, i) => {
    const x = pad + i * stepX;
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const first = series[0];
  const last = series[series.length - 1];
  return { points, min, max, first, last, changePct: ((last - first) / first) * 100, count: series.length };
}

/**
 * Sum USDC uiAmount across SPL token accounts from a
 * getTokenAccountsByOwner (jsonParsed) RPC result. Read-only parsing only.
 */
export function parseTokenBalance(rpcResult) {
  const accounts = rpcResult?.value;
  if (!Array.isArray(accounts)) return 0;
  return accounts.reduce((sum, entry) => {
    const ui = entry?.account?.data?.parsed?.info?.tokenAmount?.uiAmount;
    return sum + Math.max(0, safeNumber(ui));
  }, 0);
}
