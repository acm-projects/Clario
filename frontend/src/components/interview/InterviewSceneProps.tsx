import "./interview-scene-props.css";

export function RepoSceneProps() {
  return <svg className="interview-scene-props" viewBox="0 0 112 108" aria-hidden="true" focusable="false">
    <rect x="7" y="19" width="89" height="66" rx="9" fill="#e7f0fc" stroke="#4566ed" strokeWidth="2" />
    <path d="M8 34h87" stroke="#4566ed" strokeWidth="2" />
    <circle cx="17" cy="27" r="2" fill="#4566ed" />
    <circle cx="24" cy="27" r="2" fill="#2cbe94" />
    <circle cx="31" cy="27" r="2" fill="#ffdf4f" />
    <path d="M17 45h22m6 0h25M17 58h13m-13 13h33m6 0h12" fill="none" stroke="#4566ed" strokeWidth="2.5" strokeLinecap="round" opacity=".65" />
    <path className="repo-scene-code-line" d="M37 58h28" stroke="#182137" strokeWidth="2.5" strokeLinecap="round" />
    <g className="repo-scene-bug" fill="none" stroke="#bc4150" strokeWidth="2" strokeLinecap="round">
      <rect x="75" y="53" width="10" height="11" rx="4" fill="#ffe5e4" />
      <path d="m78 53-1-3m5 3 1-3m-8 7-3-2m3 6-3 2m13-6 3-2m-3 6 3 2" />
    </g>
    <g className="repo-scene-check">
      <circle cx="80" cy="58" r="9" fill="#2cbe94" />
      <path d="m76 58 3 3 5-6" fill="none" stroke="#182137" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <g className="repo-scene-lens" stroke="#182137" strokeLinecap="round">
      <path d="m11 11 11 11" strokeWidth="5" />
      <circle r="14" fill="#fffdf8" fillOpacity=".22" strokeWidth="3" />
      <path d="M-8-4a9 9 0 0 1 7-5" fill="none" stroke="#fffdf8" strokeWidth="2" />
    </g>
  </svg>;
}

export function SystemIdeaBulb() {
  return <svg className="system-scene-bulb" viewBox="0 0 56 48" aria-hidden="true" focusable="false">
    <path className="system-scene-rays" d="m9 20-5-4m43 4 5-4" fill="none" stroke="#4566ed" strokeWidth="3" strokeLinecap="round" />
    <g stroke="#182137" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M28 5a13 13 0 0 0-9 22c3 3 4 5 4 8h10c0-3 1-5 4-8a13 13 0 0 0-9-22Z" fill="#fff4af" />
      <path d="m24 21 4 4 4-4m-4 4v9" fill="none" />
      <path d="M23 35h10v4a5 5 0 0 1-10 0Z" fill="#4566ed" />
    </g>
  </svg>;
}

export function SystemSceneProps() {
  return <svg className="interview-scene-props system-scene-diagram" viewBox="0 0 112 108" aria-hidden="true" focusable="false">
    <g fill="none" stroke="#4566ed" strokeWidth="2.5" strokeLinecap="round">
      <path className="system-scene-link system-scene-link-app" pathLength="1" d="m40 31 22 15" />
      <path className="system-scene-link system-scene-link-data" pathLength="1" d="m79 59-15 17" />
    </g>
    <circle className="system-scene-dot system-scene-dot-app" r="3" fill="#2cbe94" stroke="#182137" />
    <circle className="system-scene-dot system-scene-dot-data" r="3" fill="#2cbe94" stroke="#182137" />
    <g stroke="#182137" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect className="system-scene-node system-scene-node-app" x="8" y="10" width="33" height="24" rx="5" fill="#fffdf8" />
      <path d="M9 18h31" fill="none" />
      <path d="m22 23-3 3 3 3m6-6 3 3-3 3" fill="none" stroke="#4566ed" />
      <rect className="system-scene-node system-scene-node-server" x="62" y="37" width="37" height="23" rx="5" fill="#4566ed" />
      <path d="M69 45h10m-10 7h10" stroke="#fffdf8" />
      <circle cx="91" cy="49" r="2" fill="#ffdf4f" stroke="none" />
      <path className="system-scene-node system-scene-node-data" d="M44 81v13c0 7 30 7 30 0V81" fill="#b8f0de" />
      <ellipse cx="59" cy="81" rx="15" ry="5" fill="#2cbe94" />
      <path d="M44 88c0 7 30 7 30 0" fill="none" />
    </g>
  </svg>;
}
