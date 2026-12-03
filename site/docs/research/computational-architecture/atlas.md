---
title: Computational architecture atlas
description: Three measured plates show when a timetable wraps, a field runs out of space and a pair of charts separates.
stylesheet: architecture-lab
---

# Computational architecture atlas

Each pair of drawings uses the same content and pane width. The boxes show the space assigned to each region. Read the rows in order from top to bottom.

## Two entries on a line

A day label needs 224 px and its opening hours need 120 px. In a 360 px pane, the two entries and a 12 px gap fit with 4 px to spare. Giving both entries equal columns would leave only 174 px for the day, so the second setting stacks them.

<!-- elea-architecture:hours -->

[Edit the opening hours in the laboratory](laboratory.md?family=hours&volume=extended&width=360)

## Room for a city name

At 392 px, the address form can give the city two thirds of a row and the postcode one third. The city then receives 256 px. A short city entry fits. Here the longer entry needs 272 px. The dashed outline marks the field that runs out of room. Giving it a whole row recovers the missing 16 px.

<!-- elea-architecture:form -->

[Edit the address form in the laboratory](laboratory.md?family=form)

## Keep two charts together

At 592 px the title and Chart A fit on the first row. Chart B moves to the second row, so both rows take the full height of a chart. Giving the title its own row lets the plots share a baseline. Even with the extra row, the page becomes 28 px shorter.

<!-- elea-architecture:charts -->

[Edit the chart comparison in the laboratory](laboratory.md?family=charts)

[Read the study](../computational-architecture.md).
