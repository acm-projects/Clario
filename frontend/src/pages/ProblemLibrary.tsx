import InterviewScenery from "../components/effects/InterviewScenery";
import ProblemLoading from "../components/ui/ProblemLoading";
import PageHeading from "../components/ui/PageHeading";
import NavbarDashboard from "../components/layout/NavbarDashboard";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useFeaturedRecommendation } from "../lib/useFeaturedRecommendation";
import { loadProblems, type ProblemSummary } from "../lib/problems";

import { createModeSession } from "../lib/api";
import { interviewRoomUrl } from "../lib/interviewModes";
import type { Language } from "../types";

const bannerButtonStyle = "library-start-button [&.library-start-button]:[display:inline-flex] [&.library-start-button]:[align-items:center] [&.library-start-button]:[gap:28px] [&.library-start-button]:[padding:16px_18px] [&.library-start-button]:[border-radius:15px] [&.library-start-button]:[background:#ffdf4f] [&.library-start-button]:[color:#182137] [&.library-start-button]:[font-size:14px] [&.library-start-button]:[font-weight:600] [&.library-start-button:hover]:[background:#ffe879]";

type DifficultyFilter = "All" | "Easy" | "Medium" | "Hard";
const filters: DifficultyFilter[] = ["All", "Easy", "Medium", "Hard"];
const difficultyOrder = { Easy: 0, Medium: 1, Hard: 2 };

const problemNumberColors = [
  "bg-[#e9edff] text-[#3054ed]",
  "bg-[#fff3ba] text-[#8a6b18]",
  "bg-[#eee7ff] text-[#7952b3]",
];
const problemDifficultyColors: Record<string, string> = {
  easy: "bg-[#e3f0e6] text-[#24623f]",
  medium: "bg-[#fff1cb] text-[#78540c]",
  hard: "bg-[#fbe9eb] text-[#a72d39]",
};

