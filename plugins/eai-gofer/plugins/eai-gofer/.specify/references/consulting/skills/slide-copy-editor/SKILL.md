---
name: slide-copy-editor
description: "Edits slide body text for brevity, parallel bullets, plain words and consistent numbers. Use to tighten slide body text."
---

# Slide Copy Editor

Make slide body text short, clear, and consistent, without changing its meaning.

## Input

- Slide body text: bullets, labels, callouts, and footnotes. Titles are out of scope.

## Depth

- **Quick view**: one slide. Return the edited text and one line of change notes.
- **Full edit**: several slides. Return the table and the word counts.
- **Do not edit the text** when the person asks only for a review: give the findings table and no rewritten slide. When the slide needs a new argument, not fewer words, use `pyramid-structure`. For titles, use `action-titles`.

## Method

1. Cut words. Aim for 50 to 70 words of body text per slide.
2. Keep one idea per bullet and no more than 2 bullet levels.
3. Make bullets parallel: all start with a verb, or all with a noun.
4. Use active voice and plain words. Define each acronym on first use.
5. Apply the number and term rules from `visual-consistency`. If none exist, keep each slide consistent.
6. Remove hedges, filler, and repeated points.
7. Keep every fact and figure. Flag any edit that might change meaning.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A limit on a claim is not a hedge.** "Up to 15%", "may", "about", "mainly" and "in the pilot sites" each change what is true. Keep them. A hedge adds doubt and no fact: "we believe", "it should be noted", "arguably". Cut those.
2. **Compare every figure in After with Before.** The value, the unit and the period must be the same. Do not round, convert or work out a new figure. "412,000 EUR" must not become "0.4m EUR" unless a deck rule says so, and then say so in the notes.
3. **Do not settle a contradiction by choosing.** When the text gives two values for one thing, keep both and flag them. Only the author knows which is right.
4. **Do not reach the word target by cutting a fact.** When the text is still over 70 words with every fact kept, say that the slide carries too much and name what could move. Do not delete it.
5. **One term for one thing.** Do not swap "customers" for "clients" to vary the style. Do not guess what an unknown acronym means: write it out only when the text or common use makes it certain, or mark it [to confirm].
6. **Do not add content.** A bullet with no figure stays with no figure. Flag the gap in the notes.
7. **Stay in the body text.** Do not change a title, a chart label or the content of a source line. Flag a fault there in one line.
8. **A change note names the change.** "Tightened" says nothing. Write "cut 'in order to'" or "kept 'up to': it limits the claim".

Read `references/worked-example.md` when the text holds figures or limits. It shows one edit done wrongly and then correctly.

## Output

1. Table: Slide # | Before | After | Change notes.
2. Word count before and after.

When asked to review and not to edit, give a findings table in their place: Slide # | Text | Fault | Severity (Blocker, Major or Minor) | Suggested fix.

## Quality bar

- No change of meaning or data.
- Bullets on a slide share one grammatical form.
- Every figure and every limit in Before is in After, and the word counts are counted, not estimated.

## Boundaries

- Not for slide titles: use `action-titles`.
- Not for setting deck-wide style, number, or term rules: use `visual-consistency`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
