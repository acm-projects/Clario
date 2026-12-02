import { useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import NavbarDashboard from "../components/layout/NavbarDashboard";
import PageHeading from "../components/ui/PageHeading";
import "../components/progress/progress.css";

// Demo: the Progress page shows a fixed, curated history instead of live API data.
type Mode = "Coding" | "System Design" | "Repo Debugging";
type DemoInterview = { date: string; title: string; mode: Mode; difficulty: "Easy" | "Medium" | "Hard"; score: number };

const HISTORY: DemoInterview[] = [
  { date: "Oct 27", title: "Two Sum", mode: "Coding", difficulty: "Easy", score: 62 },
  { date: "Nov 1", title: "Valid Parentheses", mode: "Coding", difficulty: "Easy", score: 66 },
  { date: "Nov 5", title: "Login Authentication Debugging", mode: "Repo Debugging", difficulty: "Medium", score: 69 },
  { date: "Nov 9", title: "Nearby Matches in Real Time", mode: "System Design", difficulty: "Medium", score: 72 },
  { date: "Nov 13", title: "Group Anagrams", mode: "Coding", difficulty: "Medium", score: 75 },
  { date: "Nov 18", title: "The Broken TTL + LRU Cache", mode: "Repo Debugging", difficulty: "Medium", score: 79 },
  { date: "Nov 23", title: "The Cart That Charges the Wrong Amount", mode: "Repo Debugging", difficulty: "Medium", score: 82 },
  { date: "Nov 27", title: "Contains Duplicate", mode: "Coding", difficulty: "Easy", score: 86 },
];

const SKILLS = [
  { label: "Technical", score: 84, change: 18 },
  { label: "Problem solving", score: 79, change: 21 },
  { label: "Communication", score: 88, change: 26 },
];

const MODE_STYLE: Record<Mode, { color: string; ink: string; icon: string }> = {
  Coding: { color: "#4566ed", ink: "#3054ed", icon: "m8 6-6 6 6 6m8-12 6 6-6 6" },
  "System Design": { color: "#ffdf4f", ink: "#8a6a00", icon: "M9 3h6v6H9zM2 16h6v6H2zm14 0h6v6h-6zM12 9v4m-7 3v-3h14v3" },
  "Repo Debugging": { color: "#ff9a25", ink: "#b35c00", icon: "M8 8h8v8a4 4 0 0 1-8 0V8Zm2 0V6a2 2 0 0 1 4 0v2M4 11h4m8 0h4M4 16h4m8 0h4" },
};

const first = HISTORY[0].score;
const latest = HISTORY[HISTORY.length - 1].score;
const average = Math.round(HISTORY.reduce((sum, item) => sum + item.score, 0) / HISTORY.length);
const modeCounts = (Object.keys(MODE_STYLE) as Mode[]).map(mode => ({ mode, count: HISTORY.filter(item => item.mode === mode).length }));

function ModeIcon({ mode, size = 18 }: { mode: Mode; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={MODE_STYLE[mode].icon} /></svg>;
}

export default function Progress() {
  const reducedMotion = useReducedMotion();
  const recent = [...HISTORY].reverse().slice(0, 5);
  return <main className="progress-page app-sidebar-layout min-h-svh bg-cream-gradient px-4 pb-12 pt-2 font-sans text-[#182137] sm:px-6 lg:pl-[calc(var(--sidebar-width)+48px)] lg:pr-8 lg:pt-6 [--sidebar-width:224px] has-[.sidebar-collapsed]:[--sidebar-width:80px]">
    <NavbarDashboard />
    <div className="mx-auto max-w-[1184px] space-y-6 pt-9 max-[700px]:pt-7">
      <PageHeading eyebrow="YOUR PROGRESS, IN FOCUS" title="Your Progress" subtitle="Look back at your growth, one interview at a time." />

      <div className="grid gap-4 md:grid-cols-3">
        <section className="progress-card progress-stat-card">
          <p className="progress-eyebrow">Interviews completed</p>
          <p className="progress-stat">{HISTORY.length}</p>
          <p className="progress-muted">Across coding, system design and repo debugging.</p>
        </section>
        <section className="progress-card progress-stat-card">
          <p className="progress-eyebrow">Average score</p>
          <p className="progress-stat">{average}<span className="text-2xl font-medium opacity-70">/100</span></p>
          <p className="progress-muted">Steady improvement every week this month.</p>
        </section>
        <section className="progress-card progress-stat-card">
          <p className="progress-eyebrow">Latest score</p>
          <p className="progress-stat">{latest}<span className="text-2xl font-medium opacity-70">/100</span></p>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-sm font-semibold">▲ {latest - first} points since your first interview</p>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className="progress-card p-6! sm:p-8!" aria-label="Overall score trend">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2>Your trend</h2><p className="progress-muted mt-1">Overall score per interview</p></div>
            <p className="text-sm font-semibold text-[#2f8a5b]">{first} → {latest}</p>
          </div>
          <div className="mt-6 h-72 min-w-0" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={HISTORY} margin={{ top: 16, right: 12, bottom: 0, left: -12 }}>
                <defs>
                  <linearGradient id="progressTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4566ed" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#4566ed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border, #e7e5df)" strokeDasharray="4 6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "var(--text-muted, #687087)" }} tickLine={false} axisLine={false} dy={8} interval="preserveStartEnd" />
                <YAxis domain={[50, 100]} ticks={[50, 60, 70, 80, 90, 100]} tick={{ fontSize: 12, fill: "var(--text-muted, #687087)" }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ stroke: "#4566ed", strokeOpacity: 0.25 }} content={({ active, payload }) => {
                  const point = payload?.[0]?.payload as DemoInterview | undefined;
                  if (!active || !point) return null;
                  return <div className="rounded-xl border border-[var(--border,#e7e5df)] bg-[var(--surface-raised,#fffdf8)] px-4 py-3 text-[var(--text,#182137)] shadow-lg"><p className="text-sm font-semibold">{point.title}</p><p className="mt-0.5 text-xs text-[var(--text-muted,#687087)]">{point.date} · {point.mode}</p><p className="mt-2 text-lg font-bold tabular-nums">{point.score}<span className="text-xs font-medium text-[var(--text-muted,#687087)]"> / 100</span></p></div>;
                }} />
                <Area type="monotone" dataKey="score" stroke="#4566ed" strokeWidth={3} fill="url(#progressTrendFill)" dot={{ r: 4, stroke: "#4566ed", strokeWidth: 2.5, fill: "var(--surface-raised, #fffdf8)" }} activeDot={{ r: 6, fill: "#4566ed", stroke: "#fff", strokeWidth: 2 }} isAnimationActive={!reducedMotion} animationDuration={1100} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="sr-only">Overall score rose from {first} on {HISTORY[0].date} to {latest} on {HISTORY[HISTORY.length - 1].date}.</p>
        </section>

        <section className="progress-card flex flex-col gap-7 p-6! sm:p-8!" aria-labelledby="skills-heading">
          <div>
            <h2 id="skills-heading">Skills</h2>
            <p className="progress-muted mt-1">Average score and change since your first interview</p>
            <ul className="mt-5 space-y-4">
              {SKILLS.map(skill => <li key={skill.label}>
                <div className="flex items-baseline justify-between text-sm"><span className="font-medium">{skill.label}</span><span className="tabular-nums"><strong className="text-base">{skill.score}</strong><span className="ml-2 text-xs font-semibold text-[#2f8a5b]">+{skill.change}</span></span></div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface,#f1efe8)]"><div className="h-full rounded-full bg-[#4566ed]" style={{ width: `${skill.score}%` }} /></div>
              </li>)}
            </ul>
          </div>
          <div>
            <h3 className="text-[15px] font-semibold">Practice mix</h3>
            <div className="mt-3 flex h-2.5 overflow-hidden rounded-full" aria-hidden="true">{modeCounts.map(({ mode, count }) => <div key={mode} style={{ flex: count, background: MODE_STYLE[mode].color }} />)}</div>
            <ul className="mt-3 space-y-2 text-sm">{modeCounts.map(({ mode, count }) => <li key={mode} className="flex items-center justify-between"><span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: MODE_STYLE[mode].color }} />{mode}</span><span className="tabular-nums text-[var(--text-muted,#687087)]">{count} interviews</span></li>)}</ul>
          </div>
        </section>
      </div>

      <section className="progress-card p-6! sm:p-8!" aria-labelledby="recent-heading">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="recent-heading">Recent interviews</h2><p className="progress-muted mt-1">Your last five sessions</p></div></div>
        <ul className="mt-4 divide-y divide-[var(--border,#e7e5df)]">
          {recent.map(item => <li key={item.title}>
            <Link to="/report/preview" className="group flex items-center gap-4 rounded-xl px-2 py-3.5 transition-colors hover:bg-[var(--surface,#f6f4ee)]">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ color: MODE_STYLE[item.mode].ink, background: `color-mix(in srgb, ${MODE_STYLE[item.mode].color} 22%, transparent)` }}><ModeIcon mode={item.mode} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold group-hover:text-[#4566ed]">{item.title}</span><span className="mt-0.5 block text-xs text-[var(--text-muted,#687087)]">{item.mode} · {item.difficulty} · {item.date}</span></span>
              <span className="text-right tabular-nums"><strong className="text-xl">{item.score}</strong><span className="text-xs text-[var(--text-muted,#687087)]"> /100</span></span>
              <span aria-hidden="true" className="text-[var(--text-muted,#687087)] group-hover:text-[#4566ed]">&#8599;</span>
            </Link>
          </li>)}
        </ul>
      </section>
    </div>
  </main>;
}
