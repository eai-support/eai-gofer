# Worked example: a site services group

The figures are invented to show the method. Revenue is in AUD million.

## The request

A group has six business units and one capital budget. The chief executive asks which units to invest in, which to hold and which to leave. The group agreed a nine-box matrix: business strength against market attractiveness, each scored from 1 to 5.

## A first draft that is wrong

> Equipment hire is our largest and oldest unit, so it is the star: invest. Remote monitoring is small: hold. Scaffolding and crane hire are core to our history: hold. Each unit was scored out of 5 on strength and attractiveness, and all six are in the middle or upper cells.

What is wrong with it:

1. **No criteria and no weights.** One score for each axis hides what was judged. Another person cannot repeat it.
2. **No basis for a score.** Nothing shows the data behind a number.
3. **Roles come from size and history.** Equipment hire is large, but its market grows 2% a year. Remote monitoring is small, but its market is the most attractive.
4. **No thresholds.** "Middle or upper" has no stated line, so no unit can be shown to be weak.
5. **No view of where the revenue sits.** It does not say how much of the group is in weak cells.

## The same matrix done correctly

The criteria and weights were fixed before scoring.

| Axis | Criterion | Weight |
| --- | --- | ---: |
| x: Business strength | Relative market share | 0.40 |
| x: Business strength | Margin against peers | 0.35 |
| x: Business strength | Customer retention | 0.25 |
| y: Market attractiveness | Market growth | 0.40 |
| y: Market attractiveness | Profit pool | 0.30 |
| y: Market attractiveness | Low rivalry | 0.30 |

Scores, in the order of the criteria above. Each has a basis in the input file, for example "1.6 times the next rival, 2026 industry report".

| Unit | Revenue | Strength scores | Attractiveness scores |
| --- | ---: | --- | --- |
| Equipment hire | 210 | 5, 4, 4 | 2, 4, 2 |
| Site services | 140 | 3, 3, 4 | 3, 3, 3 |
| Remote monitoring | 35 | 2, 3, 3 | 5, 4, 4 |
| Scaffolding | 90 | 2, 2, 3 | 2, 2, 1 |
| Training academy | 25 | 4, 5, 4 | 3, 2, 4 |
| Crane hire | 100 | 3, 3, 2 | 1, 2, 2 |

One item of the input file:

```json
{ "name": "Scaffolding", "size": 90, "scores": {
  "x": { "Relative market share": { "score": 2, "basis": "0.4 times the leader" }, "Margin against peers": { "score": 2, "basis": "EBIT 3% against 6%" }, "Customer retention": { "score": 3, "basis": "79% renewed" } },
  "y": { "Market growth": { "score": 2, "basis": "1% a year" }, "Profit pool": { "score": 2, "basis": "Thin margins across the market" }, "Low rivalry": { "score": 1, "basis": "Many local rivals, price only" } } } }
```

What the script returns. The thresholds split the scale evenly, at 2.33 and 3.67 on each axis. A cell is written strength / attractiveness.

| Unit | Strength (x) | Attractiveness (y) | Cell | Starting role | Rank | Share of revenue |
| --- | ---: | ---: | --- | --- | ---: | ---: |
| Training academy | 4.35 | 3.00 | High / Medium | Invest | 1 | 4.17% |
| Equipment hire | 4.40 | 2.60 | High / Medium | Invest | 2 | 35.00% |
| Remote monitoring | 2.60 | 4.40 | Medium / High | Invest | 3 | 5.83% |
| Site services | 3.25 | 3.00 | Medium / Medium | Select | 4 | 23.33% |
| Crane hire | 2.75 | 1.60 | Medium / Low | Harvest or exit | 5 | 16.67% |
| Scaffolding | 2.25 | 1.70 | Low / Low | Harvest or exit | 6 | 15.00% |

| Cell | Units | Revenue | Share of revenue |
| --- | ---: | ---: | ---: |
| High / Medium | 2 | 235 | 39.17% |
| Medium / High | 1 | 35 | 5.83% |
| Medium / Medium | 1 | 140 | 23.33% |
| Medium / Low | 1 | 100 | 16.67% |
| Low / Low | 1 | 90 | 15.00% |

The other four cells are empty. The script raises one check: major, Scaffolding is within 0.2 of a cell boundary. Its strength score of 2.25 is 0.08 under the threshold of 2.33.

## The answer to the chief executive

- **Invest:** Training academy, Equipment hire and Remote monitoring. Remote monitoring holds 5.83% of revenue in the most attractive market: it is the growth unit. Equipment hire funds it.
- **Select:** Site services. Hold, and invest only where a contract improves its share.
- **Harvest or exit:** Crane hire and Scaffolding. Together they hold 31.67% of revenue in unattractive markets.
- **Not robust:** Scaffolding sits 0.08 under a boundary on strength. One more point on customer retention moves it to Medium / Low. The role is the same in both cells, so the finding holds.
- **Balance:** 39.17% of revenue is in the High / Medium cell and can fund growth. No unit is in the High / High cell.

What makes this version right: the criteria and weights were fixed before scoring and sum to 1 on each axis, each score has a basis, the thresholds are stated, the unit near a boundary is named and tested, and the roles follow from the cells and not from size or history.
