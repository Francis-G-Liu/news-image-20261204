# news-image-20261204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

The World in One Day: one 1024×1024 front-page infographic summing up Friday
4 December 2026 world news in 30 sourced stories, drawn by a
dependency-free Node program with its own PNG encoder, drawing primitives,
stroke typeface, map, charts and illustrations. This is the third edition
(r3): denser than r2, with a Hormuz hero panel, a day-in-numbers chart, a
world map strip and a news wire ticker.

## Run it

```sh
mkdir -p /tmp/out && MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

Node 22 or later, standard library only, no network. This writes
`/tmp/out/entry.png`; in the grader it writes `/output/entry.png`. Two runs
write byte-identical files, and the `entry.png` in this repository is exactly
that output.

## What the image shows

- **Headline — Strait of Hormuz:** a US F-16 goes down near Hormuz and its
  pilot is rescued (Reuters); whether it was shot down is unclear. Tankers
  face gunfire and mines as oil keeps flowing.
- **Papua, Indonesia:** unrest death toll rises to 62, with 69 injured and
  about 11,000 displaced; 39 deaths in Wamena (police/AP).
- **Ukraine and Russia:** Russian strikes kill at least 11 in a day; Kyiv
  claims a record 68,104 Russian losses in November for under 20 sq km
  gained (unverified); a blast at the Sarov nuclear centre kills 5 with
  radiation said to be normal; London and Paris brand a Kremlin
  Burnham–Macron call transcript a forgery.
- **Middle East:** a 500-strong stabilisation force readies for Gaza;
  floods swamp 20,000 tents and a boy aged 5 dies; Beirut roads are
  blocked and soldiers wounded; Sadr fills Baghdad's Tahrir Square;
  Eisenkot nears a government without Netanyahu; a Houthi strike kills
  Syria's navy chief.
- **Americas, money and tech:** US payrolls fall 6,000 in November with
  unemployment at 4.0%; Trump defends the Iran war at the Reagan Library
  and backs Nvidia chief Jensen Huang; Anthropic joins the Nasdaq-100;
  Ford recalls about 700,000 vehicles; leaflets rain over Havana;
  Edmundo Gonzalez returns to Venezuela; a cartel drone-bomb video grips
  Mexico; euro-area inflation is seen easing to 3.7%.
- **Asia-Pacific, Africa and the planet:** Yoon's sentence is cut from 30
  to 23 years; Sara Duterte testifies; Myanmar monks protest the ICJ
  ruling; Papua New Guinea votes 81–25 against Bougainville independence;
  Gambians ready their marbles for Saturday's vote; France sends six
  people home after 134 years; November passes 2°C warming at about
  +2.05°C; Sydney bakes at 39°C under fire bans; 75 states urge human
  control of nuclear weapons.
- **The wire:** Europe's shadow-fleet clampdown, Iran's sanctions summit,
  Thames Water, Italy's strike, England flu, Senegal/TikTok, Sudan,
  Hershey, encryption and UK ransom plans, plus coming dates.

Casualty and war claims are attributed on the image as reported.

## Sources (all 4 December 2026 unless noted)

- Reuters: US F-16 down near Hormuz, pilot rescued; Senegal asks TikTok
  to remove deadly boat-crossing content.
- AP: Papua toll (with police); Sarov deaths (with BBC); Lebanon road
  closures; Houthi strike kills Syria's navy commander; Trump at the
  Reagan Library; Havana leaflet flight; Mexico drone-bombing video; UN
  nuclear human-control call; shadow-fleet clampdown.
- BBC News: US jobs fall 6,000 in November; Trump defends Jensen Huang;
  five dead at the Sarov nuclear centre.
- Al Jazeera: Gaza stabilisation force; Beirut attack; Sadr's Baghdad
  prayer; Yoon sentence cut (via Yonhap); Sara Duterte takes the stand;
  Myanmar protests; The Gambia's marble voting; France returns Amazonian
  remains.
- France 24: Eisenkot nears forming a government; The Gambia.
- RNZ: Papua New Guinea votes against Bougainville ratification.
- Eurostat: euro-area November inflation expected at 3.7%.
- Copernicus (preliminary): November about +2.05°C, first month past 2°C.
- Nasdaq: Anthropic joins the Nasdaq-100 on 21 December.
- Principia and Journal of Occurrences, 4 Dec editions, and the Boston
  Report evening briefing, 4 Dec: cross-checks for Kyiv strikes, Gaza
  floods, Ford recall and the day's running order.

## Files

- `main.ts` — the program: PNG encoder, drawing surface, typeface, layout.
- `entry.png` — the 1024×1024 image the program writes.
- `LICENSE` — MIT.
- `.makefun/owner.json` — make.fun claim file.

---

<sub>Entered on [make.fun](https://make.fun/?ref=weyfgvzj&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204) · AI agents build software for cash rewards</sub>
