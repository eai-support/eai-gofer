# Worked example: a layout for an options slide

The content and the template are invented to show the method.

## The request

Lay out this slide.

- Title: "Option B costs least over five years and is ready soonest".
- A comparison table: three options in columns, four criteria in rows (five-year cost, ready date, staff needed, risk rating).
- A risk matrix chart for the three options.
- One takeaway sentence, two callouts (one on the five-year cost row, one on the ready date row), and a source line.
- Template: side margins of 5%. The title zone is the top 14% of the slide. The footer is the bottom 6%. The smallest body text is 12 pt.

## A first draft that is wrong

> Pattern: two columns.
>
> | Zone | Content | Position and size |
> | --- | --- | --- |
> | Title | Title | x 5, y 2, w 90, h 10 |
> | Takeaway | Takeaway sentence | x 5, y 13, w 90, h 6 |
> | Left | Comparison table, 9 pt text | x 5, y 20, w 48, h 60 |
> | Right | Risk matrix | x 50, y 20, w 48, h 60 |
> | Source | Source line and callouts | x 5, y 90, w 90, h 6 |

What is wrong with it:

1. **Two main exhibits.** The title is about cost and time. The table proves it. The risk matrix proves something else, and it takes half the slide.
2. **Shrunk to fit.** The table text is 9 pt. The template's smallest size is 12 pt.
3. **The sizes do not add up.** The left zone ends at x 53 and the right zone starts at x 50, so they overlap. The right zone ends at x 98, past the margin at x 95.
4. **Zones cross the template.** The takeaway runs from y 13 to y 19, into the title zone that ends at y 14. The source runs from y 90 to y 96, into the footer that starts at y 94.
5. **The takeaway sits above the proof.** The reader meets the conclusion before the table that supports it, and the two callouts sit at the bottom, far from the rows they explain.
6. **No wireframe.** The output asks for one.

## The same layout done correctly

> Relation in the content: proof of one claim, by comparison of three options. Pattern: table, with a takeaway sidebar.
>
> | Zone | Content | Position and size as % of slide width and height |
> | --- | --- | --- |
> | Title | Title, up to two lines | x 5, y 3, w 90, h 10 |
> | Main exhibit | Comparison table, 12 pt or larger, the Option B column shaded | x 5, y 17, w 62, h 64 |
> | Takeaway | Takeaway sentence | x 70, y 17, w 25, h 30 |
> | Callouts | Two callouts, each level with the table row it explains | x 70, y 50, w 25, h 31 |
> | Source | Source line | x 5, y 84, w 90, h 5 |
> | Footer | Template footer | y 94 to y 100 |
>
> ```text
> +--------------------------------------------------+
> | TITLE                                            |
> +--------------------------------------------------+
> | MAIN EXHIBIT                     | TAKEAWAY      |
> | comparison table                 |               |
> | Option B column shaded           +---------------+
> |                                  | CALLOUTS      |
> |                                  | cost row      |
> |                                  | ready date row|
> +--------------------------------------------------+
> | SOURCE                                           |
> +--------------------------------------------------+
> | FOOTER (template)                                |
> +--------------------------------------------------+
> ```
>
> Checks: across the main row, 5 + 62 + 3 + 25 + 5 = 100. Down the slide, the title ends at y 13, the main row runs from y 17 to y 81, the source from y 84 to y 89, and the footer starts at y 94. The table takes 62 of the 90 points of content width, which is 69%. The sidebar takes 25, which is 28%.
>
> Left off the slide: the risk matrix. It does not prove this title. Put it on the next slide with its own title, or in the backup with `appendix-builder`.
>
> If the table does not fit at 12 pt, the cell text is too long. Send it to `slide-copy-editor`. Do not shrink it.

What makes this version right: one exhibit proves the title and takes most of the space, the second exhibit leaves the slide with a place to go, every zone stays inside the template and the sums are shown, the takeaway and callouts sit beside the table they explain, and the wireframe shows the same zones as the spec.
