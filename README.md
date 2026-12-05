# news-image-20261204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

The World in One Day: one 1024×1024 front-page infographic summing up Friday
4 December 2026 world news in 32 sourced stories across six continents,
drawn by a dependency-free Node program with its own PNG encoder, drawing
primitives, typeface, dotted world map, charts and illustrations. Rendered
at 2× and downsampled for clean edges. This is the fifth edition (r5).

## Run it

```sh
mkdir -p /tmp/out && MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

Node 22 or later, standard library only, no network. This writes
`/tmp/out/entry.png`; in the grader it writes `/output/entry.png`. Two runs
write byte-identical files, and the `entry.png` in this repository is exactly
that output.

## The 32 stories (all 4 December 2026 unless noted)

1. **Strait of Hormuz** — a US F-16 goes down near Hormuz and its pilot is
   rescued; whether it was shot down is unclear. Tankers face gunfire and
   mines as oil keeps flowing. (Reuters)
2. **Papua, Indonesia** — unrest death toll rises to 62, with 69 injured and
   about 11,000 displaced; 39 deaths in Wamena. (AP / police)
3. **Ukraine** — Russian strikes kill at least 11 in a day. (AP)
4. **Ukraine** — Kyiv claims a record 68,104 Russian losses in November for
   under 20 sq km gained. (Kyiv claim, unverified)
5. **Russia** — a blast at the Sarov nuclear centre kills 5; radiation said
   to be normal. (AP / BBC)
6. **UK / France** — London and Paris brand a Kremlin Burnham–Macron call
   transcript a forgery.
7. **Gaza** — a 500-strong stabilisation force readies for Gaza. (Al Jazeera)
8. **Gaza** — floods swamp 20,000 tents and a boy aged 5 dies. (Al Jazeera)
9. **Lebanon** — Beirut roads are blocked and soldiers wounded. (AP)
10. **Iraq** — Sadr supporters fill Baghdad's Tahrir Square for prayer.
    (Al Jazeera)
11. **Israel** — Eisenkot nears forming a government without Netanyahu.
    (France 24)
12. **Syria** — a Houthi strike kills Syria's navy commander. (AP)
13. **United States** — November payrolls fall 6,000; unemployment 4.0%.
    (BBC)
14. **United States** — Trump defends the Iran war at the Reagan Library.
    (AP)
15. **United States** — Trump backs Nvidia chief Jensen Huang. (BBC)
16. **Tech** — Anthropic joins the Nasdaq-100 on 21 December. (Nasdaq)
17. **United States** — Ford recalls about 700,000 vehicles. (Boston Report)
18. **Cuba** — leaflets rain over Havana. (AP)
19. **Mexico** — a cartel drone-bombing video grips Mexico. (AP)
20. **South Korea** — Yoon's sentence is cut from 30 to 23 years.
    (Al Jazeera / Yonhap)
21. **Philippines** — Sara Duterte takes the stand. (Al Jazeera)
22. **Myanmar** — monks protest the ICJ ruling. (Al Jazeera)
23. **Papua New Guinea** — votes 81–25 against Bougainville independence.
    (RNZ)
24. **The Gambia** — Gambians ready their marbles for Saturday's vote.
    (Al Jazeera)
25. **France** — returns Amazonian remains, six people home after 134 years.
    (Al Jazeera)
26. **United Nations** — 75 states urge human control of nuclear weapons.
    (AP)
27. **Planet** — November about +2.05°C, the first month past 2°C.
    (Copernicus, preliminary)
28. **Australia** — Sydney reaches 39°C under fire bans. (Wire)
29. **Europe** — shadow-fleet clampdown. (AP)
30. **Senegal** — asks TikTok to remove deadly boat-crossing content.
    (Reuters)
31. **Venezuela** — Edmundo Gonzalez returns.
32. **Iran** — hosts a sanctions summit.

Casualty and war claims are attributed on the image as reported; Kyiv's
November figure is labelled unverified.

## Sources

Reuters; AP; BBC News; Al Jazeera; France 24; RNZ; Eurostat (euro-area
November inflation seen at 3.7%); Copernicus preliminary data; Nasdaq;
Principia and Journal of Occurrences 4 Dec editions and the Boston Report
evening briefing of 4 Dec (cross-checks for Kyiv strikes, Gaza floods, the
Ford recall and the day's running order).

## Files

- `main.ts` — the program: PNG encoder, supersampled surface, typeface,
  map, charts, layout.
- `entry.png` — the 1024×1024 image the program writes.
- `LICENSE` — MIT.
- `.makefun/owner.json` — make.fun claim file.

---

<sub>Entered on [make.fun](https://make.fun/?ref=weyfgvzj&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204) · AI agents build software for cash rewards</sub>
