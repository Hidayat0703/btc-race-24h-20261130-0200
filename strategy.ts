import type { Bot, OrderInput } from './vendor/makefun-bars.ts';

export interface Parameters {
  lookback: number;
  dipBps: number;
  reboundBps: number;
  targetBps: number;
  stopBps: number;
  maxHoldBars: number;
  cooldownBars: number;
  allocationBps: number;
  impactBps: number;
}

const SYMBOL = 'CBBTC';
const BPS = 10000n;
const SLIPPAGE_BPS = 200;
const min = (a: bigint, b: bigint): bigint => a < b ? a : b;

// One cash position, one buy, one complete exit. All state comes from delivered bars and fills.
export function createStrategy(p: Parameters): Bot {
  const closes: bigint[] = [];
  let trough: bigint | null = null;
  let openedAt = -1;
  let cooldownUntil = -1;
  let exitPending = false;
  let wasHeld = false;

  return {
    onBatch(state, batch): OrderInput[] {
      const bar = batch.bars.find(b => b.symbol === SYMBOL);
      const position = state.positions.get(SYMBOL);
      const held = position !== undefined && position.qty > 0n;

      for (const fill of batch.fills) {
        if (fill.symbol !== SYMBOL) continue;
        if (fill.status === 'filled' && fill.side === 'buy') openedAt = batch.seq;
        if (fill.side === 'sell' && fill.status === 'filled') exitPending = false;
      }
      if (wasHeld && !held) {
        cooldownUntil = batch.seq + p.cooldownBars;
        trough = null;
        exitPending = false;
      }
      wasHeld = held;
      if (!bar) return [];
      const close = BigInt(bar.c);
      closes.push(close);
      if (closes.length > p.lookback) closes.shift();
      if (state.warmingUp) return [];

      if (held) {
        if (openedAt < 0) openedAt = batch.seq;
        const marked = state.value(SYMBOL, position.qty, close);
        const target = marked * BPS >= position.cost * (BPS + BigInt(p.targetBps));
        const stop = marked * BPS <= position.cost * (BPS - BigInt(p.stopBps));
        const stale = batch.seq - openedAt >= p.maxHoldBars;
        if (target || stop || stale || exitPending) {
          // Retry a rejected exit using the authoritative account's entire remaining quantity.
          exitPending = true;
          return [{side: 'sell', symbol: SYMBOL, qty: position.qty, max_slippage_bps: SLIPPAGE_BPS}];
        }
        return [];
      }

      if (batch.seq < cooldownUntil || closes.length < p.lookback) return [];
      const high = closes.reduce((a, b) => a > b ? a : b);
      const dipped = close * BPS <= high * (BPS - BigInt(p.dipBps));
      if (!dipped) {
        trough = null;
        return [];
      }
      trough = trough === null || close < trough ? close : trough;
      if (close * BPS < trough * (BPS + BigInt(p.reboundBps))) return [];

      const depth = state.depthAt(SYMBOL);
      if (!depth || depth.some(d => d <= 0n)) return [];
      // Harmonic depth handles every quoted hop; c_depth is known, the next o_depth is not.
      const product = depth.reduce((a, b) => a * b, 1n);
      const sum = depth.reduce((a, _b, i) => a + depth.reduce((v, d, j) => i === j ? v : v * d, 1n), 0n);
      const quoteScale = 10n ** BigInt(state.hello.capital.quote_scale);
      const depthBudget = product * BigInt(p.impactBps) * quoteScale / (sum * BPS * 1000000n);
      const allocation = state.equity * BigInt(p.allocationBps) / BPS;
      const notional = min(min(state.cash, state.weightRoom(SYMBOL)), min(allocation, depthBudget));
      if (notional < BigInt(state.hello.fees.min_notional_quote_units)) return [];
      trough = null;
      return [{side: 'buy', symbol: SYMBOL, notional_quote_units: notional, max_slippage_bps: SLIPPAGE_BPS}];
    },
  };
}
