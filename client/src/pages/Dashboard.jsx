import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getTransactions, addTransaction, deleteTransaction, getSummary } from "../api";
import toast from "react-hot-toast";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const CHART_COLORS = [
  "#7c3aed",
  "#06b6d4",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#3b82f6",
  "#14b8a6",
];

const INCOME_CATEGORIES = ["Salary", "Freelance", "Investment", "Business", "Gift", "Other Income"];
const EXPENSE_CATEGORIES = [
  "Food",
  "Rent",
  "Transport",
  "Shopping",
  "Entertainment",
  "Health",
  "Education",
  "Utilities",
  "Other",
];

const CATEGORY_ICONS = {
  Salary: "fa-briefcase",
  Freelance: "fa-laptop-code",
  Investment: "fa-chart-line",
  Business: "fa-store",
  Gift: "fa-gift",
  "Other Income": "fa-coins",
  Food: "fa-utensils",
  Rent: "fa-house",
  Transport: "fa-car",
  Shopping: "fa-bag-shopping",
  Entertainment: "fa-film",
  Health: "fa-heart-pulse",
  Education: "fa-graduation-cap",
  Utilities: "fa-bolt",
  Other: "fa-receipt",
};

const getTodayISO = () => new Date().toISOString().split("T")[0];

const formatCurrency = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(val || 0);

