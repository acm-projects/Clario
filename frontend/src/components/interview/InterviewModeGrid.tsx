import { interviewModes, modeLabels, type InterviewMode } from "../../lib/interviewModes";
import { CodingModeCue } from "./CodingModeCue";
import { RepoSceneProps, SystemIdeaBulb, SystemSceneProps } from "./InterviewSceneProps";
// The coding mode picker keeps its own set of palettes.
const palettes = [
  { card: "blue-clouds border-[#c5c8ce] bg-[#3054ed] text-white", badge: "bg-white/15 text-white", copy: "text-[#dce3ff]", action: "bg-white text-[#3054ed] hover:bg-[#e9edff]" },
  { card: "border-[#c5c8ce] bg-[#fffdf8] text-[#182137]", badge: "bg-[#e9edff] text-[#3054ed]", copy: "text-[#687087]", action: "bg-[#3054ed] text-white hover:bg-[#2444cf]" },
  { card: "border-[#c5c8ce] bg-[#ffdf4f] text-[#182137]", badge: "bg-[#182137] text-[#ffdf4f]", copy: "text-[#746329]", action: "bg-[#182137] text-white hover:bg-[#283550]" },
];

const practiceCards = {
  coding: {
    title: "Coding Interview",
    description: "Solve a coding challenge and explain your approach.",
    action: "Choose a coding mode",
    animation: "typingduck.gif",
    illustration: "top-[54%] left-[45%] w-[min(430px,220%)]",
    card: "blue-clouds border-[#3054ed] bg-[#3054ed] text-white",
    button: "bg-[color:white] text-[#3054ed] hover:bg-[#e9edff]",
  },
  repo_debugging: {
    title: "Repo Debugging",
    description: "Explore a codebase, find bugs, and explain your fixes.",
    action: "Choose a repository",
    animation: "duckwalking.png",
    illustration: "",
    card: "border-[#e4e2db] bg-[color:#fffdf8] text-[color:#182137]",
    button: "bg-[#3054ed] text-white hover:bg-[#2444cf]",
  },
  system_design: {
    title: "System Design",
    description: "Design a system and talk through your decisions.",
    action: "Choose a company",
    animation: "duckwalking.png",
    illustration: "",
    card: "border-[#efcc3f] bg-[#ffdf4f] text-[color:#182137]",
    button: "bg-[#182137] text-white hover:bg-[#283550]",
  },
};

type InterviewPath = keyof typeof practiceCards;
const pathOptions: InterviewPath[] = ["coding", "repo_debugging", "system_design"];
const actionStyle = "mt-auto flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-3 text-left text-[13px] font-semibold transition-colors after:absolute after:inset-0 after:rounded-[30px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none xl:text-sm";

export default function InterviewModeGrid({ descriptions, onChoose, disabled, coding = false }: { descriptions: Record<InterviewMode, string>; onChoose: (mode: InterviewMode | InterviewPath) => void; disabled: boolean; coding?: boolean }) {
  if (!coding) return <section aria-label="Interview mode selector" className="grid grid-cols-1 items-stretch gap-6 md:min-h-[max(480px,calc(100svh-240px))] md:grid-cols-3 2xl:gap-8">
    {pathOptions.map(mode => {
      const card = practiceCards[mode];
      const assetUrl = import.meta.env.BASE_URL + card.animation;
      return <article key={mode} className={`relative flex min-w-0 flex-col rounded-[30px] border p-5 shadow-[0_12px_32px_-24px_#18213730] hover:shadow-[0_16px_36px_-20px_#18213745] motion-safe:transition-[translate,box-shadow] motion-safe:hover:-translate-y-1 md:py-8 xl:px-6 xl:py-9 ${card.card}`}>
        <div className="mb-3 flex shrink-0 items-center justify-center md:mb-8 md:min-h-48 md:flex-1"><div aria-hidden="true" className={`pointer-events-none relative h-44 w-full shrink-0 overflow-hidden lg:scale-110 xl:scale-125 2xl:scale-150 ${mode === "coding" ? "" : "mx-auto max-w-[264px]"}`}>
          {mode === "repo_debugging"
            ? <div className="repo-scene-cue absolute top-[54%] left-[28%] aspect-[1/2] w-[min(112px,53%)] -translate-x-1/2 -translate-y-1/2 bg-no-repeat [background-size:800%_400%]" style={{ backgroundImage: `url(${assetUrl})` }} />
            : mode === "system_design"
              ? <div className="absolute inset-y-0 left-0 isolate w-[62%]">
                <div className="absolute top-[56%] left-1/2 aspect-square w-[min(146px,100%)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e8edff] shadow-[0_5px_14px_-5px_#4566ed44]" />
                <div className="system-scene-cue absolute top-[56%] left-1/2 z-10 aspect-[1/2] w-[min(96px,66%)] -translate-x-1/2 -translate-y-1/2 bg-no-repeat [background-size:800%_400%]" style={{ backgroundImage: `url(${assetUrl})` }} />
                <SystemIdeaBulb />
              </div>
              : <img alt="" draggable={false} src={assetUrl} width={1920} height={1080} className={`absolute h-auto max-w-none -translate-x-1/2 -translate-y-1/2 select-none ${card.illustration}`} />}
          {mode === "repo_debugging" && <RepoSceneProps />}
          {mode === "system_design" && <SystemSceneProps />}
        </div></div>
        <h2 className="mb-2 text-[clamp(23px,2.3vw,44px)] font-bold leading-tight tracking-[-.04em] md:max-xl:min-h-[2.5em] xl:mb-3">{card.title}</h2>
        <p className="mb-6 text-sm leading-relaxed md:mb-10 xl:text-base 2xl:text-lg">{card.description}</p>
        <button type="button" disabled={disabled} onClick={() => onChoose(mode)} className={`${actionStyle} ${card.button} xl:min-h-14 xl:px-5 xl:text-base`}>
          {card.action}<span aria-hidden="true">&#8594;</span>
        </button>
      </article>;
    })}
  </section>;

  const actions = { recommended: "Review your recommendation", custom: "Explore the library", surprise_me: "Set up a surprise interview", company: "Choose a company" };
  return <section aria-label="Coding mode selector" className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
    {interviewModes.map((mode, index) => {
      const palette = palettes[index % palettes.length];
      return <article
        key={mode}
        className={`relative flex h-full min-h-[360px] min-w-0 flex-col rounded-[30px] border p-6 text-left shadow-[0_12px_32px_-24px_#18213730] transition-shadow hover:shadow-[0_16px_36px_-20px_#18213745] lg:p-8 ${palette.card}`}
      >
        <span className="flex w-full flex-wrap items-center gap-2">
          <span aria-hidden="true" className={`grid size-11 place-items-center rounded-full font-mono text-xs font-semibold ${palette.badge}`}>{String(index + 1).padStart(2, "0")}</span>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${palette.badge}`}>Coding</span>

        </span>
        <CodingModeCue mode={mode} />
        <h2 className="mb-4 text-[clamp(26px,2.8vw,38px)] font-semibold leading-tight tracking-[-.045em] mt-7">{modeLabels[mode]}</h2>
        <p className={`mb-8 text-sm leading-7 ${palette.copy}`}>{descriptions[mode]}</p>
        <button type="button" disabled={disabled} onClick={() => onChoose(mode)} className={`mt-auto flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 rounded-xl px-4 py-3 text-left text-sm font-semibold transition-colors after:absolute after:inset-0 after:rounded-[30px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${palette.action}`}>
          {actions[mode]}<span aria-hidden="true">&#8594;</span>
        </button>
      </article>;
    })}
  </section>;
}
