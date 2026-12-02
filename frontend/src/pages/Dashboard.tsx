import DashboardTour from "../components/dashboard/DashboardTour";
import { dashboardTourSteps as tourSteps } from "../components/dashboard/dashboardTourSteps";
import TypingDuck from "../components/dashboard/TypingDuck";

import TextType from "../components/effects/TextType";
import DashboardStreakStrip from "../components/dashboard/DashboardStreakStrip";
import InterviewCalendar from "../components/dashboard/InterviewCalendar";
import NavbarDashboard from "../components/layout/NavbarDashboard";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { Pie, PieChart, Sector, type PieSectorShapeProps } from "recharts";
import { calendarRewards } from "../lib/calendarRewards";
import { chicagoDate } from "../lib/interviewCalendar";
import { createModeSession } from "../lib/api";
import { interviewRoomUrl } from "../lib/interviewModes";
import type { ProfileContext } from "../lib/profile";
import { loadRecommendedProblem, type DashboardProblem } from "../lib/dashboard";

const dashboardStyles = {
  "practice-dashboard": "bg-[var(--page-background)] text-[#182137] group/dashboard",
  "dashboard-glass": "relative min-w-0 rounded-[22px] border border-[#e4e2db] bg-[#fffdf8] p-4 text-[#182137] shadow-[0_12px_28px_-24px_#18213740] sm:p-5 lg:p-6 [scroll-margin-block:24px_240px] transition-[border-color,box-shadow] duration-200 group-data-[tour-active=true]/dashboard:data-[tour-highlight=true]:opacity-100 group-data-[tour-active=true]/dashboard:data-[tour-highlight=true]:border-[#4566ed] group-data-[tour-active=true]/dashboard:data-[tour-highlight=true]:shadow-[0_0_0_3px_#4566ed40] motion-reduce:transition-none",
  "dashboard-start": "dashboard-start mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#ffdf4f] px-3.5 py-2 text-sm font-semibold text-[#182137] hover:bg-[#f4cf37] md:mt-auto",
  "dashboard-recommendation-action": "mt-auto flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#182137]/25 bg-white/15 px-3 py-2 text-center text-sm font-semibold hover:bg-white/30",
} as const;

type LoadState<T> = { loading: boolean; data: T | null; error: string | null };
const initialLoad = { loading: true, data: null, error: null };
const dashboardHeading = "Ready for your next breakthrough?";

const demoCalendar = {
  today: new Date("2026-12-02T18:00:00Z"),
  completionDates: [
    "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02",
  ].map(day => `${day}T17:00:00Z`),
  duckyMessage: "Five days in a row! You’re building a habit—keep your streak going tomorrow.",
};
const demoStreak = calendarRewards(demoCalendar.completionDates, demoCalendar.today);
const demoInterviews = demoCalendar.completionDates.map(endedAt => ({
  id: `demo-${endedAt.slice(0, 10)}`,
  title: "Demo interview",
  endedAt,
}));

