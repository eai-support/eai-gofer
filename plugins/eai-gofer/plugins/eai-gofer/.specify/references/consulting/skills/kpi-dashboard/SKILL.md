---
name: kpi-dashboard
description: "Designs a KPI tree and dashboard spec: definitions, formulas, targets, owners and layout. Use to define performance measures."
---

# KPI Dashboard

Define what to measure, how, and how to show it, so leaders can steer.

## Input

- The objectives to track, the audience, and the available data sources.

## Depth

- **Quick view**: the person wants a first list today. Do Method steps 1 to 3 for the headline KPIs. Say which fields are still open.
- **Full specification**: the dashboard will be built and reviewed. Do every step, run the script, and give the workbook and the diagram.
- **Do not design a dashboard** when the request is a progress report (use `status-report`) or the choice and drawing of charts (use `data-visualization`). Say so.

## Method

1. Build a KPI tree: outcome KPI at the top, then driver KPIs, then operational metrics.
2. Pick 5 to 9 KPIs for the audience. Mix leading and lagging indicators.
3. Define each KPI: name, definition, formula, unit, data source, frequency, owner, baseline, target, and red, amber, and green thresholds.
4. Design the layout: headline KPIs on top, trends in the middle, drill-downs below.
5. Set alerts and the review cadence: who reviews, when, and what decisions follow.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Start from the decision, not the data.** A KPI earns its place when a change in it makes someone act. Do not list a measure because the system reports it.
2. **Results need drivers.** A dashboard of lagging KPIs reports what has already gone wrong. Give each outcome at least one leading KPI that moves first.
3. **One owner is one person.** A team cannot answer for a number. Name a role or a person.
4. **A target has a value and a date.** "95%" is a wish. "95% by 30 June 2027" can be missed, so it can be managed.
5. **One name, one formula.** Two KPIs with the same formula are one KPI. Two formulas under one name will give two numbers in one meeting.
6. **Define every term.** Each term in a formula is another KPI or a named field in a named source. "Active customer" needs a definition before it needs a chart.
7. **Children must explain the parent.** When children add up to the parent, they share its unit and they sum to its value. When they are drivers, say how each moves the parent.
8. **Fewer is better.** More than 12 KPIs is a report. Keep 5 to 9 on the page and move the others to a drill-down.
9. **Say which way is good.** State the direction for each KPI. A fall is good for late deliveries and bad for the on-time rate.

## Compute and check

When you can run code, write the KPIs to a JSON file and run the script in this skill's folder:

```bash
node scripts/kpi-dashboard.mjs kpis.json --out dashboard.xlsx
```

The header of `scripts/kpi-dashboard.mjs` gives the input format. The script checks the structure: required fields, the count of KPIs, the mix of leading and lagging, repeated formulas, undefined formula terms, targets with no date, team owners, and units that cannot roll up. It prints the specification table and the status of each KPI against its target: green when met, amber inside the tolerance, red outside it. It writes a workbook and `dashboard.mmd`, a Mermaid diagram of the tree.

- A `blocker` finding means do not present the dashboard. Fix the input first.
- Report each `major` finding to the reader, or fix it.
- A `minor` finding is a point to consider.

The script cannot judge whether a KPI measures its objective, or whether the target is the right one. That stays with you.

When you cannot run code, apply the same checks by reading the KPI table, one row at a time.

Read `references/worked-example.md` before a full specification. It shows one dashboard done wrongly and then correctly, with what the script returns.

## Output

1. KPI tree (indented list).
2. KPI dictionary table with the fields in step 3.
3. Dashboard wireframe: Zone | KPIs | Visual type.
4. For a full specification where code can run: the workbook and the diagram from the script, and its findings.

## Quality bar

- Every KPI has one owner, one formula, and one source.
- Each KPI links to an objective in the tree.
- The script reports no finding above minor.

## Boundaries

- Not for drawing the charts: use `data-visualization`.
- Not for valuing benefits: use `business-case`.
- Not for periodic progress reports: use `status-report`.
- Not for proving the return of an AI use: use `ai-value-tracker`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
