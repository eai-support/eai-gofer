# Worked example: a chart for a change in rank

The figures are invented to show the method.

## The request

Which chart should I use? The message is: "Product C grew from our smallest product line to our largest between 2021 and 2025." The data is revenue in EUR million.

| Product | 2021 | 2022 | 2023 | 2024 | 2025 |
| --- | --- | --- | --- | --- | --- |
| A | 40 | 41 | 40 | 39 | 38 |
| B | 32 | 32 | 31 | 31 | 30 |
| C | 12 | 18 | 26 | 36 | 45 |
| D | 20 | 20 | 21 | 21 | 22 |
| E | 15 | 15 | 14 | 14 | 14 |

## A first draft that is wrong

> The data is revenue by product, so this is part-to-whole.
>
> | Message type | Recommended chart | Fallback | Rejected options and why | Encoding notes |
> | --- | --- | --- | --- | --- |
> | Part-to-whole | Five pie charts, one for each year | Stacked column with a second axis for the growth rate of C | Table: not visual | One colour for each product, legend on the right |

What is wrong with it:

1. **The choice comes from the data, not from the message.** The message is a change over time and a change in rank. It is not about shares of a total.
2. **Five pies with five slices each.** The reader must compare 25 angles across five charts to see that C passed A.
3. **The fallback stacks C in the middle.** A middle segment has no flat baseline, so its growth is hard to read.
4. **The fallback has two axes.** The place where the growth line meets the columns depends only on the two scales.
5. **Five strong colours.** The message is about C. With five colours, C has no focus.
6. **The rejected option has no real reason.** "Not visual" would rule out every table. Each reason must come from this message or this data.

## The same choice done correctly

> Message: Product C grew from our smallest product line to our largest between 2021 and 2025.
>
> | Message type | Recommended chart | Fallback | Rejected options and why | Encoding notes |
> | --- | --- | --- | --- | --- |
> | Change over time, with a change in rank | Line chart, one line for each product | Two sorted bar charts side by side, 2021 and 2025. It shows the two ranks. It loses the path between them. | Pies, one for each year: 25 slices, and angles do not compare across charts. Stacked column: C sits in the middle with no baseline, and the chart shows the total, which is not the message. 100% stacked column: the message is about revenue, not share. Dual axes: the crossing point has no meaning. Table: exact, but the reader must work out the ranks. | x: year, 2021 to 2025, equal steps. y: revenue in EUR million, from zero. Colour: C in the accent, the other four in grey. Label each line at its right end with the product and the 2025 value. No legend. |
>
> Five lines is the limit for one chart. It works here because four of them are grey and almost flat.

What makes this version right: the message is written first and classified as change over time, the chart shows C crossing the other four lines, the fallback is a different form with its loss stated, each rejected option has a reason from this message or this data, and the encoding gives C the only accent.