export default function Dashboard() {
  const { profile, user } = useOutletContext<ProfileContext>();
  const location = useLocation();
  const tourKey = "clario:dashboard-tour:v1:" + user.id;
  const [tourInvited, setTourInvited] = useState(() => {
    try { return localStorage.getItem(tourKey) !== "done"; } catch { return true; }
  });
  const requestedTour = location.state?.startDashboardTour === true ? (location.state?.tourRequest ?? location.key) : null;
  const [handledTour, setHandledTour] = useState(requestedTour);
  const [tourStep, setTourStep] = useState<number | null>(() => location.state?.startDashboardTour === true ? 0 : null);
  if (requestedTour && requestedTour !== handledTour) {
    setHandledTour(requestedTour);
    setTourStep(0);
  }
  const duckRef = useRef<HTMLButtonElement>(null);
  const tourOpenerRef = useRef<HTMLButtonElement | null>(null);
  const tourActive = tourStep !== null;

  function openTour(trigger: HTMLButtonElement) {
    tourOpenerRef.current = trigger;
    setTourStep(0);
  }

  function closeTour() {
    setTourStep(null);
    setTourInvited(false);
    try { localStorage.setItem(tourKey, "done"); } catch { /* The tour still works without storage. */ }
    const opener = tourOpenerRef.current;
    requestAnimationFrame(() => {
      (opener?.isConnected ? opener : duckRef.current)?.focus({ preventScroll: true });
    });
  }

  const [problem, setProblem] = useState<LoadState<DashboardProblem>>(initialLoad);
  const [problemRetry, setProblemRetry] = useState(0);
  const navigate = useNavigate();
  const [startingProblem, setStartingProblem] = useState(false);
  const [startProblemError, setStartProblemError] = useState<string | null>(null);
  // Skip the selection page: create the session and open the sandbox directly.
  async function practiceRecommended(slug: string) {
    if (startingProblem) return;
    setStartingProblem(true); setStartProblemError(null);
    try {
      const session = await createModeSession({ mode: "recommended", problemSlug: slug, language: "python3" });
      navigate(interviewRoomUrl(slug, session.id, "recommended"));
    } catch (error) {
      setStartProblemError(error instanceof Error ? error.message : "Could not start your interview. Please try again.");
      setStartingProblem(false);
    }
  }
  useEffect(() => {
    let active = true;
    async function load() {
      setProblem(initialLoad);
      try {
        const data = await loadRecommendedProblem();
        if (active) setProblem({ loading: false, data, error: null });
      } catch (err) {
        if (import.meta.env.DEV) console.error("Recommended problem loading failed", err);
        if (active) setProblem({ loading: false, data: null, error: "We couldn't load your next problem." });
      }
    }
    void load();
    return () => { active = false; };
  }, [profile.starting_difficulty, problemRetry]);


  const shell = "relative z-1 mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:pl-[calc(var(--sidebar-width)+48px)] lg:pr-8";
  const calendarUser = `demo:december-2026:${user.id}`;
  return <main data-tour-invited={tourInvited && !tourActive} data-tour-active={tourActive} className={["practice-dashboard app-sidebar-layout [&.app-sidebar-layout:has(.sidebar-collapsed)]:[--sidebar-width:var(--sidebar-compact)] relative isolate min-h-svh overflow-clip pt-2 font-sans lg:pt-6 [--sidebar-width:224px] has-[.sidebar-collapsed]:[--sidebar-width:80px] [&_button]:cursor-pointer [&_:is(button,a):focus-visible]:outline-2 [&_:is(button,a):focus-visible]:outline-offset-4 [&_:is(button,a):focus-visible]:outline-[#3054ed] [&_>.app-sidebar]:mx-4 sm:[&_>.app-sidebar]:mx-6 lg:[&_>.app-sidebar]:mx-0", dashboardStyles["practice-dashboard"]].join(" ")}>
    <NavbarDashboard onStartTour={openTour} tourActive={tourActive} />
    <div className={`${shell} pb-10`}>
      <header id="dashboard-welcome" className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pt-3">
        <h1 aria-label={dashboardHeading} className="grid min-w-0 text-[clamp(22px,2.5vw,32px)] font-semibold leading-tight tracking-tight text-[var(--text)]">
          <span aria-hidden="true" className="invisible col-start-1 row-start-1">{dashboardHeading}</span>
          <TextType aria-hidden="true" className="col-start-1 row-start-1" as="span" text={dashboardHeading} typingSpeed={75} initialDelay={200} loop={false} showCursor cursorCharacter="|" cursorBlinkDuration={0.6} startOnVisible />
        </h1>
        <time dateTime={chicagoDate(demoCalendar.today)} className="text-sm font-medium text-[var(--text-muted)]">
          {demoCalendar.today.toLocaleDateString("en-US", { timeZone: "America/Chicago", weekday: "long", month: "long", day: "numeric", year: "numeric" })}
        </time>
      </header>
      <section aria-label="Your practice dashboard" className="grid gap-5 lg:gap-6">
        <div className="grid items-stretch gap-5 md:min-h-[25rem] md:grid-cols-[minmax(0,0.65fr)_minmax(0,0.35fr)] lg:gap-6">
          <section id="dashboard-launch" data-tour-highlight={tourStep !== null && tourSteps[tourStep].target === "launch"} className={`${dashboardStyles["dashboard-glass"]} dashboard-launch blue-clouds isolate grid items-center gap-3 overflow-hidden border-transparent! bg-[#4566ed]! text-white min-[460px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]`}>
            <div className="dashboard-launch-copy relative z-10 min-w-0 md:flex md:flex-col md:items-start md:self-stretch">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#e9edff]/90 px-2.5 py-1.5 font-mono text-xs text-[#3054ed]"><span className="size-2 rounded-full bg-[#2cbe94]" aria-hidden="true" />AI interviewer online</span>
              <h2 className="mt-4 text-[clamp(27px,3.4vw,46px)] font-semibold leading-[1.05] tracking-[-.05em] text-white md:mt-8">Ready to think<br />out loud?</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#e8edff] md:mb-6">Practice your approach, explain your reasoning, and build interview confidence.</p>
              <Link to="/interview" className={dashboardStyles["dashboard-start"]}><svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/></svg>Start an interview</Link>
            </div>
            <button ref={duckRef} type="button" onClick={event => openTour(event.currentTarget)} aria-label="Take a dashboard tour with your typing duck coach" aria-haspopup="dialog" aria-expanded={tourActive} aria-controls="dashboard-tour" className="relative z-0 mx-auto mt-1 aspect-[5/6] w-full max-w-40 justify-self-center border-0 bg-transparent p-0 shadow-none min-[460px]:mt-0 min-[460px]:max-w-60 md:max-w-72 lg:max-w-80 focus-visible:outline-white!"><TypingDuck /></button>
          </section>
          <section id="dashboard-recommendation" data-tour-highlight={tourStep !== null && tourSteps[tourStep].target === "recommendation"} aria-labelledby="recommendation-heading" className={`${dashboardStyles["dashboard-glass"]} dashboard-recommendation flex flex-col border-transparent! bg-[#ffdf4f]!`}>
            <div className="flex items-center justify-between gap-3"><h2 id="recommendation-heading" className="font-mono text-xs font-medium tracking-[.14em]">NEXT UP FOR YOU</h2><svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m14 3 1.5 4.5L20 9l-4.5 1.5L14 15l-1.5-4.5L8 9l4.5-1.5ZM5 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/></svg></div>
            {problem.loading ? <p role="status" className="mt-5 text-sm">Finding your next problem...</p> : problem.error ? <InlineError message={problem.error} onRetry={() => setProblemRetry(value => value + 1)} /> : problem.data ? <>
              <h3 className="mt-4 break-words text-[clamp(25px,2.5vw,36px)] font-semibold leading-tight tracking-[-.04em] md:mt-8">{problem.data.title}</h3>
              <p className="mt-2 text-xs font-medium leading-relaxed">{problem.data.difficulty}{problem.data.topic && <> <span aria-hidden="true">·</span> {problem.data.topic}</>}</p>
              <p className="mt-2 mb-4 text-sm leading-relaxed">A {problem.data.difficulty.toLowerCase()} challenge matched to your practice level.</p>
              {startProblemError && <p role="alert" className="mb-3 text-sm text-[#a3261c]">{startProblemError}</p>}
              <button type="button" onClick={() => { if (problem.data) void practiceRecommended(problem.data.slug); }} disabled={startingProblem} className={`${dashboardStyles["dashboard-recommendation-action"]} w-full disabled:cursor-wait disabled:opacity-70`}>{startingProblem ? "Starting..." : <>Practice this problem <span aria-hidden="true">→</span></>}</button>
            </> : <>
              <h3 className="mt-4 text-2xl font-semibold leading-tight tracking-tight">Your next challenge starts here.</h3>
              <p className="mt-2 mb-4 text-sm leading-relaxed">Choose a problem from the library to start practicing.</p>
              <Link to="/problems" className={dashboardStyles["dashboard-recommendation-action"]}>Explore the library <span aria-hidden="true">→</span></Link>
            </>}
          </section>
        </div>
        <DashboardStreakStrip streak={demoStreak} userId={calendarUser} />
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,0.48fr)_minmax(0,0.52fr)] md:items-stretch lg:gap-6">
          <section id="dashboard-skills" data-tour-highlight={tourStep !== null && tourSteps[tourStep].target === "skills"} className={`${dashboardStyles["dashboard-glass"]} dashboard-skills md:grid md:grid-rows-[calc(50%+1px)_minmax(0,1fr)] md:p-0! md:[contain:size]`}>
            <div className="md:px-5 md:pt-5 lg:px-6 lg:pt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="text-lg font-semibold tracking-tight">Your skill signal</h2>
                <Link to="/progress" className="text-xs font-semibold text-[var(--primary)] hover:underline">View progress <span aria-hidden="true">→</span></Link>
              </div>
              <SkillBalanceChart />
            </div>
            <div className="@container mt-4 md:mt-0 md:grid md:content-center md:px-5 lg:px-6">
              <SkillMeters />
            </div>
          </section>
          <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
            <CueMessageCard message={demoCalendar.duckyMessage} />
            <div id="dashboard-calendar" data-tour-highlight={tourStep !== null && tourSteps[tourStep].target === "calendar"} className={`${dashboardStyles["dashboard-glass"]} dashboard-calendar [&_.dashboard-card]:bg-transparent [&_.dashboard-card]:p-0 [&_.dashboard-card]:shadow-none`}>
              <InterviewCalendar userId={calendarUser} interviews={demoInterviews} completionDates={demoCalendar.completionDates} now={demoCalendar.today} demo />
            </div>
          </div>
        </div>
      </section>
    </div>
    {tourStep !== null && <DashboardTour step={tourStep} onStep={setTourStep} onClose={closeTour} />}
  </main>;
}

