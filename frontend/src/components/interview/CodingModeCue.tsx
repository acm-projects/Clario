import { useEffect, useRef } from "react";
import type { InterviewMode } from "../../lib/interviewModes";
import "./coding-mode-cue.css";

function ProblemCard() {
  return <>
    <rect width="42" height="52" rx="6" fill="#fffdf8" stroke="currentColor" strokeWidth="2" />
    <path d="m15 16-5 5 5 5m12-10 5 5-5 5m-4-12-4 14M10 36h22m-22 7h15" fill="none" stroke="#4566ed" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </>;
}

function Sparkle({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x} ${y})`} d="M0-7 2-2 7 0 2 2 0 7-2 2-7 0-2-2Z" fill="#ffdf4f" stroke="#182137" strokeWidth="1.3" />;
}

const propsByMode = {
  recommended: <g transform="translate(27 33)">
    <g className="cue-picked-card">
      <ProblemCard />
      <g className="cue-picked-star">
        <path d="m34-5 3 8 8 .5-6 5 2 8-7-4-7 4 2-8-6-5 8-.5Z" fill="#ffdf4f" stroke="#182137" strokeWidth="1.5" />
        <g className="cue-picked-sparkle"><Sparkle x={54} y={1} /></g>
      </g>
    </g>
  </g>,
  custom: <g transform="translate(30 32)">
    <g transform="translate(-6 2)"><g className="cue-fan-left"><ProblemCard /></g></g>
    <g transform="translate(6 2)"><g className="cue-fan-right"><ProblemCard /></g></g>
    <g className="cue-fan-choice">
      <ProblemCard />
      <rect className="cue-choice-outline" width="42" height="52" rx="6" fill="none" stroke="#4566ed" strokeWidth="3" />
    </g>
  </g>,
  surprise_me: <g className="cue-mystery-box">
    <g transform="translate(32 38)"><g className="cue-mystery-card"><ProblemCard /></g></g>
    <g className="cue-mystery-sparkles"><Sparkle x={27} y={32} /><Sparkle x={81} y={22} /></g>
    <rect x="22" y="58" width="62" height="34" rx="6" fill="#ffdf4f" stroke="#182137" strokeWidth="2" />
    <path d="M48 69a5 5 0 1 1 8 4c-2 1-3 2-3 4m0 5h.1" fill="none" stroke="#182137" strokeWidth="2.5" strokeLinecap="round" />
    <rect className="cue-mystery-lid" x="18" y="51" width="70" height="12" rx="4" fill="#fff2ae" stroke="#182137" strokeWidth="2" />
  </g>,
  company: <>
    <rect x="12" y="30" width="53" height="60" rx="6" fill="#e8edff" stroke="#182137" strokeWidth="2" />
    <path d="M22 30V19h33v11m-23 60V76h13v14" fill="#4566ed" stroke="#182137" strokeWidth="2" strokeLinejoin="round" />
    {[24, 45, 24, 45].map((x, index) => <rect key={index} className="cue-office-window" x={x} y={41 + Math.floor(index / 2) * 17} width="9" height="8" rx="2" fill="#4566ed" style={{ animationDelay: `calc(var(--cue-delay) + ${index * 120}ms)` }} />)}
    <rect x="74" y="29" width="15" height="15" rx="4" fill="#2cbe94" stroke="#182137" strokeWidth="1.5" />
    <path d="m78 39 4-5 3 5Z" fill="#fffdf8" />
    <rect x="86" y="48" width="15" height="15" rx="4" fill="#ffdf4f" stroke="#182137" strokeWidth="1.5" />
    <circle cx="93.5" cy="55.5" r="3" fill="#182137" />
    <g transform="translate(70 57) scale(.69)"><g className="cue-office-card"><ProblemCard /></g></g>
  </>,
};

export function CodingModeCue({ mode }: { mode: InterviewMode }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scene = sceneRef.current;
    const card = scene?.closest("article");
    if (!scene || !card) return;

    let inView = false;
    const syncPlayback = () => {
      scene.toggleAttribute("data-playing", inView && !document.hidden);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }, { threshold: 0.15 });
    observer.observe(card);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
    };
  }, []);

  return <div ref={sceneRef} aria-hidden="true" className="coding-cue-scene" data-mode={mode}>
    <div className="coding-cue-character">
      <div className="coding-cue-sprite" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}duckwalking.png)` }} />
    </div>
    {mode === "company" && <svg className="coding-cue-briefcase" viewBox="0 0 30 25" focusable="false">
      <path d="M10 8V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3" fill="none" stroke="#182137" strokeWidth="2" />
      <rect x="2" y="8" width="26" height="15" rx="3" fill="#182137" />
      <path d="M3 13h24" stroke="#4566ed" strokeWidth="2" />
      <rect x="13" y="12" width="4" height="4" rx="1" fill="#ffdf4f" />
    </svg>}
    <svg className="coding-cue-props" viewBox="0 0 108 100" focusable="false">{propsByMode[mode]}</svg>
  </div>;
}
