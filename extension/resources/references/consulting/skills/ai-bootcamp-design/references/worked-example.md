# Worked example: a bootcamp on repair triage at a housing association

The organisation and every figure are invented to show the method.

## The request

Design a five-day AI bootcamp. We are a housing association. Tenants report repairs by message, and staff sort each one by trade and by urgency. We want to test AI that does the sorting. The director of housing will then decide whether to fund a 120,000 build. An audit of 200 requests last quarter found that staff sorted 88% correctly, at about 4 minutes each. We have 14,000 past requests with the trade and urgency that the repair team finally used. The privacy officer has not yet seen the plan. Tenant messages contain names, addresses and health details.

## A first draft that is wrong

> **AI bootcamp agenda**
>
> | Day | Sessions |
> | --- | --- |
> | 1 | Introduction to generative AI. What AI can do for housing |
> | 2 | Prompt writing skills for all participants |
> | 3 | Build: repair triage, rent arrears letters and a tenant chatbot |
> | 4 | Build, and polish the demos |
> | 5 | Showcase to the executive team. Discussion of next steps |
>
> **Success:** three working prototypes and a team that is excited about AI. **Participants:** 20 staff from across the organisation.

What is wrong with it:

1. **It ends in a demo, not a decision.** "Discussion of next steps" funds nothing and stops nothing. The director of housing is not named as the person who decides.
2. **It has no measure, no baseline and no threshold.** The audit gives a baseline of 88%, and the draft does not use it.
3. **It tests three uses.** The request names one. Two days cannot measure three.
4. **It has no trial.** The prototypes will be shown on cases the builders choose. 14,000 requests with known answers are not used.
5. **It ignores data access.** Messages hold health details, and the privacy officer has not approved their use. The team may have no data on day 3.
6. **Two days are training.** A bootcamp tests a use. Twenty people from across the organisation is a course.

## The same bootcamp done correctly

> **Charter**
>
> | Decision | Use | Success criteria | Baseline | Target | Go threshold |
> | --- | --- | --- | --- | --- | --- |
> | The director of housing decides on day 5: fund the 120,000 build, change the use, or stop | AI sorts each repair request by trade and urgency; staff check | Share of requests with the correct trade and urgency; minutes for each request; critical errors | 88% correct, 4 minutes each (audit of 200 requests). Staff will also sort the trial cases, so both results come from the same cases | 92% correct | Go: at least 88% correct and no critical error. Stop: under 80% correct. Between the two: change and test again |
>
> A critical error is an emergency sorted as routine, for example a gas smell, or no heating for a tenant with a health condition. One critical error is a no-go. The director of housing signs the charter before day 1.
>
> **Readiness checklist**
>
> | Item | Owner | Status | Due before day 1 |
> | --- | --- | --- | --- |
> | Privacy approval to use tenant messages in the approved AI tool | Privacy officer | Not started | 10 working days |
> | Extract of the 14,000 past requests with final trade and urgency | Head of repairs systems [Assumption] | Not started | 10 working days |
> | 150 trial cases drawn at random from last January and February, kept away from the builder | Repairs manager [Assumption] | Not started | 5 working days |
> | Access to the approved AI tool for the builder | Head of IT [Assumption] | Not started | 5 working days |
>
> If the privacy approval or the extract is still open five working days before day 1, the bootcamp moves.
>
> **Team:** the repairs manager as business owner, three staff who sort requests today, and one builder.
>
> **Agenda**
>
> | Day | Session | Purpose | Who | Output |
> | --- | --- | --- | --- | --- |
> | 1 | Sort 30 requests together, and agree what a critical error is | Understand the work | Whole team | Sorting rules, and the list of emergencies |
> | 2 | Build on the past requests, without the trial cases | Build | Builder, with staff | First prototype |
> | 3 | Improve the prototype. Staff sort the 150 trial cases by hand, timed | Build, and set the baseline | Builder; three staff | Second prototype; baseline for the trial cases |
> | 4 | Run the prototype once on the 150 trial cases. Score against the final trade and urgency | Measure | Repairs manager scores | Completed trial template |
> | 5 | Morning: review every error. Afternoon: results against the charter, then the decision | Decide | Director of housing, whole team | Signed decision record |
>
> **Trial template**
>
> | Case | Expected result | AI result | Time with AI | Time today | Error severity |
> | --- | --- | --- | --- | --- | --- |
> | 1 to 150 | Final trade and urgency from the repair record | | | | None, minor, or critical |
>
> Winter cases are used because they hold the most emergencies. 150 cases give the share correct to within about five points either way [Estimate]. That is enough to decide on funding. It is not a proof.
>
> **Decision record**
>
> | Decision | Evidence | Owner | Next step |
> | --- | --- | --- | --- |
> | Go, change, or stop | Share correct, minutes for each request, critical errors, against the charter | Director of housing | After a go: `ai-workflow-redesign` for the triage workflow and `ai-value-tracker` for the measure. After a stop: record what was learned |

What makes this version right: it tests one use, the threshold and the meaning of a critical error are fixed before day 1, the baseline comes from staff sorting the same 150 cases, the cases are drawn from real winter work and kept from the builder, the privacy approval has an owner and a date that can move the bootcamp, and day 5 ends with a named person deciding.