function CueMessageCard({ message }: { message: string }) {
  return <section aria-labelledby="ducky-message-heading" className="flex min-w-0 items-center gap-3 rounded-[22px] border border-[var(--border)] bg-[var(--surface-blue)] px-4 py-3 text-[var(--text)] shadow-[0_12px_28px_-24px_#18213740] sm:px-5">
    <img src={import.meta.env.BASE_URL + "duckhead.png"} alt="" width={44} height={44} className="size-11 shrink-0 object-contain" />
    <div className="min-w-0">
      <h2 id="ducky-message-heading" className="text-sm font-bold">Cue says…</h2>
      <p className="mt-0.5 text-xs leading-relaxed">{message}</p>
    </div>
  </section>;
}

const skillSignal = {
  Technical: { score: 47, fill: "#4566ed", icon: "m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18" },
  Communication: { score: 49.6, fill: "#ffdf4f", icon: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2 5h10M7 12h7" },
  Reasoning: { score: 45.8, fill: "#ff9a25", icon: "M9 18h6m-5 4h4m-5-7c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7" },
};

const skillBalance = Object.entries(skillSignal).map(([label, { score, fill }]) => ({ label, score, fill }));

function SkillBalanceChart() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const activeIndex = hovered ?? focused;
  const active = activeIndex === null ? null : skillBalance[activeIndex];

  function renderSlice({ index, cx, cy, innerRadius, outerRadius, startAngle, endAngle }: PieSectorShapeProps) {
    const { label, score, fill } = skillBalance[index];
    const selected = activeIndex === index;
    return <g
      role="img"
      aria-label={`${label}: ${score}%`}
      tabIndex={0}
      className="focus:outline-none"
      onMouseEnter={() => setHovered(index)}
      onMouseLeave={() => setHovered(null)}
      onFocus={() => setFocused(index)}
      onBlur={() => setFocused(null)}
    >
      <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius} startAngle={startAngle} endAngle={endAngle}
        fill={fill} stroke={selected ? "#182137" : "var(--surface-raised)"} strokeWidth={selected ? 2.5 : 1.5} />
    </g>;
  }

  return <figure aria-label="Relative skill balance" className="mt-6 grid justify-items-center md:mt-7">
    <figcaption className="text-xs font-medium text-[var(--text-muted)]">Relative skill balance</figcaption>
    <PieChart width={176} height={176} accessibilityLayer={false}>
      <Pie data={skillBalance} dataKey="score" nameKey="label" outerRadius={82} isAnimationActive={false} shape={renderSlice} />
    </PieChart>
    <p className="min-h-4 text-center text-xs font-semibold text-[var(--text)]">
      {active && `${active.label}: ${active.score}%`}
    </p>
  </figure>;
}

