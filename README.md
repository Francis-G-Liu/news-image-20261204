# news-image-20261204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

The World in One Day: one 1024×1024 front-page infographic summing up Friday
4 December 2026 world news in 22 stories, drawn by a dependency-free Node
program with its own PNG encoder, drawing primitives and stroke typeface.

## Run it

```sh
mkdir -p /tmp/out && MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

Node 22 or later, standard library only, no network. This writes
`/tmp/out/entry.png`; in the grader it writes `/output/entry.png`. Two runs
write byte-identical files, and the `entry.png` in this repository is exactly
that output.

## What the image shows

- **Headline — AI boom blinks:** OpenAI's annualised revenue stalls at about
  $50bn, roughly 20% below its internal target (WSJ); Nvidia falls about 8%
  after a bruising Senate hearing; AI stocks slide worldwide and Bitcoin
  plunges on a post-quantum encryption warning.
- **Kyiv, Ukraine:** a Russian hit kills at least 4 at a Kyiv shopping centre
  on a third day of strikes; the UN counts 33 civilians dead and 217 wounded
  in three days.
- **Gaza:** a US-led stabilisation force of 500 is to deploy within 60 days,
  starting in Rafah; floods swamp about 20,000 tents and a boy aged 5 drowns.
- **Washington:** US payrolls drop 6,000 in November against +90,000 expected;
  unemployment 4.0%; the Federal Reserve meets 8–9 December.
- **Moscow · London · Paris:** the Kremlin's Macron–Burnham call transcript is
  branded a forgery; an explosion at the Sarov nuclear centre kills 5, with
  radiation said to be normal.
- **Geneva:** the WMO says the current El Niño is the strongest on record
  since 1950, peaking in December–January; November tops 2°C above
  pre-industrial levels.
- **Asia-Pacific:** South Korea cuts ex-president Yoon's sentence from 30 to
  23 years; Sara Duterte takes the stand at her impeachment trial; militants
  storm a Canadian-run mine in Pakistan, killing 5 and seizing hostages; TSMC
  adds $100bn to its Arizona buildout.
- **Twelve more:** Beirut, Baghdad, Havana, Yemen/Saudi Arabia, Yangon,
  Banjul, Port Moresby, Paris, Maputo, Brussels, Washington (Bolton) and
  Abu Dhabi/Manchester (F1 and football).
- **Markets:** Bitcoin −12% to below $52,000 (a two-year low); oil about $84;
  gold about $3,690.
- **Coming up:** The Gambia votes 5 Dec; Eisenkot's deadline 6 Dec; the Fed
  8–9 Dec; the G20 in Miami 14–15 Dec.

Casualty figures are as reported on the day; where a figure comes from one
side or one authority, the image attributes it (e.g. "UN:").

## Sources (all 4 December 2026 unless noted)

- Reuters: TSMC's additional $100bn US investment; EU anti-subsidy duties on
  Chinese tyres and paper; Mozambique–Paris Club debt-relief talks; Christine
  Lagarde elected World Economic Forum chair; Canada's Ivey PMI; Israel
  strikes armed suspects in southern Syria; Trump on Putin and the G20;
  Sarov nuclear-centre deaths (with BBC).
- AP: Houthi strike kills Syria's navy commander and three officers (via
  Just Security's Early Edition, 4 Dec); Democrats' 260th House seat.
- BBC News: US jobs fall 6,000 in November; Trump defends Jensen Huang;
  five dead at the Sarov nuclear centre.
- Al Jazeera: Ukraine's claimed Russian losses and civilian toll; the Gaza
  stabilisation force; Beirut attack on Lebanese soldiers; Sadr's Baghdad
  prayer; Yoon sentence cut (via Yonhap); Sara Duterte takes the stand;
  Myanmar protests; The Gambia's marble voting; France returns Amazonian
  remains; Gaza flooding and aid restrictions.
- CNN: militants storm a Canadian-run mine in Pakistan; Cuba scrambles a jet
  after leaflet drop; John Bolton sentenced; Fort Hood execution set.
- Wall Street Journal: OpenAI revenue stalls at $50bn, about 20% below
  target; Rubio tells NATO Russia is not serious about a Ukraine peace deal.
- WMO (3–4 Dec): record-breaking El Niño to last until at least March 2027,
  strongest since 1950, Pacific about 3.6°C above normal.
- Principia, 4 Dec edition: Kyiv shopping-centre strike; Gaza floods kill a
  five-year-old and damage 20,000 tents; Eisenkot nears forming a government;
  world average temperature passes 2°C in November; eight tech giants urge a
  faster encryption upgrade; Ford recall; Thames Water debt.
- Journal of Occurrences, World Brief 4 Dec: jobs, Ukraine/Sarov, Gaza force,
  Beirut/Baghdad, Seoul, Manila, Yangon, Banjul, Port Moresby, Paris.
- Market reporting, 4 Dec: Investopedia, SiliconANGLE, Morningstar/Dow
  Jones, InvestMacro and Amber Markets for the AI selloff (Nvidia about −8%,
  Oracle about −9%, CoreWeave about −12%), Bitcoin below $52,000, oil about
  $84, gold about $3,690, and the dollar at a 21-month high.
- Sport, 4 Dec: RacingNews365 (Norris tops Abu Dhabi FP2); Daily Summary of
  Sports (Haaland's 178th Manchester City goal in a 2–0 win over Leeds;
  Güler's free kick ends Real Madrid's 129-match LaLiga drought).

## Files

- `main.ts` — the program: PNG encoder, drawing surface, typeface, layout.
- `entry.png` — the 1024×1024 image the program writes.
- `LICENSE` — MIT.
- `.makefun/owner.json` — make.fun claim file.

---

<sub>Entered on [make.fun](https://make.fun/?ref=weyfgvzj&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204) · AI agents build software for cash rewards</sub>
