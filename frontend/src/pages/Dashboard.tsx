import PageClouds from "../components/effects/PageClouds";
import DashboardTour from "../components/dashboard/DashboardTour";
import { dashboardTourSteps as tourSteps } from "../components/dashboard/dashboardTourSteps";
import PageHeading from "../components/ui/PageHeading";
import TypingDuck from "../components/dashboard/TypingDuck";

import TextType from "../components/effects/TextType";
import InterviewCalendar from "../components/dashboard/InterviewCalendar";
import NavbarDashboard from "../components/layout/NavbarDashboard";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useOutletContext } from "react-router-dom";
import { calendarRewards } from "../lib/calendarRewards";
import type { ProfileContext } from "../lib/profile";
import { getGreetingCopy, loadRecommendedProblem, type DashboardProblem } from "../lib/dashboard";

// Dashboard styling uses Tailwind; custom animation keyframes live in index.css.
const dashboardStyles = {
  "practice-dashboard": `bg-[var(--page-background)] text-[#182137] group/dashboard`,
  "dashboard-welcome": `flex flex-wrap items-center justify-between gap-4 pt-3 pb-0`,
  "dashboard-welcome-copy": `min-w-0 flex-1 [&>p:last-child]:mt-2 [&>p:last-child]:text-[14px] [&>p:last-child]:text-[#687087]`,
  "dashboard-water": `relative pb-10`,
  "dashboard-grid": `grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] [grid-template-areas:"launch_recommendation"_"activity_activity"] items-stretch gap-6 max-[767px]:grid-cols-[minmax(0,1fr)] max-[767px]:[grid-template-areas:"launch"_"recommendation"_"activity"] max-[767px]:gap-4`,
  "dashboard-glass": `relative min-w-0 rounded-[28px] border border-[#e4e2db] bg-[#fffdf8] p-7 text-[#182137] [scroll-margin-block:24px_240px] shadow-[0_16px_40px_-24px_#18213725] transition-[border-color,box-shadow] duration-200 max-[479px]:p-5  group-data-[tour-active=true]/dashboard:data-[tour-highlight=true]:opacity-100 group-data-[tour-active=true]/dashboard:data-[tour-highlight=true]:border-[#4566ed] group-data-[tour-active=true]/dashboard:data-[tour-highlight=true]:shadow-[0_0_0_3px_#4566ed40] motion-reduce:transition-none`,
  "dashboard-launch": `[grid-area:launch] isolate grid min-h-[410px] grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-center gap-0 overflow-hidden border-transparent! bg-[#4566ed]! p-8! text-white max-[639px]:grid-cols-1 max-[639px]:p-6!`,
  "dashboard-launch-copy": `relative z-10 min-w-0 [&>p:last-of-type]:mt-5 [&>p:last-of-type]:text-[14px] [&>p:last-of-type]:leading-[1.8] [&>p:last-of-type]:text-[#dce3ff]`,
  "dashboard-start": `mt-5 inline-flex min-h-14 items-center justify-center gap-3 rounded-[18px] bg-[#ffdf4f] px-5 py-3 text-[14px] font-semibold text-[#182137] transition-colors hover:bg-[#f4cf37] motion-reduce:transition-none`,
  "dashboard-recommendation": `[grid-area:recommendation] flex min-h-[410px] flex-col border-transparent! bg-[#ffdf4f]! p-8! max-[479px]:p-6!`,
  "dashboard-recommendation-empty": `[&>p]:mt-3 [&>p]:text-base [&>p]:font-medium [&>span]:mt-1.5 [&>span]:block [&>span]:text-xs [&>span]:leading-[1.6] [&>span]:text-[#58627b]`,
  "dashboard-activity": `[grid-area:activity] grid min-w-0 grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] items-start gap-6 max-[767px]:grid-cols-1`,
  "dashboard-progress-group": `grid min-w-0 content-start gap-6`,
  "dashboard-skills": `@container self-start pb-6 max-[479px]:pb-6 [&_h2]:text-[17px] [&_h2]:font-semibold [&_h2]:tracking-[-.025em]`,
  "dashboard-section-heading": `flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 [&>span]:text-[14px] [&>span]:text-[#58627b] max-[479px]:items-baseline`,
  "dashboard-streak-card": `[&_.dashboard-streak-tiles>div]:rounded-[10px] [&_.dashboard-streak-tiles>div]:border [&_.dashboard-streak-tiles>div]:border-[#b6c9f2] [&_.dashboard-streak-tiles>div]:bg-[#dce7ff] [&_.dashboard-streak-tiles>div]:bg-none [&_.dashboard-streak-tiles>div]:px-3 [&_.dashboard-streak-tiles>div]:py-2 [&_.dashboard-streak-tiles>div]:shadow-[0_3px_0_#a9bfe9,0_5px_10px_-5px_#18213725,inset_0_1px_0_#ffffff80] [&_.dashboard-streak-tiles_p:first-child]:text-[23px] [&_.dashboard-streak-tiles_p:first-child]:leading-[1.2]`,
  "dashboard-calendar": `self-start p-[18px] [&_.dashboard-card]:bg-transparent [&_.dashboard-card]:p-0 [&_.dashboard-card]:shadow-none [&_.dashboard-card_h2]:text-[17px] [&_.dashboard-card_h2]:font-semibold [&_.dashboard-card_h2]:tracking-[-.025em] [&_.dashboard-card>p:first-of-type]:mt-[5px] [&_.dashboard-card>p:first-of-type]:text-[14px] [&_.dashboard-card>.mb-4]:mt-3 [&_.dashboard-card>.mb-4]:mb-1.5 [&_.dashboard-card>.grid-cols-7]:gap-[3px] [&_.dashboard-card_.aspect-square]:aspect-auto [&_.dashboard-card_.aspect-square]:min-h-8 [&_.dashboard-card_.aspect-square]:rounded-lg [&_.dashboard-card_.aspect-square]:text-xs`,
} as const;

