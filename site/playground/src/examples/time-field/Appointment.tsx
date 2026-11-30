"use client";

import { useState } from "react";
import {
  DateField,
  Field,
  TimeField,
  joinDateTime,
  splitDateTime,
} from "@alien6-studio/elea-ui";

const dateLabels = {
  day: "Day",
  month: "Month",
  year: "Year",
  openCalendar: "Open calendar",
  previousMonth: "Previous month",
  nextMonth: "Next month",
};
const timeLabels = {
  hour: "Hour",
  minute: "Minute",
  period: "AM or PM",
  am: "AM",
  pm: "PM",
};

export function Appointment() {
  // One local value holds both.
  const [slot, setSlot] = useState<string | null>("2028-02-28T09:30");
  const { date, time } = splitDateTime(slot);

  return (
    <>
      <Field label="Date">
        {(control) => (
          <DateField
            {...control}
            label="Date"
            locale="en-GB"
            labels={dateLabels}
            value={date}
            onChange={(next) => setSlot(joinDateTime(next, time))}
          />
        )}
      </Field>
      <Field label="Time" help="Every 15 minutes, 8:00 to 18:00">
        {(control) => (
          <TimeField
            {...control}
            label="Time"
            locale="en-US"
            labels={timeLabels}
            min="08:00"
            max="18:00"
            step={15}
            value={time}
            onChange={(next) => setSlot(joinDateTime(date, next))}
          />
        )}
      </Field>
      <output aria-label="Appointment">{slot ?? "No appointment"}</output>
    </>
  );
}
