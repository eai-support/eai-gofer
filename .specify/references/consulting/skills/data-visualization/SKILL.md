---
name: data-visualization
description: "Builds an accessible chart as code or a portable spec with correct encoding and labels. Use to render a chosen chart."
---

# Data Visualization

Build the chart correctly, so it is honest, readable, and accessible.

## Input

- The data, the chart type (from `chart-selection`), and the message.

## Depth

- **Quick view**: the chart type and the data are given. Draw the chart with the defaults below, and return it with the alt text and the data table.
- **Full build**: emphasis notes or a brand palette exist. Apply them, then check the chart against every judgment rule.
- **Do not draw the chart** when no chart type or no message is given. Use `chart-selection` first. If the person wants a chart now, state the type you assume and mark it [Assumption].

## Method

1. Apply the encoding from `chart-selection`. Sort categories by value unless order has meaning.
2. Scales: start bar axes at zero. A line axis may start above zero if it is labelled.
3. Label directly on the chart where possible instead of a legend.
4. Format numbers: units, thousands separators, consistent decimals, and currency.
5. Colour: one accent for the focus (from `data-storytelling` emphasis notes if given) and neutral grey for the rest. Use a colour-blind-safe palette.
6. Accessibility: text contrast of at least 4.5 to 1, and alt text that states the message and key values.
7. Remove chart junk: heavy gridlines, borders, shadows, and 3D.
8. Deliver in the best format available:
   - If code execution is available: write the plotting code, run it, and return the image and the code.
   - If not: return the data table, a one-paragraph description of the chart, and an optional Vega-Lite JSON spec that compatible tools can render.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A bar axis that starts above zero exaggerates.** The length of a bar is its value. When the differences are too small to see from zero, draw a dot plot or plot the difference, and say so. Do not cut the axis, even when asked: explain why.
2. **A cut line axis must say where it starts.** Name the start value on the axis or in a note, and in the alt text.
3. **Do not draw two y-axes with different scales.** Draw two panels that share the time axis, or index both series to 100. Say what you changed and why.
4. **Every axis and label carries its unit and period.** "4.2" alone fails. Write "USD 4.2m, FY2025". Use the same number of decimals for one measure.
5. **Unequal time steps are not equal distances.** Years 2020, 2021, 2023 and 2025 on a category axis bend the slope. Use a true time scale. Leave a missing period as a gap. Do not fill it in and do not draw it as zero.
6. **Colour is never the only signal, and there is one accent.** Red against green fails for colour-blind readers. Add a direct label. When every series has a strong colour, nothing has the focus.
7. **Alt text states the message, not the chart type.** "Bar chart of revenue by region" fails. Give the message and the two or three values that prove it, with units.
8. **The chart shows the data given, and nothing else.** Each value on the chart equals the value in the data table you return. Do not smooth, round away, or drop a point. Do not sort a time order or a ranked scale by value.

Read `references/worked-example.md` when the data is a time series. It shows one chart done wrongly and then correctly.

## Output

1. The chart (image, code, or spec).
2. Alt text.
3. Data table used.
4. One line for each thing you changed from the request, with the reason.

## Quality bar

- No distorted scales.
- A reader gets the message without the legend.
- Every axis has a unit, and each value drawn is in the data table.

## Boundaries

- Not for choosing the chart type: use `chart-selection`.
- Not for titles, callouts, and sources: use `exhibit-builder`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
