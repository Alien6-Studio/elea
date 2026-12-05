---
title: Graphics & Visualisation
description: How marks, scales and layout shape what a reader can infer from observations, estimates and mathematical fields.
stylesheet: graphics-studio
---

# Graphics & Visualisation

<!-- elea-graphics:cover -->

**How high was the water in the inner basin at hour 11?** In this synthetic example, two gauges are scheduled to report every half hour. The inner gauge has a reading at hour 9½ and another at hour 12. The four short ticks between them mark missed readings. The outer gauge kept reporting, but it measured water at a different location. Neither trace supplies the missing height. The gap answers a question that a smooth, unbroken curve would conceal.

## What does a reader need to compare?

Finding the highest recorded tide, estimating the lag between two peaks and looking up the water height at a particular time are three different tasks on the same records. Aligned panels give each peak room to be seen. Superimposed traces put a crossing at a single location on the page, though one can obscure the other. A table gives the exact reported height and the time it belongs to. Munzner’s nested model gives a reason to start with the question. A projection can put every point in the correct place and still leave a reader unable to make the comparison that matters. [Tamara Munzner, *A Nested Model for Visualization Design and Validation*](https://www.cs.ubc.ca/labs/imager/tr/2009/NestedModel/)

Bertin distinguishes visual properties that express identity, order and quantity. Two hues can identify the gauges. A progression in lightness can order a heatmap from shallow to deep. Neither provides a ruler for a difference of a few centimetres. Cleveland and McGill tested how accurately people judged quantities using cues such as position, length and angle. Their results favour position on a common scale for precise magnitude comparisons under the conditions they tested. The cost of tracing a crowded line or finding a rare event is a separate question. [Jacques Bertin, *Sémiologie graphique*](https://www.editions.ehess.fr/ouvrages/ouvrage/semiologie-graphique/index.html) · [William Cleveland and Robert McGill, *Graphical Perception*](https://doi.org/10.1080/01621459.1984.10478080)

## What difference does a scale make?

Consider two counters. One rises from 10 to 20, the other from 100 to 110. On a shared linear scale the changes cover the same distance. On a logarithmic scale the first rise covers more distance because doubling is a larger proportional change than adding ten per cent. Both readings are defensible. They answer different questions. A counter starting at zero introduces a genuine boundary, since zero has no finite logarithm.

The mark also matters. Bars drawn from 90 to values of 100 and 110 have lengths in a ratio of one to two. That ratio describes the excess above 90. If the caption says the bars represent totals, the reader has been given a different comparison. For a time series, equal spacing between dates has a similar consequence. Drawing Monday, Tuesday and Friday at equal distances compresses three elapsed days into the width of one. Such spacing can suit a ledger of successive sessions. An axis labelled in elapsed days carries a different promise.

## What lies between observations?

A dot records a location. A line between two dots adds an interpolation. A step can describe a set point that stays in force until the next command. A straight segment can describe an assumed steady rate of change. In the opening figure, the dots show samples, the connecting lines interpolate and the pale ribbons connect prescribed upper and lower bounds. Those bounds were assigned by a formula. They have no statistical confidence level.

An interval around a point might span the lowest and highest readings in a batch, give a tolerance specified by a manufacturer, or report a confidence interval for an estimated mean. All three can have identical endpoints. Only the caption, unit and method tell the reader what lies inside. Joining successive intervals into a band makes a further claim about the space between them. Separate interval marks leave that space open, which matters when batches come from independent runs.

Grouping observations can also change the apparent shape of a distribution. Suppose two histogram bins each contain ten journeys. One covers 0 to 5 minutes and the other 5 to 15. Equal bar heights give the second rectangle twice the area. Heights of two journeys per minute and one journey per minute give the rectangles equal area, so area now represents the count. The bin edges and the unit on the vertical axis are part of the result.

## What survives a change of layout?

Small multiples trade space for repetition. A reader can follow each station across its own panel. Shared domains make a rise of half a metre occupy the same vertical distance in equal-height panels. Independent domains reveal fluctuations in a quieter series, but apparent amplitude then depends on which panel the reader is looking at. Tufte’s treatment of small multiples asks which features of the frame have to repeat for a difference in the drawing to be attributable to the data. [Edward Tufte, *The Visual Display of Quantitative Information*](https://www.edwardtufte.com/book/the-visual-display-of-quantitative-information/)

A caption, a table and a graphic can each preserve something the others lose. A caption can identify the four missed samples in one sentence. A table can identify their times individually, even in a narrow column or in speech. A graphic can place the interruption in relation to the other station’s peak. A printout removes hover, a monochrome copy removes hue differences and a small screen reduces the distance between marks. Direct labels, distinct symbols or a visible time column can retain the distinctions each particular reading requires.

## How do publications frame a question?

The *Financial Times* Visual Vocabulary organises examples around relationships such as distribution, deviation and change over time. A single set of journey durations could appear under all three. Sorting trips into bins asks where journeys cluster. Plotting minutes above a timetable asks where delays occur. Placing the durations in departure order asks when conditions change. Choosing a relationship precedes choosing a chart. [Financial Times, *Visual Vocabulary*](https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary)

Two editorial examples illustrate different uses of interaction. In *Our World in Data*’s life-expectancy chart, the reader can consult the underlying series and its sources. Checking the definition of life expectancy at birth is part of interpreting a country comparison. In *The New York Times*’ *512 Paths to the White House*, following one state outcome narrows the branches still possible. Counting those branches enumerates scenarios. Assigning a probability to each would require an additional model. [Our World in Data, *Life expectancy*](https://ourworldindata.org/grapher/life-expectancy) · [Mike Bostock on making *512 Paths to the White House*](https://source.opennews.org/articles/nyts-512-paths-white-house/)

In a professional interface the same person may read dozens of related charts. IBM Carbon documents how axes handle zero, breaks and gaps so those conventions can be recognised across screens. Apple’s chart designs also consider how a series is encountered through VoiceOver and audio graphs. A spoken sequence gives ordering an editorial role. Which series is named first, and when its unit is announced, affects what the listener can compare. [IBM Carbon, *Axes and labels*](https://www.carbondesignsystem.com/building-blocks/data-visualization/axes-and-labels) · [Apple, *Design an effective chart*](https://developer.apple.com/videos/play/wwdc2022/110340/)

## Where does software put the graphic’s meaning?

Consider a familiar revision. An editor asks to split a chart into panels while keeping the same axes. Six libraries place the relevant decisions at different levels. The comparison below concerns how an author would express that revision.

| System | What the author can reuse | What the author must check |
| --- | --- | --- |
| D3 | A scale function can position marks and generate ticks in several drawing regions. | Each panel needs the intended range, dimensions and placement. Sharing a numeric domain alone does not align the drawings. [D3](https://d3js.org/what-is-d3) |
| Observable Plot | A facet divides observations into panels. Marks and transforms describe what appears in each. | A mean calculated separately in each facet answers a different question from a mean computed across the whole population. [Observable Plot](https://observablehq.com/plot/what-is-plot) |
| Vega-Lite | A declarative specification records faceting, encodings and whether scales are shared or independent. | Scale resolution must match the comparison. Independent scales can make unequal changes look equally large. [Vega-Lite](https://vega.github.io/vega-lite/docs/resolve.html) |
| Apache ECharts | Several series can draw different dimensions from one dataset. | With several grids, each series needs the intended axes as well as the intended data columns. [Apache ECharts](https://echarts.apache.org/handbook/en/concepts/dataset/) |
| Recharts | React components compose series, axes and labels into repeatable charts. | Separately mounted charts can infer different domains. A change to one panel’s data can therefore change its scale. [Recharts](https://recharts.github.io/) |
| visx | Scale and axis primitives can be passed into a custom React layout. | The author controls panel sizes, margins and label placement, including the space needed by the longest unit label. [visx](https://github.com/airbnb/visx) |

## When is a drawing a measurement?

An ellipse traced from its two radii is a construction. An ellipse fitted to positions recorded over time is an estimate. Even if the two curves coincide on the page, reproducing the first requires its parameters, while reproducing the second also requires the observations and the fitting method. A polar harmonic similarly describes a radius as a function of angle. Its lobes follow from the chosen frequencies. Inferring those frequencies from a measured outline is a separate problem.

A contour joins locations at a chosen scalar level. When only a grid of measurements is available, the contour’s path also depends on the grid spacing and the interpolation between samples. A vector plot can encode direction and magnitude together. Giving every nonzero arrow the same length makes local directions easier to inspect while removing speed from the length encoding. A colour scale could carry speed separately, provided its unit and range are given. [D3, *Contour polygons*](https://d3js.org/d3-contour/contour)

The tide example leaves two conclusions of different kinds. Anyone can count four absent readings and check their times against the table. Whether aligned strips help a reader notice that interruption sooner than overlaid traces remains an open empirical question. The drawing supplies evidence for the first conclusion. The second would require observations of people performing that task.

[Companion atlas](graphics-and-visualisation/atlas.md) · [Interactive laboratory](graphics-and-visualisation/laboratory.md) · [Qualification and browser captures](graphics-and-visualisation/qualification.md)
