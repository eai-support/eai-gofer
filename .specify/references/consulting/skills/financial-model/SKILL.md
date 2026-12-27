---
name: financial-model
description: "Designs a driver-based financial model with P&L and cash flow outputs and checks. Use to project financial performance."
---

# Financial Model

Build a transparent, driver-based projection that others can audit and change.

## Input

- The question the model must answer, historical financials if any, and the key drivers.

## Depth

- **Quick view**: the person wants a first projection. Do Method steps 1 to 4 for three periods. Give the assumptions table and the output summary. Say which drivers are assumptions.
- **Full model**: the model supports a funding or planning decision. Do every step, run the script, and give the workbook.
- **Do not build a model** when the person needs one figure from known cash flows, or the economics of one unit. Use `business-case` or `unit-economics`.

## Method

1. State the questions the model answers and the time axis (months or years).
2. Separate three blocks: Inputs (all assumptions in one place, each with a source), Calculations, and Outputs.
3. Build revenue and costs from drivers, for example volume x price and headcount x cost per head.
4. Produce the P&L and cash flow. Add a balance sheet only if the question needs it.
5. Add checks: totals add up, the balance sheet balances, signs are consistent.
6. Do not hard-code numbers inside calculations.
7. Add one switch for scenarios, so `scenario-analysis` and `sensitivity-analysis` can flex inputs.
8. If a spreadsheet or code tool is available, build the model there. Otherwise give Markdown tables with each formula written out.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Profit is not cash.** A growing business can report a profit and run out of cash. Show the cash flow and the lowest cash point. Say how a gap is funded.
2. **Every driver has a source.** Give each driver a source, or label it [Assumption]. A model with no sources is an opinion in a table.
3. **Growth costs working capital.** Customers pay later than suppliers ask. Model receivables, inventory and payables in days. Do not assume that cash arrives with the sale.
4. **Fixed costs step up.** Costs that stay flat while volume grows by half are missing people, space or systems.
5. **Test growth and margin against history.** State a plausible range from the company's past or from peers. Explain each period outside it.
6. **The balance sheet is the proof.** If it does not balance, a line is in one statement and not in another. Find it. Do not add a balancing line.
7. **Keep inputs out of formulas.** One input, one cell. A number typed inside a calculation cannot be found or flexed.
8. **A weak result is a valid result.** If the model shows a loss or a funding gap, say so. Do not tune drivers to remove it.

## Compute and check

When you can run code, write the drivers to a JSON file and run the script in this skill's folder:

```bash
node scripts/financial-model.mjs model.json --out financial-model.xlsx
```

The header of `scripts/financial-model.mjs` gives the input format and the fixed shape of the model: units x price, unit cost, fixed costs, capex, working capital in days, and tax. The script prints the income statement, the cash flow and the balance sheet by period, growth and margins, the lowest cash point, and its checks. It writes a workbook with live formulas, so the reader can change an input and see every statement change.

- A `blocker` check means the statements do not agree: the balance sheet does not balance, or closing cash does not tie to the cash flow. Do not present the model. Fix the input first.
- Report each `major` check to the reader: negative cash, growth or margin outside the plausible range, or a driver with no source.
- Consider each `minor` check.
- Use the script's figures in the answer. Do not round them differently in different places.

If the business does not fit this shape, for example it has debt, build the model in a spreadsheet and keep the same checks.

When you cannot run code, give Markdown tables with each formula written out, show the balance check for each period, and label the results [Estimate].

Read `references/worked-example.md` before a full model. It shows one model done wrongly and then correctly, with the figures the script returns.

## Output

1. Model map: blocks and how they link.
2. Assumptions table: Driver | Value | Unit | Source.
3. Output summary: revenue, EBITDA, free cash flow by period.
4. Check results.
5. For a full model where code can run: the workbook from the script, and the lowest cash point.

## Quality bar

- Any reviewer can trace an output to its inputs.
- All checks pass.
- No `blocker` check remains, and each `major` check is reported.

## Boundaries

- Not for the investment decision: use `business-case`.
- Not for per-unit economics: use `unit-economics`.
- Not for flexing inputs: use `sensitivity-analysis` or `scenario-analysis`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
