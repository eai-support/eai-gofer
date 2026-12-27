# Worked example: supplier onboarding

The company, the roles and the tasks are invented to show the method.

## The request

A manufacturer takes 11 weeks to bring a new supplier on. The procurement director says no one knows who decides what, and asks for a RACI of supplier onboarding. The roles are to be roles, not people.

## A first draft that is wrong

| Task | Procurement director | Sarah Chen | Finance controller | Quality manager | Legal counsel | Site manager | IT service desk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Supplier request | A | R | C | C | C | C | |
| Check the supplier's finances | A | C | R | | | | |
| Quality audit | A | C | | R | | C | |
| Contract signed | A | I | | | A | | |
| Set up the supplier in the finance system | | I | R | | | | |
| Supplier approved | A | R | C | C | C | I | |

What is wrong with it:

1. **Three rows are outcomes or topics.** "Contract signed" and "Supplier approved" say what is true at the end. They hide who negotiates, who checks and who signs. "Supplier request" and "Quality audit" name a topic.
2. **One row has two A and no R.** "Contract signed" gives the A to the procurement director and to legal counsel, and no one does the work.
3. **One row has no A.** No one answers for the supplier record in the finance system. That record holds the bank details, so it is the row that most needs an owner.
4. **One role is the queue.** The procurement director is the A on 5 of 6 tasks (83.3%). This is the 11 weeks.
5. **A request has four C.** Four roles must give input before a buyer can raise a request.
6. **A column is a person, and a column is empty.** "Sarah Chen" is the category buyer. "IT service desk" has no letter on any task.

The script reports 11 findings on this draft and does not pass it: 3 blocker, 4 major and 4 minor.

## The same matrix done correctly

Input file:

```json
{
  "title": "Supplier onboarding", "rolesOnly": true, "roles": ["Procurement director", "Category buyer", "Finance controller", "Accounts payable lead", "Quality manager", "Legal counsel", "Site manager"],
  "tasks": [
    { "task": "Raise the supplier request", "assign": { "Category buyer": "A/R", "Site manager": "C" } },
    { "task": "Check the supplier's finances", "assign": { "Finance controller": "A/R", "Category buyer": "I" } },
    { "task": "Audit the supplier's quality system", "assign": { "Quality manager": "A/R", "Site manager": "C", "Category buyer": "I" } },
    { "task": "Negotiate the contract terms", "assign": { "Procurement director": "A", "Category buyer": "R", "Finance controller": "C", "Legal counsel": "C" } },
    { "task": "Sign the contract", "assign": { "Procurement director": "A/R", "Legal counsel": "C", "Category buyer": "I" } },
    { "task": "Set up the supplier in the finance system", "assign": { "Finance controller": "A", "Accounts payable lead": "R", "Category buyer": "I" } },
    { "task": "Approve the supplier for orders", "assign": { "Procurement director": "A", "Category buyer": "R", "Finance controller": "C", "Quality manager": "C", "Site manager": "I" } }
  ]
}
```

The script passes it with no findings: 7 tasks, 7 roles, each task with one A and one R.

| Task | Procurement director | Category buyer | Finance controller | Accounts payable lead | Quality manager | Legal counsel | Site manager |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Raise the supplier request | | A/R | | | | | C |
| Check the supplier's finances | | I | A/R | | | | |
| Audit the supplier's quality system | | I | | | A/R | | C |
| Negotiate the contract terms | A | R | C | | | C | |
| Sign the contract | A/R | I | | | | C | |
| Set up the supplier in the finance system | | I | A | R | | | |
| Approve the supplier for orders | A | R | C | | C | | I |

Counts for each role:

| Role | R | A | C | I | A as a share of all tasks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Procurement director | 1 | 3 | 0 | 0 | 42.86% |
| Category buyer | 3 | 1 | 0 | 4 | 14.29% |
| Finance controller | 1 | 2 | 2 | 0 | 28.57% |
| Accounts payable lead | 1 | 0 | 0 | 0 | 0% |
| Quality manager | 1 | 1 | 1 | 0 | 14.29% |
| Legal counsel | 0 | 0 | 2 | 0 | 0% |
| Site manager | 0 | 0 | 2 | 1 | 0% |

No task has more than 2 C. One role holds R and A on 4 of the 7 tasks. Each of the four is a check or a signature that one role does alone. The row with the bank details is not one of them: the accounts payable lead sets up the record and the finance controller answers for it.

Status of the rows: [Assumption] until the seven role holders agree them in one meeting.

What makes this version right: each row is one action with a verb, each has exactly one A and one R, the A sits with the role nearest the work that can accept the risk, so the procurement director holds 3 of 7 and not 5 of 6, each C is a role whose input can change the result, every column is a role with a letter, and the one task that moves money separates the role that does it from the role that answers for it.
