---
name: exhibit-builder
description: "Builds a full exhibit from a chart or table: callouts, units, legend, source and footnotes. Use to make a chart slide-ready."
---

# Exhibit Builder

Assemble a chart or table into a finished exhibit that proves its headline on its own.

## Input

- The chart or table (from `data-visualization`), the headline (from `action-titles`), and source details.

## Depth

- **Quick view**: the chart and the headline exist. Add the subtitle, one callout and the source line.
- **Full exhibit**: write the whole spec, with footnotes, and run every check in step 9.
- **Do not build the exhibit** when there is no headline: use `action-titles`. When the chart is not drawn, use `data-visualization`. When the data disproves the headline, say so first. Check the other elements, and leave the headline open.

## Method

1. Place the headline. It states the message the exhibit proves.
2. Add a subtitle: what is measured, units, time frame, and scope.
3. Place the chart or table as the main element.
4. Add up to 3 callouts tied to the message, for example "+12 pts vs. 2023".
5. Keep the labels from `data-visualization`. Add only text elements: headline, subtitle, callouts, takeaway, footnotes, and source.
6. Add an optional takeaway box with one sentence.
7. Add footnotes for definitions, exclusions, and method.
8. Add a source line, for example: "Source: Company filings 2024; team analysis".
9. Check: does the exhibit prove the headline? Do the numbers match the model? Is there one message only?

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Test the headline against the marks.** For each claim in the headline, point to the bar, line or cell that proves it. "Largest" needs the largest value. "Fastest growing" needs two periods. When a claim has no mark, say so and return the headline to `action-titles`. Do not present an exhibit as finished under a headline that it disproves.
2. **A callout that repeats a label has no "so what".** "North: 12%" is a label. A callout gives the comparison that proves the headline: "+6 pts since 2023". Cut any callout about a point that the headline does not make.
3. **Work out each callout figure again from the data shown.** A rise from 6% to 12% is 6 points, or a doubling. It is not 6%. Both ends of the comparison must be on the exhibit or in a footnote.
4. **The subtitle is not a second headline.** It names the measure, the unit, the period and the scope: "Net revenue, USD m, FY2022 to FY2025, 14 markets".
5. **A source line must be one a reader can check.** "Internal data" and "team analysis" alone fail. Name the system or the document, and its date. When you do not have them, write "Source: [to confirm]". Never invent a source.
6. **State what the data leaves out.** Give an exclusion, a part-year, a survey sample size or an estimate in a footnote. Ask about each one if the input does not say.
7. **The takeaway adds no new claim.** It gives the meaning of the headline in one sentence. A cause or a recommendation that the exhibit does not show belongs on another slide.
8. **Do not change the chart.** A wrong axis, sort or colour goes back to `data-visualization` as a note.

Read `references/worked-example.md` when the exhibit carries callouts. It shows one exhibit done wrongly and then correctly.

## Output

Exhibit spec: Element | Exact text or content. Include a rendered version when tools allow.

Below the spec, one line for each check in step 9, with Pass or Fail.

## Quality bar

- Headline, callouts, and data agree.
- Every exhibit has a source line.
- Each callout figure can be worked out from the exhibit, and each one supports the headline.

## Boundaries

- Not for headline wording: use `action-titles`.
- Not for drawing the chart: use `data-visualization`.
- Not for slide arrangement: use `slide-layout`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
