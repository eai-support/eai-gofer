# Worked example: a line chart of two price indices

The figures are invented to show the method.

## The request

Draw the chart. The type is a line chart, chosen with `chart-selection`. The message is: "Our prices rose faster than the market after 2023." Code execution is not available.

| Year | Our price index | Market price index |
| --- | --- | --- |
| 2020 | 100 | 100 |
| 2021 | 103 | 104 |
| 2023 | 108 | 109 |
| 2025 | 121 | 112 |

The index is 100 in 2020. There is no data for 2022 and 2024.

## A first draft that is wrong

> A line chart with two lines.
>
> - X axis: 2020, 2021, 2022, 2023, 2024, 2025. I added 2022 and 2024 as midpoints so that the lines are smooth.
> - Y axis: from 95 to 125, no title.
> - A second axis on the right shows the gap between the two lines.
> - Colours: ours in red, the market in green. Legend at the top right.
> - Alt text: "Line chart with two lines showing price trends."

What is wrong with it:

1. **Two invented points for each line.** The midpoints are not data. A reader will take them as measured.
2. **A cut axis with no label.** The axis starts at 95 and does not say so, and it has no unit.
3. **A second axis.** The gap line meets the index lines at a place set only by the two scales.
4. **Red against green, with a legend.** Many colour-blind readers cannot tell the two apart, and the legend makes every reader look away from the lines.
5. **Alt text that names the chart type.** It gives no message and no value.
6. **No data table.** The reader cannot check the chart against the data.

## The same chart done correctly

> **Description.** A line chart on a true time axis from 2020 to 2025. Each line has a point marker at the four years that have data: 2020, 2021, 2023 and 2025. Straight segments join the markers, and a note says that 2022 and 2024 have no data. The y axis runs from 95 to 125 and its title says so. Our line is dark blue (#0B5FA5). The market line is dark grey (#595959). Each line carries a label at its right end: "Ours 121" and "Market 112". There is no legend, no second axis and no gridline on the x axis.
>
> **Alt text.** Our price index rose to 121 in 2025, against 112 for the market. The two were close until 2023, at 108 and 109. The index is 100 in 2020. There is no data for 2022 and 2024.
>
> **Data table used.**
>
> | Year | Ours | Market |
> | --- | --- | --- |
> | 2020 | 100 | 100 |
> | 2021 | 103 | 104 |
> | 2023 | 108 | 109 |
> | 2025 | 121 | 112 |
>
> **Changed from the request.** Nothing. The axis starts at 95, which a line chart allows, and the axis title states it.
>
> **Optional Vega-Lite spec.**
>
> ```json
> {
>   "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
>   "description": "Our price index rose to 121 in 2025, against 112 for the market. The two were close until 2023, at 108 and 109.",
>   "width": 480,
>   "height": 280,
>   "data": {
>     "values": [
>       {"year": "2020", "series": "Ours", "index": 100},
>       {"year": "2021", "series": "Ours", "index": 103},
>       {"year": "2023", "series": "Ours", "index": 108},
>       {"year": "2025", "series": "Ours", "index": 121},
>       {"year": "2020", "series": "Market", "index": 100},
>       {"year": "2021", "series": "Market", "index": 104},
>       {"year": "2023", "series": "Market", "index": 109},
>       {"year": "2025", "series": "Market", "index": 112}
>     ],
>     "format": {"parse": {"year": "date:'%Y'"}}
>   },
>   "transform": [{"calculate": "datum.series + ' ' + datum.index", "as": "label"}],
>   "encoding": {
>     "x": {"field": "year", "type": "temporal", "title": "Year (no data for 2022 and 2024)", "axis": {"format": "%Y", "tickCount": "year", "grid": false}},
>     "y": {"field": "index", "type": "quantitative", "title": "Price index, 2020 = 100 (axis starts at 95)", "scale": {"domain": [95, 125]}},
>     "color": {"field": "series", "type": "nominal", "legend": null, "scale": {"domain": ["Ours", "Market"], "range": ["#0B5FA5", "#595959"]}}
>   },
>   "layer": [
>     {"mark": {"type": "line", "point": true}},
>     {"transform": [{"filter": "year(datum.year) == 2025"}], "mark": {"type": "text", "align": "left", "dx": 8}, "encoding": {"text": {"field": "label", "type": "nominal"}}}
>   ]
> }
> ```

What makes this version right: the chart holds the eight values given and no others, the time axis keeps the true distance between the years, the cut axis says where it starts, one accent marks our line and direct labels replace the legend, both colours pass a contrast of 4.5 to 1 on white (6.57 and 7.00), and the alt text gives the message with the four values that prove it.
