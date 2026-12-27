---
name: value-chain
description: "Maps a firm's primary and support activities with cost and value drivers. Use to find advantage and leakage inside a firm."
---

# Value Chain

Show where the business spends money and creates value, activity by activity.

## Input

- The business model, cost data by function if available, and performance data.

## Depth

- **Quick view**: the person wants a first picture today. List the activities with an estimated cost share and a rating for each. Label every estimate.
- **Full analysis**: the chain will support a decision. Do every step, run the script, and give the workbook.
- **Do not map a value chain** when the question is whether one strength will last (use `vrio-analysis`), or how one process runs step by step (use `process-mapping`). Say so.

## Method

1. List activities. Start from Porter's chain and adapt it to the industry:
   - Primary: inbound logistics, operations, outbound logistics, marketing and sales, service.
   - Support: firm infrastructure, people, technology, procurement.
2. For each activity, record cost share (%), main cost drivers, and main value drivers.
3. Compare performance with a benchmark where data exists.
4. Mark each activity: source of advantage, at parity, or leakage.
5. Note linkages, where one activity's choices change another's cost or value.
6. Pick the top 3 opportunities to cut cost or add differentiation.

## Judgment rules

Check each one before you present.

1. **An activity is work, not a department.** The ledger gives cost by department, so a first draft lists Operations, IT and Finance. Move each cost to the work it pays for. A driver's wage belongs to delivery, whoever employs the driver.
2. **Split the biggest block.** An activity with half the cost hides where the money goes. Break it into its main steps until no activity dominates.
3. **Reconcile to the accounts.** Shares of the listed activities always add to 100%, so they prove nothing. Take the total from the accounts and show the cost that is in no activity.
4. **A rating is a comparison.** "Strong" by the client's own account is an opinion. Name the measure, the client's figure, the competitor's figure and the source. Benchmark the largest activity first.
5. **No firm leads everywhere.** A chain that is all advantage was rated from inside. Expect most cost to sit at parity, and look for the leakage.
6. **Weigh each rating by its cost.** Three small advantages do not offset one large leakage. Report the share of cost under each rating, not the count of activities.
7. **A high cost may buy value.** A unit cost above the benchmark may pay for a value driver, such as a faster delivery promise. Check the value side before you call it leakage.
8. **An opportunity names a driver.** "Cut last-mile cost" is a wish. "Halve second delivery attempts" can be done and measured.

## Compute and check

When you can run code, write the activities to a JSON file and run the script in this skill's folder:

```bash
node scripts/value-chain.mjs chain.json --out value-chain.xlsx
```

The header of `scripts/value-chain.mjs` gives the input format. The script computes each activity's share of cost, and the share of cost rated a source of advantage, at parity and leakage. It checks that the activities add up to the stated total, that each rating has evidence, that the ratings differ, that the largest activity has a benchmark, that a rating agrees with its benchmark figures, and that no activity reads as a department. It writes a workbook with the shares as live formulas.

- A `blocker` finding means do not present the chain.
- Report each `major` finding to the reader, or fix it.
- A `minor` finding is a point to consider.

The script cannot judge whether a rating is right, and it does not see linkages. That stays with you.

When you cannot run code, add the costs by hand and apply the same checks, one activity at a time.

Read `references/worked-example.md` before a full analysis. It shows one chain done wrongly and then correctly.

## Output

1. Table: Activity | Primary or support | Cost share | Cost drivers | Value drivers | Vs. benchmark | Advantage, parity, or leakage.
2. Top opportunities with expected effect.
3. For a full analysis where code can run: the workbook from the script, and its findings.

## Quality bar

- Cost shares add to about 100%, or the gap is explained.
- Drivers are specific enough to act on.
- The script reports no finding above minor.

## Boundaries

- Not for testing if a strength is sustainable: use `vrio-analysis`.
- Not for mapping one process step by step: use `process-mapping`.
- Not for designing the future organisation: use `operating-model`.
- Not for finding AI uses: use `ai-opportunity-scan`.
- Hand off to: `swot-analysis`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
