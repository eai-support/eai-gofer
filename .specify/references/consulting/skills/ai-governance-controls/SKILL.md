---
name: ai-governance-controls
description: "Sets up AI governance: risk tiers, human oversight levels and lifecycle controls with owners and evidence. Use before AI uses go live or scale."
---

# AI Governance Controls

Set the rules and controls that let an organisation use AI safely, with the level of human oversight each use needs.

## Input

- The AI uses in scope, the decisions each affects, the data each uses, the jurisdictions and sector rules that apply, and current policies.

## Depth

- **Quick view**: one use. Give its tier with the reason, its oversight level, and the controls it needs before it goes live, each with an owner and evidence.
- **Full framework**: many uses, or the whole organisation. Do every step.
- **Do not set AI controls** for rules a process must meet with or without AI (use `compliance-obligation-map`), or for risks to a project plan (use `risk-assessment`). Send a question about what the law requires to counsel. Say so.

## Method

1. List the AI uses and what each does: drafts, recommends, decides, or acts.
2. For each use, list how it could fail or cause harm: wrong output, unfair treatment, privacy or security breach, over-reliance, and supplier failure.
3. Write criteria for four tiers before rating: prohibited, high, medium, and low. Base them on impact: effect on people, money, safety, or legal rights; how reversible a mistake is; how sensitive the data is; and how much the AI acts on its own. Then rate each use.
4. List the rules that apply: AI-specific laws and standards in each jurisdiction, plus privacy and sector rules from `compliance-obligation-map` when it exists. Label each [Unverified] until counsel or the compliance owner confirms it.
5. Set the human oversight level for each tier: a person decides; a person approves each AI recommendation; a person reviews samples; or AI acts within set limits under monitoring.
6. Set controls for each tier across the life of a use: approval to start, independent review before use for high tiers, data protection, checks on held-out cases before use (accuracy and fairness), monitoring (accuracy, override rate, complaints, and drift), incident response, records for audit, supplier checks, notice to affected people, re-approval after a material change, periodic revalidation, and retirement.
7. Name the forum or role that approves uses at each tier, and the escalation path.
8. Give each control an owner, the evidence that proves it works, and a review frequency.
9. Compare the controls with what exists today. List the gaps and the first actions to close them.

## Judgment rules

1. **A control with no named risk is decoration.** Controls copied from a standard fit any firm. For each, name the harm (step 2) or the obligation (step 4) it answers. Cut the rest.
2. **A policy is not evidence.** "The policy requires human review" proves nothing. Evidence is a record the control leaves: a signed approval, a test report with results, a review log.
3. **The owner is one role that can stop the use.** "IT" and "the business" own nothing. A committee approves; it does not operate a control. Two roles sharing a control is none.
4. **Tier by the worst outcome for a person, not by the technology.** A simple model that declines a customer is high. A large language model that drafts internal notes is low. Do not give all generative AI one tier.
5. **"Human in the loop" must say who checks what.** State what the person compares with what, and track the override rate. A reviewer who approves every one of 400 cases a day is not oversight.
6. **Match the controls to the tier, in both directions.** Heavy controls on every use push staff to tools nobody approved. Give the low tier a short path.
7. **Find the uses nobody listed.** The sponsor's list leaves out AI inside bought software and staff use of public tools. Ask for both, and tier them.

Read `references/worked-example.md` before controls go to a risk committee. It shows one set done wrongly and then correctly.

## Output

1. AI use register: Use | What it does | Data | Main harms | Risk tier | Oversight level | Approver | Accountable owner.
2. Control matrix: Control | Risk or obligation it answers | Tiers | Owner | Evidence | Frequency.
3. Tier criteria and oversight levels by tier.
4. Gap list: Gap | Risk | Action | Owner | Date.

## Quality bar

- Every use has a tier and an accountable owner.
- Every control names the evidence that shows it operates, not only a policy statement.
- Every control names the harm or obligation it answers, and one role as owner.

## Boundaries

- Not for risks to delivering a plan: use `risk-assessment`.
- Not for the organisation's overall readiness: use `ai-readiness-assessment`.
- Not for assigning tasks between people and AI in one workflow: use `ai-workflow-redesign`.
- Not for standing forums and decision rights: use `operating-model`.
- Not for rules a process must meet whether or not it uses AI: use `compliance-obligation-map`.
- Not a legal opinion: refer legal questions to counsel.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
