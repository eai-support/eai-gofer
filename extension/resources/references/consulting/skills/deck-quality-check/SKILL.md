---
name: deck-quality-check
description: "Runs a deck's final readiness review: answer, figure tie-out, sources and routed fixes. Use as the last gate before sending."
---

# Deck Quality Check

Decide if a deck is ready to send, and route each fix to the right owner.

## Input

- The full deck, the key question (from `problem-framing`), and the audience brief.

## Depth

- **Quick view**: the person gives part of the deck or has little time. Run checks 1, 3, 5 and 10. Name the checks you did not run. Do not give the verdict Ready from a quick view.
- **Full review**: run all ten checks on the whole deck.
- **Do not fix the deck.** Review it and route each fix. When the deck has no answer yet, it is not ready for this review: use `pyramid-structure`. To audit one structure, use `mece-check`.

## Method

Check each item. Rate each issue Blocker, Major, or Minor.

1. Answer: does the deck answer the key question?
2. Audience: does it meet the audience brief, including objections?
3. Storyline: do the titles, read in order, tell the story?
4. Logic: are the sections MECE?
5. Tie-out: does each figure have the same value and unit in the summary, the body, and the appendix?
6. Evidence: does every exhibit have a source and date?
7. Style: is formatting consistent?
8. Copy: are there typos or unclear words?
9. Sensitivity: is confidential or personal data removed or approved?
10. Close: are next steps and asks stated?

Route each fix to its owner: answer and logic gaps to `pyramid-structure`; missing slides, order, and next steps to `recommendation-deck`; titles to `action-titles`; body text and typos to `slide-copy-editor`; style to `visual-consistency`; missing source lines to `exhibit-builder`; weak sources to `source-validation`; figure mismatches to the skill that produced the number; confidential content to the deck owner. This skill owns the checks and the verdict.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Asked to review, do not rewrite.** Do not return new titles, new copy or a revised deck. The Fix column holds one line that says what must change. The owner skill makes the change.
2. **The verdict follows from the log.** One open Blocker means Not ready. No Blocker and at least one Major means Ready after fixes. Do not soften the verdict because the deck is due.
3. **Tie out by list, not by eye.** List each key figure with every slide that shows it. Compare value, unit, period and rounding. Check that parts add up to their total. A mismatch is a Blocker.
4. **When two figures disagree, do not choose one.** Report both with their slides. Only the source can say which is right.
5. **Rate by the harm to the reader's decision, not by the effort to fix.** Blocker: a wrong or unsupported answer, a figure mismatch, personal or confidential data, or no ask. Major: a claim the slide does not prove, or a missing source. Minor: polish. A typo in a headline figure is a Blocker.
6. **Every issue names its slide.** "Formatting is inconsistent" cannot be fixed. Give the slide number, what you found and the fix. For a deck-wide issue, list the slides.
7. **A check you could not run is Not checked.** With no audience brief, check 2 does not pass. Write Not checked and the reason.
8. **Do not polish a deck that must be rebuilt.** When check 1 fails, log it, give the verdict, and run only tie-out and sensitivity. Say which checks you held back.

Read `references/worked-example.md` when the deck goes to a board or a client. It shows one review done wrongly and then correctly.

## Output

1. Verdict: Ready, Ready after fixes, or Not ready.
2. Scorecard: Check | Pass or Fail | Notes.
3. Issue log: Slide # | Issue | Severity | Fix | Owner skill.

Sort the issue log by severity, Blockers first. The scorecard may say Not checked.

## Quality bar

- Every Blocker has a named fix.
- The verdict matches the worst open severity, and the answer holds no rewritten slide.

## Boundaries

- Not for making the fixes: send each one to its owner skill above.
- Not for auditing a single structure: use `mece-check`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
