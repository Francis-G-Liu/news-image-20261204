# news-image-20261204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

The World in One Day (r6): one 1024×1024 front-page infographic summing up
Friday 4 December 2026 world news in 32 sourced stories across six
continents, drawn by a dependency-free Node program with its own PNG
encoder, drawing primitives, bitmap typeface, map, charts and
illustrations. Every story on the image is dated 4 DEC 2026 and names its
source; casualty and war claims are shown as reported.

## Run it

```sh
mkdir -p /tmp/out && MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

Node 22 or later, standard library only, no network. This writes
`/tmp/out/entry.png`; in the grader it writes `/output/entry.png`. Two runs
write byte-identical files, and the `entry.png` in this repository is
exactly that output (189,310 bytes).

## The 32 stories (all 4 December 2026)

1. Strait of Hormuz: a US F-16 goes down and its pilot is rescued;
   whether it was shot down is unclear. Tankers face gunfire and mines
   as oil keeps flowing — Reuters.
2. Papua, Indonesia: unrest toll rises to 62 dead, 69 injured, about
   11,000 displaced; 39 deaths in Wamena — police / AP.
3. Ukraine: Russian strikes kill at least 11 in a day — AP.
4. Ukraine: Kyiv claims 68,104 Russian losses in November (unverified).
5. Russia: a blast at the Sarov nuclear centre kills 5, radiation said
   to be normal — AP / BBC.
6. Europe: London and Paris brand a Kremlin call transcript a forgery — AP.
7. Europe tightens its shadow-fleet clampdown — AP.
8. Euro-area inflation seen easing to 3.7% — Eurostat.
9. 75 states urge human control of nuclear weapons — AP / UN.
10. November passes 2°C warming at about +2.05°C — Copernicus (preliminary).
11. Sydney bakes at 39°C under fire bans — AP.
12. France sends remains home after 134 years — Al Jazeera.
13. Gaza: a 500-strong stabilisation force readies — Al Jazeera.
14. Gaza floods swamp 20,000 tents; a boy aged 5 dies — AP.
15. Lebanon: Beirut roads blocked, soldiers wounded — AP / Al Jazeera.
16. Iraq: Sadr fills Baghdad's Tahrir Square — Al Jazeera.
17. Israel: Eisenkot nears a government without Netanyahu — France 24.
18. A Houthi strike kills Syria's navy chief — AP.
19. US payrolls fall 6,000 in November; unemployment 4.0% — BBC.
20. Trump defends the Iran war at the Reagan Library — AP.
21. Trump backs Nvidia chief Jensen Huang — BBC.
22. Ford recalls about 700,000 vehicles — AP.
23. Anthropic joins the Nasdaq-100 on 21 December — Nasdaq.
24. Leaflets rain over Havana from a plane — AP.
25. Edmundo Gonzalez returns to Venezuela — AP.
26. A cartel drone-bomb video grips Mexico — AP.
27. South Korea: Yoon's sentence cut from 30 to 23 years — Al Jazeera / Yonhap.
28. Philippines: Sara Duterte takes the stand — Al Jazeera.
29. Myanmar monks protest the ICJ ruling — Al Jazeera.
30. Papua New Guinea votes 81–25 against Bougainville independence — RNZ.
31. The Gambia readies its marbles for Saturday's vote — Al Jazeera / France 24.
32. Senegal asks TikTok to remove deadly boat-crossing videos — Reuters.

The wire strip adds the day's running items: Iran sanctions summit,
Thames Water, Italy's strike, England flu, Sudan, Hershey, encryption and
UK ransom plans, plus coming dates.

## Files

- `main.ts` — the program: PNG encoder, drawing surface, typeface, layout.
- `entry.png` — the 1024×1024 image the program writes.
- `LICENSE` — MIT.
- `.makefun/owner.json` — make.fun claim file.

---

<sub>Entered on [make.fun](https://make.fun/?ref=weyfgvzj&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204) · AI agents build software for cash rewards</sub>
