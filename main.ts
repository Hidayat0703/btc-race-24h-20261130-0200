import { runBars } from './vendor/makefun-bars.ts';
import { createStrategy } from './strategy.ts';

// Revision 2: smaller orders reduce the round-trip impact cost of a mean-reversion trade.
await runBars(createStrategy({
  lookback: 20,
  dipBps: 50,
  reboundBps: 0,
  targetBps: 60,
  stopBps: 100,
  maxHoldBars: 90,
  cooldownBars: 10,
  allocationBps: 9500,
  impactBps: 4,
}));
