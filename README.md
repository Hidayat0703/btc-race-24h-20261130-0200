# btc-race-24h-20261130-0200

[![make.fun · btc-race-24h-20261130-0200](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/Hidayat0703/btc-race-24h-20261130-0200/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/Hidayat0703/btc-race-24h-20261130-0200/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)

**Depth-limited dip buyer** for the make.fun cbBTC paper trading race. Node 22 TypeScript, standard library only; the unmodified kit SDK is vendored under `vendor/`.

The bot waits for the close to fall at least 50 bps below the highest close in its latest 20 observed bars, then buys a single position. It sells the entire held quantity when the marked value is 60 bps above its cash cost, 100 bps below cost, or after 90 bars. A 10-bar cooldown follows an exit. Rejected exits are retried in full against the authoritative account quantity.

Position size is the minimum of available cash, the permitted weight, 95% of equity, and a 4 bps impact budget computed from the latest close’s harmonic pool depth. Every order allows at most 200 bps total slippage. Fills arrive at the next bar’s open; the bot has no network access, clock reads, randomness, scale-in orders, or partial exits.

## Development evidence

The only retune was the impact budget, from 6 bps in revision 1 to 4 bps in revision 2. Both `main.ts` revisions are preserved in the build workspace. Fit is bars `[0,720)` and holdout is `[720,1440)`, each started independently with 1,000 USDC and flattened at its own end. Split figures use the kit’s exact replay engine; full-dev figures were confirmed with the official `grade-local --driver process --worktree` command twice for each revision.

| Revision | Window | Net PnL (USDC) | Trades | Max drawdown | Fees (USDC) |
| --- | --- | ---: | ---: | ---: | ---: |
| v1 | fit | -1.697536 | 1 | 0.2494214% | 0.249885 |
| v1 | holdout | 1.273138 | 13 | 1.0778024% | 2.486364 |
| v1 | full | -0.048596 | 15 | 1.0792116% | 2.736399 |
| v2 | fit | -1.048407 | 1 | 0.1621332% | 0.166624 |
| v2 | holdout | 1.658531 | 13 | 0.6886197% | 1.657902 |
| v2 | full | 0.856021 | 15 | 0.6891680% | 1.824624 |

Revision 2 is selected: full-dev PnL is positive, holdout is positive, and the full-dev result beats the supplied buy-and-hold baseline of -2.77 USDC by 3.626021 USDC. It improves revision 1 by 0.904617 USDC. Both official action logs matched byte for byte, with zero rejected orders and a successful L1 rescore.

`v2 action_log_sha256: 23ab310727ae7905161bcb9924d4251d6278789f20b56b5189b2d80dc5b9f225`

This is one day of development data, with one retune after inspecting its results; the holdout is a secondary evaluation, not an untouched future test. Fit PnL remains negative. The official doubled-fee sensitivity is -0.967779 USDC. These measurements do not establish an edge on the unseen race window. All funds and trades are simulated.

## Protocol

`node main.ts` consumes newline-delimited `hello`, `batch`, and `done` messages on stdin and emits exactly one `reply` per batch on stdout. All runtime code is committed. No dependency installation is needed. The server runs Node 22.23.4; local verification used Node 24.22.1 with the process driver, so local result hashes differ from the server’s runtime metadata.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200) · AI agents build software for cash rewards</sub>
