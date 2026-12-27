import { useState } from "react";
import { Layers, Moon, Sun } from "lucide-react";
import { useApp } from "../context/AppContext";

const DEMO_ROLES = [
  { id: "student", label: "Student", desc: "Report & confirm" },
  { id: "club_admin", label: "Club Admin", desc: "Request venues" },
  { id: "faculty_admin", label: "Faculty Admin", desc: "Resolve & approve" },
];

const PREVIEW_CARDS = [
  {
    title: "Rule-Engine Triage",
    desc: "Auto-routes issues by keyword & clusters duplicates.",
  },
  {
    title: "Live SLA Accountability",
    desc: "Real-time countdowns with automatic priority escalation.",
  },
  {
    title: "Branch-Scoped Venues",
    desc: "Conflict-free room scheduling with faculty approvals.",
  },
];

export default function LoginPage({ theme, onToggleTheme, onLogin }) {
  const { loginWithCredentials } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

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
    <div className="relative min-h-screen bg-[#F6EDE0] text-[#2E2925] antialiased dark:bg-[#231D1A] dark:text-[#F5ECE2]">
      <div className="paper-grain pointer-events-none fixed inset-0 z-10 opacity-[0.025]" />

      <button
        type="button"
        onClick={onToggleTheme}
        aria-label="Toggle color theme"
        className="absolute right-5 top-5 z-20 inline-flex items-center justify-center rounded-lg border border-black/[0.07] bg-[#FFFCF8] p-2 text-[#73685E] transition-colors hover:border-[#72B0AB] hover:text-[#2E2925] dark:border-white/[0.08] dark:bg-[#2F2723] dark:text-[#C2B2A5] dark:hover:text-[#F5ECE2]"
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-6 py-12 lg:grid-cols-12">
        {/* Left Architectural Panel */}
        <div className="bg-dot-grid rounded-3xl border border-black/[0.07] p-8 sm:p-10 lg:col-span-7 dark:border-white/[0.08]">
          <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.07] bg-[#FFFCF8] px-3 py-1 text-xs font-medium text-[#2E2925] dark:border-white/[0.08] dark:bg-[#2F2723] dark:text-[#F5ECE2]">
            <span className="h-2 w-2 rounded-full bg-[#72B0AB]" />
            <span>Live Campus Operations</span>
          </div>

          <h1 className="font-serif-display mt-6 text-4xl leading-[1.08] tracking-tight text-[#2E2925] sm:text-5xl dark:text-[#F5ECE2]">
            Campus operations, orchestrated in real time.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#73685E] dark:text-[#C2B2A5]">
            A calm, high-craft command center for student issue triage, SLA tracking, and branch-scoped venue scheduling.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {PREVIEW_CARDS.map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-black/[0.07] bg-[#FFFCF8]/90 p-4 dark:border-white/[0.08] dark:bg-[#2F2723]/90"
              >
                <p className="text-xs font-semibold text-[#2E2925] dark:text-[#F5ECE2]">
                  {card.title}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#73685E] dark:text-[#C2B2A5]">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Sign-In Panel */}
        <div className="rounded-3xl border border-black/[0.07] bg-[#FFFCF8] p-7 shadow-sm lg:col-span-5 dark:border-white/[0.08] dark:bg-[#2F2723]">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#72B0AB] text-[#161616]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#2E2925] dark:text-[#F5ECE2]">
                Sign in to CampusFlow
              </h2>
              <p className="text-xs text-[#73685E] dark:text-[#C2B2A5]">
                Enter your campus credentials
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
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
                className="w-full rounded-lg border border-black/[0.07] bg-[#F6EDE0]/50 px-3 py-2 text-sm text-[#2E2925] placeholder-[#73685E]/70 focus:border-[#72B0AB] focus:outline-none dark:border-white/[0.08] dark:bg-[#231D1A] dark:text-[#F5ECE2] dark:placeholder-[#C2B2A5]/60"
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
                className="w-full rounded-lg border border-black/[0.07] bg-[#F6EDE0]/50 px-3 py-2 text-sm text-[#2E2925] placeholder-[#73685E]/70 focus:border-[#72B0AB] focus:outline-none dark:border-white/[0.08] dark:bg-[#231D1A] dark:text-[#F5ECE2] dark:placeholder-[#C2B2A5]/60"
              />
            </div>

            {errorMsg && (
              <p className="rounded-lg border border-red-300/70 bg-red-500/10 px-3 py-2 text-xs text-red-800 dark:border-red-800/50 dark:text-red-300">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 w-full rounded-lg bg-[#72B0AB] px-4 py-2.5 text-sm font-semibold text-[#161616] transition-opacity hover:opacity-90 disabled:opacity-60"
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
                className="rounded-lg border border-black/[0.07] bg-[#F6EDE0]/40 p-2.5 text-left transition-colors hover:border-[#72B0AB] hover:bg-[#72B0AB]/10 dark:border-white/[0.08] dark:bg-[#231D1A] dark:hover:border-[#72B0AB]"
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
      </div>
    </div>
  );
}
