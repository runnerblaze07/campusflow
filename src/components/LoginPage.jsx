import { useState } from "react";
import { Layers, Moon, Sun } from "lucide-react";
import { useApp } from "../context/AppContext";

const DEMO_ROLES = [
  { id: "student", label: "Student", desc: "Report & confirm issues" },
  { id: "club_admin", label: "Club Admin", desc: "Request venue bookings" },
  { id: "faculty_admin", label: "Faculty Admin", desc: "Resolve & approve" },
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
    <div className="relative flex min-h-screen items-center justify-center bg-[#F6EDE0] px-4 py-10 text-[#2E2925] antialiased dark:bg-[#352C27] dark:text-[#F5ECE2]">
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label="Toggle color theme"
        className="absolute right-5 top-5 inline-flex items-center justify-center rounded-lg border border-[#E6D8C5] bg-[#FFFCF8] p-2 text-[#73685E] transition-colors hover:border-[#72B0AB] hover:text-[#2E2925] dark:border-[#52463F] dark:bg-[#3F352F] dark:text-[#C2B2A5] dark:hover:text-[#F5ECE2]"
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="w-full max-w-md rounded-2xl border border-[#E6D8C5] bg-[#FFFCF8] p-7 dark:border-[#52463F] dark:bg-[#3F352F]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#72B0AB] text-[#161616]">
            <Layers className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#2E2925] dark:text-[#F5ECE2]">
            Sign in to CampusFlow
          </h1>
          <p className="mt-1 text-xs text-[#73685E] dark:text-[#C2B2A5]">
            Campus operations, issue tracking &amp; venue bookings
          </p>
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
              className="w-full rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/50 px-3 py-2 text-sm text-[#2E2925] placeholder-[#73685E]/70 focus:border-[#72B0AB] focus:outline-none dark:border-[#52463F] dark:bg-[#352C27] dark:text-[#F5ECE2] dark:placeholder-[#C2B2A5]/60"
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
              className="w-full rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/50 px-3 py-2 text-sm text-[#2E2925] placeholder-[#73685E]/70 focus:border-[#72B0AB] focus:outline-none dark:border-[#52463F] dark:bg-[#352C27] dark:text-[#F5ECE2] dark:placeholder-[#C2B2A5]/60"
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
          <div className="h-px flex-1 bg-[#E6D8C5] dark:bg-[#52463F]" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#73685E] dark:text-[#C2B2A5]">
            or explore as demo role
          </span>
          <div className="h-px flex-1 bg-[#E6D8C5] dark:bg-[#52463F]" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {DEMO_ROLES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onLogin?.(item.id)}
              className="rounded-lg border border-[#E6D8C5] bg-[#F6EDE0]/40 p-2.5 text-left transition-colors hover:border-[#72B0AB] hover:bg-[#72B0AB]/10 dark:border-[#52463F] dark:bg-[#352C27] dark:hover:border-[#72B0AB]"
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
  );
}
