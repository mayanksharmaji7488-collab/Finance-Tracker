import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import toast from "react-hot-toast";

const Login = () => {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await loginUser(form);
      login(data);
      toast.success(`Welcome back, ${data.name}`);
      navigate("/dashboard");
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.response?.status >= 500 || !err.response
          ? "Cannot reach server — make sure the backend is running on port 5000"
          : "Invalid email or password");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row relative">
      {/* Theme Toggle */}
      <button
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="fixed top-5 right-5 z-50 w-10 h-10 rounded-full flex items-center justify-center border border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:bg-[var(--primary)] hover:text-white transition-all duration-300"
      >
        <i className={`fas ${theme === "dark" ? "fa-sun" : "fa-moon"} text-sm`} />
      </button>

      {/* Left Brand Panel */}
      <div
        className="hidden lg:flex flex-col justify-between w-1/2 p-12 relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #161229 0%, #241748 55%, #0e2433 100%)",
          borderRight: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div className="text-xl font-bold text-white tracking-tight">
          <span className="text-[#a78bfa]">&lt;</span>FinTrack
          <span className="text-[#a78bfa]">/&gt;</span>
        </div>

        <div className="max-w-md my-auto">
          <p className="text-xs uppercase tracking-[3px] text-[#a78bfa] mb-3 font-medium">
            Personal Finance
          </p>
          <h1 className="text-4xl font-bold text-white leading-tight mb-4">
            Know where every rupee goes.
          </h1>
          <p className="text-zinc-300 text-sm leading-relaxed">
            Log daily income and expenses, spot spending patterns across categories,
            and keep your monthly cash flow clear without spreadsheets.
          </p>

          <div className="grid grid-cols-3 gap-4 mt-10 pt-8 border-t border-white/10">
            <div>
              <div className="text-xl font-bold text-white">JWT</div>
              <div className="text-xs text-zinc-400 mt-0.5">Protected Data</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white">Live</div>
              <div className="text-xs text-zinc-400 mt-0.5">Visual Charts</div>
            </div>
            <div>
              <div className="text-xl font-bold text-white">Fast</div>
              <div className="text-xs text-zinc-400 mt-0.5">Quick Filters</div>
            </div>
          </div>
        </div>

        <p className="text-xs text-zinc-500">
          Built for clarity and everyday budgeting.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex flex-col justify-center items-center px-5 py-12 sm:px-8">
        <div className="lg:hidden mb-8 text-center">
          <div className="text-2xl font-bold tracking-tight">
            <span className="text-[var(--primary-light)]">&lt;</span>FinTrack
            <span className="text-[var(--primary-light)]">/&gt;</span>
          </div>
        </div>

        <div className="surface-card rounded-2xl w-full max-w-md p-6 sm:p-8">
          <div className="mb-7">
            <h2 className="text-2xl font-bold">Sign in</h2>
            <p className="text-sm text-[var(--text-light)] mt-1">
              Enter your credentials to open your dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--text-light)] mb-2">
                Email Address
              </label>
              <div className="relative">
                <i className="fas fa-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-light)] text-xs" />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="you@example.com"
                  className="surface-input w-full rounded-xl pl-10 pr-4 py-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--text-light)] mb-2">
                Password
              </label>
              <div className="relative">
                <i className="fas fa-lock absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-light)] text-xs" />
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  placeholder="••••••••"
                  className="surface-input w-full rounded-xl pl-10 pr-4 py-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="brand-btn w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
            >
              <span>{loading ? "Signing in..." : "Sign In"}</span>
              {!loading && <i className="fas fa-arrow-right text-xs" />}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[var(--border)] text-center text-sm text-[var(--text-light)]">
            New here?{" "}
            <Link
              to="/register"
              className="font-semibold text-[var(--primary-light)] hover:underline"
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
