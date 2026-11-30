import { useState } from "react";
import { chicagoDate, interviewDays } from "../../lib/interviewCalendar";

import { interviewsOnDay, type CalendarInterview } from "../../lib/calendarRewards";
import InterviewDayDetails from "./InterviewDayDetails";
import DuckyFootsteps, { DuckyFeetIcon } from "./DuckyFootsteps";
import { duckFootstepTrail } from "../../lib/duckFootsteps";

export default function InterviewCalendar({ completionDates, interviews = [], userId, loading = false, unavailable = false, now = new Date(), demo = false }: { completionDates: string[]; interviews?: CalendarInterview[]; userId: string; loading?: boolean; unavailable?: boolean; now?: Date; demo?: boolean }) {
  const today = chicagoDate(now);
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [selected, setSelected] = useState<string | null>(null);
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  const monthLabel = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const leading = (first.getUTCDay() + 6) % 7;
  const activity = interviewDays(completionDates, now);
  const counts = new Map(activity.map((day) => [day.date, day.count]));
  const footstepTrail = duckFootstepTrail(activity, month);
  const ready = !loading && !unavailable;
  const selectedInterviews = selected ? interviewsOnDay(interviews, selected, now) : [];
  const selectedCount = selected ? counts.get(selected) ?? 0 : 0;
  const monthCount = activity.filter((day) => day.date.startsWith(month)).length;

  function moveMonth(offset: number) {
    const next = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
    setMonth(next.toISOString().slice(0, 7));
    setSelected(null);
  }

  return <section className="dashboard-card min-w-0 rounded-2xl bg-[#fffdf8] p-5 shadow-[0_8px_28px_-18px_rgba(75,63,34,0.2)] sm:p-6" aria-labelledby="calendar-heading" aria-busy={loading}>
    <div className="flex items-center justify-between gap-3">
      <h2 id="calendar-heading" className="text-lg font-semibold tracking-tight">Interview Calendar</h2>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e7f0fc] text-[#2378db]" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 11h18m-12 4h2m3 0h2" /></svg>
      </span>
    </div>
    <div className="mb-1 mt-2 flex items-center justify-between gap-2">
      <h3 className="text-sm font-semibold" aria-live="polite">{monthLabel}</h3>
      <div className="flex gap-1"><button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month" className="flex h-8 w-8 items-center justify-center rounded-lg text-lg leading-none text-[#55595c] hover:bg-[#e7f0fc]">&#8249;</button><button type="button" onClick={() => moveMonth(1)} aria-label="Next month" className="flex h-8 w-8 items-center justify-center rounded-lg text-lg leading-none text-[#55595c] hover:bg-[#e7f0fc]">&#8250;</button></div>
    </div>
    <div className="grid grid-cols-7 gap-1 text-center text-xs text-[#777a7c]" aria-hidden="true">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, index) => <span key={index} className="pb-1">{day}</span>)}</div>
    <div className="grid grid-cols-7 gap-0.5" role="group" aria-label={`${monthLabel} interview activity`}>
      {Array.from({ length: leading }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
      {Array.from({ length: daysInMonth }, (_, index) => {
        const day = index + 1;
        const date = `${month}-${String(day).padStart(2, "0")}`;
        const count = counts.get(date) ?? 0;
        const isToday = date === today;
        const step = footstepTrail.get(date);
        return <button key={date} type="button" disabled={!ready} onClick={() => setSelected(date)} aria-controls="calendar-day-details" aria-expanded={selected === date} aria-pressed={selected === date} aria-current={isToday ? "date" : undefined}
          aria-label={`${monthLabel} ${day}: ${unavailable ? "activity unavailable" : loading ? "loading activity" : `${count} completed ${count === 1 ? "interview" : "interviews"}`}${isToday ? ", today" : ""}`}
          className={`relative flex min-h-8 items-center justify-center rounded-lg text-xs transition motion-reduce:transition-none ${count ? "calendar-completed-day bg-transparent font-semibold text-[var(--text)] hover:bg-[#fff1cb]/40" : date > today ? "text-[#687087] hover:bg-cream-gradient" : "text-[#55595c] hover:bg-[#e7f0fc]"} ${isToday ? "ring-1 ring-[#2378db] ring-offset-1 ring-offset-[#fffdf8]" : ""} ${selected === date ? "outline-2 outline-offset-2 outline-[var(--text)]" : ""}`}>
          <span className="calendar-day-number relative">{day}</span>
          {ready && count > 0 && step && <DuckyFootsteps key={`${userId}:${date}`} userId={userId} date={date} delay={step.delay} tilt={step.tilt} />}
        </button>;
      })}
    </div>
    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#777a7c]"><span className="flex items-center gap-2"><DuckyFeetIcon legend />Interview day</span><button type="button" disabled={!ready} onClick={() => { setMonth(today.slice(0, 7)); setSelected(today); }} className="min-h-8 text-[#2378db] hover:underline">Today</button></div>
    <p className="mt-1.5 rounded-lg bg-cream-gradient px-2.5 py-1.5 text-xs leading-5 text-[#55595c]" role="status">
      {unavailable ? "Interview activity is unavailable. Retry below to load your calendar." : loading ? "Loading interview activity..." : selected ? `${new Date(`${selected}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}: ${selectedCount} completed ${selectedCount === 1 ? "interview" : "interviews"}.` : monthCount ? `${monthCount} interview ${monthCount === 1 ? "day" : "days"} this month.` : "No interviews this month yet."}
    </p>
    {selected && ready && <InterviewDayDetails day={selected} interviews={selectedInterviews} demo={demo} />}
  </section>;
}
