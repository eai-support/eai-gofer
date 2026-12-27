---
name: customer-segmentation
description: "Defines needs- or behavior-based customer segments with size, value and priority. Use to choose target customers."
---

# Customer Segmentation

Group customers into segments that need different offers, and choose which to target.

## Input

- Customer data (CRM, transactions, survey results) or qualitative research, plus the business goal.

## Depth

- **Quick view**: the person wants a first cut. Do Method steps 1 to 3 and give segment names, rules and rough sizes. Label the sizes [Estimate].
- **Full segmentation**: the segments will direct offers or sales effort. Do every step, run the script on the customer table, and give the workbook and the customer list.
- **Do not build segments** to audit a split that exists, or to size a market. Use `mece-check` or `market-sizing`.

## Method

1. Choose a basis that predicts behavior: needs, behaviors, or value. Use demographics only if they predict behavior.
2. Choose a method: rules from research (a priori), or clustering when data and code execution allow. State the method. Do not claim clustering you did not run.
3. Aim for 4 to 7 segments. Give each a descriptive name.
4. Profile each segment: size, revenue or profit, growth, needs, behaviors, channels, and pain points.
5. Test each segment: measurable, substantial, accessible, differentiated, actionable.
6. Rank segments by attractiveness and ability to win.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Segment on what predicts behaviour.** Industry, size and age describe who a customer is. Use them only when they change what the customer needs or buys.
2. **Write each segment as a rule on data.** A name with no rule cannot be applied to the next customer. State the fields and the limits.
3. **Leave no customer out.** Customers that match no rule are a gap. Widen a rule, or add a last segment and say what it holds.
4. **Make the rules exclude each other.** When a customer matches two rules, the order decides. Change the rules, or state the order as a decision.
5. **A segment must be large enough to act on.** State the minimum size. Merge a smaller segment unless its value justifies its own offer.
6. **One large segment means the split does not discriminate.** When most customers sit in one segment, split it on a second field.
7. **More than 7 segments is too many.** Merge segments that need the same offer.
8. **Give value, not only count.** A small segment can hold most of the revenue. Show both shares.

## Compute and check

When you have a customer table and can run code, write the segment rules to a JSON file and run the script in this skill's folder:

```bash
node scripts/customer-segmentation.mjs segments.json --out segments.xlsx
```

The header of `scripts/customer-segmentation.mjs` gives the rule format. The table is a CSV or JSON file. The script assigns each customer to one segment. For each segment it prints the count, the share of customers, the value, the share of value and the average value. It writes a workbook with live formulas, and a CSV of customer to segment.

- A `blocker` check means do not present the segmentation. Some customers match no rule.
- Report each `major` check to the reader, or change the rules and run again. Consider each `minor` check.
- Use the script's figures in the answer.

When you cannot run code, or there is no table, give the rules and label each size [Estimate].

Read `references/worked-example.md` before a full segmentation. It shows one segmentation done wrongly and then correctly, with the figures the script returns.

## Output

1. Segment profile table: Segment | Size | Value | Growth | Needs | Behaviors | Channels | Test result.
2. Targeting recommendation with reasons.
3. For a full segmentation where code can run: the workbook and the customer to segment CSV from the script, and its checks.

## Quality bar

- Each customer belongs to exactly one segment.
- Segments differ in what they need, not only in who they are.
- Each segment has a rule on data, a count and a value.
- No `blocker` check remains, and each `major` check is fixed or reported.

## Boundaries

- Not for total market size: use `market-sizing`.
- Not for setting prices per segment: use `pricing-strategy`.
- Not for auditing an existing segmentation: use `mece-check`.
- Not for one segment's journey and pain points: use `customer-journey-map`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
