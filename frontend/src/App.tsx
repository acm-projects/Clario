import { lazy, Suspense } from "react";
import { useAppearance } from "./lib/appearance";
import { brandTheme } from "./lib/theme";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Landing from "./pages/Landing";
import ProfileGate from "./components/auth/ProfileGate";
import Recommended from "./pages/Recommended";
import AssessmentGate from "./components/auth/AssessmentGate";
import RouteErrorBoundary from "./components/ui/RouteErrorBoundary";

const RepoDebugging = lazy(() => import("./pages/RepoDebugging"));
const Progress = lazy(() => import("./pages/Progress"));
const SystemDesign = lazy(() => import("./pages/SystemDesign"));
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const Assessment = lazy(() => import("./pages/Assessment"));
const InterviewSelection = lazy(() => import("./pages/InterviewSelection"));
const InterviewRoom = lazy(() => import("./pages/InterviewRoom"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Settings = lazy(() => import("./pages/Settings"));
const ProblemLibrary = lazy(() => import("./pages/ProblemLibrary"));
const InterviewReport = lazy(() => import("./pages/InterviewReport"));
import SystemDesignRoom from "./pages/SystemDesignRoom";

function App() {
  const appearance = useAppearance();
  const { pathname } = useLocation();
  const sandbox = pathname.startsWith("/repo-debugging") || pathname.startsWith("/interview/repo") || /^\/interview\/[^/]+\/?$/.test(pathname) || /^\/system-design\/[^/]+\/?$/.test(pathname);
  const routes = (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/problems" element={<ProblemLibrary />} />
      <Route path="/report" element={<Navigate to="/progress" replace />} />
      <Route path="/report/preview" element={<InterviewReport preview />} />
      <Route path="/report/:sessionId" element={<InterviewReport />} />
      <Route element={<ProfileGate />}>
        <Route path="/progress" element={<Progress />} />
        <Route path="/assessment" element={<Assessment />} />
        <Route path="/recommended" element={<Recommended />} />
        <Route element={<AssessmentGate />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/interview" element={<InterviewSelection />} />
        </Route>
        <Route path="/interview/:problemId" element={<InterviewRoom key={pathname} />} />
        <Route path="/repo-debugging" element={<RepoDebugging />} />
        <Route path="/interview/repo" element={<RepoDebugging />} />
        <Route path="/interview/repo/:slug" element={<RepoDebugging key={pathname} />} />
        <Route path="/interview/system-design/:slug" element={<SystemDesign key={pathname} />} />
        <Route path="/system-design" element={<SystemDesign />} />
        <Route path="/repo-debugging/:challengeId" element={<RepoDebugging key={pathname} />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/profile" element={<Settings />} />
        <Route path="/system-design/:slug" element={<SystemDesignRoom />} />
      </Route>
    </Routes>
  );
  const content = <RouteErrorBoundary resetKey={pathname}><Suspense fallback={<main role="status" className="flex min-h-svh items-center justify-center bg-cream-gradient text-sm text-[#687087]">Loading...</main>}>{routes}</Suspense></RouteErrorBoundary>;
  return sandbox ? content : <div data-appearance={appearance} className={brandTheme}>{content}</div>;
}

export default App;