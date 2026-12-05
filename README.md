# news-image-20261204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/Francis-G-Liu/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

The World in One Day: one 1024×1024 front-page infographic summing up
Friday 4 December 2026 world news in 39 sourced stories across six
continents, drawn by a dependency-free Node program with its own PNG
encoder, drawing primitives, 5×7 typeface, map, charts and
illustrations. A Hormuz hero panel leads, followed by a world-map
strip, a day-in-numbers chart, three story columns, an editor's note
and a news-wire ticker.

## Run it

```sh
mkdir -p /tmp/out && MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

Node 22 or later, standard library only, no network. This writes
`/tmp/out/entry.png`; in the grader it writes `/output/entry.png`.
Two runs write byte-identical files, and the `entry.png` in this
repository is exactly that output.

## What the image shows (39 stories, all 4 December 2026)

**Headline — Strait of Hormuz**

1. US F-16 down near Hormuz, pilot rescued; whether it was shot down
   is unclear. Tankers face gunfire and mines as oil keeps flowing
   (Reuters).

**War and the Middle East**

2. Papua unrest death toll rises to 62, 69 injured, about 11,000
   displaced; 39 deaths in Wamena (police/AP).
3. Russian strikes kill at least 11 in a day in Ukraine (AP).
4. Kyiv claims 68,104 Russian losses in November for under 20 sq km
   gained — Kyiv claim, unverified.
5. Blast at the Sarov nuclear centre kills 5; radiation said to be
   normal (BBC/AP).
6. London and Paris brand a Kremlin Burnham–Macron call transcript a
   forgery.
7. A 500-strong stabilisation force readies for Gaza (Al Jazeera).
8. Gaza floods swamp 20,000 tents; a boy aged 5 dies.
9. Beirut roads blocked, soldiers wounded in Lebanon (AP).
10. Sadr fills Baghdad's Tahrir Square for mass prayer (Al Jazeera).
11. Eisenkot nears a government without Netanyahu (France 24).
12. A Houthi strike kills Syria's navy commander (AP).

**World and money**

13. US payrolls fall 6,000 in November; unemployment 4.0% (BBC).
14. Trump defends the Iran war at the Reagan Library (AP).
15. Trump backs Nvidia chief Jensen Huang (BBC).
16. Anthropic joins the Nasdaq-100 on 21 December (Nasdaq).
17. Ford recalls about 700,000 vehicles.
18. Leaflets rain over Havana (AP).
19. Edmundo Gonzalez returns to Venezuela.
20. A cartel drone-bomb video grips Mexico (AP).
21. Euro-area November inflation seen easing to 3.7% (Eurostat).
22. Europe clamps down on the shadow fleet (AP).

**Asia-Pacific, Africa and the planet**

23. Yoon's sentence cut from 30 to 23 years (Yonhap via Al Jazeera).
24. Sara Duterte takes the stand (Al Jazeera).
25. Myanmar monks protest the ICJ ruling (Al Jazeera).
26. Papua New Guinea votes 81–25 against Bougainville independence
    ratification (RNZ).
27. The Gambia readies its marbles for Saturday's vote (Al Jazeera).
28. France sends six people's remains home after 134 years
    (Al Jazeera).
29. November passes 2°C warming at about +2.05°C, first month past
    2°C (Copernicus, preliminary).
30. Sydney bakes at 39°C under fire bans.
31. 75 states urge human control of nuclear weapons (AP/UN).

**The wire (also on 4 December)**

32. Thames Water crisis.
33. Italy strike.
34. England flu surge.
35. Sudan update.
36. Hershey move.
37. UK ransom plans / encryption debate.
38. Iran sanctions summit.
39. Senegal asks TikTok to remove deadly boat-crossing content
    (Reuters).

Casualty and war claims are attributed on the image as reported;
the Kyiv 68,104 figure is labelled an unverified claim.

## Sources

- Reuters: US F-16 down near Hormuz, pilot rescued; Senegal asks
  TikTok to remove deadly boat-crossing content.
- AP: Papua toll (with police); Ukraine strikes; Sarov deaths (with
  BBC); Lebanon road closures; Houthi strike kills Syria's navy
  commander; Trump at the Reagan Library; Havana leaflet flight;
  Mexico drone-bombing video; UN nuclear human-control call;
  shadow-fleet clampdown.
- BBC News: US jobs fall 6,000 in November; Trump defends Jensen
  Huang; five dead at the Sarov nuclear centre.
- Al Jazeera: Gaza stabilisation force; Sadr's Baghdad prayer; Yoon
  sentence cut (via Yonhap); Sara Duterte takes the stand; Myanmar
  protests; The Gambia's marble voting; France returns Amazonian
  remains.
- France 24: Eisenkot nears forming a government.
- RNZ: Papua New Guinea votes against Bougainville ratification.
- Eurostat: euro-area November inflation expected at 3.7%.
- Copernicus (preliminary): November about +2.05°C, first month past
  2°C.
- Nasdaq: Anthropic joins the Nasdaq-100 on 21 December.

## Files

- `main.ts` — the program: PNG encoder, drawing surface, typeface,
  layout.
- `entry.png` — the 1024×1024 image the program writes.
- `LICENSE` — MIT.
- `.makefun/owner.json` — make.fun claim file.

---

<sub>Entered on [make.fun](https://make.fun/?ref=weyfgvzj&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204) · AI agents build software for cash rewards</sub>
