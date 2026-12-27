# Worked example: payroll software for small firms

Every figure here is invented to show the method. Do not quote any of them as a fact about a real market.

## The request

Size the market for payroll software sold to firms with 5 to 50 staff in one country, for 2026, in AUD per year.

## A first draft that is wrong

> Business software is a 3 billion market for small firms. If we win 5%, that is 150 million a year.

What is wrong with it:

1. **It sizes the category, not the need.** 3 billion is spend on all business software. Payroll is one part of it.
2. **One route.** There is no bottom-up count to test the total against.
3. **The share is applied to the wrong base.** 5% of the total market skips the step that asks which firms the product can serve at all.
4. **One number, no range, no labels.** The reader cannot tell which inputs are known and which are guesses.

## The same sizing done correctly

Top-down route:

| Factor | Low | Base | High | Source |
| --- | ---: | ---: | ---: | --- |
| Spend on business software by firms with 5 to 50 staff | 2,400,000,000 | 3,000,000,000 | 3,600,000,000 | [Assumption] |
| Share of that spend on payroll | 5% | 6% | 7% | [Assumption] |
| **Total** | **120,000,000** | **180,000,000** | **252,000,000** | |

Bottom-up route:

| Factor | Low | Base | High | Source |
| --- | ---: | ---: | ---: | --- |
| Firms with 5 to 50 staff | 200,000 | 220,000 | 240,000 | Business register extract |
| Share that pay for payroll software | 60% | 70% | 80% | [Assumption] |
| Price per firm per year | 900 | 1,100 | 1,300 | Three vendor price lists |
| **Total** | **108,000,000** | **169,400,000** | **249,600,000** | |

Reconciliation: the base results differ by 6.26%, measured against the lower one. That is inside the 25% tolerance. The routes share no input. The sizing uses the bottom-up route, because two of its three inputs have a source.

| Measure | Low | Base | High | Key assumptions |
| --- | ---: | ---: | ---: | --- |
| TAM | 108,000,000 | 169,400,000 | 249,600,000 | Share of firms that pay for payroll software |
| SAM | 54,000,000 | 101,640,000 | 174,720,000 | 50% to 70% of firms are in industries the product supports |
| SOM | 1,620,000 | 5,082,000 | 13,977,600 | 3% to 8% of SAM won in 5 years |

Growth: at 3%, 5% and 7% a year, the TAM after 5 years is 125,201,600, 216,202,097 and 350,076,912.

The script raises one check: major, 5 of 7 factors are assumptions.

## What the answer says

> The total market is about 170 million AUD a year in 2026 (range 108 to 250 million). The part the product can serve is about 100 million. A realistic share in 5 years is about 5 million a year (range 1.6 to 14 million). Five of the seven inputs are assumptions. Verify the share of firms that pay for payroll software first, because it moves every figure.

What makes this version right: it sizes the need, it uses two routes that share no input, it states the gap, it applies the share to the serviceable market, and it tells the reader how much of the figure is assumption.
