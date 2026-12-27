# Worked example: an appendix for a discount deck

The figures are invented to show the method.

## The request

Build the appendix. Main deck: slide 1, title. Slide 2, summary. Slide 3, "We lose 2 points of margin to discounts above policy". Slide 4, "Three of our 40 sales representatives give half of those discounts". Slide 5, "An approval step recovers 1.2 million a year". Slide 6, the ask. Appendix list from the deck plan, in the order we made the pages: history of the pricing project; discount data by representative; interview notes from the sales leads; model of the approval step; method for the margin calculation.

## A first draft that is wrong

> **Appendix**
>
> 1. History of the pricing project
> 2. Discount data by representative
> 3. Interview notes from the sales leads
> 4. Model of the approval step
> 5. Method for the margin calculation
> 6. Sources: CRM system and finance ledger
>
> Main slides 3 to 5 each carry the note "See appendix". Slide 4 is weak, so it moves to the appendix as page 7.

What is wrong with it:

1. **The order is the order of the work.** The method for slide 3 is page 5. A reader who comes from slide 3 must search.
2. **The reference names no claim and no page.** "See appendix" does not say which page proves which figure.
3. **Pages kept for completeness.** The project history and the interview notes support no claim on slides 3 to 5.
4. **A main slide moved.** Placement belongs to the deck plan, not to the appendix.
5. **Invented sources.** The request names no system. "CRM system and finance ledger" is a guess.

## The same appendix done correctly

> **Appendix index**
>
> | # | Title | Supports main slide | Content |
> | --- | --- | --- | --- |
> | A1 | Method for the margin calculation | 3 | How the 2 points are calculated |
> | A2 | Discount data by representative | 4 | Discounts above policy for each of the 40 representatives |
> | A3 | Model of the approval step | 5 | Inputs and result of the 1.2 million |
> | A4 | Data sources and definitions | 3, 4, 5 | [sources to confirm]; the definition of "discount above policy" |
> | A5 | Key assumptions | 5 | The assumptions in the model of the approval step [to confirm from the model] |
> | A6 | Glossary | All | Terms the audience may not know [to confirm] |
>
> **Cross-reference map**
>
> | Main slide # | Reference to put on the slide | Appendix pages |
> | --- | --- | --- |
> | 3 | "2 points of margin: see A1 and A4" | A1, A4 |
> | 4 | "Three of 40 give half: see A2" | A2, A4 |
> | 5 | "1.2 million a year: see A3 and A5" | A3, A4, A5 |
>
> **Not referenced: remove?**
>
> - History of the pricing project: supports no claim on slides 3 to 5.
> - Interview notes from the sales leads: no main slide makes a claim from interviews. If slide 4 or 5 uses them, say which claim.
>
> **Backup missing.** None: each figure on slides 3 to 5 has a page.
>
> **Questions for the deck plan.** None on placement. The headlines of A1 to A6 go to `action-titles`.

What makes this version right: the pages follow slides 3, 4 and 5 in that order, each reference names the claim and the page, the two pages that support nothing are listed for the person to decide and are not attached to a slide, no main slide moves, the sources page is marked to confirm and holds no guessed system, and every page in the map exists in the index.
