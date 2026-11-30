import type { calendarRewards } from "../../lib/calendarRewards";
import StreakCelebration from "./StreakCelebration";

export default function DashboardStreakStrip({ streak, userId }: { streak: ReturnType<typeof calendarRewards>; userId: string }) {
  return <section aria-label="Interview streak" className="calendar-streak-summary min-w-0 rounded-[22px] border border-[var(--border)] bg-[#fff8e8] shadow-[0_12px_28px_-24px_#18213740]">
    <div className="grid grid-cols-2 items-stretch md:grid-cols-[minmax(0,0.85fr)_minmax(0,0.85fr)_minmax(0,1.3fr)]">
      <div className="min-w-0 px-4 py-3 sm:px-5">
        <p className="flex flex-wrap items-center gap-x-2 text-[#182137]">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" fill="#ffdf4f" stroke="#182137" strokeWidth="1.5"><path d="M12 3c1 5-4 5-2 9 1-2 3-2 4-5 3 3 5 6 4 9a6 6 0 0 1-12 0c-1-4 3-7 6-13Z" /></svg>
          <span className="font-bold leading-none tabular-nums"><span className="text-[25px]">{streak.current}</span> days</span>
        </p>
        <p className="mt-1.5 text-sm text-[#55595c]">Current streak</p>
        <p className="mt-1 flex items-baseline gap-1.5 text-xs text-[var(--text-muted)]">
          {streak.status === "active-today" && <span aria-hidden="true" className="size-1.5 shrink-0 self-center rounded-full bg-[#28856b]" />}
          {streak.status === "active-today" ? "Continued today" : streak.status === "continue-today" ? "Continue today" : "Start a fresh streak"}
        </p>
      </div>
      <div className="min-w-0 border-l border-[var(--border)] px-4 py-3 sm:px-5">
        <p className="flex flex-wrap items-center gap-x-2 text-[#182137]">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" fill="#ffdf4f" stroke="#182137" strokeWidth="1.5"><path d="M8 3h8v6a4 4 0 0 1-8 0V3Zm4 10v5m-4 3h8v-3H8v3ZM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4" /></svg>
          <span className="font-bold leading-none tabular-nums"><span className="text-[25px]">{streak.longest}</span> days</span>
        </p>
        <p className="mt-1.5 text-sm text-[#55595c]">Best streak</p>
      </div>
      <div className="col-span-2 min-w-0 border-t border-[var(--border)] px-4 py-3 md:col-span-1 md:border-t-0 md:border-l md:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-1 text-xs"><p className="font-semibold">{streak.progress.next ? `Next milestone: ${streak.progress.next} days` : "30-day milestone reached!"}</p><span className="text-[var(--text-muted)]">{streak.progress.next ? `${streak.current} / ${streak.progress.next} days` : `${streak.current} days and counting`}</span></div>
        <div role="progressbar" aria-label="Progress toward the next streak milestone" aria-valuemin={0} aria-valuemax={streak.progress.max} aria-valuenow={streak.progress.value} aria-valuetext={streak.progress.next ? `${streak.current} of ${streak.progress.next} days; ${streak.progress.remaining} more to go` : "All streak milestones through 30 days reached"} className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-blue)]"><div className="h-full rounded-full bg-[#3054ed] motion-safe:transition-[width] motion-safe:duration-300" style={{width: `${streak.progress.value / streak.progress.max * 100}%`}} /></div>
        <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">{streak.progress.next ? `${streak.progress.remaining} more ${streak.progress.remaining === 1 ? "day" : "days"} to your next milestone.` : "A month of showing up. Keep your rhythm!"}{streak.progress.earned > 0 && streak.progress.next !== null ? ` ${streak.progress.earned}-day milestone earned.` : ""}</p>
      </div>
    </div>
    <div className="empty:hidden px-4 pb-3"><StreakCelebration key={userId} userId={userId} longest={streak.longest} ready /></div>
  </section>;
}