function SkillMeters() {
  return <ul className="grid gap-5">
    {Object.entries(skillSignal).map(([label, skill]) => {
      const score = Math.min(100, Math.max(0, skill.score));
      return <li key={label} className="grid grid-cols-[8rem_minmax(0,1fr)_2.5rem] items-center gap-x-2 @min-[360px]:grid-cols-[9rem_minmax(0,1fr)_3rem] @min-[360px]:gap-x-3">
        <span className="flex items-center gap-1.5 text-xs font-medium text-[#58627b] @min-[360px]:text-sm">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={skill.icon} />
          </svg>
          {label}
        </span>
        <span aria-hidden="true" className="skill-meter-value col-start-3 row-start-1 text-right text-xs font-semibold text-[#182137] tabular-nums @min-[360px]:text-sm">{score}%</span>
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
          aria-valuetext={`${score}%`}
          className="col-start-2 row-start-1 grid min-w-0 grid-cols-10 gap-1 @min-[360px]:gap-1.5"
        >
          {Array.from({ length: 10 }, (_, index) => {
            const fillPercent = Math.min(100, Math.max(0, score * 10 - index * 100));
            return <span aria-hidden="true" key={index} className="skill-meter-block h-2.5 overflow-hidden rounded-sm bg-[#eae5da] @min-[360px]:h-3">
              <span className="block h-full" style={{ width: `${fillPercent}%`, backgroundColor: skill.fill }} />
            </span>;
          })}
        </div>
      </li>;
    })}
  </ul>;
}

function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div className="mt-6"><p role="alert" className="text-sm leading-6 text-[#687087]">{message}</p><button type="button" onClick={onRetry} className="mt-3 text-xs font-semibold underline underline-offset-4">Retry</button></div>;
}
