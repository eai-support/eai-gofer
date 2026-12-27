# Worked example: click and collect member survey

The figures are invented to show the method.

## The request

A retailer asked 1,500 loyalty members about its click and collect service, and 240 replied. Two questions matter: "Would you recommend click and collect?" (Yes or No) and "How satisfied are you?" (1 to 5). The retailer wants the headline, and wants to know whether Regional members differ from Metro members.

## A first draft that is wrong

> 52% of members would recommend click and collect. Regional members are more likely to recommend it than Metro members (69% against 60%). Average satisfaction is 3.25 out of 5, so members are moderately satisfied.

What is wrong with it:

1. **The share is on the wrong base.** 36 of the 240 respondents did not answer the question. The draft counts them as "No". Of the 204 who answered, 61.27% said Yes.
2. **A gap is called a difference.** 69% against 60% looks large, but the Regional figure rests on 26 answers. The test does not find a difference.
3. **No base and no margin of error.** The reader cannot tell that the Regional share could be anywhere from about 51% to 87%.
4. **The mean hides the answer.** Few members are "moderately satisfied". A third are in the bottom two points of the scale and half are in the top two.
5. **No response rate.** The draft says "members". It describes the 16% who replied.

## The same survey done correctly

The responses, `members.csv`. Each row stands for `n` members with the same answers:

```csv
region,recommend,satisfaction,n
Metro,Yes,5,40
Metro,Yes,4,50
Metro,Yes,3,15
Metro,Yes,,2
Metro,No,1,34
Metro,No,2,30
Metro,No,3,5
Metro,No,,2
Metro,,1,2
Metro,,2,11
Metro,,3,7
Metro,,4,6
Metro,,5,2
Regional,Yes,5,10
Regional,Yes,4,8
Regional,No,1,2
Regional,No,2,3
Regional,No,3,3
Regional,,4,6
Regional,,5,2
```

The specification, `spec.json`. It lists the share and the difference that the first draft stated, so the script checks them:

```json
{
  "title": "Click and collect member survey", "population": 1500,
  "questions": [
    { "column": "recommend", "label": "Would recommend", "type": "single", "focus": "Yes" },
    { "column": "satisfaction", "label": "Satisfaction", "type": "scale", "min": 1, "max": 5 }
  ],
  "segments": ["region"], "countColumn": "n",
  "quoted": [{ "question": "recommend", "answer": "Yes", "share": 0.52 }],
  "compare": [{ "question": "recommend", "segment": "region", "a": "Regional", "b": "Metro" }],
  "file": "members.csv"
}
```

What the script returns. 240 of 1,500 members replied, a response rate of 16%.

| Would recommend | Count | Share of the 204 who answered | Margin of error |
| --- | ---: | ---: | ---: |
| Yes | 125 | 61.27% | 6.68 points |
| No | 79 | 38.73% | 6.68 points |
| No answer | 36 | 15% of all respondents | |

| Satisfaction | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Count, of the 236 who answered | 38 | 44 | 30 | 70 | 54 |
| Share | 16.1% | 18.64% | 12.71% | 29.66% | 22.88% |

Top two box: 124 members, 52.54%, with a margin of error of 6.37 points. Bottom two box: 82 members, 34.75%. Mean: 3.25.

| By region | Metro | Regional | z | p-value | Significant at 95% |
| --- | ---: | ---: | ---: | ---: | --- |
| Would recommend: Yes | 60.11% (n=178, margin 7.19 points) | 69.23% (n=26, margin 17.74 points) | -0.89 | 0.3726 | No |
| Satisfaction: top two box | 48.51% (n=202, margin 6.89 points) | 76.47% (n=34, margin 14.26 points) | -3.02 | 0.0025 | Yes |

The script raises five checks, all major: the quoted 52% is a share of all respondents; one Regional base is under 30; 15% did not answer the first question; satisfaction answers sit at both ends of the scale; and the reported difference on "Would recommend" is not significant.

## The findings

- **Who replied:** 240 of 1,500 members, 16%. Metro members gave 206 of the replies and Regional members 34.
- **Most members who answered would recommend the service:** 61% (n=204), between 55% and 68%. 36 respondents skipped the question, so the true share among all respondents is not known.
- **Members split on satisfaction:** 53% chose 4 or 5 and 35% chose 1 or 2 (n=236). The mean of 3.25 describes few of them.
- **Regional members are more satisfied:** 76% chose 4 or 5 (n=34) against 49% of Metro members (n=202). The difference is significant at 95%.
- **No significant difference by region on recommendation:** 69% (n=26, directional) against 60% (n=178).
- **Caveat:** the Regional figures rest on 34 replies or fewer. Confirm them with a larger sample before acting on them.

What makes this version right: every share is on the people who answered and shows its base, the one difference it reports passed the test, the small base is marked, the spread replaces the mean, and the reader knows that 16% of members replied.