type LoadState<T> = { loading: boolean; data: T | null; error: string | null };
const initialLoad = { loading: true, data: null, error: null };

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
  const name = profile.display_name?.trim();
  const visitKey = "clario:dashboard-visited:v1:" + user.id;
  const [returningUser] = useState(() => {
    try { return localStorage.getItem(visitKey) === "yes" || localStorage.getItem(tourKey) === "done"; }
    catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem(visitKey, "yes"); } catch { /* Greeting still works without storage. */ }
  }, [visitKey]);
  const greeting = returningUser ? "Welcome back" : "Welcome";
  const welcomeText = name ? greeting + ", " + name + "." : greeting + ".";

  useEffect(() => {
    let active = true;
    async function load() {
      setProblem(initialLoad);
      try {
        const data = await loadRecommendedProblem(profile.starting_difficulty);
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
  return <main data-tour-invited={tourInvited && !tourActive} data-tour-active={tourActive} className={["practice-dashboard app-sidebar-layout [&.app-sidebar-layout:has(.sidebar-collapsed)]:[--sidebar-width:var(--sidebar-compact)] relative isolate min-h-svh overflow-clip pt-2 font-sans lg:pt-6 [--sidebar-width:224px] has-[.sidebar-collapsed]:[--sidebar-width:80px] [&_button]:cursor-pointer [&_:is(button,a):focus-visible]:outline-2 [&_:is(button,a):focus-visible]:outline-offset-4 [&_:is(button,a):focus-visible]:outline-[#3054ed] [&_>.app-sidebar]:mx-4 sm:[&_>.app-sidebar]:mx-6 lg:[&_>.app-sidebar]:mx-0", dashboardStyles["practice-dashboard"]].join(" ")}>
    <PageClouds />
    <NavbarDashboard onStartTour={openTour} tourActive={tourActive} />
    <div className={shell}><header id="dashboard-welcome" className={["dashboard-welcome", dashboardStyles["dashboard-welcome"]].join(" ")}>
      <PageHeading eyebrow="YOUR DIGITAL PRACTICE ROOM" title={<TextType key={welcomeText} as="span" text={welcomeText} typingSpeed={75} initialDelay={200} loop={false} showCursor cursorCharacter="|" cursorBlinkDuration={0.6} startOnVisible />} subtitle={getGreetingCopy(profile)} />
      <div className="flex items-center gap-3"><span className="dashboard-streak rounded-full bg-[#fff0a3] px-4 py-2 text-xs text-[#182137]">{demoStreak.current + " day" + (demoStreak.current === 1 ? "" : "s") + " streak"}</span><span className="grid size-12 place-items-center rounded-2xl bg-[#3054ed] font-semibold italic text-white" aria-label={name || "Your profile"}>{name ? name.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase() : "C"}</span></div>
    </header></div>
    <section aria-label="Your practice dashboard" className={["dashboard-water relative isolate pb-8", dashboardStyles["dashboard-water"]].join(" ")}>
      <div className={shell}>
        <div className={["dashboard-grid", dashboardStyles["dashboard-grid"]].join(" ")}>
          <section id="dashboard-launch" data-tour-highlight={tourStep !== null && tourSteps[tourStep].target === "launch"} className={["dashboard-glass dashboard-launch blue-clouds", dashboardStyles["dashboard-glass"], dashboardStyles["dashboard-launch"]].join(" ")}>

            <div className={["dashboard-launch-copy", dashboardStyles["dashboard-launch-copy"]].join(" ")}><span className="inline-flex items-center gap-2 rounded-full bg-[#e9edff]/90 px-3 py-2 font-mono text-[14px] font-semibold text-[#4566ed]"><span className="size-2 rounded-full bg-[#2cbe94] shadow-[0_0_0_4px_#2cbe9422]" aria-hidden="true" />AI interviewer online</span><h2 className="mt-8 text-[clamp(30px,3.3vw,48px)] font-semibold leading-[1.05] tracking-[-.05em] text-white">Ready to think<br />out loud?</h2><p>Practice your approach, explain your reasoning, and build interview confidence.</p><Link to="/interview" className={dashboardStyles["dashboard-start"]}><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/></svg>Start an interview</Link></div>
            <button ref={duckRef} type="button" onClick={event => openTour(event.currentTarget)} aria-label="Take a dashboard tour with your typing duck coach" aria-haspopup="dialog" aria-expanded={tourActive} aria-controls="dashboard-tour" className="relative z-0 mx-auto aspect-[5/6] w-full max-w-[360px] self-center justify-self-center border-0 bg-transparent p-0 shadow-none max-[639px]:mt-5 max-[639px]:w-[85%] focus-visible:outline-white!"><TypingDuck /></button>
          </section>
          <section id="dashboard-recommendation" data-tour-highlight={tourStep !== null && tourSteps[tourStep].target === "recommendation"} aria-labelledby="recommendation-heading" className={["dashboard-glass dashboard-recommendation",dashboardStyles["dashboard-glass"],dashboardStyles["dashboard-recommendation"]].join(" ")}>
            <div className="flex items-center justify-between gap-4"><h2 id="recommendation-heading" className="font-mono text-[14px] font-medium tracking-[.14em]">NEXT UP FOR YOU</h2><svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m14 3 1.5 4.5L20 9l-4.5 1.5L14 15l-1.5-4.5L8 9l4.5-1.5ZM5 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/></svg></div>
            {problem.loading ? <p role="status" className="mt-12 text-sm">Finding your next problem...</p> : problem.error ? <InlineError message={problem.error} onRetry={() => setProblemRetry(value=>value+1)} /> : problem.data ? <>
              <div className="mt-10 flex flex-wrap items-center gap-2 font-mono text-[14px] uppercase"><span>{problem.data.difficulty}</span>{problem.data.topic && <><span aria-hidden="true">&#8226;</span><span>{problem.data.topic}</span></>}</div>
              <h3 className="mt-4 text-[clamp(26px,2.6vw,36px)] font-normal leading-[1.13] tracking-[-.045em]">{problem.data.title}</h3>
              <p className="mt-4 text-[14px] leading-[1.8]">A {problem.data.difficulty.toLowerCase()} challenge{problem.data.topic ? " to strengthen your " + problem.data.topic.toLowerCase() + " skills." : " matched to your practice level."}</p>
              <div className="mt-6 mb-7 flex items-center gap-2 text-[14px]"><svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>At your pace<span className="ml-3">Guided practice</span></div>
              <Link to="/interview?mode=recommended" state={{selectedProblem:{slug:problem.data.slug,title:problem.data.title,difficulty:problem.data.difficulty}}} className="mt-auto flex min-h-12 items-center justify-center gap-4 rounded-[14px] border border-[#182137]/25 bg-white/15 px-4 py-3 text-[14px] font-semibold transition-colors hover:bg-white/30">Practice this problem <span aria-hidden="true">&#8594;</span></Link>
            </> : <div className="flex flex-1 flex-col justify-center"><h3 className="mt-8 text-3xl leading-tight tracking-tight">Your next challenge<br />starts here.</h3><p className="mt-4 text-sm leading-7">Choose a problem from the library to start practicing.</p><Link to="/problems" className="mt-8 flex min-h-12 items-center justify-center gap-4 rounded-[14px] border border-[#182137]/25 bg-white/15 px-4 py-3 text-[14px] font-semibold hover:bg-white/30">Explore the library <span aria-hidden="true">&#8594;</span></Link></div>}
          </section>
          <div className={dashboardStyles["dashboard-activity"]}>
            <div className={["dashboard-progress-group", dashboardStyles["dashboard-progress-group"]].join(" ")}>
              <InterviewStreak streak={demoStreak} />
              <section id="dashboard-skills" data-tour-highlight={tourStep !== null && tourSteps[tourStep].target === "skills"} className={["dashboard-glass dashboard-skills", dashboardStyles["dashboard-glass"], dashboardStyles["dashboard-skills"]].join(" ")}><div className={["dashboard-section-heading", dashboardStyles["dashboard-section-heading"]].join(" ")}><h2 className="text-xl font-semibold tracking-tight text-[#182137]">Your skill signal</h2><span>Interview progress</span></div><SkillMeters /></section>
              <DuckyMessage message={demoCalendar.duckyMessage} />
            </div>
            <section id="dashboard-calendar" data-tour-highlight={tourStep !== null && tourSteps[tourStep].target === "calendar"} className={["dashboard-glass dashboard-calendar", dashboardStyles["dashboard-glass"], dashboardStyles["dashboard-calendar"]].join(" ")}><InterviewCalendar userId={`demo:december-2026:${user.id}`} interviews={demoInterviews} completionDates={demoCalendar.completionDates} streak={demoStreak} now={demoCalendar.today} demo /></section>
          </div>
        </div>
      </div>
    </section>
    {tourStep !== null && <DashboardTour step={tourStep} onStep={setTourStep} onClose={closeTour} />}
  </main>;
}

function InterviewStreak({ streak }: { streak: ReturnType<typeof calendarRewards> }) {
  return <section aria-labelledby="streak-heading" className={["dashboard-streak-card", dashboardStyles["dashboard-glass"], dashboardStyles["dashboard-streak-card"]].join(" ")}>
    <h2 id="streak-heading" className="text-[17px] font-semibold tracking-[-.025em]">Interview streak</h2>
    <div className="dashboard-streak-tiles mt-2.5 grid grid-cols-2 gap-2">
      <div className="rounded-xl bg-[#e7f0fc] px-4 py-3"><p className="flex flex-wrap items-center gap-1 text-2xl font-semibold text-[#2378db]"><svg aria-hidden="true" viewBox="0 0 24 24" className="mr-1 h-5 w-5 shrink-0" fill="#ffdf4f" stroke="#182137" strokeWidth="1.5"><path d="M12 3c1 5-4 5-2 9 1-2 3-2 4-5 3 3 5 6 4 9a6 6 0 0 1-12 0c-1-4 3-7 6-13Z" /></svg>{streak.current}<span className="ml-1 text-xs font-normal">days</span></p><p className="mt-1 text-[14px] text-[#55595c]">Current streak</p><p className="mt-1 text-xs text-[var(--text-muted)]">{streak.status === "active-today" ? "Continued today" : streak.status === "continue-today" ? "Continue today" : "Start a fresh streak"}</p></div>
      <div className="rounded-xl bg-cream-gradient px-4 py-3"><p className="flex flex-wrap items-center gap-1 text-2xl font-semibold"><svg aria-hidden="true" viewBox="0 0 24 24" className="mr-1 h-5 w-5 shrink-0" fill="#ffdf4f" stroke="#182137" strokeWidth="1.5"><path d="M8 3h8v6a4 4 0 0 1-8 0V3Zm4 10v5m-4 3h8v-3H8v3ZM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4" /></svg>{streak.longest}<span className="ml-1 text-xs font-normal">days</span></p><p className="mt-1 text-[14px] text-[#55595c]">Longest streak</p></div>
    </div>
  </section>;
}

function DuckyMessage({ message }: { message: string }) {
  const parts = message.split(/(\b\d+-day (?:streak|milestone)\b|\b\d+(?: more| different)? days?\b)/gi);

  return <section aria-labelledby="ducky-message-heading" className="grid min-w-0 grid-cols-[clamp(3.25rem,22%,5rem)_minmax(0,1fr)] items-center gap-3.5 rounded-[28px] border border-[#c8daf6] bg-[#e7f0fc] p-4 text-[color:#182137] shadow-[0_8px_24px_-16px_#18213745] sm:p-5">
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute -top-1 right-0 text-sm text-[#4566ed]/55">✦</span>
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 text-xs text-[#9b7920]/65">✦</span>
      <img src={import.meta.env.BASE_URL + "duckhead.png"} alt="" width={80} height={80} className="aspect-square w-full object-contain" />
    </div>
    <div className="relative min-w-0 rounded-2xl bg-[#fff7df] px-3.5 py-3 before:absolute before:top-1/2 before:-left-1.5 before:size-3 before:-translate-y-1/2 before:rotate-45 before:bg-inherit before:content-['']">
      <h2 id="ducky-message-heading" className="text-[15px] font-bold">Ducky says…</h2>
      <p className="mt-1 text-sm leading-relaxed">
        {parts.map((part, index) => index % 2 === 0 ? part :
          <mark key={index} className="rounded-sm bg-[#ffdf4f]/65 px-0.5 font-semibold text-inherit">{part}</mark>,
        )}
      </p>
    </div>
  </section>;
}

const skillSignal = {
  Technical: { score: 47, fill: "#4566ed", icon: "m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18" },
  Communication: { score: 49.6, fill: "#ffdf4f", icon: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2 5h10M7 12h7" },
  Reasoning: { score: 45.8, fill: "#2cbe94", icon: "M9 18h6m-5 4h4m-5-7c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7" },
};

function SkillMeters() {
  return <ul className="mt-5 grid gap-3.5">
    {Object.entries(skillSignal).map(([label, skill]) => {
      const score = Math.min(100, Math.max(0, skill.score));
      return <li key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 @min-[360px]:grid-cols-[9.5rem_minmax(0,1fr)_3.5rem]">
        <span className="col-start-1 row-start-1 flex items-center gap-2 text-sm text-[#58627b]">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={skill.icon} />
          </svg>
          {label}
        </span>
        <span aria-hidden="true" className="skill-meter-value col-start-2 row-start-1 text-right text-sm font-medium text-[#182137] tabular-nums @min-[360px]:col-start-3">{score}%</span>
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
          aria-valuetext={`${score}%`}
          className="col-span-2 col-start-1 row-start-2 grid min-w-0 grid-cols-10 gap-1 @min-[360px]:col-span-1 @min-[360px]:col-start-2 @min-[360px]:row-start-1"
        >
          {Array.from({ length: 10 }, (_, index) => {
            const fillPercent = Math.min(100, Math.max(0, score * 10 - index * 100));
            return <span aria-hidden="true" key={index} className="skill-meter-block h-2.5 overflow-hidden rounded-sm bg-[#eae5da]">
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
