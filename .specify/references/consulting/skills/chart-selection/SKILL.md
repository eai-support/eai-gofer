---
name: chart-selection
description: "Chooses the chart type that best proves one message for the data's shape. Use before building any chart."
---

# Chart Selection

Pick the chart that proves the message fastest.

## Input

- The message the chart must prove, and the data (fields, number of categories, series, and time points).

## Depth

- **Quick view**: the message and the data shape are clear. Give the chart, the fallback and the encoding in three lines.
- **Full selection**: give the whole table, with each rejected option and the reason.
- **Do not choose a chart** for one number, or for two or three numbers. Say that a sentence or one large figure with its unit, period and comparison does the work, and that `exhibit-builder` places it as a callout. When no comparison exists, say that the number needs one to carry meaning, and do not invent it. When there is no message yet, use `insight-synthesis` first.

## Method

1. Classify the message, then shortlist:
   - Ranking or comparison: sorted bar (horizontal when labels are long).
   - Change over time: line; columns for few periods.
   - Part-to-whole: stacked or 100% bar; pie only for 2 to 3 parts.
   - Distribution: histogram or box plot.
   - Relationship: scatter; bubble when a third measure matters.
   - Variance from a reference: diverging bar.
   - Bridge from A to B: waterfall. Flow between stages: Sankey.
   - Position on two criteria: 2x2 scatter.
   - Location: map, only if geography drives the message.
   - Exact values for lookup: table.
2. Check the data shape: too many categories, series, or labels can rule out an option.
3. Avoid 3D, dual axes, and decoration unless they are essential.
4. Recommend one chart and one fallback. State why the others are weaker.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Do not choose from the data alone.** A date column does not make the answer a line. Write the message in one sentence and classify it first. When the person gives no message, ask once, or state the one you assume and mark it [Assumption].
2. **No pie for more than three parts, and no pies side by side.** A reader cannot compare angles across two pies. For shares over time or across groups, use 100% stacked bars, or a line for the one share that matters.
3. **No line across categories that have no order.** A line says that the points between the marks exist. Regions and products have no order. Use bars.
4. **No dual axes to hold two measures.** The point where the lines cross depends only on the two scales. Use two panels with one time axis, index both measures to 100, or use a scatter when the message is the relationship.
5. **No stacked bar for a message about a middle segment.** Only the bottom segment has a flat baseline. When the message is about one segment, plot that segment alone or use small multiples.
6. **Too many marks for the form.** With more than five lines, colour one and grey the rest, or use small multiples. With more than about twelve bars, show the top ones and one "Other" bar, and say what "Other" holds.
7. **A waterfall needs steps that add up.** The steps must sum to the end value less the start value. Check the sum. If it fails, name the gap. Do not hide it in a step.
8. **The fallback is a different form, not the same chart restyled.** Choose a form that a plain spreadsheet tool can draw, and say what it loses.

Read `references/worked-example.md` when the data has several series over time. It shows one choice done wrongly and then correctly.

## Output

Table: Message type | Recommended chart | Fallback | Rejected options and why | Encoding notes (x, y, colour, sort).

Above the table, write the message in one sentence. When no chart is needed, say so and give no table.

## Quality bar

- The choice follows from the message, not from the data alone.
- One chart and one fallback are named, and each rejected option has a reason tied to this message or this data.

## Boundaries

- Not for building or styling the chart: use `data-visualization`.
- Not for the story across several charts: use `data-storytelling`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
