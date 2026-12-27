import { useState } from "react";
import { ArrowRight, Layers, Moon, ShieldCheck, Sparkles, Sun, Workflow } from "lucide-react";
import { useApp } from "../context/AppContext";

const DEMO_ROLES = [
  { id: "student", label: "Student", desc: "Report & confirm" },
  { id: "club_admin", label: "Club Admin", desc: "Request venues" },
  { id: "faculty_admin", label: "Faculty Admin", desc: "Resolve & approve" },
];

const ENGINE_STEPS = [
  {
    step: "01",
    title: "Auto-Route & Cluster",
    desc: "Keyword triage assigns department & priority while merging duplicate reports.",
  },
  {
    step: "02",
    title: "Live SLA Accountability",
    desc: "Real-time countdowns surface urgent issues first and auto-escalate ≥5x clusters.",
  },
  {
    step: "03",
    title: "Branch-Scoped Venues",
    desc: "Conflict-free room scheduling with faculty branch approvals.",
  },
];

export default function LoginPage({ theme, onToggleTheme, onLogin, onOpenExplore }) {
  const { loginWithCredentials } = useApp();
  const [activeNav, setActiveNav] = useState("Overview");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const scrollToSection = (id, navLabel) => {
    setActiveNav(navLabel);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const res = await loginWithCredentials(email.trim(), password);
      if (!res?.success) {
        setErrorMsg(res?.error || "Invalid email or password.");
      }
    } catch {
      setErrorMsg("Unable to sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative isolate min-h-screen bg-[#F6EDE0] text-[#2E2925] antialiased dark:bg-[#1E1916] dark:text-[#F5ECE2]">
      <div className="workspace-crystal-bg fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="crystal-ambient" />
        <div className="crystal-ribs" />
      </div>
      <div className="paper-grain pointer-events-none fixed inset-0 z-0 opacity-[0.025]" />

      {/* Top Bar */}
      <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F6662] text-[#FAF6EF] dark:bg-[#72B0AB] dark:text-[#161616]">
            <Layers className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight">CampusFlow</span>
        </div>

        {/* Centered Floating Deep Espresso Pill Navbar */}
        <nav className="hidden items-center gap-1 rounded-full bg-[#261F1B] p-1 text-xs text-[#F5ECE2]/80 md:flex">
          {[
            { label: "Overview", target: "hero-section" },
            { label: "How It Works", target: "engine-section" },
            { label: "Explore Campus", action: onOpenExplore },
            { label: "Sign In", target: "signin-section" },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() =>
                item.action ? item.action() : scrollToSection(item.target, item.label)
              }
              className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                activeNav === item.label
                  ? "bg-[#3A302B] text-white"
                  : "hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="inline-flex items-center justify-center rounded-full border border-black/[0.08] bg-[#FAF6EF] p-2 text-[#73685E] transition-colors hover:border-[#72B0AB] dark:border-white/[0.1] dark:bg-[#2F2723] dark:text-[#C2B2A5]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("signin-section", "Sign In")}
            className="rounded-full bg-[#2F6662] px-4 py-2 text-xs font-semibold text-[#FAF6EF] transition-opacity hover:opacity-90 dark:bg-[#72B0AB] dark:text-[#161616]"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Centered Editorial Hero */}
      <section
        id="hero-section"
        className="relative z-20 mx-auto max-w-4xl px-5 pb-14 pt-10 text-center sm:pt-14"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-[#2F6662]/25 bg-[#FAF6EF]/90 px-3.5 py-1 text-xs font-medium text-[#2F6662] dark:border-[#72B0AB]/30 dark:bg-[#2F2723] dark:text-[#72B0AB]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Campus Operations OS · Real-Time Accountability</span>
        </div>

        <h1 className="font-serif-display mt-6 text-5xl leading-[1.05] tracking-tight text-[#2E2925] sm:text-6xl dark:text-[#F5ECE2]">
          Eliminate the noise,{" "}
          <span className="italic text-[#2F6662] dark:text-[#72B0AB]">
            keep Campus Flowing
          </span>
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#73685E] dark:text-[#C2B2A5]">
          A calm, high-craft command center for student issue triage, live SLA tracking, and branch-scoped venue scheduling.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => scrollToSection("signin-section", "Sign In")}
            className="inline-flex items-center gap-2 rounded-full bg-[#2F6662] px-6 py-2.5 text-sm font-semibold text-[#FAF6EF] transition-opacity hover:opacity-90 dark:bg-[#72B0AB] dark:text-[#161616]"
          >
            <span>Open Portal / Sign In</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenExplore}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-[#FAF6EF]/80 px-4 py-2.5 text-xs font-semibold text-[#2E2925] transition-colors hover:border-[#72B0AB] dark:border-white/[0.12] dark:bg-[#2F2723]/80 dark:text-[#F5ECE2]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#2F6662] dark:text-[#72B0AB]" />
            <span>Explore Campus Showcase</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("engine-section", "How It Works")}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-[#FAF6EF]/80 px-4 py-2.5 text-xs font-semibold text-[#2E2925] transition-colors hover:border-[#72B0AB] dark:border-white/[0.12] dark:bg-[#2F2723]/80 dark:text-[#F5ECE2]"
          >
            <Workflow className="h-3.5 w-3.5 text-[#2F6662] dark:text-[#72B0AB]" />
            <span>How Automation Works</span>
          </button>
        </div>
      </section>

      {/* Integrated Sign-In & Engine Section */}
      <section
        id="signin-section"
        className="relative z-20 mx-auto grid max-w-6xl gap-6 px-5 pb-16 lg:grid-cols-12"
      >
        {/* Sign-In Card */}
        <div className="rounded-3xl border border-black/[0.07] bg-[#FAF6EF] p-7 shadow-sm lg:col-span-5 dark:border-white/[0.08] dark:bg-[#2F2723]">
          <h2 className="text-lg font-semibold tracking-tight text-[#2E2925] dark:text-[#F5ECE2]">
            Sign in to CampusFlow
          </h2>
          <p className="mt-0.5 text-xs text-[#73685E] dark:text-[#C2B2A5]">
            Enter your campus credentials or pick a demo role below
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@campus.edu"
                className="w-full rounded-xl border border-black/[0.08] bg-[#F6EDE0]/60 px-3.5 py-2 text-sm text-[#2E2925] placeholder-[#73685E]/70 focus:border-[#72B0AB] focus:outline-none dark:border-white/[0.08] dark:bg-[#231D1A] dark:text-[#F5ECE2] dark:placeholder-[#C2B2A5]/60"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-black/[0.08] bg-[#F6EDE0]/60 px-3.5 py-2 text-sm text-[#2E2925] placeholder-[#73685E]/70 focus:border-[#72B0AB] focus:outline-none dark:border-white/[0.08] dark:bg-[#231D1A] dark:text-[#F5ECE2] dark:placeholder-[#C2B2A5]/60"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl border border-red-300/70 bg-red-500/10 px-3 py-2 text-xs text-red-800 dark:border-red-800/50 dark:text-red-300">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 w-full rounded-full bg-[#2F6662] px-4 py-2.5 text-sm font-semibold text-[#FAF6EF] transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#72B0AB] dark:text-[#161616]"
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-black/[0.07] dark:bg-white/[0.08]" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
              or explore as demo role
            </span>
            <div className="h-px flex-1 bg-black/[0.07] dark:bg-white/[0.08]" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {DEMO_ROLES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onLogin?.(item.id)}
                className="rounded-xl border border-black/[0.07] bg-[#F6EDE0]/50 p-2.5 text-left transition-colors hover:border-[#72B0AB] hover:bg-[#72B0AB]/10 dark:border-white/[0.08] dark:bg-[#231D1A] dark:hover:border-[#72B0AB]"
              >
                <p className="text-xs font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                  {item.label}
                </p>
                <p className="mt-0.5 text-[10px] leading-tight text-[#73685E] dark:text-[#C2B2A5]">
                  {item.desc}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* 3-Step CampusFlow Engine Strip */}
        <div
          id="engine-section"
          className="flex flex-col justify-between rounded-3xl border border-black/[0.07] bg-[#FAF6EF]/90 p-7 lg:col-span-7 dark:border-white/[0.08] dark:bg-[#2F2723]/90"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2F6662] dark:text-[#72B0AB]">
              CampusFlow Engine
            </p>
            <h3 className="font-serif-display mt-1 text-2xl text-[#2E2925] dark:text-[#F5ECE2]">
              Built for zero-friction campus accountability
            </h3>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {ENGINE_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-black/[0.07] bg-[#F6EDE0]/50 p-4 dark:border-white/[0.08] dark:bg-[#231D1A]"
              >
                <span className="font-mono-tech text-xs font-semibold text-[#2F6662] dark:text-[#72B0AB]">
                  {item.step}
                </span>
                <p className="mt-2 text-sm font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                  {item.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#73685E] dark:text-[#C2B2A5]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
