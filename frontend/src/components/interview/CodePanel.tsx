import { defineEditorThemes } from "../../lib/editorThemes";
import { useEffect, useRef, useState } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import { Panel } from "./Panel";
import type { Language, Problem } from "../../types";

interface CodePanelProps {
  starterCode: Problem["starter_code"];
  theme: "dark" | "light";
  readOnly?: boolean;
  onChange?: (language: Language, code: string) => void;
}

type EditorTab = Language | "cpp";

// Only Python runs (Piston and the tests are Python-only). Java and C++ are display-only
// tabs: they show starter code, and edits there never reach the session, Run, or Cue.
const LANGUAGES: { id: EditorTab; label: string; monaco: string }[] = [
  { id: "python3", label: "Python 3", monaco: "python" },
  { id: "java", label: "Java", monaco: "java" },
  { id: "cpp", label: "C++", monaco: "cpp" },
];

/** A C++ starter derived from the Java one (problems only store Python and Java). */
function cppFromJava(java: string): string {
  const type = (t: string): string => {
    t = t.trim();
    const generic = t.match(/^(List|ArrayList|Set|HashSet|Map|HashMap)<(.+)>$/);
    if (generic) {
      const inner = generic[2].split(/,(?![^<]*>)/).map(type).join(", ");
      return generic[1].includes("Set") ? `unordered_set<${inner}>` : generic[1].includes("Map") ? `unordered_map<${inner}>` : `vector<${inner}>`;
    }
    if (t.endsWith("[]")) return `vector<${type(t.slice(0, -2))}>`;
    return ({ String: "string", boolean: "bool", Integer: "int", Long: "long long", long: "long long", Character: "char", Boolean: "bool", Double: "double" } as Record<string, string>)[t] ?? t;
  };
  const method = java.match(/public\s+([\w<>[\], ]+?)\s+(\w+)\s*\(([^)]*)\)/);
  if (!method) return "class Solution {\npublic:\n    \n};\n";
  const params = method[3].split(/,(?![^<]*>)/).filter(p => p.trim()).map(param => {
    const parts = param.trim().split(/\s+/);
    const name = parts.pop()!;
    const t = type(parts.join(" "));
    return t.includes("<") ? `${t}& ${name}` : `${t} ${name}`;
  });
  return `class Solution {\npublic:\n    ${type(method[1])} ${method[2]}(${params.join(", ")}) {\n        \n    }\n};\n`;
}

export function CodePanel({ starterCode, theme, readOnly = false, onChange }: CodePanelProps) {
  const [lang, setLang] = useState<EditorTab>("python3");
  const [codes, setCodes] = useState<Record<EditorTab, string>>(() => ({ ...starterCode, cpp: cppFromJava(starterCode.java ?? "") }));
  const [pos, setPos] = useState({ line: 7, col: 17 });
  const [saved, setSaved] = useState(true);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleMount: OnMount = (editor) => {
    editor.setPosition({ lineNumber: 7, column: 17 });
    editor.onDidChangeCursorPosition((e) =>
      setPos({ line: e.position.lineNumber, col: e.position.column }),
    );
  };

  const handleChange = (value?: string) => {
    if (readOnly) return;
    const code = value ?? "";
    setCodes((prev) => ({ ...prev, [lang]: code }));
    if (lang === "python3") onChange?.("python3", code);
    setSaved(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(true), 600);
  };

  const current = LANGUAGES.find((l) => l.id === lang)!;

  return (
    <Panel className={"sandbox-code [&.sandbox-code_>_div:first-child]:[background:var(--page-bg)] [&.sandbox-code_>_div:first-child]:[border-bottom:1px_solid_var(--line)] [&.sandbox-code_>_div:last-child]:[background:#0f1a2e] [&.sandbox-code_>_div:last-child]:[color:#a9bce0] [&.sandbox-code_>_div:last-child]:[border-top:1px_solid_#202b42] [&.sandbox-code_>_div:last-child_.theme-muted-text]:[color:#a9bce0] [&.sandbox-code_>_div:last-child_.theme-muted-text]:[font-family:monospace] [@media_(max-width:_600px)]:[&.sandbox-code]:[min-height:480px]"}>
      <div className="flex shrink-0 items-center justify-between px-3 py-2">
        <div className="flex gap-2" role="group" aria-label="Language">
          {LANGUAGES.map((item) => <button key={item.id} aria-pressed={lang === item.id}
            className={`sandbox-button [&.sandbox-button]:[padding:8px_15px] [&.sandbox-button]:[border:1px_solid_var(--line)] [&.sandbox-button]:[border-radius:9px] [&.sandbox-button]:[background:var(--panel-bg)] [&.sandbox-button]:[font-size:13px] [&.sandbox-button]:[cursor:pointer] [&.sandbox-button:hover]:[background:var(--surface-hover)] [&.sandbox-button.is-active]:[background:#2378db] [&.sandbox-button.is-active]:[color:#fff] [@media_(max-width:_1150px)]:[&.sandbox-button]:[padding:8px_10px] ${lang === item.id ? "is-active" : ""}`}
            onClick={() => setLang(item.id)}>{item.label}</button>)}
        </div>
        <button className={"sandbox-button [&.sandbox-button]:[padding:8px_15px] [&.sandbox-button]:[border:1px_solid_var(--line)] [&.sandbox-button]:[border-radius:9px] [&.sandbox-button]:[background:var(--panel-bg)] [&.sandbox-button]:[font-size:13px] [&.sandbox-button]:[cursor:pointer] [&.sandbox-button:hover]:[background:var(--surface-hover)] [&.sandbox-button.is-active]:[background:#2378db] [&.sandbox-button.is-active]:[color:#fff] [@media_(max-width:_1150px)]:[&.sandbox-button]:[padding:8px_10px]"} disabled={readOnly} onClick={() => handleChange(lang === "cpp" ? cppFromJava(starterCode.java ?? "") : starterCode[lang])}>Reset</button>
      </div>

      <div className="min-h-0 flex-1">
        <Editor
          height="100%"
          path={`solution.${lang}`}
          language={current.monaco}
          value={codes[lang]}
          theme={`clario-${theme}`}
          beforeMount={defineEditorThemes}
          onMount={handleMount}
          onChange={handleChange}
          options={{ readOnly,
            automaticLayout: true,
            minimap: { enabled: false },
            fontSize: 15,
            lineHeight: 31,
            fontFamily: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
            padding: { top: 22 },
            lineNumbersMinChars: 3,
            glyphMargin: false,
            folding: false,
            renderLineHighlight: "none",
            scrollBeyondLastLine: false,
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
            scrollbar: { vertical: "hidden", horizontal: "hidden" },
          }}
        />
      </div>

      <div className="flex shrink-0 items-center justify-between px-4 py-3 text-xs">
        <span>{saved ? "Saved" : "Saving…"}</span>
        <span className="theme-muted-text">
          Ln {pos.line}, Col {pos.col}
        </span>
      </div>
    </Panel>
  );
}
