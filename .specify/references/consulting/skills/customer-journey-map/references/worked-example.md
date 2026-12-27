# Worked example: opening a business bank account

The figures are invented to show the method.

## The request

Map the journey for small-business owners who open an account with us, from "I need a business account" to "I can pay my suppliers". Evidence: 600 applications a month. 35% of applicants stop at the document upload step. It takes 9 days on average from application to an open account. 48% of calls to us in this journey ask "what is the status of my application". A complaint says: "I uploaded my documents three times." Back office: the compliance team checks documents in a separate system, and tells the customer about a rejected document by letter. In a workshop, staff said that customers find the fee table confusing; we have no customer data on that.

## A first draft that is wrong

> | Stage | Touchpoint | Pain points |
> | --- | --- | --- |
> | Marketing | Website | Fee table is confusing |
> | Sales | Application form | Form is long |
> | Compliance | Document upload | Documents get rejected |
> | Onboarding | Welcome pack | None |
>
> **Improvements.** Launch a chatbot. Redesign the fee table. Send a welcome video. "It was a nightmare", as one customer put it.

What is wrong with it:

1. **Stages are departments.** No customer thinks "I am now in Compliance".
2. **The wait is missing.** Nine days pass between upload and an open account, and 48% of calls come from that time. The draft has no stage for it.
3. **No moment that matters and no measure.** Every stage has the same weight, and nothing can show an improvement.
4. **Staff opinion presented as a pain point.** The fee table comes from a workshop. "Form is long" comes from nowhere.
5. **Fixes with no traced cause.** A chatbot does not stop a rejection that arrives by letter.
6. **An invented quote.** The evidence holds one quote, and it is not this one.

## The same map done correctly

> Segment: small-business owners. Journey: "I need a business account" to "I can pay my suppliers".
>
> **Journey table**
>
> | Stage (customer's words) | Customer goal | Touchpoints | Pain point, with evidence | Moment that matters |
> | --- | --- | --- | --- | --- |
> | I choose a bank | Know what it costs | Website, fee table | Fee table confusing [Assumption: staff workshop only; test with customers] | |
> | I apply | Finish in one sitting | Application form | None in the evidence | |
> | I send my documents | Send them once | Upload step | 35% stop here. "I uploaded my documents three times." | Yes: the customer has done the work and is refused |
> | I wait | Know where I stand | None unless the customer calls | 48% of calls ask for the status | Yes: silence while the customer cannot trade |
> | I can pay | Start to use the account | [no evidence] | | |
>
> **Failure path: a document is rejected.** Upload, then a letter some days later, then upload again. The complaint shows this loop can run three times.
>
> **Service blueprint**
>
> | Stage | Back stage | Systems | Cause of pain point |
> | --- | --- | --- | --- |
> | I send my documents | Compliance team checks each document | A separate system | The rejection goes by letter, so the customer learns late and cannot see why |
> | I wait | Checks continue | The same system; the customer sees no status | No status reaches the customer. Why the systems do not share it: not traced; use `process-mapping` |
>
> **Measures**
>
> | Moment | Measure | Now | Source |
> | --- | --- | --- | --- |
> | I send my documents | Share of applicants who stop at upload | 35% | Channel data |
> | I wait | Share of calls that ask for status | 48% | Contact reasons |
> | Whole journey | Days from application to open account | 9 | Channel data |
>
> **Improvements**
>
> | Improvement | Pain point fixed | Effect | Owner |
> | --- | --- | --- | --- |
> | Tell the customer of a rejected document on screen or by message, with the reason | Repeat uploads | Fewer who stop at upload [size to confirm] | [to confirm] |
> | Show the application status to the customer | Status calls | Fewer of the 48% of calls [size to confirm] | [to confirm] |
> | Find why status is not shared between systems | Cause not traced | Needed before the status fix is designed | [to confirm] |

What makes this version right: the stages are in the customer's words and the 9-day wait is one of them, two moments that matter are marked and each has a measure with its present value, the fee table is marked as staff opinion, each improvement goes back to the back-stage step where the pain starts, the rejected-document loop is mapped as a failure path, and no quote, effect size or owner is invented.