export default function ProblemLibrary() {
  const [searchParams] = useSearchParams();
  const choosing = ["custom", "practice"].includes(searchParams.get("choose") ?? "");
  const navigate = useNavigate();
  const [startingSlug, setStartingSlug] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>("python3");
  const languageChanged = useRef(false);
  const applySavedLanguage = useCallback((savedLanguage: Language) => {
    if (!languageChanged.current) setLanguage(savedLanguage);
  }, []);
  const featured = useFeaturedRecommendation(applySavedLanguage);
  const startingRef = useRef(false);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("All");
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All");
  const [sort, setSort] = useState("difficulty");
  const [allProblems, setAllProblems] = useState<ProblemSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const source = allProblems;
  const [showTopics, setShowTopics] = useState(false);
  const topics = Array.from(new Set(source.flatMap((problem) => problem.topics))).sort();
  const problems = source.filter((problem) =>
    (difficulty === "All" || problem.difficulty === difficulty) &&
    (topic === "All" || problem.topics.includes(topic)) &&
    [problem.title, problem.leetcode_id, ...problem.topics].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ).sort((a, b) => sort === "title" ? a.title.localeCompare(b.title) : difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty] || a.title.localeCompare(b.title));
  function resetFilters() { setDifficulty("All"); setTopic("All"); setQuery(""); }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError(null);
      try {
        const data = await loadProblems(controller.signal);
        if (!controller.signal.aborted) setAllProblems(data);
      } catch {
        if (!controller.signal.aborted) setError("We couldn't load the problem library. Please check that the backend is running and try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [retry]);


  const recommended = featured.status === "ready" ? featured.problem : null;
  async function startCustom(problem: Pick<ProblemSummary, "slug">, mode: "custom" | "recommended" = "custom") {
    if (startingRef.current) return;
    startingRef.current = true; setStartingSlug(problem.slug); setStartError(null);
    try {
      const session = await createModeSession({ mode, problemSlug: problem.slug, language });
      navigate(interviewRoomUrl(problem.slug, session.id, mode));
    } catch (error) { setStartError(error instanceof Error ? error.message : "We couldn't start this interview."); }
    finally { startingRef.current = false; setStartingSlug(null); }
  }
  return <main className={"reference-library [&.reference-library_:is(a,button,input,select):focus-visible]:[outline:2px_solid_#3054ed] [&.reference-library_:is(a,button,input,select):focus-visible]:[outline-offset:4px] [&.reference-library_button]:[cursor:pointer] [&.reference-library_button:disabled]:[opacity:.6] [&.reference-library_button:disabled]:[cursor:wait] app-sidebar-layout [&.app-sidebar-layout:has(.sidebar-collapsed)]:[--sidebar-width:var(--sidebar-compact)] min-h-svh bg-[var(--page-background)] px-4 pb-12 pt-2 font-sans text-[#182137] sm:px-6 lg:pl-[calc(var(--sidebar-width)+48px)] lg:pr-8 lg:pt-6 [--sidebar-width:224px] has-[.sidebar-collapsed]:[--sidebar-width:80px]"}>
    <InterviewScenery />
    <NavbarDashboard />
    <section className={"reference-library-content [&.reference-library-content]:[max-width:1184px] [&.reference-library-content]:[margin:auto] [&.reference-library-content]:[padding:36px_0_24px] [@media_(max-width:700px)]:[&.reference-library-content]:[padding-top:28px]"} aria-labelledby="library-heading">
      <PageHeading id="library-heading" eyebrow={loading ? "FIND YOUR NEXT CHALLENGE" : source.length + " CHALLENGES TO EXPLORE"} title="Problem library" />
      {choosing && <div className={"library-choose-notice [&.library-choose-notice]:[display:flex] [&.library-choose-notice]:[justify-content:space-between] [&.library-choose-notice]:[flex-wrap:wrap] [&.library-choose-notice]:[gap:12px] [&.library-choose-notice]:[background:#fffdf8] [&.library-choose-notice]:[padding:16px] [&.library-choose-notice]:[border-radius:12px] [&.library-choose-notice]:[margin-bottom:20px] [&.library-choose-notice]:[font-size:14px] [&.library-choose-notice_a]:[color:#3054ed] [&.library-choose-notice_a]:[text-decoration:underline]"}><span>Pick a problem for your practice interview.</span><Link to="/interview">Back to interview modes &#8599;</Link></div>}
      <div className={"blue-clouds library-recommendation [&.library-recommendation]:[position:relative] [&.library-recommendation]:[display:grid] [&.library-recommendation]:[grid-template-columns:minmax(0,1.5fr)_minmax(220px,1fr)] [&.library-recommendation]:[min-height:274px] [&.library-recommendation]:[overflow:hidden] [&.library-recommendation]:[border-radius:26px] bg-[linear-gradient(115deg,#3054ed,#263dae)] text-white [&.library-recommendation]:[box-shadow:0_18px_40px_-20px_#304b9140] [&.library-recommendation_h2]:[margin:22px_0_12px] [&.library-recommendation_h2]:[font-size:34px] [&.library-recommendation_h2]:[font-weight:500] [&.library-recommendation_h2]:[letter-spacing:-.05em] [&.library-recommendation_h2]:[line-height:1.2] [@media_(max-width:1100px)]:[&.library-recommendation_h2]:[font-size:29px] [@media_(max-width:700px)]:[&.library-recommendation]:[grid-template-columns:1fr]"}>
        <div className={"library-recommendation-copy [&.library-recommendation-copy]:[position:relative] [&.library-recommendation-copy]:[z-index:1] [&.library-recommendation-copy]:[padding:36px_40px] [&.library-recommendation-copy_>_.reference-eyebrow]:[color:#bdccff] [&.library-recommendation-copy_>_p:not(.reference-eyebrow)]:[color:#dce3ff] [&.library-recommendation-copy_>_p:not(.reference-eyebrow)]:[font-size:14px] [&.library-recommendation-copy_>_p:not(.reference-eyebrow)]:[line-height:1.8] [&.library-recommendation-copy_>_p:not(.reference-eyebrow)]:[max-width:490px] [@media_(max-width:1100px)]:[&.library-recommendation-copy]:[padding:30px] [@media_(max-width:700px)]:[&.library-recommendation-copy]:[padding:28px]"}><p className={"reference-eyebrow [&.reference-eyebrow]:[font-family:monospace] [&.reference-eyebrow]:[font-size:14px] [&.reference-eyebrow]:[font-weight:600] [&.reference-eyebrow]:[letter-spacing:.13em]"}>DUCKY&#8217;S PICK FOR YOU</p><h2>{featured.status === "loading" ? "Finding your next challenge..." : featured.status === "missing" ? "Your personal pick starts here" : featured.status === "error" ? "We could not load your pick" : recommended?.title ?? "You are all caught up"}</h2><p>{recommended ? recommended.reason : featured.status === "loading" ? "Checking your assessment and finding your next recommended problem." : featured.status === "missing" ? "Complete your assessment to get a personalized Ducky pick." : featured.status === "error" ? featured.message : "No eligible recommendations remain right now. You can keep exploring the library below."}</p>{recommended && <><span className={"library-banner-difficulty [&.library-banner-difficulty]:[display:block] [&.library-banner-difficulty]:[margin:18px_0_12px] [&.library-banner-difficulty]:[font:14px_monospace] [&.library-banner-difficulty]:[text-transform:uppercase]"}>{recommended.difficulty}</span><button type="button" disabled={startingSlug !== null} onClick={() => void startCustom(recommended, "recommended")} className={bannerButtonStyle}>{choosing ? "Choose recommended problem" : "Start recommended problem"}<span aria-hidden="true">&#8594;</span></button></>}{featured.status === "missing" && <Link to="/assessment" className={bannerButtonStyle}>Complete assessment<span aria-hidden="true">&#8594;</span></Link>}{featured.status === "error" && <button type="button" onClick={featured.refresh} className={bannerButtonStyle}>Try again<span aria-hidden="true">&#8594;</span></button>}</div>
        <div className={"library-duck-stage [&.library-duck-stage]:[position:relative] [&.library-duck-stage]:[align-self:end] [&.library-duck-stage]:[height:255px] [&.library-duck-stage]:[margin:0_12px_10px] [&.library-duck-stage]:[overflow:hidden] [&.library-duck-stage]:[margin-bottom:0] [@media_(max-width:700px)]:[&.library-duck-stage]:[height:170px] [@media_(max-width:700px)]:[&.library-duck-stage]:[margin-top:-30px] [@media_(max-width:700px)]:[&.library-duck-stage]:[width:90%] [@media_(max-width:700px)]:[&.library-duck-stage]:[justify-self:center]"} role="img" aria-label="Clario duck walking across the blue banner"><div className={"library-walking-duck [&.library-walking-duck]:[position:absolute] [&.library-walking-duck]:[bottom:-48px] [&.library-walking-duck]:[width:150px] [&.library-walking-duck]:[height:300px] [&.library-walking-duck]:[animation:library-duck-stroll_12s_linear_infinite] [&.library-walking-duck_>_div]:[width:100%] [&.library-walking-duck_>_div]:[height:100%] [&.library-walking-duck_>_div]:[background-size:800%_400%] [&.library-walking-duck_>_div]:[background-repeat:no-repeat] [&.library-walking-duck_>_div]:[animation:auth-duck-frames_.8s_steps(8)_infinite,auth-duck-direction_12s_steps(1)_infinite] [@media_(max-width:700px)]:[&.library-walking-duck]:[bottom:-40px] [@media_(max-width:700px)]:[&.library-walking-duck]:[width:120px] [@media_(max-width:700px)]:[&.library-walking-duck]:[height:240px] [@media_(prefers-reduced-motion:reduce)]:[&.library-walking-duck]:[animation:none] [@media_(prefers-reduced-motion:reduce)]:[&.library-walking-duck]:[left:calc(50%_-_75px)] [@media_(prefers-reduced-motion:reduce)]:[&.library-walking-duck_>_div]:[animation:none]"}><div style={{backgroundImage: 'url(' + import.meta.env.BASE_URL + 'duckwalking.png)'}} /></div></div>
      </div>
      {startError && <p className={"mode-start-error [&.mode-start-error]:[background:#fff0d7] [&.mode-start-error]:[border:1px_solid_#ead4ad] [&.mode-start-error]:[color:#76501e] [&.mode-start-error]:[border-radius:14px] [&.mode-start-error]:[padding:20px] [&.mode-start-error]:[font-size:14px] [&.mode-start-error]:[line-height:1.8] [&.mode-start-error]:[margin-top:20px]"} role="alert">{startError}</p>}
      <div className={"library-custom-language [&.library-custom-language]:[display:flex] [&.library-custom-language]:[justify-content:flex-end] [&.library-custom-language]:[margin-top:20px] [&.library-custom-language_label]:[display:flex] [&.library-custom-language_label]:[align-items:center] [&.library-custom-language_label]:[gap:12px] [&.library-custom-language_label]:[font-size:14px] [&.library-custom-language_label]:[color:#687087] [&.library-custom-language_select]:[padding:10px] [&.library-custom-language_select]:[border:1px_solid_#e4e2de] [&.library-custom-language_select]:[border-radius:10px] [&.library-custom-language_select]:[background:#fffdf8] [&.library-custom-language_select]:[color:#182137]"}><label>Interview language<select value={language} onChange={event => { languageChanged.current = true; setLanguage(event.target.value as Language); }}><option value="python3">Python 3</option><option value="java">Java</option></select></label></div>
      <div className={"library-filter-bar [&.library-filter-bar]:[display:flex] [&.library-filter-bar]:[align-items:center] [&.library-filter-bar]:[flex-wrap:wrap] [&.library-filter-bar]:[gap:14px] [&.library-filter-bar]:[margin:24px_0_12px]"}>
        <label className={"library-search [&.library-search]:[display:flex] [&.library-search]:[align-items:center] [&.library-search]:[gap:10px] [&.library-search]:[flex:0_1_370px] [&.library-search]:[padding:0_14px] [&.library-search]:[min-height:44px] [&.library-search]:[background:#fffdf8] [&.library-search]:[border:1px_solid_#e4e2de] [&.library-search]:[border-radius:13px] [&.library-search_svg]:[width:18px] [&.library-search_svg]:[height:18px] [&.library-search_svg]:[color:#8792a5] [&.library-search_input]:[width:100%] [&.library-search_input]:[min-width:0] [&.library-search_input]:[padding:12px_0] [&.library-search_input]:[outline:none] [&.library-search_input]:[font-size:14px] [&.library-search:focus-within]:[outline:2px_solid_#3054ed] [&.library-search:focus-within]:[outline-offset:2px] [@media_(max-width:700px)]:[&.library-search]:[flex:1_1_100%]"}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5" /></svg><span className="sr-only">Search problems</span><input type="search" placeholder="Search problems" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className={"library-difficulty-tabs [&.library-difficulty-tabs]:[display:flex] [&.library-difficulty-tabs]:[gap:2px] [&.library-difficulty-tabs]:[padding:4px] [&.library-difficulty-tabs]:[border-radius:12px] [&.library-difficulty-tabs]:[background:#e7e5df] [&.library-difficulty-tabs_button]:[min-height:34px] [&.library-difficulty-tabs_button]:[padding:0_14px] [&.library-difficulty-tabs_button]:[border-radius:9px] [&.library-difficulty-tabs_button]:[font-size:14px] [&.library-difficulty-tabs_button]:[color:#687087] [&.library-difficulty-tabs_[aria-pressed=true]]:[background:#fffdf8] [&.library-difficulty-tabs_[aria-pressed=true]]:[color:#182137] [&.library-difficulty-tabs_[aria-pressed=true]]:[box-shadow:0_2px_5px_#18213710] [@media_(max-width:700px)]:[&.library-difficulty-tabs_button]:[padding:0_12px]"} role="group" aria-label="Filter by difficulty">{filters.map(filter => <button key={filter} type="button" aria-pressed={difficulty === filter} onClick={() => setDifficulty(filter)}>{filter}</button>)}</div>
        <button type="button" className={"library-topics-button [&.library-topics-button]:[display:flex] [&.library-topics-button]:[align-items:center] [&.library-topics-button]:[gap:10px] [&.library-topics-button]:[margin-left:auto] [&.library-topics-button]:[padding:12px_16px] [&.library-topics-button]:[background:#fffdf8] [&.library-topics-button]:[border:1px_solid_#e4e2de] [&.library-topics-button]:[border-radius:13px] [&.library-topics-button]:[font-size:14px] [@media_(max-width:700px)]:[&.library-topics-button]:[max-width:130px] [@media_(max-width:700px)]:[&.library-topics-button_span]:[overflow:hidden] [@media_(max-width:700px)]:[&.library-topics-button_span]:[text-overflow:ellipsis] [@media_(max-width:700px)]:[&.library-topics-button_span]:[white-space:nowrap]"} aria-expanded={showTopics} aria-controls="library-topic-filters" onClick={() => setShowTopics(value => !value)}>&#9776; <span>{topic === "All" ? "Topics" : topic}</span></button>
      </div>
      <div id="library-topic-filters" hidden={!showTopics} className={"library-expanded-filters [&.library-expanded-filters:not([hidden])]:[display:flex] [&.library-expanded-filters:not([hidden])]:[gap:20px] [&.library-expanded-filters:not([hidden])]:[flex-wrap:wrap] [&.library-expanded-filters:not([hidden])]:[align-items:end] [&.library-expanded-filters:not([hidden])]:[padding:20px] [&.library-expanded-filters:not([hidden])]:[background:#fffdf8] [&.library-expanded-filters:not([hidden])]:[border-radius:16px] [&.library-expanded-filters:not([hidden])]:[border:1px_solid_#e4e2de] [&.library-expanded-filters_label]:[display:grid] [&.library-expanded-filters_label]:[gap:8px] [&.library-expanded-filters_label]:[font-size:14px] [&.library-expanded-filters_select]:[padding:10px] [&.library-expanded-filters_select]:[border:1px_solid_#e4e2de] [&.library-expanded-filters_select]:[border-radius:8px] [&.library-expanded-filters_button]:[font-size:14px] [&.library-expanded-filters_button]:[color:#3054ed] [&.library-expanded-filters_button]:[text-decoration:underline] [&.library-expanded-filters_button]:[min-height:40px]"}><label>Topic<select value={topic} onChange={event => setTopic(event.target.value)}><option value="All">All topics</option>{topics.map(item => <option key={item}>{item}</option>)}</select></label><label>Sort by<select value={sort} onChange={event => setSort(event.target.value)}><option value="difficulty">Difficulty</option><option value="title">Name: A to Z</option></select></label><button type="button" onClick={resetFilters}>Clear filters</button></div>
      <p className={"library-result-count [&.library-result-count]:[display:flex] [&.library-result-count]:[justify-content:space-between] [&.library-result-count]:[margin:12px_0] [&.library-result-count]:[color:#687087] [&.library-result-count]:[font-size:14px] [&.library-result-count_button]:[color:#3054ed] [&.library-result-count_button]:[text-decoration:underline]"} role="status">{loading ? "Loading problems..." : problems.length + " of " + source.length + " problems"}{(query || topic !== "All" || difficulty !== "All") && <button type="button" onClick={resetFilters}>Clear filters</button>}</p>
      {error ? <div className={"library-empty-state [&.library-empty-state]:[text-align:center] [&.library-empty-state]:[padding:56px_24px] [&.library-empty-state]:[background:#fffdf8] [&.library-empty-state]:[border-radius:22px] [&.library-empty-state_p]:[font-size:14px] [&.library-empty-state_p]:[line-height:1.8] [&.library-empty-state_button]:[margin-top:20px] [&.library-empty-state_button]:[color:#3054ed] [&.library-empty-state_button]:[text-decoration:underline] [&.library-empty-state_button]:[min-height:44px]"} role="alert"><p>{error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Try again</button></div> : loading ? <ProblemLoading /> : problems.length ? <ul className="grid list-none gap-3 p-0">{problems.map((problem, index) => <li key={problem.slug} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-2xl border border-[#e7e5e0] bg-[#fffdf8] p-4 transition-shadow hover:shadow-md sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-5 sm:px-6 sm:py-5 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,0.8fr)_auto_auto] motion-reduce:transition-none">
        <span className={"grid h-10 min-w-10 place-items-center rounded-xl p-1 font-mono text-[14px] " + problemNumberColors[index % problemNumberColors.length]}>{String(problem.leetcode_id ?? index + 1).padStart(2, '0')}</span>
        <h2 className="min-w-0 text-base font-medium leading-snug tracking-tight"><button type="button" className="text-left hover:text-[#3054ed]" disabled={startingSlug !== null} onClick={() => void startCustom(problem)}>{problem.title}</button></h2>
        <div className="col-span-2 flex min-w-0 flex-wrap gap-1.5 sm:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-1">{problem.topics.slice(0, 3).map(item => <button type="button" key={item} className="library-topic-tag whitespace-nowrap rounded-full bg-[#fff2b8] px-2.5 py-1.5 text-[13px]! leading-none! font-medium! text-[#182137] aria-pressed:bg-[#182137] aria-pressed:text-[#ffdf4f]" aria-pressed={topic === item} onClick={() => setTopic(item)}>{item}</button>)}</div>
        <span className={"library-difficulty-" + problem.difficulty.toLowerCase() + " w-fit rounded-full px-3 py-1.5 text-[14px] sm:col-start-3 sm:row-start-1 lg:col-start-4 " + (problemDifficultyColors[problem.difficulty.toLowerCase()] ?? "bg-[#e9edff] text-[#3054ed]")}>{problem.difficulty}</span>
        <button type="button" className="library-problem-action flex min-h-10 items-center justify-end gap-3 text-right text-xs font-medium text-[#3054ed] sm:col-start-3 lg:col-start-5 lg:row-start-1" disabled={startingSlug !== null} onClick={() => void startCustom(problem)} aria-label={(choosing ? "Choose " : "Open ") + problem.title}>{startingSlug === problem.slug ? "Getting ready..." : choosing ? "Choose problem" : "Open problem"}<span className="text-xl" aria-hidden="true">&#8594;</span></button>
      </li>)}</ul> : <div className={"library-empty-state [&.library-empty-state]:[text-align:center] [&.library-empty-state]:[padding:56px_24px] [&.library-empty-state]:[background:#fffdf8] [&.library-empty-state]:[border-radius:22px] [&.library-empty-state_p]:[font-size:14px] [&.library-empty-state_p]:[line-height:1.8] [&.library-empty-state_button]:[margin-top:20px] [&.library-empty-state_button]:[color:#3054ed] [&.library-empty-state_button]:[text-decoration:underline] [&.library-empty-state_button]:[min-height:44px]"}><h2>No matching problems</h2><p>Try another search or clear your filters.</p><button type="button" onClick={resetFilters}>Show all problems</button></div>}
    </section>
  </main>;
}
