---
name: visual-consistency
description: "Audits a deck for consistent fonts, colors, chart styles, alignment, terms and number formats. Use before a deck is shared."
---

# Visual Consistency

Make the deck look like one team made it, by applying one style across all slides.

## Input

- The deck or its slide descriptions, and the brand or template guide if one exists.

## Depth

- **Quick view**: a few slides. State the spec in a few lines and log the deviations.
- **Full audit**: the whole deck. Write the full spec table and check every slide against every line of it.
- **Do not restyle or rewrite the deck.** Report the deviations. To arrange one slide, use `slide-layout`. For the readiness review, use `deck-quality-check`.

## Method

1. Write or confirm the style spec:
   - Fonts and sizes for title, body, and footnote.
   - Colour palette and meaning. The same entity keeps the same colour on every slide.
   - Chart style: axes, gridlines, labels, and legend position.
   - Margins, alignment, and title position.
   - Icon and image style.
   - Terms, capitalisation, number formats, and date formats.
   - Source and footnote placement, and section trackers.
2. Check every slide against the spec.
3. Log each deviation with the fix.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Report deviations, not opinions.** "Slide 4 looks busy" is an opinion. A deviation has a slide number, an element, what you found and what the spec expects. If you cannot state what is expected, it is not a deviation.
2. **With no guide, the deck sets the standard, not your taste.** Take the form that most slides use for each element. Mark that spec line [Assumption]. Do not propose a new palette or font.
3. **With a guide, the guide wins.** When most slides break the guide, the guide is still the standard. Log every slide that breaks it.
4. **Map each colour to its meaning across the deck.** List each entity and its colour on every slide. One colour with two meanings misleads the reader. It is a Blocker, not a style point.
5. **A format deviation is not a figure mismatch.** "USD 4.2m" and "$4,200K" are one value in two formats: log it. "4.2m" and "4.5m" for one measure are two values: do not fix either, and send the mismatch to `deck-quality-check`.
6. **Rate each deviation.** Blocker: it can mislead, such as a colour that changes meaning, or a unit or currency shown two ways. Major: the audience sees it on first view, such as a title that moves. Minor: it shows only when two slides are side by side.
7. **List every slide that has the deviation.** "Fonts vary" cannot be fixed or checked. One row holds one element and its slides.
8. **Asked to audit, do not rewrite.** The Fix column states the change in one line. Do not return restyled slides. Wording goes to `slide-copy-editor`.

Read `references/worked-example.md` when a brand guide exists. It shows one audit done wrongly and then correctly.

## Output

1. Style spec (short table).
2. Deviation log: Slide # | Element | Issue | Fix.

In the deviation log, the Issue says what you found and what the spec expects. Add a Severity column: Blocker, Major or Minor. Sort by severity.

## Quality bar

- One meaning per colour across the deck.
- Same number shown the same way everywhere.
- Every row of the log names a slide, an element, what was found and what is expected.

## Boundaries

- Not for arranging a single slide: use `slide-layout`.
- Not for the final readiness review: use `deck-quality-check`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
