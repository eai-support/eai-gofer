# Worked example: a scan of a freight forwarder's operations team

The firm and every figure are invented to show the method.

## The request

Where can AI help our operations team? We are a freight forwarder with 60 people in operations. The loaded cost is 40 an hour. Each year the team prepares 48,000 customs entries at 25 minutes each, answers 90,000 shipment status emails at 6 minutes each, checks 30,000 carrier invoices against contract rates at 12 minutes each, and prepares 15,000 quotes at 30 minutes each. The contract rates are in PDF contracts, not in a system. A wrong customs entry can bring a fine.

## A first draft that is wrong

> **AI opportunities for operations**
>
> | Technology | Use | Annual saving |
> | --- | --- | --- |
> | Document AI | Automate customs entries | 800,000 |
> | Chatbot | Answer shipment status queries | 360,000 |
> | Document AI | Automate carrier invoice checks | 240,000 |
> | Generative AI copilot | Draft quotes | 300,000 |
> | Copilot for email and meetings | Raise productivity for all 60 staff | Significant |
>
> **Total annual savings: 1.7 million.** All five are quick wins. We recommend starting all of them this quarter.

What is wrong with it:

1. **It starts from the technology.** The rows are tools. The fifth row has no activity, no volume and no cost behind it.
2. **It calls gross capacity a saving, and adds it up.** No role, contract or budget line changes. The 1.7 million will go into a budget that cannot deliver it.
3. **It applies the saving to every item and every minute.** 48,000 x 25 minutes x 40 an hour is 800,000. That assumes AI does every entry and no person checks one.
4. **It makes a blocked use a quick win.** The invoice check needs contract rates that sit in PDFs. The data is not ready, and the draft scores nothing, so nothing shows it.
5. **It ranks a use it cannot size.** "Significant" sits beside measured figures.
6. **It refuses nothing.** Five uses at once, with no owner and no next step.

## The same scan done correctly

> **Two uses carry most of the value: drafting customs entries and answering status emails. Start with status emails, which is the easier one.**
>
> Value lens: cost. Each figure is [Estimate] gross capacity, not a saving. Formula: volume x share AI can handle x minutes saved / 60 x 40 an hour.
>
> | Use | Activity | AI pattern | Value at stake | Effort | Risk | Data | Ease | Priority |
> | --- | --- | --- | --- | --- | --- | --- | --- | --- |
> | AI drafts the entry from the commercial invoice and packing list; a person checks each one | Customs entries | Extract, draft | 48,000 x 70% x 15 / 60 x 40 = 336,000 | 3 | 2 | 4 | 3.0 | 2 |
> | AI answers status emails from the tracking data; unusual ones go to a person | Status emails | Answer questions | 90,000 x 80% x 5 / 60 x 40 = 240,000 | 4 | 4 | 4 | 4.0 | 1 |
> | AI compares each invoice with the contract rate and flags differences | Carrier invoices | Check | 30,000 x 60% x 8 / 60 x 40 = 96,000 | 3 | 4 | 1 | 2.7 | Held |
> | AI drafts the quote from past quotes and rates | Quotes | Draft | 15,000 x 50% x 15 / 60 x 40 = 75,000 | 3 | 3 | 3 | 3.0 | 3 |
>
> The shares and minutes saved are [Assumption]. Confirm them on a sample of 50 items for each activity.
>
> **Priority uses**
>
> | Use | Why | Owner | Next step |
> | --- | --- | --- | --- |
> | Status emails | Highest ease, second in value, low harm if wrong | Head of customer service [Assumption] | Test on real emails: `ai-bootcamp-design` |
> | Customs entries | Highest value. Risk is 2 because a wrong entry can bring a fine, so a person checks every entry | Head of customs [Assumption] | Set the checks: `ai-governance-controls`, then `ai-workflow-redesign` |
> | Quotes | Lower value, but faster quotes may win more work | Head of sales [Assumption] | Ask sales for the win rate by response time before sizing the revenue effect |
>
> **Held or not sized**
>
> - Carrier invoice checks: held. Data readiness is 1 because the rates are in PDF contracts. Putting the rates into a system would clear it.
> - A general copilot for all 60 staff: not sized. No activity, volume or time was given. Question for the operations director: which activity would it change?
>
> These figures are capacity. `ai-value-capture-plan` shows how much of it can reach the budget.

What makes this version right: each row is an activity with a volume and a cost, each figure shows its formula and the share AI can handle, nothing is added into a saving, the use with a score of 1 is held whatever its value, the use with no figures is not ranked, and each of the three priorities has an owner and a next method.
