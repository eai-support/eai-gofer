# Worked example: an audit against a brand guide

The deck and the guide are invented to show the method.

## The request

Audit this deck for consistency before I share it. The brand guide says: titles in Georgia 26 pt, left-aligned. Body in Verdana 13 pt. In charts, the client is navy and peers are light grey. Amounts as "EUR 1.2 bn", with one decimal. Source at the bottom left.

- Slide 1: title Georgia 26 pt, left. Body Verdana 13 pt. Chart: client navy. "2025 revenue: EUR 1.2 bn". Source bottom left.
- Slide 2: title Georgia 22 pt, left. Body Verdana 13 pt. Chart: client navy, peers light grey. "EUR 0.9 bn". Source bottom left.
- Slide 3: title Georgia 22 pt, left. Body Verdana 13 pt. Chart: client light grey, peers navy. "€1,200m". Source bottom right.
- Slide 4: title Georgia 22 pt, left. Body Verdana 11 pt. "2025 revenue: EUR 1.4 bn". Source bottom left.

## A first draft that is wrong

> The deck is fairly consistent overall. A few points:
>
> - Slide 3 feels busy, and the palette is a little dated. I would move to a teal accent.
> - Most titles are 22 pt, so I have set slide 1 to 22 pt to match.
> - I changed the revenue on slide 4 to EUR 1.2 bn to match slide 1.
> - Fonts vary in places.

What is wrong with it:

1. **Opinions, not deviations.** "Feels busy" and "a little dated" name no element and no standard. A new accent colour is a redesign that nobody asked for.
2. **The majority beat the guide.** The guide says 26 pt. Three slides break it. The draft changed the one slide that was right.
3. **It missed the colour swap.** On slide 3, navy means peers. On every other slide it means the client. This is the one fault that can mislead a reader.
4. **It treated a figure mismatch as a format fault.** 1.2 bn and 1.4 bn are two values. The draft chose one and changed the deck.
5. **"In places" cannot be fixed.** No slide, no element, nothing found and nothing expected.
6. **It changed the deck.** The request was an audit. There is no spec, no log and no severity.

## The same audit done correctly

> **Style spec (from the brand guide)**
>
> | Element | Standard |
> | --- | --- |
> | Title | Georgia 26 pt, left-aligned |
> | Body | Verdana 13 pt |
> | Chart colours | Client navy, peers light grey |
> | Amounts | "EUR 1.2 bn", one decimal |
> | Source | Bottom left |
>
> **Deviation log**
>
> | Slide # | Element | Issue | Fix | Severity |
> | --- | --- | --- | --- | --- |
> | 3 | Chart colours | Found: client light grey, peers navy. Expected: client navy, peers light grey. | Swap the two colours. | Blocker |
> | 3 | Amount format | Found: "€1,200m". Expected: "EUR 1.2 bn". | Write the label as "EUR 1.2 bn". | Blocker |
> | 2, 3, 4 | Title size | Found: 22 pt. Expected: 26 pt. | Set the titles to 26 pt. | Major |
> | 4 | Body size | Found: 11 pt. Expected: 13 pt. | Set the body to 13 pt. | Minor |
> | 3 | Source position | Found: bottom right. Expected: bottom left. | Move the source to the bottom left. | Minor |
>
> Not in the log: slide 1 gives 2025 revenue as EUR 1.2 bn and slide 4 gives EUR 1.4 bn. These are two values, not two formats. I did not change either. Send this to `deck-quality-check`, and ask the owner of the figure which is right.
>
> I did not change any slide.

What makes this version right: the guide is the standard even where most slides break it, every row names the slides, the element, what was found and what is expected, the colour that changes meaning is rated a Blocker, the two revenue values are reported as a mismatch and neither is changed, and the deck is audited and not restyled.
