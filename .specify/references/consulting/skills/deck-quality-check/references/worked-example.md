# Worked example: a review of a pricing deck

The figures are invented to show the method.

## The request

Is this deck ready for the board? The key question is: "Should we raise list prices by 5% in January?" There is no audience brief. The deck is given as text.

- Slide 1, summary: "Raise list prices by 5% in January: this adds 3.8m EUR of revenue, and the churn risk is low."
- Slide 2: "Customers accept increases below 6%". Survey chart, 212 answers. Source: customer survey, September 2025.
- Slide 3: "Competitor pricing". A table of the list prices of four competitors. No source.
- Slide 4: "A 5% rise adds 3.2m EUR of revenue in the first year". Source: pricing model v4, October 2025.
- Slide 5: "Risks". One bullet: "Churn may rise from 4% to 7% in the small-business segment."
- Slide 6, appendix: the model's assumptions.

## A first draft that is wrong

> This is a strong deck and it is nearly there. **Verdict: Ready after minor fixes.**
>
> - The formatting is a little inconsistent in places.
> - Some titles could be sharper. I have rewritten them. Slide 3: "Competitors charge 4% to 9% more than we do". Slide 5: "The churn risk is manageable".
> - The revenue figure should be 3.8m throughout. I have corrected slide 4.
> - Consider adding sources where they are missing.

What is wrong with it:

1. **It rewrites the deck.** The request was a review. New titles are the work of `action-titles`, and the title for slide 3 invents a finding.
2. **It chooses between two figures.** Slide 1 says 3.8m and slide 4 says 3.2m. Slide 4 names the model as its source, and the draft changed that one.
3. **The verdict does not follow from the issues.** A figure mismatch in the summary is a Blocker. The verdict cannot be "minor fixes".
4. **No issue names a slide.** "In places" and "where they are missing" cannot be fixed or checked.
5. **It misses that the summary and slide 5 disagree.** The summary says the churn risk is low. Slide 5 says churn may nearly double in one segment.
6. **It misses the close.** No slide states the ask or the next steps.
7. **It gives no scorecard.** The reader cannot see which checks were run. The audience check could not be run at all.

## The same review done correctly

> **Verdict: Not ready.** Three Blockers are open.
>
> **Scorecard**
>
> | Check | Pass or Fail | Notes |
> | --- | --- | --- |
> | 1. Answer | Pass | Slide 1 answers the key question: raise prices by 5%. |
> | 2. Audience | Not checked | No audience brief was given. |
> | 3. Storyline | Fail | The titles of slides 3 and 5 are topic labels. |
> | 4. Logic | Fail | The summary and slide 5 disagree on churn risk. |
> | 5. Tie-out | Fail | The revenue figure differs on slides 1 and 4. |
> | 6. Evidence | Fail | Slide 3 has no source. |
> | 7. Style | Not checked | The deck was given as text. |
> | 8. Copy | Pass | No typo in the text given. |
> | 9. Sensitivity | Pass | No personal or confidential data in the text given. |
> | 10. Close | Fail | No ask and no next steps. |
>
> **Issue log**
>
> | Slide # | Issue | Severity | Fix | Owner skill |
> | --- | --- | --- | --- | --- |
> | 1, 4 | The revenue from the rise is 3.8m EUR on slide 1 and 3.2m EUR on slide 4. | Blocker | Confirm the figure from pricing model v4 and show one value on both slides. | `pricing-strategy`, which owns the model |
> | 1, 5 | Slide 1 says the churn risk is low. Slide 5 says churn may rise from 4% to 7% in small business. | Blocker | Make the summary state the risk that slide 5 shows, or add the proof that it is low. | `pyramid-structure` |
> | None | No slide states the decision asked of the board, the owner or the date. | Blocker | Add a closing slide with the ask and the next steps. | `recommendation-deck` |
> | 3 | The table has no source and no date. | Major | Add a source line. | `exhibit-builder` |
> | 3 | "Competitor pricing" is a topic label. | Major | Write a title that states what the table proves. | `action-titles` |
> | 5 | "Risks" is a topic label. | Major | Write a title that states the main risk. | `action-titles` |
>
> I did not change any slide. I cannot tell which revenue figure is right: the model's owner must say.

What makes this version right: the verdict follows from three open Blockers, the two revenue figures are reported and neither is chosen, every issue names its slides and one owner, the two checks that could not be run say Not checked, and the answer holds no rewritten title or slide.