const Dashboard = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, balance: 0 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showTopBtn, setShowTopBtn] = useState(false);

  const [form, setForm] = useState({
    type: "expense",
    category: "",
    amount: "",
    date: getTodayISO(),
    notes: "",
  });

  // History filters
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchData = async () => {
    try {
      const [txRes, sumRes] = await Promise.all([getTransactions(), getSummary()]);
      setTransactions(txRes.data);
      setSummary(sumRes.data);
    } catch {
      toast.error("Failed to load financial data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 300);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await addTransaction({ ...form, amount: Number(form.amount) });
      toast.success("Transaction saved");
      setForm({
        type: form.type,
        category: "",
        amount: "",
        date: getTodayISO(),
        notes: "",
      });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add transaction");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this transaction?")) return;
    try {
      await deleteTransaction(id);
      toast.success("Transaction removed");
      fetchData();
    } catch {
      toast.error("Could not delete transaction");
    }
  };

  const resetFilters = () => {
    setTypeFilter("all");
    setCategoryFilter("all");
    setSearchQuery("");
    setStartDate("");
    setEndDate("");
  };

  // Derived Chart Data
  const pieData = useMemo(() => {
    const grouped = transactions
      .filter((t) => t.type === "expense")
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {});
    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const barData = useMemo(() => {
    const grouped = [...transactions]
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .reduce((acc, t) => {
        const month = new Date(t.date).toLocaleString("en-IN", {
          month: "short",
          year: "2-digit",
        });
        if (!acc[month]) acc[month] = { month, income: 0, expense: 0 };
        acc[month][t.type] += t.amount;
        return acc;
      }, {});
    return Object.values(grouped).slice(-6);
  }, [transactions]);

  const allCategoriesInData = useMemo(() => {
    return Array.from(new Set(transactions.map((t) => t.category))).sort();
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchCategory = t.category.toLowerCase().includes(q);
        const matchNotes = (t.notes || "").toLowerCase().includes(q);
        if (!matchCategory && !matchNotes) return false;
      }
      if (startDate && new Date(t.date) < new Date(startDate)) return false;
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (new Date(t.date) > end) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, categoryFilter, searchQuery, startDate, endDate]);

  const formCategories = form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const axisColor = theme === "dark" ? "#a1a1aa" : "#52525b";
  const gridColor = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";

  return (
    <div className="min-h-screen flex flex-col">
      {/* ================= HEADER ================= */}
      <header className="glass-header fixed top-0 left-0 w-full h-[72px] px-[5%] lg:px-[7%] flex items-center justify-between z-50">
        <a href="#overview" className="text-xl sm:text-2xl font-bold tracking-tight">
          <span className="text-[var(--primary-light)]">&lt;</span>FinTrack
          <span className="text-[var(--primary-light)]">/&gt;</span>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          <a href="#overview" className="text-[var(--text-light)] hover:text-[var(--text)] transition">
            Overview
          </a>
          <a href="#workspace" className="text-[var(--text-light)] hover:text-[var(--text)] transition">
            Analytics
          </a>
          <a href="#history" className="text-[var(--text-light)] hover:text-[var(--text)] transition">
            History
          </a>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] text-xs font-medium">
            <i className="fas fa-user-circle text-[var(--primary-light)] text-sm" />
            <span className="max-w-[120px] truncate">{user?.name}</span>
          </div>

          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-10 h-10 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center hover:bg-[var(--primary)] hover:text-white transition-all duration-300"
          >
            <i className={`fas ${theme === "dark" ? "fa-sun" : "fa-moon"} text-sm`} />
          </button>

          <button
            onClick={logout}
            className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:border-red-500/50 hover:text-red-400 transition"
          >
            <i className="fas fa-sign-out-alt" />
            <span>Logout</span>
          </button>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
            className="md:hidden w-10 h-10 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center"
          >
            <i className={`fas ${menuOpen ? "fa-xmark" : "fa-bars"} text-sm`} />
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        <div
          className={`md:hidden absolute top-[72px] left-0 w-full bg-[var(--bg-secondary)] border-b border-[var(--border)] px-6 py-5 flex flex-col gap-4 transition-all duration-300 ${
            menuOpen ? "opacity-100 translate-y-0 visible" : "opacity-0 -translate-y-4 invisible pointer-events-none"
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-medium pb-3 border-b border-[var(--border)]">
            <i className="fas fa-user-circle text-[var(--primary-light)]" />
            <span>Signed in as {user?.name}</span>
          </div>
          <a
            href="#overview"
            onClick={() => setMenuOpen(false)}
            className="text-sm text-[var(--text-light)] hover:text-[var(--text)]"
          >
            Overview
          </a>
          <a
            href="#workspace"
            onClick={() => setMenuOpen(false)}
            className="text-sm text-[var(--text-light)] hover:text-[var(--text)]"
          >
            Add &amp; Analytics
          </a>
          <a
            href="#history"
            onClick={() => setMenuOpen(false)}
            className="text-sm text-[var(--text-light)] hover:text-[var(--text)]"
          >
            Transaction History
          </a>
          <button
            onClick={logout}
            className="mt-1 w-full py-2.5 rounded-lg text-sm font-semibold bg-red-500/10 text-red-400 border border-red-500/20 flex items-center justify-center gap-2"
          >
            <i className="fas fa-sign-out-alt" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* ================= MAIN CONTENT ================= */}
      <main className="flex-1 pt-[100px] pb-16 px-[5%] lg:px-[7%] max-w-[1400px] w-full mx-auto space-y-8">
        {/* Overview Heading & Summary Cards */}
        <section id="overview" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-[3px] text-[var(--primary-light)] font-medium">
                Dashboard
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold mt-1">
                Welcome back, <span className="text-[var(--primary-light)]">{user?.name}</span>
              </h1>
            </div>
            <p className="text-xs text-[var(--text-light)]">
              {transactions.length} total recorded{" "}
              {transactions.length === 1 ? "transaction" : "transactions"}
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="surface-card h-28 rounded-2xl animate-pulse opacity-60"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Income Card */}
              <div className="surface-card rounded-2xl p-6 flex items-center justify-between hover:-translate-y-1">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[var(--text-light)] font-medium">
                    Total Income
                  </p>
                  <p className="text-2xl sm:text-3xl font-bold text-emerald-400 mt-1.5">
                    {formatCurrency(summary.totalIncome)}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center text-lg">
                  <i className="fas fa-arrow-trend-up" />
                </div>
              </div>

              {/* Expense Card */}
              <div className="surface-card rounded-2xl p-6 flex items-center justify-between hover:-translate-y-1">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[var(--text-light)] font-medium">
                    Total Expenses
                  </p>
                  <p className="text-2xl sm:text-3xl font-bold text-rose-400 mt-1.5">
                    {formatCurrency(summary.totalExpense)}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center text-lg">
                  <i className="fas fa-arrow-trend-down" />
                </div>
              </div>

              {/* Net Balance Card */}
              <div className="surface-card rounded-2xl p-6 flex items-center justify-between hover:-translate-y-1 sm:col-span-2 lg:col-span-1">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[var(--text-light)] font-medium">
                    Net Balance
                  </p>
                  <p
                    className={`text-2xl sm:text-3xl font-bold mt-1.5 ${
                      summary.balance >= 0 ? "text-[var(--secondary)]" : "text-amber-400"
                    }`}
                  >
                    {formatCurrency(summary.balance)}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-cyan-500/15 text-[var(--secondary)] flex items-center justify-center text-lg">
                  <i className="fas fa-wallet" />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ================= FORM + CHARTS WORKSPACE ================= */}
        <section id="workspace" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Transaction Form */}
          <div className="surface-card rounded-2xl p-6 lg:col-span-4">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-lg bg-[var(--primary)]/20 text-[var(--primary-light)] flex items-center justify-center text-sm">
                <i className="fas fa-plus" />
              </div>
              <h2 className="text-lg font-semibold">Add Transaction</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Type Switch */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl border border-[var(--border)] bg-[var(--input-bg)]">
                {["expense", "income"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({ ...form, type: t, category: "" })}
                    className={`py-2 rounded-lg text-xs font-semibold capitalize flex items-center justify-center gap-1.5 transition ${
                      form.type === t
                        ? t === "income"
                          ? "bg-emerald-500 text-white shadow"
                          : "bg-rose-500 text-white shadow"
                        : "text-[var(--text-light)] hover:text-[var(--text)]"
                    }`}
                  >
                    <i
                      className={`fas ${
                        t === "income" ? "fa-arrow-down" : "fa-arrow-up"
                      } text-[11px]`}
                    />
                    <span>{t}</span>
                  </button>
                ))}
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs text-[var(--text-light)] mb-1.5">
                  Category
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option value="">Select category</option>
                  {formCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Amount & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-light)] mb-1.5">
                    Amount (INR)
                  </label>
                  <input
                    type="number"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    required
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-light)] mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    required
                    className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs text-[var(--text-light)] mb-1.5">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="e.g. Groceries, Client invoice"
                  className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="brand-btn w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <i className="fas fa-check text-xs" />
                <span>{submitting ? "Saving..." : "Save Transaction"}</span>
              </button>
            </form>
          </div>

          {/* Charts Column */}
          <div className="lg:col-span-8 space-y-6">
            {pieData.length === 0 && barData.length === 0 ? (
              <div className="surface-card rounded-2xl p-10 text-center">
                <i className="fas fa-chart-pie text-4xl text-[var(--primary-light)] opacity-60 mb-3" />
                <h3 className="text-base font-semibold">No analytics yet</h3>
                <p className="text-sm text-[var(--text-light)] mt-1 max-w-sm mx-auto">
                  Add your first income or expense transaction on the left to unlock category
                  breakdowns and monthly trends.
                </p>
              </div>
            ) : (
              <>
                {/* Donut Chart */}
                {pieData.length > 0 && (
                  <div className="surface-card rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                        <i className="fas fa-chart-pie text-[var(--primary-light)] text-sm" />
                        <span>Expenses by Category</span>
                      </h2>
                      <span className="text-xs text-[var(--text-light)]">
                        {pieData.length} {pieData.length === 1 ? "category" : "categories"}
                      </span>
                    </div>

                    <div className="w-full h-[270px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="48%"
                            innerRadius={55}
                            outerRadius={85}
                            paddingAngle={3}
                          >
                            {pieData.map((_, i) => (
                              <Cell
                                key={i}
                                fill={CHART_COLORS[i % CHART_COLORS.length]}
                                stroke="transparent"
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(v) => formatCurrency(v)}
                            contentStyle={{
                              backgroundColor: theme === "dark" ? "#11111c" : "#ffffff",
                              borderColor: "rgba(124, 58, 237, 0.3)",
                              borderRadius: "10px",
                              color: theme === "dark" ? "#ffffff" : "#18181b",
                              fontSize: "12px",
                            }}
                          />
                          <Legend
                            verticalAlign="bottom"
                            iconType="circle"
                            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Bar Chart */}
                {barData.length > 0 && (
                  <div className="surface-card rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                        <i className="fas fa-chart-column text-[var(--secondary)] text-sm" />
                        <span>Monthly Cash Flow</span>
                      </h2>
                      <span className="text-xs text-[var(--text-light)]">Last 6 months</span>
                    </div>

                    <div className="w-full h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={barData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                          <XAxis
                            dataKey="month"
                            tick={{ fill: axisColor, fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fill: axisColor, fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            formatter={(v) => formatCurrency(v)}
                            contentStyle={{
                              backgroundColor: theme === "dark" ? "#11111c" : "#ffffff",
                              borderColor: "rgba(124, 58, 237, 0.3)",
                              borderRadius: "10px",
                              color: theme === "dark" ? "#ffffff" : "#18181b",
                              fontSize: "12px",
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                          <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* ================= TRANSACTION HISTORY ================= */}
        <section id="history" className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <i className="fas fa-clock-rotate-left text-[var(--primary-light)] text-sm" />
                <span>Transaction History</span>
              </h2>
              <p className="text-xs text-[var(--text-light)] mt-0.5">
                Showing {filteredTransactions.length} of {transactions.length} entries
              </p>
            </div>

            {/* Type Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {["all", "income", "expense"].map((f) => (
                <button
                  key={f}
                  onClick={() => setTypeFilter(f)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition ${
                    typeFilter === f
                      ? "bg-[var(--primary)] text-white"
                      : "border border-[var(--border)] bg-[var(--input-bg)] text-[var(--text-light)] hover:text-[var(--text)]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Search, Category & Date Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-light)] text-xs" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search category or notes..."
                className="surface-input w-full rounded-xl pl-9 pr-3.5 py-2 text-xs"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="surface-input w-full rounded-xl px-3 py-2 text-xs"
            >
              <option value="all">All Categories</option>
              {allCategoriesInData.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start date"
              className="surface-input w-full rounded-xl px-3 py-2 text-xs"
            />

            <div className="flex gap-2">
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="End date"
                className="surface-input w-full rounded-xl px-3 py-2 text-xs"
              />
              {(typeFilter !== "all" ||
                categoryFilter !== "all" ||
                searchQuery ||
                startDate ||
                endDate) && (
                <button
                  onClick={resetFilters}
                  title="Reset filters"
                  className="px-3 rounded-xl border border-[var(--border)] text-xs text-[var(--text-light)] hover:text-[var(--text)] hover:border-[var(--primary-light)] transition"
                >
                  <i className="fas fa-rotate-left" />
                </button>
              )}
            </div>
          </div>

          {/* Transaction List */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-[var(--input-bg)] animate-pulse" />
              ))}
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="text-center py-12 text-[var(--text-light)]">
              <i className="fas fa-inbox text-3xl opacity-50 mb-2" />
              <p className="text-sm">No matching transactions found.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {filteredTransactions.map((t) => {
                const iconClass = CATEGORY_ICONS[t.category] || "fa-receipt";
                const isIncome = t.type === "income";
                return (
                  <div
                    key={t._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--input-bg)] hover:bg-[var(--card-hover)] transition"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-sm ${
                          isIncome
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-rose-500/15 text-rose-400"
                        }`}
                      >
                        <i className={`fas ${iconClass}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{t.category}</p>
                        <p className="text-xs text-[var(--text-light)] truncate">
                          {new Date(t.date).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                          {t.notes ? ` · ${t.notes}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 pl-13 sm:pl-0">
                      <span
                        className={`font-semibold text-base ${
                          isIncome ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(t.amount)}
                      </span>
                      <button
                        onClick={() => handleDelete(t._id)}
                        aria-label="Delete transaction"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-light)] hover:text-rose-400 hover:bg-rose-500/10 transition"
                      >
                        <i className="fas fa-trash-can text-xs" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="py-5 px-[5%] lg:px-[7%] border-t border-[var(--border)] bg-[var(--bg-secondary)] text-center text-xs text-[var(--text-light)]">
        FinTrack &middot; Personal Finance Tracker
      </footer>

      {/* Back to Top Button */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Back to top"
        className={`fixed right-6 bottom-6 w-11 h-11 rounded-full bg-[var(--primary)] text-white shadow-lg flex items-center justify-center transition-all duration-300 z-40 hover:-translate-y-1 ${
          showTopBtn ? "opacity-100 visible translate-y-0" : "opacity-0 invisible translate-y-4"
        }`}
      >
        <i className="fas fa-arrow-up text-sm" />
      </button>
    </div>
  );
};

export default Dashboard;
