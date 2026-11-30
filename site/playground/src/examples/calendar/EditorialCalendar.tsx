"use client";

import { useState } from "react";
import { Calendar, type CalendarMarker } from "@alien6-studio/elea-ui";

const labels = { previousMonth: "Previous month", nextMonth: "Next month" };

const agenda: Record<string, CalendarMarker> = {
  "2028-02-10": { tone: "warning", label: "2 articles due" },
  "2028-02-14": { tone: "success", label: "Newsletter sent" },
  "2028-02-24": { tone: "danger", label: "Review overdue" },
  "2028-02-29": { tone: "info", label: "Leap-day issue" },
};

export function EditorialCalendar() {
  const [date, setDate] = useState<string | null>("2028-02-09");

  return (
    <>
      <Calendar
        label="Editorial calendar"
        labels={labels}
        locale="en-GB"
        defaultMonth="2028-02"
        value={date}
        onChange={setDate}
        markers={(day) => agenda[day]}
      />
      <output>
        {(date && agenda[date]?.label) ?? "Nothing planned for this day"}
      </output>
    </>
  );
}
