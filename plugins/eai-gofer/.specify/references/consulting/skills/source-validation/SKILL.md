---
name: source-validation
description: "Rates sources and claims for credibility, recency, method and bias. Use before any evidence enters an analysis."
---

# Source Validation

Decide which sources and claims are safe to use, and how to caveat the rest.

## Input

- A list of sources or claims: reports, articles, datasets, filings, web pages, internal documents.

## Depth

- **Quick view**: the person has one or a few claims, each with its source. Rate each claim, decide, and write the caveat text.
- **Full log**: a body of evidence is about to enter an analysis. Do every step for every source, and trace each figure to its origin.
- **Do not rate a claim that has no source.** Nothing is there to test. Say that the claim is [Unverified], tell the person not to use it as a fact, and ask for the source. Never supply a likely source yourself. When no source exists and the figure must be built, use `market-sizing`. When the person wants what the sources say, use `research-synthesis`.

## Method

1. Authority: who produced it, and do they have relevant expertise?
2. Method: is the method stated? Check sample size, definitions, and modelling choices.
3. Recency: is the data current for the question? Record the data date, not only the publish date.
4. Independence: who paid for it, and what incentive could bias it?
5. Corroboration: do two or more independent sources agree? Explain any differences.
6. Comparability for numbers: check definitions, units, currency, base year, and geography.
7. Rate each item High, Medium, or Low, and decide: Use, Use with caveat, or Exclude.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Check that the source says what is claimed.** This is the most common fault. The source is real and sound, and it says something narrower: another year, another country, another definition, or a forecast quoted as a fact. Put the source's own words beside the claim. Rate the claim as it is used, not the document.
2. **Trace the figure to its origin.** An article that quotes a report is not the source. The report is. If you cannot reach the origin, write "origin not seen" and rate the claim no higher than Low.
3. **An echo is not corroboration.** Five pages that repeat one press release are one source. Count independent origins only.
4. **A famous name is not a method.** Rate Authority and Method apart. A well-known firm's survey of 80 volunteers is weak evidence for a market share.
5. **Name the incentive and its direction.** "Possible bias" tells the reader nothing. Write who paid, what they sell, and which way that would push the figure. A vendor's count of its own market is likely to be high.
6. **Do not rate what you have not seen.** If you cannot open a source, say so, and rate nothing from its title. Never invent an author, a date, a sample size or a link.
7. **Exclude is a decision.** "Use with caveat" on every row avoids the work. Exclude a claim when the caveat would be longer than the claim is worth, or when the source does not support it.
8. **A caveat states the limit in the reader's words.** Write "2021 data, England only, survey paid for by a seller". "Treat with caution" is not a caveat.

Read `references/worked-example.md` when the sources support a figure in a board paper. It shows one source log done wrongly and then correctly.

## Output

Source log table: # | Source (title, author, date, link) | Claim used | Authority | Method | Recency | Bias risk | Corroboration | Rating | Decision | Caveat text.

Beside each claim, give the words or the figure from the source that support it, or write "not supported".

## Quality bar

- Every numeric claim has a traceable origin.
- Each caveat is written in words a reader can reuse in a footnote.
- Each claim is checked against what its source says, and no rating is given to a source that was not seen.

## Boundaries

- Not for summarising what the sources say: use `research-synthesis`.
- Hand off to: `research-synthesis`, `competitor-benchmark`, `market-sizing`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
