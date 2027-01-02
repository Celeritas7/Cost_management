const SUPABASE_URL = "https://wylxvmkcrexwfpjpbhyy.supabase.co";
const SUPABASE_KEY = "sb_publishable_e3pDOuxIdstaC7s0a680kQ_R10TrAyv";
// persistSession keeps you signed in across launches; autoRefreshToken
// rotates the access token silently so a 30-day session never expires
// mid-session. detectSessionInUrl handles the Google OAuth redirect back.
// Keep the UMD factory before the classic Babel app assigns its global client.
const createCostClient = window.supabase.createClient.bind(window.supabase);
const supabase = createCostClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
  global: { headers: { "x-akatsuki-app": "cost" } }, // Akatsuki hub: identifies this app on every request
});
// SEC1-B: AuthGate owns the reminder lifetime; no module-import feed.
// Redirect back to WHEREVER the app is being used, not a hardcoded host.
// A fixed URL breaks PKCE: the code verifier is written to localStorage on
// the origin that started the sign-in, so sending localhost's callback to
// github.io leaves the verifier unreachable and the ?code= sits unredeemed
// in the address bar. Both origins must be in Supabase's redirect list.
const authRedirect = () => window.location.origin + window.location.pathname;
const SESSION_MAX_DAYS = 30;
const SIGNED_IN_AT = "cm_signed_in_at";
// Exposed purely for console diagnostics — the app itself never reads this.
// Lets you check `await window.cm.auth()` and run ad-hoc queries when the
// UI shows an empty ledger and you need to know whether it is RLS, the
// session, or the fetch.
window.cm = {
  supabase,
  build: "auth-1",
  auth: async () => {
    const { data } = await supabase.auth.getUser();
    const { data: s } = await supabase.auth.getSession();
    const jwt = s.session && s.session.access_token ? JSON.parse(atob(s.session.access_token.split(".")[1])) : null;
    return { uid: data.user && data.user.id, email: data.user && data.user.email, role: jwt && jwt.role, expires: jwt && new Date(jwt.exp * 1000).toISOString() };
  },
  probe: async () => {
    const r = await supabase.from("cost_management_expenses").select("id", { count: "exact", head: true });
    return { count: r.count, error: r.error && r.error.message, status: r.status };
  },
};

const costHub = window.CostHub(supabase, { log: (...a) => console.debug("[akatsuki]", ...a) });
window.cm.costHub = costHub;

const THEMES = {
  midnight: { name: "Midnight", icon: "🌙", bg: "linear-gradient(145deg, #0d0d1a 0%, #1a1a2e 50%, #16213e 100%)", headerBg: "rgba(255,255,255,0.03)", cardBg: "rgba(255,255,255,0.04)", cardBorder: "rgba(255,255,255,0.06)", inputBg: "rgba(255,255,255,0.06)", inputBorder: "rgba(255,255,255,0.12)", primary: "#2563eb", primaryGlow: "rgba(37,99,235,0.3)", accent: "#7c3aed", text: "#e0e0e0", textMuted: "#888", textDim: "#666", success: "#10b981", warning: "#f59e0b", danger: "#ef4444" },
  sakura: { name: "Sakura", icon: "🌸", bg: "linear-gradient(145deg, #1a0a10 0%, #2d1520 50%, #3d1a2a 100%)", headerBg: "rgba(255,182,193,0.05)", cardBg: "rgba(255,182,193,0.04)", cardBorder: "rgba(255,182,193,0.08)", inputBg: "rgba(255,182,193,0.06)", inputBorder: "rgba(255,182,193,0.15)", primary: "#ec4899", primaryGlow: "rgba(236,72,153,0.3)", accent: "#f472b6", text: "#fce7f3", textMuted: "#f9a8d4", textDim: "#9d174d", success: "#34d399", warning: "#fbbf24", danger: "#f87171" },
  ocean: { name: "Ocean", icon: "🌊", bg: "linear-gradient(145deg, #0a1628 0%, #0c2340 50%, #0f3052 100%)", headerBg: "rgba(56,189,248,0.05)", cardBg: "rgba(56,189,248,0.04)", cardBorder: "rgba(56,189,248,0.08)", inputBg: "rgba(56,189,248,0.06)", inputBorder: "rgba(56,189,248,0.15)", primary: "#0ea5e9", primaryGlow: "rgba(14,165,233,0.3)", accent: "#38bdf8", text: "#e0f2fe", textMuted: "#7dd3fc", textDim: "#0369a1", success: "#22d3ee", warning: "#fbbf24", danger: "#fb7185" },
  forest: { name: "Forest", icon: "🌲", bg: "linear-gradient(145deg, #0a1a0f 0%, #132a1a 50%, #1a3a22 100%)", headerBg: "rgba(34,197,94,0.05)", cardBg: "rgba(34,197,94,0.04)", cardBorder: "rgba(34,197,94,0.08)", inputBg: "rgba(34,197,94,0.06)", inputBorder: "rgba(34,197,94,0.15)", primary: "#22c55e", primaryGlow: "rgba(34,197,94,0.3)", accent: "#4ade80", text: "#dcfce7", textMuted: "#86efac", textDim: "#166534", success: "#34d399", warning: "#facc15", danger: "#f87171" },
  sunset: { name: "Sunset", icon: "🌅", bg: "linear-gradient(145deg, #1a0f0a 0%, #2d1810 50%, #3d2018 100%)", headerBg: "rgba(251,146,60,0.05)", cardBg: "rgba(251,146,60,0.04)", cardBorder: "rgba(251,146,60,0.08)", inputBg: "rgba(251,146,60,0.06)", inputBorder: "rgba(251,146,60,0.15)", primary: "#f97316", primaryGlow: "rgba(249,115,22,0.3)", accent: "#fb923c", text: "#ffedd5", textMuted: "#fdba74", textDim: "#9a3412", success: "#4ade80", warning: "#fbbf24", danger: "#ef4444" },
  lavender: { name: "Lavender", icon: "💜", bg: "linear-gradient(145deg, #110f1a 0%, #1e1a2e 50%, #2a2440 100%)", headerBg: "rgba(167,139,250,0.05)", cardBg: "rgba(167,139,250,0.04)", cardBorder: "rgba(167,139,250,0.08)", inputBg: "rgba(167,139,250,0.06)", inputBorder: "rgba(167,139,250,0.15)", primary: "#8b5cf6", primaryGlow: "rgba(139,92,246,0.3)", accent: "#a78bfa", text: "#ede9fe", textMuted: "#c4b5fd", textDim: "#5b21b6", success: "#34d399", warning: "#fbbf24", danger: "#f87171" },
  mono: { name: "Mono", icon: "⚪", bg: "linear-gradient(145deg, #0a0a0a 0%, #171717 50%, #1f1f1f 100%)", headerBg: "rgba(255,255,255,0.03)", cardBg: "rgba(255,255,255,0.03)", cardBorder: "rgba(255,255,255,0.06)", inputBg: "rgba(255,255,255,0.05)", inputBorder: "rgba(255,255,255,0.1)", primary: "#a3a3a3", primaryGlow: "rgba(163,163,163,0.3)", accent: "#d4d4d4", text: "#e5e5e5", textMuted: "#a3a3a3", textDim: "#525252", success: "#86efac", warning: "#fde047", danger: "#fca5a5" },
};

const THEME_KEYS = Object.keys(THEMES);
const EXPENSE_TYPES = {
  normal: { label: "Normal", icon: "", color: "transparent" },
  fixed: { label: "Fixed", icon: "📌", color: "#f59e0b" },
  outlier: { label: "Outlier", icon: "⚡", color: "#8b5cf6" },
};

// ── Monoline SVG icon set (consistent chrome iconography; inherits currentColor) ──
const ICONS = {
  add: <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
  chart: <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
  search: <><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></>,
  calendar: <><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>,
  list: <><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></>,
  repeat: <><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>,
  palette: <><circle cx="13.5" cy="6.5" r=".6" fill="currentColor" stroke="none"/><circle cx="17" cy="11" r=".6" fill="currentColor" stroke="none"/><circle cx="8" cy="6.5" r=".6" fill="currentColor" stroke="none"/><circle cx="6.5" cy="11.5" r=".6" fill="currentColor" stroke="none"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.83-.44-1.12-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2C19.49 15.39 22 12.88 22 9.83 22 5.5 17.5 2 12 2z"/></>,
  pencil: <><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></>,
  trash: <><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></>,
  pin: <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>,
  thumbtack: <><line x1="12" y1="17" x2="12" y2="22"/><path d="M9 2h6l-1 7 3 3v2H7v-2l3-3-1-7z"/></>,
  zap: <><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></>,
  bike: <><circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="M5 17l5-9 4 9H5m9 0 4-10h-3m-7 1h4"/></>,
  train: <><rect x="4" y="3" width="16" height="13" rx="2"/><path d="M4 11h16"/><circle cx="8.5" cy="13.5" r=".9" fill="currentColor" stroke="none"/><circle cx="15.5" cy="13.5" r=".9" fill="currentColor" stroke="none"/><path d="M8.5 16 6 20"/><path d="m15.5 16 2.5 4"/></>,
  crosshair: <><circle cx="12" cy="12" r="7"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/></>,
  swap: <><polyline points="17 3 21 7 17 11"/><path d="M21 7H7"/><polyline points="7 21 3 17 7 13"/><path d="M3 17h14"/></>,
  folder: <><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></>,
  store: <><path d="M3 9l1-4h16l1 4"/><path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><path d="M9 20v-6h6v6"/></>,
  tag: <><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></>,
  inbox: <><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></>,
  chevronDown: <polyline points="6 9 12 15 18 9"/>,
  chevronLeft: <polyline points="15 18 9 12 15 6"/>,
  chevronRight: <polyline points="9 18 15 12 9 6"/>,
  close: <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
  check: <polyline points="20 6 9 17 4 12"/>,
  grip: <><circle cx="9" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.1" fill="currentColor" stroke="none"/></>,
};
function Icon({ name, size = 16, sw = 2, style }) {
  const path = ICONS[name];
  if (!path) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline-block", verticalAlign: "-0.14em", flexShrink: 0, ...style }} aria-hidden="true">
      {path}
    </svg>
  );
}

function getStoredTheme() {
  try {
    const stored = localStorage.getItem("cost_mgmt_theme");
    if (stored) { const { theme } = JSON.parse(stored); return theme; }
  } catch (e) {}
  return "midnight";
}
function setStoredTheme(theme) { localStorage.setItem("cost_mgmt_theme", JSON.stringify({ theme, timestamp: Date.now() })); }

const CURRENCIES = {
  INR: { symbol: "₹", name: "Indian Rupee", locale: "en-IN" },
  JPY: { symbol: "¥", name: "Japanese Yen", locale: "ja-JP" },
  USD: { symbol: "$", name: "US Dollar", locale: "en-US" },
  EUR: { symbol: "€", name: "Euro", locale: "de-DE" },
  GBP: { symbol: "£", name: "British Pound", locale: "en-GB" },
};
const CURRENCY_KEYS = Object.keys(CURRENCIES);
function getStoredCurrency() {
  try { const { currency } = JSON.parse(localStorage.getItem("cost_mgmt_currency")); if (CURRENCIES[currency]) return currency; } catch (e) {}
  return "JPY";
}
function setStoredCurrency(currency) { try { localStorage.setItem("cost_mgmt_currency", JSON.stringify({ currency, timestamp: Date.now() })); } catch (e) {} }
let CUR = CURRENCIES[getStoredCurrency()]; // kept in sync by App; read by fmt() and chart labels
CURRENCY_KEYS.forEach((k) => { CURRENCIES[k].code = k; });
// Region = currency profile. Rows without a region tag are legacy Japan (JPY) data.
const regionOf = (x) => (x && x.region) || "JPY";
const fmtIn = (n, region) => { const c = CURRENCIES[region] || CUR; return n == null ? "—" : c.symbol + Number(n).toLocaleString(c.locale); };

const { useState, useMemo, useEffect, useCallback, useRef, createContext, useContext } = React;
const { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, CartesianGrid } = Recharts;

const ThemeContext = createContext();
const useTheme = () => useContext(ThemeContext);

const MONTHS_SHORT = ["","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const WEEKDAYS_SHORT = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS_FULL = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const DEFAULT_CATEGORIES = [
  { id: 1, name: "Supermarket", icon: "🛒", color: "#2563eb" },
  { id: 2, name: "Convenience", icon: "🏪", color: "#f59e0b" },
  { id: 3, name: "Asian shop", icon: "🌏", color: "#10b981" },
  { id: 4, name: "Restaurant", icon: "🍜", color: "#ef4444" },
  { id: 5, name: "Daily need stuffs", icon: "🧹", color: "#ec4899" },
  { id: 99, name: "Other", icon: "📦", color: "#8b5cf6" },
];

const DEFAULT_TAGS = [
  { id: 1, name: "Food", icon: "🍎", color: "#22c55e" },
  { id: 2, name: "Dining Out", icon: "🍜", color: "#ef4444" },
  { id: 3, name: "Fruits", icon: "🍇", color: "#a855f7" },
  { id: 4, name: "Transport", icon: "🚃", color: "#3b82f6" },
  { id: 5, name: "Travel", icon: "✈️", color: "#06b6d4" },
];

// Locked to yen on purpose. `fmt` follows the app's selected region, which
// is right for amounts the user logged — but published Japanese operator
// tariffs are only ever yen, so rendering ¥178 as "₹178" under an INR
// selection would be factually wrong reference data.
const yen = (n) => "¥" + Number(n).toLocaleString("ja-JP");
const fmt = (n) => (n == null ? "—" : CUR.symbol + n.toLocaleString(CUR.locale));
// Local-date key 'YYYY-MM-DD' from a Date's LOCAL components (never UTC).
// toISOString() returns the UTC date, which rolls back a day in east-of-UTC
// zones during the local-midnight→UTC-offset window (e.g. 00:00–09:00 Tokyo).
const pad2 = (n) => String(n).padStart(2, "0");
const ymdLocal = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const todayStr = () => ymdLocal(new Date());
const vibrate = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

// ── On-screen keyboard awareness ──
// A text field with focus means the soft keyboard is (or is about to be) up.
// Anything that would move focus away — an autoFocus in a sheet that opens on a
// timer, a fixed bar jumping above the keyboard — makes the keyboard drop or
// switch layouts mid-word, so those behaviours check here first. <select> and
// buttons are excluded: they don't raise a keyboard.
const TEXT_INPUT_TYPES = new Set(["text", "search", "email", "url", "tel", "password", "number", "decimal"]);
const isTextEntry = (el) => !!el && (el.tagName === "TEXTAREA" || el.isContentEditable || (el.tagName === "INPUT" && TEXT_INPUT_TYPES.has((el.getAttribute("type") || "text").toLowerCase())));
const isTyping = () => isTextEntry(document.activeElement);
// True while a text field has focus. Focus moving between two fields passes
// through a brief focusout → focusin, so the "up" state is only dropped after a
// short grace period — fixed bars don't flicker while tabbing between inputs.
function useKeyboardUp() {
  const [up, setUp] = useState(isTyping);
  useEffect(() => {
    let t = null;
    const onIn = (e) => { clearTimeout(t); if (isTextEntry(e.target)) setUp(true); };
    const onOut = () => { clearTimeout(t); t = setTimeout(() => setUp(isTyping()), 120); };
    document.addEventListener("focusin", onIn); document.addEventListener("focusout", onOut);
    return () => { clearTimeout(t); document.removeEventListener("focusin", onIn); document.removeEventListener("focusout", onOut); };
  }, []);
  return up;
}
// Japanese keyboards often emit full-width digits (１２３．); amount fields
// accept them as their ASCII equivalents instead of silently dropping them.
// The visible part of the screen. With the soft keyboard up, Chrome on Android
// may overlay it (visual viewport shrinks, layout viewport doesn't) or resize the
// page — the meta tag asks for the latter but installed apps don't always get
// it. Sizing overlays from visualViewport works in both cases.
const readVV = () => { const vv = window.visualViewport; return vv ? { top: Math.round(vv.offsetTop), height: Math.round(vv.height), width: Math.round(vv.width) } : { top: 0, height: window.innerHeight, width: window.innerWidth }; };
function useVisualViewport() {
  const [vv, setVV] = useState(readVV);
  useEffect(() => {
    const vvo = window.visualViewport; if (!vvo) return;
    const on = () => setVV((p) => { const n = readVV(); return p.top === n.top && p.height === n.height && p.width === n.width ? p : n; });
    vvo.addEventListener("resize", on); vvo.addEventListener("scroll", on);
    return () => { vvo.removeEventListener("resize", on); vvo.removeEventListener("scroll", on); };
  }, []);
  return vv;
}
const asciiDigits = (v) => String(v).replace(/[\uFF10-\uFF19]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[\uFF0E\u3002]/g, ".").replace(/[^0-9.]/g, "");

// ── Recurring (templates) ──
const FREQ_ORDER = ["daily", "weekdays", "weekly", "monthly"];
const FREQ_LABELS = { daily: "Daily", weekdays: "Weekdays", weekly: "Weekly", monthly: "Monthly" };
const DOW_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// ── Outstanding reconciler: enumerate a rule's PAST-due occurrences (date < today) ──
function enumerateDue(rule, today, capDays) {
  const out = [];
  const todayY = ymdLocal(today);
  const startD = new Date(today); startD.setDate(startD.getDate() - capDays);
  const lower = (rule.last_added_date && rule.last_added_date > ymdLocal(startD)) ? rule.last_added_date : ymdLocal(startD);
  if (rule.frequency === "monthly") {
    for (let k = 0; k <= 3; k++) {
      const d = new Date(today.getFullYear(), today.getMonth() - k, 1);
      const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      const day = Math.min(rule.day_value || 1, dim);
      const ymd = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(day)}`;
      if (ymd < todayY && ymd > lower) out.push(ymd);
    }
  } else {
    const d = new Date(startD);
    for (let i = 0; i < capDays + 1; i++) {
      d.setDate(d.getDate() + 1);
      const ymd = ymdLocal(d);
      if (ymd >= todayY) break;
      if (ymd <= lower) continue;
      const dow = d.getDay();
      if (rule.frequency === "daily") out.push(ymd);
      else if (rule.frequency === "weekdays") { if (dow >= 1 && dow <= 5) out.push(ymd); }
      else if (rule.frequency === "weekly") { if (dow === (rule.day_value ?? 0)) out.push(ymd); }
    }
  }
  return out;
}
function periodMatch(freq, expDate, dueYmd) {
  return freq === "monthly" ? expDate.slice(0, 7) === dueYmd.slice(0, 7) : expDate === dueYmd;
}
const freqSummary = (r) => {
  if (r.frequency === "monthly") return `Monthly · day ${r.day_value}`;
  if (r.frequency === "weekly") return `Weekly · ${DOW_SHORT[r.day_value] ?? "?"}`;
  if (r.frequency === "weekdays") return "Weekdays";
  return "Daily";
};
const favSort = (a, b) => (a.is_favorite === b.is_favorite ? a.name.localeCompare(b.name) : a.is_favorite ? -1 : 1);

// ── Recurring due-date logic (timezone-safe: local date components only) ──
// `today` is a Date (pass `new Date()` — local). Returns 'YYYY-MM-DD' or null.
function computeDueDate(rec, today) {
  const y = today.getFullYear(), m = today.getMonth(), dom = today.getDate(), dow = today.getDay();
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  switch (rec.frequency) {
    case 'daily':    return ymd(today);
    case 'weekdays': return (dow >= 1 && dow <= 5) ? ymd(today) : null;
    case 'weekly':   return ymd(new Date(y, m, dom - ((dow - rec.day_value + 7) % 7)));
    case 'monthly': {
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const clampedDay = Math.min(rec.day_value, daysInMonth);
      return dom < clampedDay ? null : ymd(new Date(y, m, clampedDay));
    }
    default: return null;
  }
}

function isRecurringDue(rec, today, sessionSnoozed) {
  if (!rec.is_active) return false;
  if (sessionSnoozed.includes(rec.id)) return false;
  const due = computeDueDate(rec, today);
  if (due === null) return false;
  // Time gate: a rule with show_after_time only *surfaces now* once the LOCAL
  // clock has passed that time-of-day. Null = no gate (surface anytime). This
  // gates surfacing only — it does not change the computed due date above.
  // Compare seconds-since-midnight from local components (never a UTC path).
  if (rec.show_after_time != null) {
    const nowSecs = today.getHours() * 3600 + today.getMinutes() * 60 + today.getSeconds();
    const [gh, gm, gs] = String(rec.show_after_time).split(":").map(Number);
    const gateSecs = (gh || 0) * 3600 + (gm || 0) * 60 + (gs || 0);
    if (nowSecs < gateSecs) return false;
  }
  return rec.last_added_date == null || rec.last_added_date < due; // YYYY-MM-DD compares chronologically
}

// ═════════════════════════════════════════════════════════════
//  LOCATION-BASED PAYMENT TRIGGERS  (geofence + time-of-day window)
//  Stored in cost_management_triggers (DB) with localStorage as cache.
//  A trigger fires when you are within
//  `radius` metres of (lat,lng) AND the local clock is inside its
//  [startTime,endTime] window — then it surfaces in a pile-up panel.
// ═════════════════════════════════════════════════════════════
// ── PURCHASE REQUESTS INBOX ── any companion app (Sukkiri, etc.) can send
// "things to buy" here via localStorage or pasted JSON. Requests hold items
// to purchase; approving logs them as expenses. A periodic reminder banner
// surfaces pending requests on every screen.
// The paste fallback is gone: every sender publishes through the hub. Drop its two keys once.
["cost_management_purchase_requests", "sukkiri_cost_requests"].forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
// R014 — the hub is the source of truth: akatsuki_requests rows to_app='cost',
// kind='purchase_request', from any sender (sukkiri, wf, …).
const SENDER_LABEL = { sukkiri: "Sukkiri", wf: "Weekly Focus", cost: "Cost" };
const senderLabel = (k) => SENDER_LABEL[k] || (k ? k.charAt(0).toUpperCase() + k.slice(1) : "App");
const lineYen = (it) => it.yen != null ? it.yen : (it.price != null ? it.price : null);
// A shop changed here without logging (the request stays open). Local to this phone; never sent to the hub.
const SHOP_OVERRIDE_KEY = "cm_req_shop";
const shopOverrides = () => readJSON(SHOP_OVERRIDE_KEY, {});
const setShopOverride = (id, shop, category) => { try { const m = shopOverrides(); if (shop) m[String(id)] = { shop, category: category || "" }; else delete m[String(id)]; localStorage.setItem(SHOP_OVERRIDE_KEY, JSON.stringify(m)); } catch (e) {} };
function hubToRequest(h) {
  const p = h.payload || {};
  const items = Array.isArray(p.items) ? p.items.map((it) => ({ ...it })) : (p.item ? [{ name: p.quantity != null && p.quantity !== 1 ? `${p.item} ×${p.quantity}${p.unit ? " " + p.unit : ""}` : p.item, price: p.budget_cap ?? p.price ?? null, category: p.category || null, reason: p.notes || null }] : []);
  const id = p.id ?? (h.src_addr && h.src_addr.id) ?? String(h.seq);
  const itShop = (it) => it && (it.preferred_shop || it.shop);
  const shopItem = items.find(itShop);
  let shop = null;
  try { shop = costHub.suggestedShop(h, shopItem ? { ...shopItem, shop: itShop(shopItem) } : items[0]); } catch (e) {}
  shop = shop || (shopItem && itShop(shopItem)) || p.preferred_shop || p.shop || null;
  items.forEach((it) => { if (it && !it.category && p.category) it.category = p.category; });
  const ov = shopOverrides()[String(id)];
  if (ov && ov.shop) shop = ov.shop;
  return { ...p, id: String(id), items, from: h.from_app || "sukkiri", source: p.source || null, shop, shopOverride: ov || null, requestedAt: p.requestedAt || h.created_at, status: h.reply && h.reply.status ? h.reply.status : "pending", resolvedAt: h.reply && h.reply.at, hub: h };
}
const reqIsOpen = (r) => !r.status || r.status === "pending" || r.status === "approved";

// ═════════════════════════════════════════════════════════════
//  WEEKLY FOCUS TASKS — tasks authored in the Weekly Focus app arrive
//  here (shared localStorage key, or pasted JSON) and render on the
//  Calendar, which doubles as the printable weekly sheet. The reader is
//  deliberately tolerant: arrays, {tasks:[…]}, {days:{mon:[…]}}, bare
//  strings and most common field spellings all normalise to one shape.
// ═════════════════════════════════════════════════════════════
const FOCUS_TASKS_KEY = "weekly_focus_tasks";
const LEGACY_TASK_KEYS = ["weeklyFocusTasks", "weekly_focus_app_tasks", "focus_tasks", "weeklyfocus_tasks"];
const DAY_ALIAS = { mon:1, monday:1, tue:2, tues:2, tuesday:2, wed:3, weds:3, wednesday:3, thu:4, thur:4, thurs:4, thursday:4, fri:5, friday:5, sat:6, saturday:6, sun:7, sunday:7 };
const mondayOfDate = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const j = x.getDay(); x.setDate(x.getDate() - (j === 0 ? 6 : j - 1)); return x; };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const dateOfIso = (iso) => new Date(iso + "T00:00:00");
function normTaskDate(v, weekStart) {
  if (v == null || v === "") return null;
  if (v instanceof Date) return isNaN(v) ? null : ymdLocal(v);
  const str = String(v).trim();
  if (!str) return null;
  const iso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[1] + "-" + iso[2] + "-" + iso[3];
  const slash = str.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (slash) return slash[1] + "-" + pad2(+slash[2]) + "-" + pad2(+slash[3]);
  const alias = DAY_ALIAS[str.toLowerCase()];
  if (alias) return ymdLocal(addDays(weekStart || mondayOfDate(new Date()), alias - 1));
  const d = new Date(str);
  return isNaN(d) ? null : ymdLocal(d);
}
const pickField = (o, keys) => { for (const k of keys) { const v = o[k]; if (v != null && v !== "") return v; } return ""; };
function normalizeTask(raw, i, weekStart, fallbackDate) {
  const t = typeof raw === "string" ? { title: raw } : (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : null);
  if (!t) return null;
  const title = String(pickField(t, ["title", "name", "text", "task", "label", "todo", "summary"])).trim();
  if (!title) return null;
  const date = normTaskDate(pickField(t, ["date", "due", "dueDate", "due_date", "day", "scheduled_for", "scheduledFor", "on"]), weekStart) || fallbackDate || null;
  const doneRaw = t.done ?? t.completed ?? t.isDone ?? t.is_done ?? t.checked ?? t.complete;
  const timeRaw = String(pickField(t, ["time", "start", "start_time", "slot", "when"]) || "").trim();
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32);
  return {
    id: String(t.id || t.uid || t.key || ("wf-" + (date || "any") + "-" + slug + "-" + i)),
    title, date,
    done: !!doneRaw,
    time: timeRaw.length <= 12 ? timeRaw : "",
    category: String(pickField(t, ["category", "area", "focus", "project", "bucket", "tag", "list"]) || "").trim(),
    priority: String(pickField(t, ["priority", "prio", "importance"]) || "").trim(),
    notes: String(pickField(t, ["notes", "note", "detail", "details", "description"]) || "").trim(),
    source: String(t.source || "weekly-focus"),
  };
}
function flattenFocusInput(input) {
  const out = [];
  const weekStartOf = (o, fallback) => {
    const w = o && (o.week || o.week_start || o.weekStart || o.weekOf);
    const d = w ? normTaskDate(w, null) : null;
    return d ? mondayOfDate(dateOfIso(d)) : fallback;
  };
  const walk = (node, weekStart, fallbackDate) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach((n) => {
        const nested = n && typeof n === "object" && (n.tasks || n.items || n.todos || n.days);
        if (nested) walk(n, weekStart, fallbackDate);
        else { const t = normalizeTask(n, out.length, weekStart, fallbackDate); if (t) out.push(t); }
      });
      return;
    }
    if (typeof node === "object") {
      const ws = weekStartOf(node, weekStart);
      const list = node.tasks || node.items || node.todos || node.entries;
      const days = node.days || node.byDay || node.schedule;
      if (list) walk(list, ws, fallbackDate);
      if (days && typeof days === "object" && !Array.isArray(days)) {
        Object.keys(days).forEach((k) => walk(days[k], ws, normTaskDate(k, ws) || fallbackDate));
      }
      if (!list && !days) { const t = normalizeTask(node, out.length, ws, fallbackDate); if (t) out.push(t); }
    }
  };
  walk(input, mondayOfDate(new Date()), null);
  return out;
}
function setFocusTasks(list) { try { localStorage.setItem(FOCUS_TASKS_KEY, JSON.stringify(list)); } catch (e) {} }
function getFocusTasks() {
  let list = [];
  try { list = flattenFocusInput(JSON.parse(localStorage.getItem(FOCUS_TASKS_KEY))); } catch (e) { list = []; }
  let absorbed = false;
  LEGACY_TASK_KEYS.forEach((k) => {
    try {
      const extra = flattenFocusInput(JSON.parse(localStorage.getItem(k)));
      extra.forEach((t) => { if (!list.some((x) => x.id === t.id)) { list.push(t); absorbed = true; } });
    } catch (e) {}
  });
  if (absorbed) setFocusTasks(list);
  return list;
}
function mergeFocusTasks(incoming) {
  const add = flattenFocusInput(incoming);
  const list = getFocusTasks();
  if (!add.length) return { list, added: 0 };
  let added = 0;
  add.forEach((t) => {
    const i = list.findIndex((x) => x.id === t.id);
    if (i < 0) { list.push(t); added++; } else { list[i] = { ...t, done: list[i].done || t.done }; }
  });
  setFocusTasks(list);
  return { list, added };
}
const groupTasksByDate = (list) => {
  const map = {};
  list.forEach((t) => { if (t.date) (map[t.date] = map[t.date] || []).push(t); });
  Object.keys(map).forEach((k) => map[k].sort((a, b) => (a.time || "zz").localeCompare(b.time || "zz")));
  return map;
};

const LOC_TRIGGER_KEY = "cost_management_location_triggers";
function getStoredTriggers() {
  try { const v = JSON.parse(localStorage.getItem(LOC_TRIGGER_KEY)); return Array.isArray(v) ? v : []; }
  catch (e) { return []; }
}
function setStoredTriggers(list) {
  try { localStorage.setItem(LOC_TRIGGER_KEY, JSON.stringify(list)); } catch (e) {}
}
// ── DB sync: cost_management_triggers is the source of truth; localStorage
//    stays as the synchronous cache the geofence checks read from. ──
const trigRow = (t) => ({ id: t.id, region: t.region || "JPY", is_active: t.is_active !== false, last_fired_date: t.last_fired_date || null, data: t, updated_at: new Date().toISOString() });
async function pullTriggersFromDB(sb) {
  const { data, error } = await sb.from("cost_management_triggers").select("*");
  if (error) { console.warn("trigger pull failed", error.message); return null; }
  const list = (data || []).map((r) => ({ ...r.data, id: r.id, region: r.region, is_active: r.is_active, last_fired_date: r.last_fired_date }));
  setStoredTriggers(list);
  return list;
}
async function upsertTriggerDB(sb, t) {
  const { error } = await sb.from("cost_management_triggers").upsert(trigRow(t));
  if (error) console.warn("trigger upsert failed", error.message);
}
async function deleteTriggerDB(sb, id) {
  const { error } = await sb.from("cost_management_triggers").delete().eq("id", id);
  if (error) console.warn("trigger delete failed", error.message);
}
// metres between two {lat,lng} points (haversine)
function distanceMeters(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return Infinity;
  const R = 6371000, toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}
// is the local clock within [start,end] "HH:MM"? (supports overnight wrap)
function inTimeWindow(now, start, end) {
  if (!start || !end) return true;
  const mins = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = start.split(":").map(Number), [eh, em] = end.split(":").map(Number);
  const s = sh * 60 + sm, e = eh * 60 + em;
  return s <= e ? (mins >= s && mins <= e) : (mins >= s || mins <= e);
}
const ymdToday = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
// A trigger is "due now" when active, in range, in its time window, not
// dismissed this session, and not already logged/skipped today.
function dayMatches(freq, monthDay, date) {
  const dow = date.getDay();
  switch (freq) {
    case "weekdays": return dow >= 1 && dow <= 5;
    case "weekend": return dow === 0 || dow === 6;
    case "monthly": return date.getDate() === Number(monthDay || 1);
    default: return true; // daily / unset
  }
}
function isLocationDue(t, pos, now, sessionDismissed, opts = {}) {
  if (!t.is_active) return false;
  if (sessionDismissed.includes(t.id)) return false;
  if (!opts.ignoreDay && t.last_fired_date === ymdToday()) return false;
  if (!opts.ignoreTime && !dayMatches(t.freq, t.monthDay, now)) return false;
  const hasTime = !!(t.startTime && t.endTime);
  const hasLoc = t.lat != null && t.lng != null;
  if (!hasTime && !hasLoc) return false;
  if (hasTime && !opts.ignoreTime && !inTimeWindow(now, t.startTime, t.endTime)) return false;
  if (hasLoc && !opts.ignoreDistance && distanceMeters(pos, { lat: t.lat, lng: t.lng }) > (t.radius || 150)) return false;
  return true;
}

// "Due Mon, Jul 27" from a 'YYYY-MM-DD' string (local components, no Date parsing of the string)
const dueDateLabel = (ymd) => {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return `Due ${DOW_SHORT[dt.getDay()]}, ${MONTHS_SHORT[m]} ${d}`;
};

// ── Graph filters (overview charts) ──
const GRAPH_FILTER_KEY = "cost_management_graph_filters";
const DEFAULT_GRAPH_FILTERS = { excludeOutliers: false, excludeFixed: false, categories: [], shops: [], tags: [], dateFrom: "", dateTo: "" };
function getStoredGraphFilters() {
  try {
    const stored = localStorage.getItem(GRAPH_FILTER_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        ...DEFAULT_GRAPH_FILTERS, ...parsed,
        categories: Array.isArray(parsed.categories) ? parsed.categories : [],
        shops: Array.isArray(parsed.shops) ? parsed.shops : [],
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      };
    }
  } catch (e) {}
  return { ...DEFAULT_GRAPH_FILTERS, categories: [], shops: [], tags: [] };
}
function setStoredGraphFilters(f) { try { localStorage.setItem(GRAPH_FILTER_KEY, JSON.stringify(f)); } catch (e) {} }
function applyGraphFilters(rows, f) {
  return rows.filter(r => {
    if (f.excludeOutliers && r.expense_type === "outlier") return false;
    if (f.excludeFixed && r.expense_type === "fixed") return false;
    if (f.categories.length && !f.categories.includes(r.category)) return false;
    if (f.shops.length && !f.shops.includes(r.shop)) return false;
    if (f.tags.length) {
      const rowTags = (r.tags || "").split(",").map(t => t.trim()).filter(Boolean);
      if (!f.tags.some(t => rowTags.includes(t))) return false;
    }
    if (f.dateFrom && r.date < f.dateFrom) return false;
    if (f.dateTo && r.date > f.dateTo) return false;
    return true;
  });
}

// ── SPENDING PATTERNS (step 3) · views only: nothing here changes an expense ──
// What you leave out of patterns, and your trips, are remembered here and shared between your devices (022).
const PATTERN_LEAVE_KEY = "cost_management_pattern_leave_out";
const PATTERN_TRIPS_KEY = "cost_management_trips";
const PATTERN_SPAN_KEY = "cost_management_pattern_span";
const PATTERN_TAB_KEY = "cost_management_overview_tab";
const DEFAULT_PATTERN_LEAVE = { types: ["fixed"], cats: [], shops: [], ids: [] };
const patStrList = (v) => (Array.isArray(v) ? [...new Set(v.map(String).filter(Boolean))] : []);
function getPatternLeaveOut() {
  try {
    const s = localStorage.getItem(PATTERN_LEAVE_KEY);
    if (s) { const p = JSON.parse(s) || {}; return { types: patStrList(p.types), cats: patStrList(p.cats), shops: patStrList(p.shops), ids: patStrList(p.ids), ...(patStrList(p.places).length ? { places: patStrList(p.places) } : {}) }; }
  } catch (e) {}
  return { types: [...DEFAULT_PATTERN_LEAVE.types], cats: [], shops: [], ids: [] };
}
// Tells the sharing code (migrations/022) that a setting changed here. "quiet" = it came from another device.
const VIEW_CHANGE_EVT = "cm-view-changed";
const viewChanged = (name, quiet) => { if (!quiet && typeof window !== "undefined" && window.dispatchEvent && typeof CustomEvent === "function") window.dispatchEvent(new CustomEvent(VIEW_CHANGE_EVT, { detail: name })); };
function setPatternLeaveOut(v, quiet) { try { localStorage.setItem(PATTERN_LEAVE_KEY, JSON.stringify(v)); } catch (e) { return false; } viewChanged("leave", quiet); return true; }
const PAT_YMD = /^\d{4}-\d{2}-\d{2}$/;
function cleanTrip(t) {
  if (!t || !PAT_YMD.test(t.from || "") || !PAT_YMD.test(t.to || "")) return null;
  const [from, to] = t.from <= t.to ? [t.from, t.to] : [t.to, t.from];
  return { id: String(t.id || "t" + from + to), name: String(t.name || "").trim().slice(0, 40) || "Trip", from, to };
}
function getTrips() {
  try { const p = JSON.parse(localStorage.getItem(PATTERN_TRIPS_KEY) || "[]"); return Array.isArray(p) ? p.map(cleanTrip).filter(Boolean).sort((a, b) => b.from.localeCompare(a.from)) : []; } catch (e) { return []; }
}
function setTrips(list, quiet) { try { localStorage.setItem(PATTERN_TRIPS_KEY, JSON.stringify((list || []).map(cleanTrip).filter(Boolean))); } catch (e) { return false; } viewChanged("trips", quiet); return true; }
function getPatternSpan() { try { const s = localStorage.getItem(PATTERN_SPAN_KEY); return ["3", "6", "12", "all"].includes(s) ? s : "3"; } catch (e) { return "3"; } }
function setPatternSpan(s) { try { localStorage.setItem(PATTERN_SPAN_KEY, s); } catch (e) {} }
function getOverviewTab() { try { return localStorage.getItem(PATTERN_TAB_KEY) === "patterns" ? "patterns" : "totals"; } catch (e) { return "totals"; } }
function setOverviewTab(t) { try { localStorage.setItem(PATTERN_TAB_KEY, t); } catch (e) {} }
// One entry, even when it has a return journey (both legs share the entry).
const patEntryId = (r) => String(r && r._record ? r._record.id : r && r.id);
const patYmd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const patDate = (ymd) => { const [y, m, d] = ymd.split("-").map(Number); return new Date(y, m - 1, d); };
const patWeekOf = (ymd) => { const d = patDate(ymd); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return patYmd(d); };
// First day the patterns look at: the start of the month N-1 months ago, or the first entry.
function patternStart(rows, span, today) {
  if (span === "all") return rows.reduce((m, r) => (r.date && r.date < m ? r.date : m), today);
  const t = patDate(today); return patYmd(new Date(t.getFullYear(), t.getMonth() - (Number(span) - 1), 1));
}
// Why an entry is left out: a single entry first, then category, shop, kind. "" = counted.
function patternWhy(r, leave) {
  if (leave.ids.includes(patEntryId(r))) return "ids";
  if (leave.cats.includes(r.category)) return "cats";
  if (leave.shops.includes(r.shop)) return "shops";
  if (leave.places && leave.places.length && leave.places.includes(placeRowKey(r))) return "places";
  if (leave.types.includes(r.expense_type || "normal")) return "types";
  return "";
}
// Counted vs left out, with amount and count for each thing left out.
function patternSplit(rows, leave, full = false) {
  const counted = [], left = [], groups = new Map();
  rows.forEach((r) => {
    const why = full ? "" : patternWhy(r, leave);
    if (!why) { counted.push(r); return; }
    left.push(r);
    const value = why === "ids" ? patEntryId(r) : why === "cats" ? r.category : why === "shops" ? r.shop : why === "places" ? placeRowKey(r) : (r.expense_type || "normal");
    const k = why + "\u0000" + value, g = groups.get(k) || { kind: why, value, amount: 0, count: 0, sample: r };
    g.amount += Number(r.amount) || 0; g.count += 1; groups.set(k, g);
  });
  const sum = (a) => a.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  // Every saved choice gets a chip, even one with nothing in this period.
  const chips = [];
  ["types", "cats", "shops", "places", "ids"].forEach((kind) => (leave[kind] || []).forEach((value) => {
    const g = groups.get(kind + "\u0000" + value);
    chips.push(g || { kind, value, amount: 0, count: 0, sample: null });
  }));
  return { counted, left, countedAmount: sum(counted), leftAmount: sum(left), chips };
}
// Groceries / travel / everything else, from the category (and tags for travel).
function patternGroup(r) {
  const c = String(r.category || ""), tags = String(r.tags || "");
  if (/supermarket|convenience|grocer|asian shop|konbini/i.test(c)) return "g";
  if (/transport|travel|train|rail|bus|taxi|fare|cycl|bike|flight/i.test(c) || /(^|,)\s*(transport|travel)\s*(,|$)/i.test(tags) || r._leg) return "t";
  return "o";
}
// Counted spending per month or week, split into the three groups. Months with nothing still show.
function patternBuckets(rows, per, from, to, partOf = patternGroup, parts = ["g", "t", "o"]) {
  const keyOf = (ymd) => (per === "week" ? patWeekOf(ymd) : ymd.slice(0, 7));
  const keys = [];
  for (let d = patDate(per === "week" ? patWeekOf(from) : from.slice(0, 8) + "01"); patYmd(d) <= to; per === "week" ? d.setDate(d.getDate() + 7) : d.setMonth(d.getMonth() + 1)) keys.push(keyOf(patYmd(d)));
  const by = {}; keys.forEach((k) => (by[k] = { key: k, ...Object.fromEntries(parts.map((x) => [x, 0])) }));
  rows.forEach((r) => { const b = by[keyOf(r.date)], x = partOf(r); if (b && x in b) b[x] += Number(r.amount) || 0; });
  return keys.map((k) => by[k]);
}
const inTrip = (ymd, trips) => trips.some((t) => ymd >= t.from && ymd <= t.to);
// Average spent per day: weekdays, weekends and trip days apart; and each day of the week (trip days not mixed in).
function patternDays(rows, from, to, trips) {
  const spent = {}; rows.forEach((r) => (spent[r.date] = (spent[r.date] || 0) + (Number(r.amount) || 0)));
  const acc = { weekday: [0, 0], weekend: [0, 0], trip: [0, 0] }, dow = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0]);
  for (let d = patDate(from); patYmd(d) <= to; d.setDate(d.getDate() + 1)) {
    const y = patYmd(d), v = spent[y] || 0, w = d.getDay();
    const k = inTrip(y, trips) ? "trip" : w === 0 || w === 6 ? "weekend" : "weekday";
    acc[k][0] += v; acc[k][1] += 1;
    if (k !== "trip") { dow[w][0] += v; dow[w][1] += 1; }
  }
  const avg = ([s, n]) => (n ? Math.round(s / n) : 0);
  return { weekday: avg(acc.weekday), weekend: avg(acc.weekend), trip: avg(acc.trip), tripDays: acc.trip[1],
    byDow: [1, 2, 3, 4, 5, 6, 0].map((w) => ({ dow: w, avg: avg(dow[w]) })) };
}
const patMedian = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
// Where you shop: visits (days you spent there), visits a month, what a visit usually costs, total, and month by month.
function patternShops(rows, from, to) {
  const months = []; for (let d = patDate(from.slice(0, 8) + "01"); patYmd(d) <= to; d.setMonth(d.getMonth() + 1)) months.push(patYmd(d).slice(0, 7));
  const map = new Map();
  rows.forEach((r) => {
    if (!r.shop) return;
    const s = map.get(r.shop) || { shop: r.shop, category: r.category, amount: 0, days: new Map(), byMonth: {} };
    const v = Number(r.amount) || 0; s.amount += v; s.days.set(r.date, (s.days.get(r.date) || 0) + v);
    s.byMonth[r.date.slice(0, 7)] = (s.byMonth[r.date.slice(0, 7)] || 0) + v; map.set(r.shop, s);
  });
  const n = Math.max(months.length, 1), lastDay = new Date(Number(to.slice(0, 4)), Number(to.slice(5, 7)), 0).getDate();
  return [...map.values()].map((s) => {
    const series = months.map((m) => ({ month: m, amount: Math.round(s.byMonth[m] || 0) }));
    // The month still going on counts at its pace so far, so a half-done month doesn't look like "less".
    const pace = series.map((x, i) => (i === series.length - 1 && x.month === to.slice(0, 7) ? x.amount * (lastDay / Math.max(1, Number(to.slice(8, 10)))) : x.amount));
    const half = Math.floor(pace.length / 2), early = pace.slice(0, half), late = pace.slice(pace.length - half);
    const avgOf = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
    const e = avgOf(early), l = avgOf(late);
    const trend = half < 1 || (!e && !l) ? "same" : !e ? "up" : l > e * 1.15 ? "up" : l < e * 0.85 ? "down" : "same";
    return { shop: s.shop, category: s.category, amount: Math.round(s.amount), visits: s.days.size,
      perMonth: Math.round((s.days.size / n) * 10) / 10, usual: patMedian([...s.days.values()]), series, trend };
  }).sort((a, b) => b.visits - a.visits || b.amount - a.amount);
}

// ── YOUR OWN GROUPS (step 4) · analysis settings only, never written onto an expense ──
// Saved here first, then shared between your devices (022). groups: [{id,name,parent}] any depth. cats/shops/entries say what sits where:
//   cats[category] = group id ("" = you removed its group); a category with no key has its own starting group.
//   shops[region|shop] and entries[entry id] = group id, only ever set by you.
const GROUPS_KEY = "cost_management_groups";
const FARE_CATEGORY = "Transportation";
const grpCatId = (name) => "cat:" + name;
const grpObj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([k, x]) => k && typeof x === "string")) : {});
const grpHas = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function cleanGroups(raw) {
  const p = raw && typeof raw === "object" ? raw : {}, seen = new Set();
  const groups = (Array.isArray(p.groups) ? p.groups : []).filter((g) => g && typeof g.id === "string" && g.id && !seen.has(g.id) && seen.add(g.id))
    .map((g) => ({ id: g.id, name: String(g.name || "").trim().slice(0, 40) || "Group", parent: typeof g.parent === "string" ? g.parent : "" }));
  const byId = Object.fromEntries(groups.map((g) => [g.id, g]));
  // A missing parent, or a group inside itself, goes back to the top level.
  groups.forEach((g) => { const path = new Set([g.id]); let c = g; while (c.parent) { if (!byId[c.parent] || path.has(c.parent)) { c.parent = ""; break; } path.add(c.parent); c = byId[c.parent]; } });
  const strs = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x))] : []);
  return { groups, cats: grpObj(p.cats), shops: grpObj(p.shops), entries: grpObj(p.entries), pick: strs(p.pick),
    views: (Array.isArray(p.views) ? p.views : []).filter((v) => v && v.id && v.name).map((v) => ({ id: String(v.id), name: String(v.name).slice(0, 40), ids: strs(v.ids) })).filter((v) => v.ids.length) };
}
function getGroups() { try { return cleanGroups(JSON.parse(localStorage.getItem(GROUPS_KEY) || "null")); } catch (e) { return cleanGroups(null); } }
function setGroups(st, quiet) { try { localStorage.setItem(GROUPS_KEY, JSON.stringify(st)); } catch (e) { return false; } viewChanged("groups", quiet); return true; }
// Your saved groups plus a starting group for every category that hasn't got one.
function groupsWithCategories(saved, catNames) {
  const names = [...new Set([...catNames, FARE_CATEGORY])].filter(Boolean), st = cleanGroups(saved), live = new Set(names.map(grpCatId));
  const used = new Set([...Object.values(st.cats), ...Object.values(st.shops), ...Object.values(st.entries), ...st.groups.map((g) => g.parent)]);
  // A starting group you never touched goes when its category is deleted or renamed.
  st.groups = st.groups.filter((g) => !(g.id.startsWith("cat:") && !live.has(g.id) && !g.parent && g.name === g.id.slice(4) && !used.has(g.id)));
  names.forEach((n) => { if (!grpHas(st.cats, n) && !st.groups.some((g) => g.id === grpCatId(n))) st.groups.push({ id: grpCatId(n), name: n.slice(0, 40), parent: "" }); });
  const ids = new Set(st.groups.map((g) => g.id));
  st.pick = st.pick.filter((i) => ids.has(i));
  st.views = st.views.map((v) => ({ ...v, ids: v.ids.filter((i) => ids.has(i)) })).filter((v) => v.ids.length);
  return st;
}
// These groups and everything inside them.
function groupsInside(groups, ids) {
  const out = new Set(ids); let n;
  do { n = out.size; groups.forEach((g) => { if (g.parent && out.has(g.parent)) out.add(g.id); }); } while (out.size > n);
  return out;
}
// Tree order with depth, for the chips, menus and the list of groups.
function groupsFlat(groups, parent = "", depth = 0) {
  return groups.filter((g) => g.parent === parent).flatMap((g) => [{ ...g, depth }, ...groupsFlat(groups, g.id, depth + 1)]);
}
const groupAdd = (st, name, parent = "", id = "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)) =>
  String(name || "").trim() ? { ...st, groups: [...st.groups, { id, name: String(name).trim().slice(0, 40), parent }] } : st;
const groupRename = (st, id, name) => (String(name || "").trim() ? { ...st, groups: st.groups.map((g) => (g.id === id ? { ...g, name: String(name).trim().slice(0, 40) } : g)) } : st);
const groupMove = (st, id, parent) => (parent && groupsInside(st.groups, [id]).has(parent) ? st : { ...st, groups: st.groups.map((g) => (g.id === id ? { ...g, parent } : g)) });
// Removing a group: what was inside moves up one level. From the top level it goes back to Needs classification.
function groupRemove(st, id, catNames) {
  const g = st.groups.find((x) => x.id === id); if (!g) return st;
  const up = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === id ? g.parent : v]));
  const cats = up(st.cats);
  [...new Set([...catNames, FARE_CATEGORY])].forEach((n) => { if (!grpHas(cats, n) && grpCatId(n) === id) cats[n] = g.parent; });
  return { ...st, cats, shops: up(st.shops), entries: up(st.entries), pick: st.pick.filter((x) => x !== id),
    views: st.views.map((v) => ({ ...v, ids: v.ids.filter((x) => x !== id) })).filter((v) => v.ids.length),
    groups: st.groups.filter((x) => x.id !== id).map((x) => (x.parent === id ? { ...x, parent: g.parent } : x)) };
}
// "" group = back to where it would sit without your choice.
const groupPut = (st, kind, keys, id) => { const o = { ...st[kind] }; keys.forEach((k) => { if (id) o[k] = id; else delete o[k]; }); return { ...st, [kind]: o }; };
const grpShopName = (r) => String((r._record ? r._record.shop : r.shop) || "").trim();
const grpShopKey = (r) => regionOf(r) + "|" + grpShopName(r);
// The one group an entry belongs to, or the reason it has none. Never guessed from a shop's name.
function groupClassifier(st, shopList, catNames) {
  const ids = new Set(st.groups.map((g) => g.id)), known = new Set([...catNames, FARE_CATEGORY].filter(Boolean)), listed = new Map();
  shopList.forEach((s) => { const k = regionOf(s) + "|" + String(s.name || "").trim(); if (!listed.has(k)) listed.set(k, new Set()); if (known.has(s.category)) listed.get(k).add(s.category); });
  const ofCat = (c) => { if (!known.has(c)) return ""; const g = grpHas(st.cats, c) ? st.cats[c] : grpCatId(c); return ids.has(g) ? g : ""; };
  return (r) => {
    const mine = st.entries[patEntryId(r)]; if (ids.has(mine)) return { group: mine, from: "entry" };
    const k = grpShopKey(r), shop = grpShopName(r), yours = st.shops[k]; if (shop && ids.has(yours)) return { group: yours, from: "you" };
    if ((mine === "" || yours === "")) return { group: "", why: "gone", suggest: "" };
    const own = ofCat(r.category), inList = listed.get(k);
    const place = (g) => (g ? { group: g, from: "category" } : { group: "", why: "gone", suggest: "" });
    if (inList && inList.size) {
      const gs = [...new Set([...inList].map(ofCat))];
      return gs.length > 1 || (known.has(r.category) && own !== gs[0]) ? { group: "", why: "two", suggest: "" } : place(gs[0]);
    }
    // A route or a bike ride isn't a shop: it goes by the category it was saved with. So does an entry with no shop.
    if (r.category === FARE_CATEGORY || (!shop && known.has(r.category))) return place(own);
    return { group: "", why: inList || !known.has(r.category) ? "category" : "new", suggest: own };
  };
}
// Every entry lands in exactly one of these, so they always add up to everything.
function groupTotals(rows, isLeft, classOf, inside) {
  const t = { shown: { amount: 0, count: 0 }, left: { amount: 0, count: 0 }, unsorted: { amount: 0, count: 0 }, other: { amount: 0, count: 0 }, all: { amount: 0, count: 0 } };
  rows.forEach((r) => {
    const g = classOf(r).group, here = !inside || inside.has(g);
    const k = isLeft(r) ? (here ? "left" : "other") : !g ? "unsorted" : here ? "shown" : "other";
    [t[k], t.all].forEach((x) => { x.amount += Number(r.amount) || 0; x.count += 1; });
  });
  return t;
}
// The Needs classification list: one line per shop and reason, largest first.
function groupNeeds(rows, classOf) {
  const m = new Map();
  rows.forEach((r) => {
    const c = classOf(r); if (c.group) return;
    const k = grpShopKey(r) + "\u0000" + c.why;
    const x = m.get(k) || { id: k, key: grpShopKey(r), shop: grpShopName(r), why: c.why, amount: 0, count: 0, rows: [], branches: new Set(), cats: new Set(), suggest: new Set() };
    x.amount += Number(r.amount) || 0; x.count += 1; if (!x.rows.some((y) => patEntryId(y) === patEntryId(r))) x.rows.push(r);
    if (r.place_name) x.branches.add(String(r.place_name).trim()); if (r.category) x.cats.add(r.category); x.suggest.add(c.suggest); m.set(k, x);
  });
  return [...m.values()].map((x) => ({ ...x, branches: [...x.branches], cats: [...x.cats], suggest: x.suggest.size === 1 && x.shop ? [...x.suggest][0] : "" }))
    .sort((a, b) => b.amount - a.amount);
}
// What a selection is made of: the picked groups, or the groups inside when just one is picked. No overlap.
function groupParts(groups, pick) {
  const top = pick.filter((i) => { let g = groups.find((x) => x.id === i); while (g && g.parent) { if (pick.includes(g.parent)) return false; g = groups.find((x) => x.id === g.parent); } return !!g; });
  const kids = top.length === 1 ? groups.filter((g) => g.parent === top[0]) : [];
  const name = (i) => (groups.find((g) => g.id === i) || {}).name;
  if (!kids.length) return top.map((i) => ({ id: i, name: name(i), inside: groupsInside(groups, [i]) }));
  return [...kids.map((g) => ({ id: g.id, name: g.name, inside: groupsInside(groups, [g.id]) })), { id: top[0], name: name(top[0]) + " (not in a smaller group)", inside: new Set([top[0]]) }];
}

// ── ONE SHOP, ONE BRANCH (step 5) · your answers about shops saved under two names ──
// A view only: every entry keeps the shop, branch and place it was saved with, and nothing is deleted.
// Each different way a shop was saved is one "leaf" (region | shop | branch | Google place). Leaves join when
// the shop and branch names are the same, or when YOU say so. Everything else is only listed for review.
// Saved here first, then shared between your devices (022): same = [{a,b,keep}], diff = [[a,b]], addr = { Google place: address it came with }.
const PLACES_KEY = "cost_management_shop_matches", PLACES_EVT = "cm-shop-matches-changed", PATTERN_BY_KEY = "cost_management_pattern_by";
// Short names people type, used only to suggest a match. Never to merge.
const PLACE_BRANDS = [["familymart", "famima", "ファミマ"], ["7-eleven", "セブン"], ["gyomu super", "業務スーパー", "業スー"]];
function cleanPlaceMatches(raw) {
  const p = raw && typeof raw === "object" ? raw : {}, str = (x) => typeof x === "string" && !!x;
  return { same: (Array.isArray(p.same) ? p.same : []).filter((x) => x && str(x.a) && str(x.b) && x.a !== x.b).map((x) => ({ a: x.a, b: x.b, keep: str(x.keep) ? x.keep : x.a })),
    diff: (Array.isArray(p.diff) ? p.diff : []).filter((x) => Array.isArray(x) && str(x[0]) && str(x[1]) && x[0] !== x[1]).map((x) => [x[0], x[1]]), addr: grpObj(p.addr) };
}
function getPlaceMatches() { try { return cleanPlaceMatches(JSON.parse(localStorage.getItem(PLACES_KEY) || "null")); } catch (e) { return cleanPlaceMatches(null); } }
function setPlaceMatches(m, quiet) {
  let ok = true; try { localStorage.setItem(PLACES_KEY, JSON.stringify(m)); } catch (e) { ok = false; }
  if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(PLACES_EVT));
  if (ok) viewChanged("matches", quiet);
  return ok;
}
const placeSame = (m, a, b, keep) => ({ ...m, same: [...m.same, { a, b, keep }] });
const placeDiff = (m, a, b) => (a === b ? m : { ...m, diff: [...m.diff, [a, b]] });
// The address a Google result came with, so it can be shown and compared later. Nothing is looked up for this.
function rememberPlaceAddress(pid, address) {
  const a = String(address || "").trim(); if (!pid || !a) return;
  const m = getPlaceMatches(); if (m.addr[pid] !== a) setPlaceMatches({ ...m, addr: { ...m.addr, [pid]: a } });
}
const placeLeafKey = (x) => [x.region || "JPY", captureText(x.shop), captureText(x.branch), x.place_id || ""].join("|");
// The shop and branch an entry was saved with; null for fares and entries with no shop.
function placeOfRow(r) {
  const shop = grpShopName(r); if (!shop || r.category === FARE_CATEGORY || r._leg) return null;
  return { region: regionOf(r), shop, branch: String(r.place_name || "").trim(), place_id: r.place_id || "" };
}
const placeRowKey = (r) => { const p = placeOfRow(r); return p ? placeLeafKey(p) : ""; };
const placeSquash = (s) => captureText(s).replace(/[^\p{L}\p{N}]+/gu, "");
// An address in one comparable form, or "" when the text isn't an address. Same address = exactly the same after this.
function placeAddress(s) {
  const t = captureText(s).replace(/^(日本|japan)[、,\s]*/, "").replace(/〒?\s*\d{3}-\d{4}/, "").replace(/(丁目|番地|番)/g, "-").replace(/号/g, "");
  if (!/\d/.test(t) || !(/[,、]|\d-\d|[都道府県市区町村]/.test(t))) return "";
  const a = t.replace(/[^\p{L}\p{N}-]+/gu, "").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return a.length >= 6 ? a : "";
}
// The chain and what is left of the name: "Famima Ageo station" → familymart + [ageo, station].
function placeName(shop, branch, known) {
  const t = captureText(shop); let key = "", rest = "";
  const hit = [...PLACE_BRANDS, ...CAPTURE_BRANDS].flatMap((al) => al.filter((p) => shopPrefix(t, p)).map((p) => [al[0], p])).sort((a, b) => b[1].length - a[1].length)[0];
  if (hit) { key = placeSquash(hit[0]); rest = t.slice(hit[1].length); }
  else {
    for (let n = 2; n < t.length && !key; n++) { const p = t.slice(0, n); if (known.has(p) && shopPrefix(t, p)) { key = placeSquash(p); rest = t.slice(n); } }
    if (!key) key = placeSquash(t) || t;
  }
  const words = captureText(rest + " " + branch).split(/[^\p{L}\p{N}]+/u).map((w) => w.replace(/店$/, "")).filter((w) => w && w !== "store" && w !== "branch");
  return { key, words, rest: words.join("") };
}
// "same" once spaces are ignored, "similar" when one name holds every word of the other, else "".
function placeAlike(a, b) {
  if (a.key !== b.key || !a.rest || !b.rest) return "";
  if (a.rest === b.rest) return "same";
  const [s, l] = a.words.length <= b.words.length ? [a, b] : [b, a];
  if (s.words.every((w) => l.words.includes(w))) return "similar";
  const [x, y] = a.rest.length <= b.rest.length ? [a.rest, b.rest] : [b.rest, a.rest];
  return x.length >= 2 && /[ぁ-ヿ一-鿿]/.test(x) && y.includes(x) ? "similar" : "";
}
const PLACE_NEAR_M = 30, PLACE_CHAIN_NEAR_M = 50, PLACE_FAR_M = 300, PLACE_SPOT_M = 150;
const placeLabel = (shop, branch) => (branch && captureText(branch) !== captureText(shop) ? `${shop} · ${branch}` : shop);
function buildPlaces(expenses, branches, shops, matches) {
  const leaves = new Map(), known = new Set(), m = cleanPlaceMatches(matches);
  const leaf = (p, src) => {
    const key = placeLeafKey(p); let l = leaves.get(key);
    if (!l) { l = { key, region: p.region || "JPY", shop: String(p.shop).trim(), branch: String(p.branch || "").trim(), pid: p.place_id || "", count: 0, amount: 0, last: "", cats: {}, src: new Set(), spots: [] }; leaves.set(key, l); known.add(captureText(l.shop)); }
    l.src.add(src); return l;
  };
  // The shop list first, so its spelling is the one shown.
  (shops || []).forEach((s) => { if (s && String(s.name || "").trim() && s.category !== FARE_CATEGORY) { const l = leaf({ region: regionOf(s), shop: s.name }, "Shop list"); if (s.category) l.cats[s.category] = (l.cats[s.category] || 0) + 0.5; } });
  (branches || []).forEach((b) => {
    if (!b || !String(b.shop || "").trim()) return;
    const l = leaf(b, b.source === "capture" ? "Find near me" : "Stop");
    if (captureCoordinates(branchPos(b))) l.spots.push(branchPos(b));
  });
  (expenses || []).forEach((r) => {
    const p = placeOfRow(r); if (!p) return;
    const l = leaf(p, p.place_id ? "Find near me" : "Your entries");
    l.count += 1; l.amount += Number(r.amount) || 0; if (r.date > l.last) l.last = r.date; if (r.category) l.cats[r.category] = (l.cats[r.category] || 0) + 1;
  });
  leaves.forEach((l) => {
    l.name = placeName(l.shop, l.branch, known); l.addr = m.addr[l.pid] || (placeAddress(l.branch) ? l.branch : ""); l.addrKey = placeAddress(l.addr);
    // One name saved at spots far apart says nothing about where the entries were: no location is used.
    l.apart = l.spots.some((s) => distanceMeters(s, l.spots[0]) > PLACE_SPOT_M); l.pos = l.spots.length && !l.apart ? l.spots[0] : null;
    l.bare = !l.branch && !l.pid && !l.name.rest;
  });
  // Join: exact same shop + branch first (unless Google has several places under it), then your answers in order.
  const up = new Map(), keep = new Map();
  const root = (k) => { while (up.has(k)) k = up.get(k); return k; };
  const parted = (a, b) => m.diff.some(([x, y]) => { const p = root(x), q = root(y); return (p === a && q === b) || (p === b && q === a); });
  const join = (a, b, k) => { a = root(a); b = root(b); if (a === b) { if (k) keep.set(a, k); return; } if (parted(a, b)) return; up.set(b, a); if (k) keep.set(a, k); };
  const byText = new Map();
  leaves.forEach((l) => { if (!l.branch) return; const t = [l.region, captureText(l.shop), captureText(l.branch)].join("|"); byText.set(t, [...(byText.get(t) || []), l]); });
  byText.forEach((ls) => { if (ls.length === 2 && ls.some((l) => !l.pid)) join(ls[0].key, ls[1].key); });
  m.same.forEach((x) => join(x.a, x.b, x.keep));
  const by = new Map(), groupOfLeaf = new Map();
  leaves.forEach((l) => { const r = root(l.key); by.set(r, [...(by.get(r) || []), l]); });
  const groups = [...by.entries()].map(([r, ls]) => {
    const main = ls.find((l) => l.key === keep.get(r)) || [...ls].sort((a, b) => (b.branch ? 1 : 0) - (a.branch ? 1 : 0) || b.count - a.count || (b.pid ? 1 : 0) - (a.pid ? 1 : 0) || a.key.localeCompare(b.key))[0];
    const cats = {}; ls.forEach((l) => Object.entries(l.cats).forEach(([c, n]) => (cats[c] = (cats[c] || 0) + n)));
    const g = { id: main.key, root: r, main, leaves: ls, region: main.region, shop: main.shop, branch: main.branch, label: placeLabel(main.shop, main.branch), bare: ls.every((l) => l.bare),
      count: ls.reduce((s, l) => s + l.count, 0), amount: ls.reduce((s, l) => s + l.amount, 0), last: ls.reduce((s, l) => (l.last > s ? l.last : s), ""),
      pids: [...new Set(ls.map((l) => l.pid).filter(Boolean))], pos: main.pos || (ls.find((l) => l.pos) || {}).pos || null, addr: main.addr || (ls.find((l) => l.addr) || {}).addr || "",
      src: [...new Set(ls.flatMap((l) => [...l.src]))], also: [...new Set(ls.map((l) => placeLabel(l.shop, l.branch)))].filter((n) => captureText(n) !== captureText(placeLabel(main.shop, main.branch))),
      category: (Object.entries(cats).sort((a, b) => b[1] - a[1])[0] || [""])[0] };
    ls.forEach((l) => groupOfLeaf.set(l.key, g));
    return g;
  });
  // Two spellings of a chain you joined: every branch saved under the other spelling belongs to the kept chain.
  const chainAs = new Map(), textOf = (l) => l.region + "|" + captureText(l.shop), chainNames = new Map();
  groups.forEach((g) => { if (g.bare && g.leaves.length > 1) g.leaves.forEach((l) => { if (l !== g.main) chainAs.set(textOf(l), g.main); }); });
  leaves.forEach((l) => { if (!chainNames.has(textOf(l))) chainNames.set(textOf(l), l.shop); });
  groups.forEach((g) => { const as = chainAs.get(textOf(g.main)) || g.main; g.chainKey = textOf(as); g.chain = chainNames.get(g.chainKey) || as.shop; });
  const split = new Set(groups.filter((g) => !g.bare).map((g) => g.chainKey)); groups.forEach((g) => { g.split = split.has(g.chainKey); });
  const ofKey = (k) => groupOfLeaf.get(k) || null;
  return { leaves, groups, known, matches: m, parted, ofKey, of: (r) => ofKey(placeRowKey(r)) };
}
// How two shops compare. null = nothing worth showing. info = clearly two shops, shown only for your information.
function comparePlaces(a, b) {
  if (a.region !== b.region) return null;
  if (a.bare !== b.bare) return null;
  const some = (f) => a.leaves.some((x) => b.leaves.some((y) => f(x, y)));
  let d = Infinity; a.leaves.forEach((x) => b.leaves.forEach((y) => { if (x.pos && y.pos) d = Math.min(d, distanceMeters(x.pos, y.pos)); }));
  const samePid = a.pids.some((p) => b.pids.includes(p)), otherPid = !samePid && a.pids.length > 0 && b.pids.length > 0;
  const sameAddr = some((x, y) => x.addrKey && x.addrKey === y.addrKey), chain = a.main.name.key === b.main.name.key;
  const alike = a.bare ? (chain ? "same" : "") : some((x, y) => placeAlike(x.name, y.name) === "same") ? "same" : placeAlike(a.main.name, b.main.name);
  const located = d !== Infinity, near = d <= PLACE_NEAR_M, far = d > PLACE_FAR_M && located;
  const ev = [];
  if (!a.bare) {
    ev.push(samePid ? ["ok", "Same Google place"] : otherPid ? ["no", "Different Google places"] : ["mid", a.pids.length || b.pids.length ? "Only one has a Google place" : "No Google place on either"]);
    ev.push(sameAddr ? ["ok", "Same address"] : a.addr && b.addr ? ["no", "Addresses are written differently"] : ["mid", a.addr || b.addr ? "Only one has an address saved" : "No address saved on either"]);
    ev.push(located ? [d <= PLACE_SPOT_M ? "ok" : "no", `${Math.round(d)} m apart`] : ["mid", "No location saved to compare"]);
  }
  ev.push(alike === "same" ? ["ok", a.bare ? "Same shop name, spelled differently" : "Same name once spaces and short names are ignored"] : alike ? ["ok", "Similar name"] : chain ? ["mid", "Same chain, different branch names"] : ["no", "Different names"]);
  const out = (score, verdict, info = false) => ({ id: a.id + "\u0001" + b.id, a, b, ev, d, score, verdict, info });
  if (samePid) return out(5, "Very likely the same shop. Please check.");
  if (otherPid) {
    if (alike === "same" && !far) return out(1, "The same name, but Google has two places. Look carefully.");
    return near || sameAddr ? out(0, "Different shops close together, so they stay apart.", true) : null;
  }
  if (sameAddr) return chain || alike ? out(4, "Very likely the same shop. Please check.") : out(1, "The same address, but different names. It could be two shops in one building.");
  if (far) return null;
  if (alike && d <= PLACE_SPOT_M) return out(3, "Likely the same shop. Please check.");
  if (alike) return out(2, a.bare ? "Probably one shop written two ways. Please check." : "Maybe the same shop. Only the name matches.");
  if (chain && d <= PLACE_CHAIN_NEAR_M) return out(2, "Maybe the same shop: one chain, very close, two branch names.");
  return near ? out(1, "Only close together. That is not proof, so look carefully.") : null;
}
// Pairs for you to check, best first, and the ones that clearly stay apart.
function placePairs(places) {
  const buckets = new Map(), put = (k, g) => { const s = buckets.get(k); if (s) s.add(g); else buckets.set(k, new Set([g])); };
  places.groups.forEach((g) => g.leaves.forEach((l) => { put("n" + l.name.key, g); if (l.pid) put("p" + l.pid, g); if (l.addrKey) put("a" + l.addrKey, g); if (l.pos) put("l" + l.region, g); }));
  const seen = new Set(), review = [], apart = [];
  buckets.forEach((set) => { const gs = [...set]; for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
    const [a, b] = gs[i].count >= gs[j].count ? [gs[i], gs[j]] : [gs[j], gs[i]], id = [a.id, b.id].sort().join("\u0001");
    if (seen.has(id)) continue; seen.add(id);
    if (places.parted(a.root, b.root)) continue;
    const c = comparePlaces(a, b); if (c) (c.info ? apart : review).push(c);
  } });
  const w = (p) => p.a.amount + p.b.amount;
  return { review: review.sort((x, y) => y.score - x.score || w(y) - w(x) || x.id.localeCompare(y.id)), apart };
}
// While you add an entry: shops you already have that this one may be. q = { region, shop, branch, place_id, address, lat, lng }.
// Being close is never enough: the chain, name, address or Google place has to match too.
function suggestPlaces(places, q, here = null) {
  const none = { best: null, more: [], key: "" };
  if (!q || captureText(q.shop).length < 2) return none;
  const region = q.region || "JPY", key = placeLeafKey({ ...q, region }), own = places.ofKey(key), text = captureText(placeLabel(q.shop, q.branch));
  // Already exactly the branch you keep: nothing to suggest.
  const kept = (g) => captureText(g.shop) === captureText(q.shop) && captureText(g.branch) === captureText(q.branch);
  const pos = captureCoordinates(branchPos(q)) ? branchPos(q) : null, at = pos || here;
  const name = placeName(q.shop, q.branch, places.known), addrKey = placeAddress(q.address) || placeAddress(q.branch), bare = !q.branch && !q.place_id && !name.rest;
  const no = (g) => places.matches.diff.some(([x, y]) => (x === key && g.leaves.some((l) => l.key === y)) || (y === key && g.leaves.some((l) => l.key === x)));
  const list = [];
  for (const g of places.groups) {
    if (g.region !== region || no(g)) continue;
    const d = at && g.pos ? Math.round(distanceMeters(at, g.pos)) : null, row = (score) => list.push({ ...g, score, d });
    if (kept(g)) { if (g === own || (q.place_id && g.pids.includes(q.place_id)) || !q.place_id || !g.pids.length) return none; continue; }
    const samePid = !!q.place_id && g.pids.includes(q.place_id), chain = g.main.name.key === name.key;
    if (samePid) row(6);
    else if (own === g) row(g.leaves.length > 1 ? 6 : 0);
    else if (q.place_id && g.pids.length) continue;
    else if (bare) { if (chain && g.bare) row(captureText(g.shop) === captureText(q.shop) ? 0 : 3); }
    else if (g.bare) continue;
    else {
      const alike = g.leaves.some((l) => placeAlike(l.name, name) === "same") ? "same" : placeAlike(g.main.name, name), far = pos && d != null && d > PLACE_FAR_M;
      if (chain && addrKey && g.leaves.some((l) => l.addrKey === addrKey)) row(5);
      else if (alike && !far) row(alike === "same" ? 4 : 3);
      else if (chain && pos && d != null && d <= PLACE_CHAIN_NEAR_M) row(2);
      else if (chain && !far) row(1);
    }
  }
  list.sort((a, b) => b.score - a.score || (a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d) || b.count - a.count);
  const best = list[0] && list[0].score >= 2 ? list[0] : null;
  return { best, more: best ? list.slice(1).filter((g) => g.score >= 1).slice(0, 2) : [], key, text };
}
// Entries renamed for a list by chain or by branch. Copies only: amounts, dates and the entries stay as they are.
function placeRows(rows, places, by) {
  return rows.map((r) => { const g = places.of(r); return g ? { ...r, shop: by === "branch" ? placeListLabel(g) : g.chain } : r; });
}
const placeListLabel = (g) => (g.bare ? (g.split ? `${g.chain} · No branch saved` : g.chain) : g.branch ? placeLabel(g.chain, g.branch) : g.label);
// Chains with their branches, largest first.
function placeChains(places) {
  const m = new Map();
  places.groups.forEach((g) => { if (!g.count && g.bare) return; const c = m.get(g.chainKey) || { key: g.chainKey, name: g.chain, count: 0, amount: 0, places: [] }; c.count += g.count; c.amount += g.amount; c.places.push(g); m.set(g.chainKey, c); });
  return [...m.values()].map((c) => ({ ...c, places: c.places.sort((a, b) => a.bare - b.bare || b.amount - a.amount), branches: c.places.filter((g) => !g.bare).length })).sort((a, b) => b.amount - a.amount || b.count - a.count);
}
// What to leave out for one line of the list: the shop name when all of it is that line, else its exact branches.
function placeLeave(places, by, label) {
  const mine = places.groups.filter((g) => (by === "branch" ? placeListLabel(g) : g.chain) === label), ls = mine.flatMap((g) => g.leaves), set = new Set(ls), shops = new Set(), keys = new Set();
  ls.forEach((l) => { const all = by === "chain" && [...places.leaves.values()].every((x) => x.shop !== l.shop || set.has(x)); if (all) shops.add(l.shop); else keys.add(l.key); });
  return { shops: [...shops], places: [...keys] };
}
function getPatternBy() { try { return localStorage.getItem(PATTERN_BY_KEY) === "branch" ? "branch" : "chain"; } catch (e) { return "chain"; } }
function setPatternBy(v) { try { localStorage.setItem(PATTERN_BY_KEY, v); } catch (e) {} }

// ── GRAPH COVERAGE (v101) · says what the Overview is leaving out, so no expense is hidden silently ──
// The year filter is seeded to the newest year, and the trend chart looks back 12 months by default.
// Both used to hide most of the record with no sign on screen.
const GRAPH_SPAN_KEY = "cost_management_graph_span";
function getStoredGraphSpan() { try { const s = localStorage.getItem(GRAPH_SPAN_KEY); return s === "recent" || s === "long" || s === "all" ? s : "recent"; } catch (e) { return "recent"; } }
function setStoredGraphSpan(s) { try { localStorage.setItem(GRAPH_SPAN_KEY, s); } catch (e) {} }
// What the header filters (year, category, type, tag) keep out of the Overview cards.
function overviewScope(raw, shown, f) {
  const parts = [];
  if (f.yearFilter && f.yearFilter !== "All") parts.push(f.yearFilter);
  if (f.catFilter && f.catFilter !== "All") parts.push(f.catFilter);
  if (f.typeFilter && f.typeFilter !== "All") parts.push(f.typeFilter === "fixed" ? "fixed" : f.typeFilter === "outlier" ? "outliers" : "normal");
  if (f.tagFilter && f.tagFilter !== "All") parts.push(`#${f.tagFilter}`);
  const hidden = raw.length - shown.length;
  if (!parts.length || hidden <= 0) return null;
  const sum = (rows) => rows.reduce((s, r) => s + Number(r.amount || 0), 0);
  return { label: parts.join(" · "), shown: shown.length, total: raw.length, hidden, hiddenSpend: sum(raw) - sum(shown) };
}
// Entries the trend window leaves out (before its first day or after its last).
function outsideWindow(rows, from, to, keyOf = (e) => e.date) {
  let before = 0, beforeSpend = 0, after = 0, afterSpend = 0;
  rows.forEach((e) => {
    const k = keyOf(e); if (!k) return;
    if (from && k < from) { before += 1; beforeSpend += Number(e.amount || 0); }
    else if (to && k > to) { after += 1; afterSpend += Number(e.amount || 0); }
  });
  return { before, beforeSpend, after, afterSpend, count: before + after, spend: beforeSpend + afterSpend };
}
// ── END GRAPH COVERAGE

// Round trips are one stored record. Only reporting expands them into dated legs.
const expenseRecord = (row) => row._record || row;
const hasReturnJourney = (row) => { const r = expenseRecord(row); return r.return_date != null && r.return_amount != null; };
const journeyStops = (shop) => String(shop || "").split("→").map(s => s.trim()).filter(Boolean);
const reverseJourney = (shop) => journeyStops(shop).reverse().join(" → ");
const canAddReturnJourney = (row) => {
  const r = expenseRecord(row), stops = journeyStops(r.shop);
  return r.category === "Transportation" && !hasReturnJourney(r) && stops.length >= 2 && stops[0] !== stops[stops.length - 1];
};
function expenseLegs(row) {
  if (!hasReturnJourney(row)) return [row];
  const r = expenseRecord(row), base = { ...r, _record: r };
  return [
    enrichRow({ ...base, amount: Number(r.amount) - Number(r.return_amount), _leg: "outward" }),
    enrichRow({ ...base, id: `return_${r.id}`, amount: Number(r.return_amount), date: r.return_date, shop: reverseJourney(r.shop), _leg: "return" })
  ];
}
function groupJourneyHistory(rows) {
  const trips = new Map(), result = [];
  rows.forEach(row => {
    if (!row._record) { result.push(row); return; }
    const key = String(row._record.id);
    let group = trips.get(key);
    if (!group) {
      group = { ...row, id: row._record.id, _tripSummary: true, _leg: null, _visibleLegs: [], amount: 0 };
      trips.set(key, group); result.push(group);
    }
    group._visibleLegs.push(row); group.amount += Number(row.amount);
    if (row.date > group.date) group.date = row.date;
  });
  return result;
}
function roundTripLabel(row) {
  const r = expenseRecord(row), stops = journeyStops(r.shop);
  return stops.length === 2 ? stops.join(" ↔ ") : `${r.shop} · Round trip`;
}
function journeyFormError(form) {
  const positiveFare = n => n !== "" && n != null && Number.isInteger(Number(n)) && Number(n) > 0 && Number(n) <= 2147483647;
  const validDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(new Date(d + "T12:00:00Z")) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;
  if (!validDate(form.date)) return "Enter a valid outward date.";
  if (!positiveFare(form.amount)) return "Enter a positive whole-number fare.";
  if (!form.has_return) return "";
  const stops = journeyStops(form.shop);
  if (form.category !== "Transportation" || stops.length < 2 || stops[0] === stops[stops.length - 1]) return "Use a one-way transportation route, such as A → B, for the outward journey.";
  if (!validDate(form.return_date) || form.return_date < form.date) return "Return date must be on or after the outward date.";
  if (!positiveFare(form.return_amount)) return "Enter a positive whole-number return fare.";
  if (Number(form.amount) + Number(form.return_amount) > 2147483647) return "The journey total is too large.";
  return "";
}
function journeyFields(form) {
  const back = form.has_return ? Number(form.return_amount) : null;
  return { amount: Number(form.amount) + (back || 0), return_date: form.has_return ? form.return_date : null, return_amount: back };
}

// Keep the shop key stable for totals; a place belongs to this particular purchase.
function expenseShopLabel(row) {
  if (row._tripSummary) return roundTripLabel(row);
  const shop = (row.shop || "").trim() + (row._leg ? ` · ${row._leg === "return" ? "Return" : "Outward"}` : ""), place = (row.place_name || "").trim();
  return place && place.toLowerCase() !== shop.toLowerCase() ? `${shop} · ${place}` : shop;
}
const CAPTURE_BRANDS = [
  ["daiso", "ダイソー", "ザ・ダイソー", "the daiso"],
  ["yaoko", "ヤオコー"],
  ["familymart", "family mart", "ファミリーマート"],
  ["lawson", "ローソン"], ["seiyu", "西友"], ["maruetsu", "マルエツ"],
  ["7-eleven", "7 eleven", "seven eleven", "セブン-イレブン", "セブンイレブン"],
];
function captureText(value) {
  return String(value || "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}
function shopPrefix(name, prefix) {
  if (!prefix || !name.startsWith(prefix)) return false;
  const next = name.slice(prefix.length, prefix.length + 1);
  return !next || !/[a-z0-9]/.test(next) || /[ぁ-ヿ㐀-鿿]$/.test(prefix);
}
function captureBrand(name) {
  for (const aliases of CAPTURE_BRANDS) {
    const prefix = aliases.find(alias => shopPrefix(name, alias));
    if (prefix) return { key: aliases[0], aliases, prefix };
  }
  return null;
}
function captureCatalogue(expenses, shops = []) {
  const names = new Map(), ids = new Map(), brands = new Set(), locations = new Map();
  for (const row of [...expenses, ...shops]) {
    const name = row.shop || row.name, key = captureText(name);
    if (!key) continue;
    names.set(key, name);
    if (row.place_id) ids.set(row.place_id, name);
    const brand = captureBrand(key);
    if (brand) brands.add(brand.key);
    const label = captureText(row.place_name);
    if (label) {
      if (!locations.has(key)) locations.set(key, new Set());
      locations.get(key).add(label);
    }
  }
  return { names, ids, brands, locations, prefixes: [...names.keys()].sort((a, b) => b.length - a.length) };
}
function captureIdentity(candidate, catalogue) {
  const name = captureText(candidate.name);
  const brand = captureBrand(name);
  const prefix = catalogue.prefixes.find(key => shopPrefix(name, key));
  const alias = brand?.aliases.find(key => catalogue.names.has(key));
  const saved = catalogue.ids.get(candidate.place_id) || catalogue.names.get(prefix) || catalogue.names.get(alias);
  const used = prefix && catalogue.names.get(prefix) === saved ? prefix : alias ? brand.prefix : "";
  const branch = used ? candidate.name.normalize("NFKC").trim().replace(/\s+/g, " ").slice(used.length).replace(/^[\s・·—–-]+/, "").trim() : "";
  return { saved, branch };
}
function capturePlace(candidate, expenses = [], catalogue = captureCatalogue(expenses)) {
  const { saved, branch } = captureIdentity(candidate, catalogue);
  return { shop: saved || candidate.name.trim(), place_name: candidate.place_name || branch || candidate.address || "", place_id: candidate.place_id || null };
}
function captureQueryMatches(name, query) {
  const canonical = value => {
    const text = captureText(value), brand = captureBrand(text);
    return brand ? brand.key + " " + text.slice(brand.prefix.length).trim() : text;
  };
  const text = canonical(name).trim();
  return canonical(query).trim().split(/\s+/).every(word => {
    if (!word) return true;
    if (/^[a-z0-9]+$/i.test(word)) return text.split(/[^a-z0-9]+/i).includes(word);
    return text.includes(word);
  });
}
// Guard the client independently of the deployed Places handler and cached
// payloads. A general establishment or a transport/civic landmark is not a shop.
const CAPTURE_MERCHANT_TYPES = new Set(["store", "discount_store", "home_goods_store", "department_store", "book_store",
  "hardware_store", "electronics_store", "clothing_store", "shoe_store", "furniture_store", "gift_shop",
  "sporting_goods_store", "pet_store", "convenience_store", "grocery_store", "grocery_or_supermarket", "supermarket",
  "food_store", "market", "liquor_store", "drugstore", "pharmacy", "restaurant", "cafe", "coffee_shop", "bakery",
  "meal_takeaway", "meal_delivery", "bar", "dessert_shop"]);
const CAPTURE_NON_SHOPS = new Set(["taxi_stand", "library", "school", "primary_school", "secondary_school",
  "university", "real_estate_agency", "lawyer", "corporate_office", "shopping_mall", "train_station", "subway_station",
  "bus_station", "transit_station", "local_government_office", "city_hall", "police", "fire_station", "park",
  "parking", "tourist_attraction"]);
const captureMerchantType = t => CAPTURE_MERCHANT_TYPES.has(t) || t.endsWith("_store") || t.endsWith("_restaurant");
function captureEligible(candidate) {
  if (!candidate || typeof candidate.name !== "string" || !captureText(candidate.name)) return false;
  if (candidate.source === "pin") return true; // only created from the filtered local pin list
  const primary = captureText(candidate.primary_type || candidate.primaryType);
  const types = [...(Array.isArray(candidate.types) ? candidate.types : []),
    ...(Array.isArray(candidate.place_types) ? candidate.place_types : [])].map(captureText);
  if (CAPTURE_NON_SHOPS.has(primary) || (!primary && types.some(t => CAPTURE_NON_SHOPS.has(t)))) return false;
  return captureMerchantType(primary) || types.some(captureMerchantType);
}
function captureCoordinates(p) {
  return !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
}
function capturePinCandidates(pins) {
  return pins.filter(p => p.shop && captureCoordinates(p) &&
    /^(supermarket|convenience|konbini|コンビニ|asian shop|restaurant|daily need stuffs|shopping|café|cafe|food|groceries|retail|pharmacy|drugstore|clothing|bakery|bookstore|book shop|liquor store)$/i.test(String(p.category || "").trim()))
    .map(p => ({ name: p.shop, place_name: p.areaName || (p.label !== p.shop ? p.label : "") || "",
      lat: p.lat, lng: p.lng, pin_key: p.lat + "," + p.lng, source: "pin", ...(p.place_id ? { place_id: p.place_id } : {}) }));
}
function capturePriority(candidate, catalogue) {
  if (candidate.source === "pin" || (candidate.place_id && catalogue.ids.has(candidate.place_id))) return 3;
  const identity = captureIdentity(candidate, catalogue);
  const key = captureText(candidate.name), brand = captureBrand(key);
  const labels = catalogue.locations.get(captureText(identity.saved));
  if (labels && [candidate.place_name, candidate.address, identity.branch].some(label => label && labels.has(captureText(label)))) return 2;
  if (brand && key !== brand.prefix && catalogue.names.has(key)) return 2;
  return identity.saved || (brand && catalogue.brands.has(brand.key)) ? 1 : 0;
}
function captureSameMerchant(a, b) {
  const an = captureText(a.name), bn = captureText(b.name);
  if (an === bn) return true;
  const ab = captureBrand(an), bb = captureBrand(bn);
  // Different named branches are never collapsed merely because they share a chain.
  return !!ab && !!bb && ab.key === bb.key && (an === ab.prefix || bn === bb.prefix);
}
function rankCaptureShops(candidates, catalogue, query = "", position = null, radius = Infinity, others = null, same = null) {
  const compare = (a, b) => b.priority - a.priority || a.distance_m - b.distance_m;
  const seen = new Set();
  const ranked = candidates.filter(captureEligible)
    .filter(c => !query || captureQueryMatches([c.name, c.place_name, c.address].filter(Boolean).join(" "), query))
    .map(c => {
      // Cached coordinates may have been queried from a slightly different position.
      const distance = captureCoordinates(position) && captureCoordinates(c) ? Math.round(distanceMeters(position, c)) : c.distance_m;
      const priority = capturePriority(c, catalogue);
      return { ...c, distance_m: distance, priority, known: priority > 0 };
    })
    .filter(c => Number.isFinite(c.distance_m) && c.distance_m >= 0 && c.distance_m <= radius)
    .sort(compare)
    .filter(c => {
      const key = c.place_id || JSON.stringify([captureText(c.name), c.pin_key || captureText(c.address || c.place_name)]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  // A known local pin and its provider result should occupy one slot, not two.
  // Only reconcile a pin with one unambiguous, very close matching merchant;
  // retain the provider identity for the existing branch-confirmation flow.
  const providers = ranked.filter(c => c.source !== "pin");
  const mergedPins = new Set();
  for (const pin of ranked.filter(c => c.source === "pin" && captureCoordinates(c))) {
    const matches = providers.filter(c => captureCoordinates(c) && captureSameMerchant(pin, c) && distanceMeters(pin, c) <= 25);
    if (matches.length !== 1) continue;
    const match = matches[0];
    match.priority = Math.max(pin.priority, match.priority); match.known = true;
    mergedPins.add(pin);
  }
  let rows = ranked.filter(c => !mergedPins.has(c)).sort(compare);
  if (same) rows = same(rows);
  // With "others", your own shops (at most 5) don't use up the places for shops that are new to you.
  return others == null ? rows.slice(0, 5) : [...rows.filter(c => c.known).slice(0, 5), ...rows.filter(c => !c.known).slice(0, others)];
}

function enrichRow(r) {
  // YYYY-MM-DD must be read as a LOCAL date: new Date("2026-01-01") parses as UTC
  // midnight, which reports the previous month/year west of Greenwich.
  const s = String(r.date || "");
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return { ...r, year: Number(s.slice(0, 4)), month: Number(s.slice(5, 7)) };
  const d = new Date(r.date);
  return { ...r, year: d.getFullYear(), month: d.getMonth() + 1 };
}

// ═══════════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════════
function App({ session, onSignOut, reminderScope }) {
  const [themeName, setThemeName] = useState(getStoredTheme);
  const theme = THEMES[themeName] || THEMES.midnight;
  const [currency, setCurrency] = useState(getStoredCurrency);
  CUR = CURRENCIES[currency] || CURRENCIES.JPY;
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const changeCurrency = (c) => { setCurrency(c); setStoredCurrency(c); setShowCurrencyPicker(false); setTxPage(0); };
  const [allRegions, setAllRegions] = useState(false); // History-view toggle: show every region’s entries
  const [data, setData] = useState([]);
  const [shops, setShops] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [tags, setTags] = useState(DEFAULT_TAGS);
  const [recurring, setRecurring] = useState([]);
  const [pending, setPending] = useState([]); // outstanding (unlogged) obligations
  const [loading, setLoading] = useState(true); // true until the server has answered; reminders and stops wait for it
  const [showingLast, setShowingLast] = useState(false); // your last saved entries are on screen meanwhile
  const [yearFilter, setYearFilter] = useState("All");
  // Shop + category filter shared by Calendar and History; remembered until cleared.
  const [catFilter, setCatFilterRaw] = useState(() => { try { return localStorage.getItem("cm_cat_filter") || "All"; } catch (e) { return "All"; } });
  const [shopFilter, setShopFilterRaw] = useState(() => { try { return localStorage.getItem("cm_shop_filter") || null; } catch (e) { return null; } });
  const setCatFilter = (v) => { setCatFilterRaw(v); try { v && v !== "All" ? localStorage.setItem("cm_cat_filter", v) : localStorage.removeItem("cm_cat_filter"); } catch (e) {} };
  const setShopFilter = (v) => { setShopFilterRaw(v); try { v ? localStorage.setItem("cm_shop_filter", v) : localStorage.removeItem("cm_shop_filter"); } catch (e) {} };
  const [typeFilter, setTypeFilter] = useState("All");
  const [tagFilter, setTagFilter] = useState("All");
  const [view, setView] = useState("add");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [presetDate, setPresetDate] = useState(null); // ISO date handed from the Calendar day panel to a fresh AddEntryView
  const [txPage, setTxPage] = useState(0);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [sessionSnoozed, setSessionSnoozed] = useState([]); // recurring ids snoozed this session (clears on reload)
  const [dueList, setDueList] = useState([]);
  const [dueModalOpen, setDueModalOpen] = useState(false);
  const dueShownRef = useRef(false); // open the due modal at most once per session
  // ── Location triggers (geofence + time-of-day window) ──
  const [locTriggers, setLocTriggers] = useState(() => getStoredTriggers());
  const [hubReqRows, setHubReqRows] = useState([]);
  const reloadSukkiri = useCallback(async () => {
    if (!navigator.onLine) return;
    try { setHubReqRows(await costHub.purchaseInbox({ all: true })); } catch (e) { console.warn("[akatsuki] purchase inbox failed", e.message); }
  }, []);
  const sukkiriReqs = useMemo(() => hubReqRows.map(hubToRequest), [hubReqRows]);
  const sukkiriPending = useMemo(() => sukkiriReqs.filter(reqIsOpen), [sukkiriReqs]);
  useEffect(() => startRequestHub(), []); // hub needs the signed-in session; App only mounts with one
  // Online orders (Amazon etc. via Akatsuki `mail`): the list is the hub rows, like purchase requests.
  const [orderRows, setOrderRows] = useState([]);
  const reloadOrders = useCallback(async () => {
    if (!navigator.onLine) return;
    try { setOrderRows(await costHub.orderInbox()); } catch (e) { console.warn("[akatsuki] order inbox failed", e.message); }
  }, []);
  // The consume loop calls onOrder once per hub row; a backfill of N orders would be N full
  // reads. Coalesce: one read after the batch goes quiet, and never two reads at once.
  const orderReloadRef = useRef({ timer: null, running: false, again: false });
  const reloadOrdersSoon = useCallback(() => {
    const st = orderReloadRef.current;
    clearTimeout(st.timer);
    st.timer = setTimeout(async () => {
      if (st.running) { st.again = true; return; }
      st.running = true;
      try { do { st.again = false; await reloadOrders(); } while (st.again); } finally { st.running = false; }
    }, 600);
  }, [reloadOrders]);
  const openOrders = useMemo(() => orderRows.filter(orderIsOpen), [orderRows]);
  useEffect(() => { reloadSukkiri(); reloadOrders(); return costHub.listen({ onPurchaseRequest: () => reloadSukkiri(), onOrder: () => reloadOrdersSoon() }); }, []); // acks new rows, then re-reads the inboxes
  // reminder banner: shows when requests are pending; a dismiss hides it,
  // but it re-surfaces every 30 minutes and on each app load
  const [reqReminderHidden, setReqReminderHidden] = useState(false);
  useEffect(() => {
    const t = setInterval(() => { reloadSukkiri(); setReqReminderHidden(false); }, 30 * 60 * 1000);
    return () => clearInterval(t);
  }, []);
  const reloadTriggers = useCallback(() => setLocTriggers(getStoredTriggers()), []);
  // DB sync on load: first push any local-only triggers up (one-time
  // migration), THEN pull — so an empty table never wipes local triggers.
  useEffect(() => {
    (async () => {
      try {
        if (localStorage.getItem("cm_triggers_migrated") !== "1") {
          const local = getStoredTriggers();
          if (local.length) {
            const { error } = await supabase.from("cost_management_triggers").upsert(local.map(trigRow));
            if (error) { console.warn("trigger migration failed", error.message); return; }
          }
          localStorage.setItem("cm_triggers_migrated", "1");
        }
        const list = await pullTriggersFromDB(supabase);
        if (list) setLocTriggers(list);
      } catch (e) { console.warn("trigger sync failed", e); }
    })();
  }, []);
  const [locDueList, setLocDueList] = useState([]);
  const [locDueOpen, setLocDueOpen] = useState(false);
  const [locDismissed, setLocDismissed] = useState([]); // trigger ids dismissed this session
  const [locStatus, setLocStatus] = useState(""); // transient status for the check-in flow
  const locShownRef = useRef(false); // auto-check fires at most once per session
  const [dueToast, setDueToast] = useState(null);

  // success feedback for the due modal: toast (survives the modal closing) + haptic
  const flashDue = (msg) => { setDueToast(msg); vibrate(10); setTimeout(() => setDueToast(null), 2500); };
  const quietNote = (msg) => { setDueToast(msg); setTimeout(() => setDueToast((m) => (m === msg ? null : m)), 4000); };

  // ── Region scoping: the app shows only the active region’s shops, rules, triggers and pending ──
  const regionShops = useMemo(() => shops.filter((s) => regionOf(s) === currency), [shops, currency]);
  const regionRecurring = useMemo(() => recurring.filter((r) => regionOf(r) === currency), [recurring, currency]);
  const regionPending = useMemo(() => pending.filter((p) => { const r = recurring.find((x) => x.id === p.rule_id); return r ? regionOf(r) === currency : true; }), [pending, recurring, currency]);
  const regionTriggers = useMemo(() => locTriggers.filter((t) => regionOf(t) === currency), [locTriggers, currency]);

  // ── Learned spots awaiting review: one count, owned here, badged on the Smart tab and
  // its Places button. ShopAreasPanel writes back to it so Keep/Drop updates both at once.
  const [pendingSpots, setPendingSpots] = useState(0);
  useEffect(() => {
    let dead = false;
    (async () => {
      const [p, a] = await Promise.all([
        supabase.from(HUB_POINTS).select("id,area_id").eq("confirmed", false),
        supabase.from(HUB_AREAS).select("id,region"),
      ]);
      if (dead || p.error || a.error) return;
      // Region-scoped to match what the Areas panel shows — a spot learned in another profile shouldn't badge this one.
      const here = new Set((a.data || []).filter((x) => !x.region || x.region === currency).map((x) => String(x.id)));
      setPendingSpots((p.data || []).filter((x) => here.has(String(x.area_id))).length);
    })();
    return () => { dead = true; };
  }, [view, currency]);

  const changeTheme = (t) => { setThemeName(t); setStoredTheme(t); setShowThemePicker(false); };

  // Supabase caps every SELECT at 1000 rows. Ordered by date ASC, that cap silently
  // drops the NEWEST entries once the table passes 1000 — inserts succeed and confirm,
  // but the refetch never returns them, so recent days vanish from every view.
  // Page through in 1000-row slices until a short page comes back.
  const fetchAllExpenses = async () => {
    const PAGE = 1000;
    let from = 0, out = [];
    for (;;) {
      const res = await supabase.from("cost_management_expenses").select("*")
        .order("date", { ascending: true }).order("id", { ascending: true })
        .range(from, from + PAGE - 1);
      if (res.error) return res;
      out = out.concat(res.data || []);
      if (!res.data || res.data.length < PAGE) return { data: out, error: null };
      from += PAGE;
    }
  };
  const uid = session.user.id, uidRef = useRef(uid); uidRef.current = uid;
  const fetchSeq = useRef(0), fetchDone = useRef(0); // you can save while the first answer is on its way: an older answer never replaces a newer one
  const applyLists = (l) => {
    if (l.shops) setShops(l.shops);
    if (l.categories && l.categories.length) setCategories(l.categories);
    if (l.tags && l.tags.length) setTags(l.tags);
    if (l.recurring) setRecurring(l.recurring);
    if (l.pending) setPending(l.pending);
  };
  const newestYear = (rows) => { const ys = [...new Set(rows.flatMap(r => [r.date, r.return_date].filter(Boolean)).map(d => Number(String(d).slice(0, 4))))].filter(Number.isFinite); return ys.length ? String(Math.max(...ys)) : null; };
  const lastYearRef = useRef(null); // the year seeded from the saved copy; the server's answer may move it on
  const yearSeededRef = useRef(false); // the year filter is seeded once, not on every refetch
  const serverExpRef = useRef(null);
  const applyExpenses = useCallback(() => {
    if (!serverExpRef.current) return;
    setData(overlayExpenses(serverExpRef.current).map(r => enrichRow({
      id: r.id, amount: r.amount, date: r.date, category: r.category,
      shop: r.shop, place_name: r.place_name || null, place_id: r.place_id || null, notes: r.notes || "", expense_type: r.expense_type || "normal", region: r.region,
      return_date: r.return_date || null, return_amount: r.return_amount ?? null,
      tags: r.tags || "", _pending: !!r._pending, _ts: r._ts, created_at: r.created_at || null
    })));
  }, []);
  const fetchData = useCallback(async () => {
    // no setLoading(true) here: refetches after a save must not unmount the
    // active view (the Add view keeps its review list / flash state)
    const seq = ++fetchSeq.current;
    const [expRes, shopRes, catRes, tagRes, recRes, pendRes] = await Promise.all([
      fetchAllExpenses(),
      supabase.from("cost_management_shops").select("*").order("is_favorite", { ascending: false }).order("name"),
      supabase.from("cost_management_categories").select("*").order("sort_order"),
      supabase.from("cost_management_tags").select("*").order("sort_order"),
      supabase.from("cost_management_recurring").select("*").order("name"),
      supabase.from("cost_management_pending").select("*").eq("status", "pending").order("due_date"),
    ]);
    if (uidRef.current !== uid || seq < fetchDone.current) return;
    fetchDone.current = seq;
    if (!expRes.error && expRes.data) {
      serverExpRef.current = expRes.data;
      applyExpenses();
      // Seed the year filter on FIRST load only. Re-running it on every refetch —
      // including the one fired right after a save — snapped the filter back to the
      // newest year, hiding a just-saved entry dated in any other year.
      if (!yearSeededRef.current) {
        const y = newestYear(expRes.data), was = lastYearRef.current;
        if (y) { setYearFilter(cur => (was == null || cur === was ? y : cur)); yearSeededRef.current = true; }
      }
    }
    if (expRes.error) applyExpenses(); // offline: keep the last server copy, re-lay the queue on it
    const ok = (r) => (!r.error && r.data) || null;
    const lists = { shops: ok(shopRes), categories: ok(catRes), tags: ok(tagRes), recurring: ok(recRes), pending: ok(pendRes) };
    applyLists(lists);
    // Keep a copy for the next opening, only when every part arrived.
    if (ok(expRes) && Object.values(lists).every(Boolean)) saveLastCopy(uid, { expenses: expRes.data, ...lists });
    else if (expRes.error && lastYearRef.current != null) console.warn("Showing the last saved entries:", expRes.error.message);
    setLoading(false); setShowingLast(false);
  }, [uid]);

  // Opening: your last saved entries at once, while the server is asked for the newest. The server's answer always wins.
  useEffect(() => {
    let dead = false;
    fetchData();
    readLastCopy(uid).then((c) => {
      if (dead || !c || serverExpRef.current) return;
      serverExpRef.current = c.expenses; applyExpenses(); applyLists(c);
      const y = newestYear(c.expenses); if (y) { lastYearRef.current = y; setYearFilter(cur => (cur === "All" ? y : cur)); }
      setShowingLast(true);
    });
    return () => { dead = true; };
  }, [fetchData]);
  // Outbox moves → re-lay queued expenses now; once some have synced, refetch for real ids.
  const expOpsRef = useRef(null), refetchTimer = useRef(null);
  useEffect(() => {
    const h = () => {
      const ops = getOutbox().filter(o => o.table === "cost_management_expenses");
      const n = ops.length, signature = JSON.stringify(ops), prev = expOpsRef.current;
      if (prev && prev.signature === signature) return;
      expOpsRef.current = { n, signature };
      applyExpenses();
      if (prev && prev.n > n && navigator.onLine) { clearTimeout(refetchTimer.current); refetchTimer.current = setTimeout(fetchData, 600); }
    };
    h(); window.addEventListener(OUTBOX_EVT, h);
    return () => { window.removeEventListener(OUTBOX_EVT, h); clearTimeout(refetchTimer.current); };
  }, [fetchData, applyExpenses]);

  // ── Outstanding reconciler: missed schedule occurrences become persistent pending rows ──
  const reconRef = useRef(false);
  useEffect(() => {
    if (loading || reconRef.current) return;
    reconRef.current = true;
    (async () => {
      const today = new Date();
      const rows = [];
      recurring.forEach((r) => {
        if (!r.is_active || !r.frequency) return;
        const cap = (r.frequency === "daily" || r.frequency === "weekdays") ? 14 : 95;
        enumerateDue(r, today, cap).forEach((due) => {
          const matched = data.flatMap(expenseLegs).some((e) => e.category === r.category && e.shop === r.shop && periodMatch(r.frequency, e.date, due));
          if (!matched) rows.push({ rule_id: r.id, due_date: due, amount: r.amount ?? null });
        });
      });
      if (rows.length) {
        await supabase.from("cost_management_pending").upsert(rows, { onConflict: "rule_id,due_date", ignoreDuplicates: true });
        const { data: pend } = await supabase.from("cost_management_pending").select("*").eq("status", "pending").order("due_date");
        if (pend) setPending(pend);
      }
    })();
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  // On first load (once both recurring + expenses have settled), compute which
  // active recurring entries are due and open the suggestion modal.
  useEffect(() => {
    if (loading) return;
    const today = new Date();
    const order = (r) => FREQ_ORDER.indexOf(r.frequency);
    const due = recurring
      .filter((r) => regionOf(r) === currency && isRecurringDue(r, today, sessionSnoozed)) // snoozed ids excluded here
      .sort((a, b) => order(a) - order(b) || (a.sort_order ?? 0) - (b.sort_order ?? 0));
    console.log(`[recurring] due: ${due.length}`, due.map((r) => `${r.name} → ${computeDueDate(r, today)}`));
    if (dueShownRef.current) return; // modal opens at most once per session — never reopen
    if (due.length) { dueShownRef.current = true; setDueList(due); setDueModalOpen(true); }
  }, [loading, sessionSnoozed]); // eslint-disable-line react-hooks/exhaustive-deps

  // drop a resolved entry from the due list; the modal auto-closes once it empties
  const resolveDue = (id) => setDueList((prev) => prev.filter((r) => r.id !== id));
  useEffect(() => { if (dueModalOpen && dueList.length === 0) setDueModalOpen(false); }, [dueList, dueModalOpen]);

  // per-row handlers — DB wiring lands in later commits; scaffold no-ops for now
  // (c) Add: insert the expense at its due date, then stamp the recurring row's
  // last_added_date so it won't re-suggest this period; refetch to refresh views.
  const dueAdd = async (rec, due, amountOverride) => {
    if (!due) return { ok: false };
    // Variable-amount rules (rec.amount == null) supply the amount at due time via
    // the modal's inline input; fixed rules use the stored rec.amount.
    const amount = amountOverride != null ? amountOverride : rec.amount;
    const record = { region: regionOf(rec), date: due, category: rec.category, shop: rec.shop, amount: Number(amount), notes: rec.notes || "", expense_type: rec.expense_type || "normal", tags: rec.tags || "" };
    const ins = await writeThrough({ table: "cost_management_expenses", op: "insert", row: record });
    if (!ins.ok) return { ok: false };
    const upd = await writeThrough({ table: "cost_management_recurring", op: "update", row: { last_added_date: due }, match: { id: rec.id } });
    if (!upd.ok) return { ok: false };
    setRecurring((rs) => rs.map((r) => (r.id === rec.id ? { ...r, last_added_date: due } : r)));
    await fetchData();
    flashDue(ins.queued || upd.queued ? `Saved ${rec.name} · will sync` : `Added ${rec.name}`);
    return { ok: true };
  };
  // (d) Skip: stamp last_added_date with the COMPUTED due date (not today) so it
  // won't re-suggest this period; no expense insert; refetch to refresh views.
  const dueSkip = async (rec, due) => {
    if (!due) return { ok: false };
    const { error: updErr } = await supabase.from("cost_management_recurring").update({ last_added_date: due }).eq("id", rec.id);
    if (updErr) return { ok: false };
    await fetchData();
    flashDue(`Skipped ${rec.name}`);
    return { ok: true };
  };
  // (e) Snooze: hide for this session only (no DB write). The row leaves the
  // visible list via onResolve; the id in sessionSnoozed keeps the due-set
  // effect from re-suggesting it until reload.
  const dueSnooze = (rec) => setSessionSnoozed((prev) => prev.includes(rec.id) ? prev : [...prev, rec.id]);
  // Close: dismiss + snooze whatever's still visible so it won't reopen this session.
  const dueClose = () => {
    setSessionSnoozed((prev) => [...new Set([...prev, ...dueList.map((r) => r.id)])]);
    setDueModalOpen(false);
  };

  // ── Location triggers: detect which fire for the current / simulated spot ──
  const resolveLoc = (id) => setLocDueList((prev) => prev.filter((t) => t.id !== id));
  const stampLocFired = (id) => {
    const next = getStoredTriggers().map((x) => x.id === id ? { ...x, last_fired_date: ymdToday() } : x);
    setStoredTriggers(next); setLocTriggers(next);
    const t = next.find((x) => x.id === id); if (t) upsertTriggerDB(supabase, t);
  };
  // simTriggerId: pretend you're standing at that trigger's pin (ignores GPS,
  // day-stamp and time window) so it can be demoed without moving / real GPS.
  const checkLocation = useCallback((opts = {}) => {
    const { simTriggerId = null, silent = false } = opts;
    const now = new Date();
    const fresh = getStoredTriggers(); setLocTriggers(fresh);
    const run = (pos, simMode) => {
      const matched = fresh
        .filter((t) => regionOf(t) === currency)
        .filter((t) => isLocationDue(t, pos, now, locDismissed, { ignoreDistance: simMode, ignoreDay: simMode, ignoreTime: simMode }))
        .map((t) => simMode ? { ...t, _simulated: true } : (t.lat != null ? { ...t, _distance: Math.round(distanceMeters(pos, { lat: t.lat, lng: t.lng })) } : { ...t, _timeOnly: true }));
      if (matched.length) { setLocStatus(""); setLocDueList(matched); setLocDueOpen(true); }
      else { const m = "No payment triggers here right now."; setLocStatus(m); if (!silent) flashDue(m); }
    };
    if (simTriggerId) { const t = fresh.find((x) => x.id === simTriggerId); run(t ? { lat: t.lat, lng: t.lng } : null, true); return; }
    if (!("geolocation" in navigator)) { const m = "Location isn't available here — use a trigger's Test button."; setLocStatus(m); if (!silent) flashDue(m); return; }
    setLocStatus("Locating…");
    navigator.geolocation.getCurrentPosition(
      (p) => run({ lat: p.coords.latitude, lng: p.coords.longitude }, false),
      (err) => { const m = err.code === 1 ? "Location permission denied — use a trigger's Test button." : "Couldn't get your location."; setLocStatus(m); if (!silent) flashDue(m); },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, [locDismissed, currency]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (locDueOpen && locDueList.length === 0) setLocDueOpen(false); }, [locDueList, locDueOpen]);
  // Continuous location watch + dwell evaluator. A location rule fires only
  // after the configured dwell time INSIDE its radius (not just passing by);
  // a time rule fires when the clock enters its window. GPS is usually blocked
  // in embedded previews — use a trigger Test button to simulate there.
  const posRef = useRef(null);
  const dwellRef = useRef({});
  useEffect(() => {
    if (loading) return;
    let watchId = null;
    if ("geolocation" in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (p) => { posRef.current = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, t: Date.now() }; window.cm.pos = posRef.current; },
        () => {}, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
      );
    }
    const tick = () => {
      const now = new Date();
      const pos = posRef.current;
      const fire = [];
      getStoredTriggers().forEach((tg) => {
        if (regionOf(tg) !== currency || !tg.is_active || locDismissed.includes(tg.id) || tg.last_fired_date === ymdToday()) return;
        const hasTime = !!(tg.startTime && tg.endTime);
        const hasLoc = tg.lat != null && tg.lng != null;
        if (!hasTime && !hasLoc) return;
        const timeOk = !hasTime || inTimeWindow(now, tg.startTime, tg.endTime);
        const dayOk = dayMatches(tg.freq, tg.monthDay, now);
        let locOk = true, dist = null;
        if (hasLoc) {
          if (!pos) { dwellRef.current[tg.id] = null; locOk = false; }
          else {
            dist = distanceMeters(pos, { lat: tg.lat, lng: tg.lng });
            if (dist <= (tg.radius || 150)) {
              if (dwellRef.current[tg.id] == null) dwellRef.current[tg.id] = Date.now();
              locOk = (Date.now() - dwellRef.current[tg.id]) >= (Number(tg.dwellMinutes) || 0) * 60000;
            } else { dwellRef.current[tg.id] = null; locOk = false; }
          }
        }
        if (timeOk && locOk && dayOk) fire.push(hasLoc ? { ...tg, _distance: Math.round(dist) } : { ...tg, _timeOnly: true });
      });
      // Typing in a text field? Hold the sheet for the next tick — opening it now
      // would pull the focus (and the keyboard) out from under the user.
      if (fire.length && !isTyping()) {
        setLocDueList((prev) => { const ids = new Set(prev.map((x) => x.id)); return [...prev, ...fire.filter((f) => !ids.has(f.id))]; });
        setLocDueOpen(true);
      }
    };
    tick();
    const iv = setInterval(tick, 15000);
    return () => { if (watchId != null) navigator.geolocation.clearWatch(watchId); clearInterval(iv); };
  }, [loading, locDismissed, currency]); // eslint-disable-line react-hooks/exhaustive-deps

  const locAdd = async (t, amountOverride) => {
    const amount = amountOverride != null ? amountOverride : t.amount;
    if (amount == null || !(Number(amount) > 0)) return { ok: false };
    const record = { region: regionOf(t), date: ymdToday(), category: t.category, shop: t.shop, amount: Number(amount), notes: t.notes || "", expense_type: t.expense_type || "normal", tags: t.tags || "" };
    const res = await writeThrough({ table: "cost_management_expenses", op: "insert", row: record });
    if (!res.ok) return { ok: false };
    stampLocFired(t.id); await fetchData(); flashDue(res.queued ? `Saved ${t.name} · will sync` : `Added ${t.name}`); return { ok: true };
  };
  const locSkip = (t) => { stampLocFired(t.id); flashDue(`Skipped ${t.name}`); return { ok: true }; };
  const locSnooze = (t) => setLocDismissed((prev) => prev.includes(t.id) ? prev : [...prev, t.id]);
  const locClose = () => { setLocDismissed((prev) => [...new Set([...prev, ...locDueList.map((t) => t.id)])]); setLocDueOpen(false); };

  // ── R018 step 2 · G4: the hub's visit detector runs NEXT TO Cost's own, for a comparison period.
  // Shipped file, never edited. It keeps its own watchPosition (a second watch, by design), writes
  // only hub tables, has no blocks, and feeds nothing into Cost's expense prompts. App only mounts
  // when signed in, so the unmount cleanup is the sign-out stop (the gate also stops it on SIGNED_OUT).
  useEffect(() => {
    if (loading || !window.AkatsukiLocation || window.cm.hubLoc) return;
    // R018 step 2b · quiet self-check: last/first visit events and last error go to localStorage,
    // read back by the #hubreport sheet. No visible UI.
    const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify({ ...v, at: new Date().toISOString(), build: "v59" })); } catch (e) {} };
    const evt = (kind) => (v) => {
      console.log("[hub visit] " + kind, v);
      put("cm_hubloc_last", { kind, ...v });
      if (!localStorage.getItem("cm_hubloc_first")) put("cm_hubloc_first", { kind, ...v });
    };
    try {
      window.cm.hubLoc = AkatsukiLocation.start(supabase, "cost", {
        onVisitOpen:  evt("open"),
        onVisitClose: evt("close"),
        onError:      (fn, e) => { console.warn("[hub visit]", fn, e.code || e.message); put("cm_hubloc_err", { fn, code: (e && e.code) || null, message: (e && e.message) || String(e) }); },
      });
      put("cm_hubloc_started", { device: window.cm.hubLoc.device, lib: window.cm.hubLoc.build });
    } catch (e) { console.warn("[hub visit] start failed", e); put("cm_hubloc_err", { fn: "start", code: null, message: String(e && e.message || e) }); }
    // Foreground minutes with the detector running — the "how long was Cost open" answer.
    const fg = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      try { const o = JSON.parse(localStorage.getItem("cm_hubloc_fg") || "null") || { since: new Date().toISOString(), min: 0, days: {} }; const d = ymdToday(); o.min += 1; o.days[d] = (o.days[d] || 0) + 1; localStorage.setItem("cm_hubloc_fg", JSON.stringify(o)); } catch (e) {}
    }, 60000);
    return () => { clearInterval(fg); if (window.cm.hubLoc) { window.cm.hubLoc.stop(); window.cm.hubLoc = null; } };
  }, [loading]);

  // ── #hubreport: a hidden sheet (open the app with #hubreport at the end of the address) that
  // assembles the R018 step 2b reply from the self-check keys and the hub view, with a Copy button.
  const [hubReport, setHubReport] = useState(null);
  useEffect(() => {
    if (loading) return;
    const run = async () => {
      if (window.location.hash !== "#hubreport") { setHubReport(null); return; }
      const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
      const cnt = await supabase.from("akatsuki_visits_recent").select("*", { count: "exact", head: true });
      const rows = await supabase.from("akatsuki_visits_recent").select("*").order("since", { ascending: false }).limit(5);
      const fg = rd("cm_hubloc_fg");
      const st = window.cm.hubLoc ? window.cm.hubLoc.state() : null;
      const lines = [
        "Cost → Akatsuki · R018 step 2b · " + new Date().toISOString(),
        "Build: v59 (" + (window.cm.hubLoc ? window.cm.hubLoc.build : "detector not running") + ")",
        "Commit: <fill in after push>",
        "Started: " + JSON.stringify(rd("cm_hubloc_started")),
        "cm_hubloc_first: " + (JSON.stringify(rd("cm_hubloc_first")) || "none"),
        "cm_hubloc_last: " + (JSON.stringify(rd("cm_hubloc_last")) || "none"),
        "cm_hubloc_err: " + (JSON.stringify(rd("cm_hubloc_err")) || "none"),
        "akatsuki_visits_recent rows: " + (cnt.error ? "error " + (cnt.error.code || "") + " " + cnt.error.message : cnt.count),
        "Latest rows: " + (rows.error ? "—" : JSON.stringify(rows.data || [])),
        "Detector state now: " + JSON.stringify(st),
        "Foreground minutes with detector on: " + (fg ? fg.min + " since " + fg.since.slice(0, 10) + " · per day " + JSON.stringify(fg.days) : "none recorded"),
      ];
      setHubReport(lines.join("\n"));
    };
    run();
    window.addEventListener("hashchange", run);
    return () => window.removeEventListener("hashchange", run);
  }, [loading]);

  // ── Stop logging: pins → thresholds → dwell detector → the fill-in-later panel ──
  const [stops, setStops] = useState(getStops);
  const [stopsOpen, setStopsOpen] = useState(false);
  const [stopDayOpen, setStopDayOpen] = useState(null); // the day shown in the stops timeline
  const openStopDay = (day) => { setStopsOpen(false); setStopDayOpen(day || ymdToday()); };
  const [stopStatus, setStopStatus] = useState("");
  const [stopPins, setStopPins] = useState([]);
  // Shop name → the areas (this region) it is linked to. A named stop is remembered as a spot
  // only when its shop sits in exactly ONE area: hub spots belong to an area.
  const [shopAreas, setShopAreas] = useState({});
  const [favouriteAreas, setFavouriteAreas] = useState([]);
  const [favouriteAreaStatus, setFavouriteAreaStatus] = useState("loading");
  const [pinsVer, setPinsVer] = useState(0);
  useEffect(() => { window.cm.pins = stopPins; }, [stopPins]);
  useEffect(() => { const h = () => setStops(getStops()); window.addEventListener(STOPS_EVT, h); return () => window.removeEventListener(STOPS_EVT, h); }, []);
  const openStops = useMemo(() => stops.filter((s) => s.status === "open" && (s.region || "JPY") === currency).sort((a, b) => a.startedAt - b.startedAt), [stops, currency]);
  useEffect(() => { if (stopsOpen && openStops.length === 0) setStopsOpen(false); }, [stopsOpen, openStops]);

  // Pins are the free naming layer: every confirmed area spot, plus every located
  // trigger. A spot names its shop by matching label, or by being the area's only shop.
  // Pins only change when a shop's identity, name or category changes — not on every
  // refetch that hands back a fresh `shops` array. Keyed so the three selects stay put.
  const shopKey = useMemo(() => shops.map((s) => s.id + ":" + s.name + ":" + s.category).join("|"), [shops]);
  useEffect(() => {
    let dead = false;
    (async () => {
      setFavouriteAreaStatus("loading"); setFavouriteAreas([]);
      const [p, a, l] = await Promise.all([
        supabase.from(HUB_POINTS).select("id,area_id,lat,lng,radius_m,label,confirmed,shop_name"),
        supabase.from(HUB_AREAS).select("id,name,region,lat,lng,radius_m"),
        supabase.from("cost_management_shop_locations").select("area_id,shop_id"),
      ]);
      if (dead) return;
      setFavouriteAreaStatus(p.error || a.error || l.error ? "error" : "ready");
      setFavouriteAreas((a.data || []).filter(x => !x.region || x.region === currency).map(x => ({...x, id: String(x.id)})));
      const areaById = {}; (a.data || []).forEach((x) => { areaById[String(x.id)] = x; });
      const shopById = {}, shopByName = {};
      shops.forEach((s) => { shopById[String(s.id)] = s; shopByName[s.name] = s; });
      const inArea = {}; (l.data || []).forEach((x) => { const k = String(x.area_id); (inArea[k] = inArea[k] || []).push(String(x.shop_id)); });
      const sa = {};
      Object.entries(inArea).forEach(([aid, ids]) => {
        const ar = areaById[aid]; if (!ar || (ar.region && ar.region !== currency)) return;
        ids.forEach((id) => { const sh = shopById[id]; if (sh) (sa[sh.name] = sa[sh.name] || []).push({ id: aid, name: ar.name }); });
      });
      setShopAreas(sa);
      const out = [];
      (p.data || []).forEach((pt) => {
        if (pt.lat == null || pt.lng == null || pt.confirmed === false) return;
        const ar = areaById[String(pt.area_id)];
        if (ar && ar.region && ar.region !== currency) return;
        const linked = (inArea[String(pt.area_id)] || []).map((id) => shopById[id]).filter(Boolean);
        // The hub's shop_name (from the anchor's entity_ref) names the shop — not the label.
        const sh = (pt.shop_name && shopByName[pt.shop_name]) || (linked.length === 1 ? linked[0] : null);
        out.push({ areaId: String(pt.area_id), lat: Number(pt.lat), lng: Number(pt.lng), radius: Number(pt.radius_m) || 200, shop: sh ? sh.name : null, category: sh ? sh.category : null, label: pt.label || null, areaName: ar ? ar.name : null });
      });
      locTriggers.forEach((t) => {
        if (t.lat == null || t.lng == null || regionOf(t) !== currency) return;
        out.push({ lat: Number(t.lat), lng: Number(t.lng), radius: Number(t.radius) || 150, shop: t.shop || null, category: t.category || null, label: t.name || null, areaName: null });
      });
      setStopPins(out);
    })().catch(() => { if (!dead) setFavouriteAreaStatus("error"); });
    return () => { dead = true; };
  }, [currency, shopKey, locTriggers, pinsVer]);

  // Saved outlets name a stop like a pin does (their shop's category sets the stay time);
  // the panel then shows which branch, and asks when several are in reach.
  const branches = useBranches();
  const branchPins = useMemo(() => {
    const byName = {}; shops.forEach((x) => { byName[x.name] = x; });
    return branches.filter((b) => (b.region || "JPY") === currency && captureCoordinates(branchPos(b))).map((b) => {
      const sh = byName[b.shop];
      return { lat: Number(b.lat), lng: Number(b.lng), radius: BRANCH_MATCH_M, shop: b.shop, category: sh ? sh.category : null, label: b.branch || null, areaName: null, branch: b.branch || "", place_id: b.place_id || null };
    });
  }, [branches, currency, shopKey]);
  const detectPins = useMemo(() => [...stopPins, ...branchPins], [stopPins, branchPins]);
  const detectPinsRef = useRef(detectPins); detectPinsRef.current = detectPins;
  // A tapped "Shopped here?" notification: find that stay and open the shop picker for it.
  useEffect(() => {
    if (loading) return;
    const link = readShopPromptLink(window.location.search);
    if (!link) return;
    stripShopPromptLink();
    let dead = false;
    (async () => {
      const r = await resolveShopPrompt(link, { signedIn: true, now: Date.now(), region: currency, stops: getStops(),
        blocked: (pos) => !!blockedAt(pos), name: (pos) => matchPin(pos, detectPinsRef.current.filter((x) => x.shop && x.category)), lookup: hubStayLookup });
      if (dead || !r) return;
      // Same as a stop Cost found itself: an unnamed one gets the optional automatic shop lookup.
      if (r.status === "new") { pushStop(r.stop); if (!r.stop.shop) autoStopShops(r.stop); setStopsOpen(true); }
      else if (r.status === "open-existing") setStopsOpen(true);
      else if (r.note) quietNote(r.note);
    })();
    return () => { dead = true; };
  }, [loading]);
  useEffect(() => { if (!loading) syncBranches(); }, [loading]);
  useEffect(() => { if (!loading) return startHubSync(session.user.id); }, [loading, session.user.id]);
  useEffect(() => (loading ? undefined : startViewSync()), [loading]);
  const [backfillOpen, setBackfillOpen] = useState(false);

  // Dwell evaluator, independent of triggers: it reads the position the trigger
  // watch already keeps in posRef (no second GPS subscription, no extra battery).
  // An anchor is held while you stay inside cfg.radius of it; crossing the
  // category's stay threshold records ONE stop, which then tracks its own end time.
  const stopRef = useRef({ anchor: null, since: 0, id: null, miss: 0, lastEnd: 0 });
  // Optional shop lookup for a new unnamed stop (switch in Smart → Places → Stop logging, off by default).
  const autoShopEnv = useRef({ allExpenses: [], shops: [], validCats: [] });
  const autoStopShops = (stop) => {
    const e = autoShopEnv.current, catalogue = captureCatalogue(e.allExpenses, e.shops);
    autoFindStopShops(stop, { cfg: getStopCfg(), branches: getBranches(), now: Date.now(), online: navigator.onLine !== false,
      visible: document.visibilityState === "visible",
      lookup: (pos) => hubPlacesNearby({ ...pos, mode: "cost_shops", query: "", wider: false }),
      suggest: (res, pos) => stopShopSuggestions(res, pos, catalogue, e.allExpenses, e.validCats) }).catch(() => {});
  };
  useEffect(() => {
    if (loading) return;
    const tick = () => {
      const cfg = getStopCfg();
      if (!cfg.enabled) return;
      const pos = posRef.current;
      // Stale or sloppy fixes are skipped, not trusted: a phone in a pocket that stops
      // reporting must not keep accruing dwell, and a 200 m indoor fix says nothing.
      if (!pos || (pos.t && Date.now() - pos.t > 120000) || (pos.acc != null && pos.acc > 150)) return;
      const st = stopRef.current;
      const R = Number(cfg.radius) || 70;
      if (!st.anchor) { stopRef.current = { anchor: { lat: pos.lat, lng: pos.lng }, since: Date.now(), id: null, miss: 0, lastEnd: 0 }; return; }
      if (distanceMeters(pos, st.anchor) > R) {
        // Indoor GPS jumps: one stray fix outside the radius is ignored; two in a row
        // (40 s) means you really left, which ends any open stop and re-anchors.
        if (st.miss < 1) { st.miss += 1; return; }
        if (st.id) updateStop(st.id, { endedAt: Date.now() });
        stopRef.current = { anchor: { lat: pos.lat, lng: pos.lng }, since: Date.now(), id: null, miss: 0, lastEnd: 0 };
        return;
      }
      st.miss = 0;
      // A place you marked "never here" — home, the office — raises nothing, ever.
      if (blockedAt(st.anchor, cfg)) return;
      // Ease the anchor toward the latest fix so it settles on where you actually stand.
      st.anchor = { lat: st.anchor.lat * 0.8 + pos.lat * 0.2, lng: st.anchor.lng * 0.8 + pos.lng * 0.2 };
      // While the stop is open, stamp a last-seen time every 2 min so a stop you close
      // the app inside shows its real length instead of growing forever.
      if (st.id && Date.now() - st.lastEnd > 120000) { st.lastEnd = Date.now(); updateStop(st.id, { endedAt: st.lastEnd }); }
      // A pin only RESOLVES a stop when it names a real shop with a category.
      // Area-level spots (the area's own 500 m point, or an area holding 0 or 2+ shops)
      // resolve nothing: they can label a stop "near X" but the stop is treated as
      // unrecognised, so the category switches can never be bypassed by them.
      const pin = matchPin(st.anchor, detectPins.filter((p) => p.shop && p.category));
      const hint = pin ? null : matchPin(st.anchor, detectPins.filter((p) => !p.shop || !p.category));
      if (pin) { if (!stopCatOn(pin.category, cfg)) return; }
      else if (!cfg.unknown) return;
      const need = stopMinutesFor(pin && pin.category, cfg);
      if (!st.id && (Date.now() - st.since) / 60000 >= need) {
        const id = "s" + st.since;
        // A reload resets the anchor, so the same visit could qualify twice.
        // Re-adopt any open stop already sitting within the radius from the last 2h.
        const already = getStops().find((x) => x.status === "open" && Date.now() - x.startedAt < 7200000 && distanceMeters(x, st.anchor) <= R);
        if (already) { stopRef.current = { ...st, id: already.id }; return; }
        const fresh = { id, region: currency, lat: st.anchor.lat, lng: st.anchor.lng, startedAt: st.since, endedAt: null, status: "open",
          shop: pin ? pin.shop : null, category: pin ? pin.category : null,
          place: pin ? pin.shop : null, near: hint ? (hint.areaName || hint.label) : null, pinned: !!pin };
        pushStop(fresh);
        if (!pin) autoStopShops(fresh);
        vibrate(12);
        stopRef.current = { ...st, id, lastEnd: Date.now() };
      }
    };
    tick();
    const iv = setInterval(tick, 20000);
    return () => clearInterval(iv);
  }, [loading, currency, detectPins]);

  // Test stop: dwell can't be waited out in an embedded preview, and GPS is often
  // blocked there — this records the current position as an already-qualified stop.
  const simulateStop = useCallback(() => {
    if (!("geolocation" in navigator)) { setStopStatus("No GPS here — can't place a test stop."); return; }
    setStopStatus("Locating…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos = { lat: p.coords.latitude, lng: p.coords.longitude };
        const pin = matchPin(pos, detectPins.filter((x) => x.shop && x.category));
        const hint = pin ? null : matchPin(pos, detectPins.filter((x) => !x.shop || !x.category));
        const need = stopMinutesFor(pin && pin.category, getStopCfg());
        pushStop({ id: "s" + Date.now(), region: currency, lat: pos.lat, lng: pos.lng, startedAt: Date.now() - Math.max(1, need) * 60000, endedAt: Date.now(), status: "open",
          shop: pin ? pin.shop : null, category: pin ? pin.category : null,
          place: pin ? pin.shop : null, near: hint ? (hint.areaName || hint.label) : null, pinned: !!pin });
        setStopStatus(pin ? `Stop added · ${pin.shop}${!stopCatOn(pin.category, getStopCfg()) ? ` (${pin.category} is off for automatic stops)` : ""}` : `Stop added · unknown place${hint ? " near " + (hint.areaName || hint.label) : ""}`);
        setStopsOpen(true);
      },
      () => setStopStatus("Couldn't read your location."),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  }, [detectPins, currency]);

  const logStop = async (s, { shop, category, amount, place_name, place_id }) => {
    if (!shop || !(Number(amount) > 0)) return { ok: false };
    // The branch rides on the same columns Find near me fills (019): place_name + place_id.
    const record = { region: s.region || currency, date: ymdLocal(new Date(s.startedAt)), category: category || "Other", shop,
      place_name: String(place_name || "").trim() || null, place_id: place_id || null, amount: Number(amount), notes: "", expense_type: "normal", tags: "" };
    const res = await writeThrough({ table: "cost_management_expenses", op: "insert", row: record });
    if (!res.ok) return { ok: false, msg: res.error };
    updateStop(s.id, { status: "logged", loggedAt: Date.now(), shop });
    if (!res.queued) await fetchData();
    flashDue(res.queued ? `Saved ${shop} · will sync` : `Added ${shop}`);
    return { ok: true };
  };
  const dismissStop = (s) => { updateStop(s.id, { status: "dismissed" }); vibrate(8); };
  const blockStop = (s) => { addStopBlock(s, s.place || s.near || null); updateStop(s.id, { status: "dismissed", blocked: true }); vibrate(8); };
  // "Remember this spot": a named stop becomes a confirmed shop spot in the shop's one area
  // ('manual', so the hub marks it confirmed), and the next visit there comes up named.
  // 100 m, not the area default 200: a shop spot should not swallow its neighbours.
  const rememberStop = async (s, shop, area) => {
    // The hub merges a new spot into any spot within 30 m in the same area, and a merge would
    // give that spot (an area's own centre, say) this shop. So skip when one is that close.
    const close = stopPins.find((p) => distanceMeters(s, p) <= 35);
    if (close) { if (close.shop !== shop) flashDue(`Logged · spot not saved: ${close.shop || close.label || close.areaName || "another spot"} is already here`); return; }
    try {
      await hubAnchorAdd(area.id, Number(s.lat), Number(s.lng), shop, shopRef(shop), "manual", 100);
      setPinsVer((v) => v + 1);
      flashDue(`Spot saved · ${shop} in ${area.name}`);
    } catch (e) { flashDue(`Logged, but the spot wasn't saved: ${hubAreaMsg(e)}`); }
  };
  // Same warning rule as the Add flow: date + shop + amount all matching is a
  // flag, never a block — the panel offers "Log anyway".
  const stopDup = (s, shop, amount) => RAW.find((e) => e.date === ymdLocal(new Date(s.startedAt)) && e.shop === shop && Number(e.amount) === Number(amount));

  // Sync loop: on load, on reconnect, and every minute while open. Queue first,
  // pull second — syncNow() enforces that order.
  const outbox = useOutbox();
  const [syncedAt, setSyncedAt] = useState(0);
  useEffect(() => {
    if (loading) return;
    let dead = false;
    const run = async () => { await syncNow(); if (!dead) setSyncedAt(Date.now()); };
    run();
    const onOnline = () => run();
    window.addEventListener("online", onOnline);
    const iv = setInterval(run, 60000);
    return () => { dead = true; window.removeEventListener("online", onOnline); clearInterval(iv); };
  }, [loading]);

  const RAW = useMemo(() => data.filter((r) => regionOf(r) === currency).flatMap(expenseLegs), [data, currency]);
  autoShopEnv.current = { allExpenses: RAW, shops, validCats: categories.map((c) => c.name) };
  const catList = useMemo(() => [...new Set(RAW.map(r => r.category))].sort(), [RAW]);
  const years = useMemo(() => [...new Set(RAW.map(r => String(r.year)))].sort(), [RAW]);

  const filtered = useMemo(() => RAW.filter(r => {
    if (yearFilter !== "All" && String(r.year) !== yearFilter) return false;
    if (catFilter !== "All" && r.category !== catFilter) return false;
    if (typeFilter !== "All" && r.expense_type !== typeFilter) return false;
    if (tagFilter !== "All" && !(r.tags || "").split(",").includes(tagFilter)) return false;
    return true;
  }), [RAW, yearFilter, catFilter, typeFilter, tagFilter]);

  const totalSpend = useMemo(() => filtered.reduce((s,r) => s+r.amount, 0), [filtered]);
  const monthlyData = useMemo(() => {
    const map = {};
    filtered.forEach(r => {
      const key = `${r.year}-${String(r.month).padStart(2,"0")}`;
      const label = `${MONTHS_SHORT[r.month]} ${String(r.year).slice(2)}`;
      if (!map[key]) map[key] = { key, label, total: 0 };
      map[key].total += r.amount;
    });
    return Object.values(map).sort((a,b) => a.key.localeCompare(b.key));
  }, [filtered]);
  const monthlyAvg = monthlyData.length ? Math.round(totalSpend / monthlyData.length) : 0;
  const dailyAvg = filtered.length ? Math.round(totalSpend / new Set(filtered.map(r => r.date)).size) : 0;
  const catData = useMemo(() => {
    const map = {};
    filtered.forEach(r => { map[r.category] = (map[r.category]||0) + r.amount; });
    return Object.entries(map).map(([name,value]) => ({name,value})).sort((a,b) => b.value-a.value);
  }, [filtered]);
  const topShops = useMemo(() => {
    const map = {};
    filtered.forEach(r => { map[r.shop] = (map[r.shop]||0) + r.amount; });
    return Object.entries(map).map(([name,value]) => ({name,value})).sort((a,b) => b.value-a.value);
  }, [filtered]);
  const overviewHidden = useMemo(() => overviewScope(RAW, filtered, { yearFilter, catFilter, typeFilter, tagFilter }), [RAW, filtered, yearFilter, catFilter, typeFilter, tagFilter]);
  const showAllOverview = () => { setYearFilter("All"); setCatFilter("All"); setTypeFilter("All"); setTagFilter("All"); };

  const txSource = useMemo(() => allRegions ? data.flatMap(expenseLegs).filter(r => {
    if (yearFilter !== "All" && String(r.year) !== yearFilter) return false;
    if (catFilter !== "All" && r.category !== catFilter) return false;
    if (typeFilter !== "All" && r.expense_type !== typeFilter) return false;
    if (tagFilter !== "All" && !(r.tags || "").split(",").includes(tagFilter)) return false;
    return true;
  }) : filtered, [data, filtered, allRegions, yearFilter, catFilter, typeFilter, tagFilter]);
  const txShopSource = useMemo(() => shopFilter ? txSource.filter(r => r.shop === shopFilter) : txSource, [txSource, shopFilter]);
  const sortedTx = useMemo(() => groupJourneyHistory(txShopSource).sort((a,b) => b.date.localeCompare(a.date) || idOrd(b) - idOrd(a)), [txShopSource]);
  const txPerPage = 15;
  const txPages = Math.ceil(sortedTx.length / txPerPage);
  const pageTx = sortedTx.slice(txPage * txPerPage, (txPage+1) * txPerPage);
  const recentEntries = useMemo(() => [...RAW].sort((a,b) => idOrd(b) - idOrd(a)).slice(0, 5), [RAW]);

  const getCatIcon = (n) => categories.find(c => c.name === n)?.icon || "📦";
  const getCatColor = (n) => categories.find(c => c.name === n)?.color || "#8b5cf6";
  const getTagIcon = (n) => tags.find(t => t.name === n)?.icon || "🏷️";
  const getTagColor = (n) => tags.find(t => t.name === n)?.color || "#6b7280";

  const pillStyle = (active) => ({
    padding:"6px 14px",fontSize:12,borderRadius:16,border:"none",cursor:"pointer",fontWeight:500,
    background: active ? theme.primaryGlow : theme.cardBg,
    color: active ? "#fff" : theme.textMuted,
    border: active ? `1px solid ${theme.primary}` : `1px solid ${theme.cardBorder}`,
  });
  const inputStyle = {
    width:"100%",padding:"10px 14px",borderRadius:10,border:`1px solid ${theme.inputBorder}`,
    background:theme.inputBg,color:theme.text,fontSize:14,outline:"none",fontFamily:"inherit",
  };
  const labelStyle = { fontSize:11,fontWeight:500,color:theme.textMuted,textTransform:"uppercase",letterSpacing:0.5,marginBottom:6,display:"block" };

  const navTabs = [
    { id: "add", label: "Add", icon: "add" },
    { id: "overview", label: "Overview", icon: "chart" },
    { id: "transactions", label: "History", icon: "list" },
    { id: "smart", label: "Smart", icon: "zap" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];
  // On phones the primary tabs move to a thumb-reachable bottom bar;
  // Settings + the region/currency switch stay in the top-right corner.
  const [isMobile, setIsMobile] = useState(() => (typeof window !== "undefined" ? window.matchMedia("(max-width: 720px)").matches : false));
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 720px)");
    const on = (e) => setIsMobile(e.matches);
    mq.addEventListener ? mq.addEventListener("change", on) : mq.addListener(on);
    return () => { mq.removeEventListener ? mq.removeEventListener("change", on) : mq.removeListener(on); };
  }, []);
  const tabById = (id) => navTabs.find((t) => t.id === id);
  const bottomTabs = [tabById("add"), tabById("transactions"), tabById("overview"), tabById("smart")];
  // With the keyboard up the viewport is half its height; the tab bar and the
  // floating pills would ride on top of the keyboard and cover the field being
  // typed into, so they step aside until the field loses focus.
  const keyboardUp = useKeyboardUp();
  const hideFloating = isMobile && keyboardUp;

  return (
    <ThemeContext.Provider value={{ theme, themeName, inputStyle, labelStyle, pillStyle, supabase, reminderScope, fetchData, categories, tags, getCatIcon, getCatColor, getTagIcon, getTagColor, shops: regionShops, recurring: regionRecurring, currency, changeTheme, setView, presetDate, setPresetDate, locTriggers: regionTriggers, reloadTriggers, checkLocation, locStatus, simulateStop, stopStatus, openStopDay, stopPins, branchPins, openBranchBackfill: () => setBackfillOpen(true), favouriteAreas, favouriteAreaStatus, reloadAreas: () => setPinsVer((v) => v + 1) }}>
      <div style={{minHeight:"100vh",background:theme.bg,color:theme.text,fontFamily:"'Noto Sans JP', system-ui, sans-serif"}}>
        {/* Header */}
        <div style={{background:theme.headerBg,borderBottom:`1px solid ${theme.cardBorder}`,padding:"calc(14px + env(safe-area-inset-top, 0px)) 16px 14px"}}>
         <div style={{maxWidth:1080,margin:"0 auto",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:isMobile?"nowrap":"wrap",gap:8}}>
          <div style={{display:"flex",alignItems:"center",gap:10,minWidth:0}}><img src="icons/icon.svg" alt="" width="30" height="30" style={{borderRadius:8,display:"block",flexShrink:0}}/><h1 style={{fontSize:18,fontWeight:700,color:"#fff",margin:0,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>Cost Management</h1></div>
          <div style={{display:"flex",gap:4,flexWrap:isMobile?"nowrap":"wrap",alignItems:"center",flexShrink:0}}>
            {(isMobile ? navTabs.filter(t => t.id === "settings") : navTabs).map(tab => (
              <button key={tab.id} onClick={() => { setView(tab.id); setTxPage(0); }} style={{...pillStyle(view===tab.id || (tab.id==="transactions" && HISTORY_VIEWS.includes(view))),padding:"5px 11px",fontSize:11,display:"inline-flex",alignItems:"center",gap:6}}><Icon name={tab.icon} size={15}/>{isMobile && tab.id==="settings" ? "" : tab.label}{tab.id==="smart" && pendingSpots>0 && <span title={`${pendingSpots} learned ${pendingSpots===1?"spot":"spots"} to review`} style={{background:"#f59e0b",color:"#1a1000",fontSize:9,fontWeight:800,borderRadius:9,padding:"1px 5px",lineHeight:1.6}}>{pendingSpots}</span>}</button>
            ))}
            {!isMobile && regionPending.length>0 && (
              <button onClick={() => setView("outstanding")} title="Outstanding payments" style={{...pillStyle(view==="outstanding"),padding:"5px 9px",fontSize:11,display:"inline-flex",alignItems:"center",gap:5}}><Icon name="inbox" size={15}/><span style={{background:theme.danger,color:"#fff",fontSize:9,fontWeight:700,borderRadius:9,padding:"1px 5px",lineHeight:1.6}}>{regionPending.length}</span></button>
            )}
            {!isMobile && <button onClick={() => { reloadSukkiri(); setView("sukkiri"); }} title="Purchase requests from companion apps" style={{...pillStyle(view==="sukkiri"),padding:"5px 11px",fontSize:11,display:"inline-flex",alignItems:"center",gap:6}}>🛒 Requests{(sukkiriPending.length + openOrders.length)>0 && <span style={{background:theme.danger,color:"#fff",fontSize:9,fontWeight:700,borderRadius:9,padding:"1px 5px",lineHeight:1.6}}>{sukkiriPending.length + openOrders.length}</span>}</button>}
            <button onClick={onSignOut} title={`Sign out${session && session.user ? " · " + session.user.email : ""}`} style={{...pillStyle(false),padding:"6px 10px",display:"inline-flex",alignItems:"center",justifyContent:"center",color:theme.textMuted,minWidth:32,lineHeight:1}}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            </button>
            <div style={{position:"relative"}}>
              <button onClick={() => setShowCurrencyPicker(!showCurrencyPicker)} title="Region & currency" style={{...pillStyle(false),padding:"6px 10px",display:"inline-flex",alignItems:"center",justifyContent:"center",color:theme.primary,fontSize:14,fontWeight:700,minWidth:32,lineHeight:1}}>{CUR.symbol}</button>
              {showCurrencyPicker && (
                <>
                  <div style={{position:"fixed",inset:0,zIndex:90}} onClick={() => setShowCurrencyPicker(false)}/>
                  <div style={{position:"absolute",top:"100%",right:0,marginTop:6,background:"#1a1a2e",border:`1px solid ${theme.cardBorder}`,borderRadius:10,padding:6,zIndex:100,minWidth:180}}>
                    <div style={{fontSize:9.5,letterSpacing:1,textTransform:"uppercase",color:"#888",padding:"4px 8px 3px",fontWeight:700}}>Region profile</div>
                    {CURRENCY_KEYS.map(key => (
                      <button key={key} onClick={() => changeCurrency(key)} style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"6px 8px",background:currency===key?`${theme.primary}20`:"transparent",border:"none",borderRadius:6,cursor:"pointer"}}>
                        <span style={{width:16,textAlign:"center",color:currency===key?theme.primary:"#ccc",fontSize:13,fontWeight:700,flexShrink:0}}>{CURRENCIES[key].symbol}</span>
                        <span style={{color:currency===key?theme.primary:"#ccc",fontSize:11}}>{key} · {CURRENCIES[key].name}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

            </div>
          </div>
         </div>
        </div>

        {/* Filters */}
        {(view === "overview" || HISTORY_VIEWS.includes(view)) && (
          <div style={{padding:"10px 16px",maxWidth:1080,margin:"0 auto",boxSizing:"border-box",display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
            {HISTORY_VIEWS.includes(view) && (
              <div style={{display:"flex",gap:3,padding:3,background:theme.cardBg,borderRadius:10,border:`1px solid ${theme.cardBorder}`}}>
                {[["transactions","List"],["calendar","Calendar"],["meals","Meals"],["missing","Missing"]].map(([id, label]) => (
                  <button key={id} onClick={() => setView(id)} aria-pressed={view===id} style={{padding:"3px 12px",fontSize:11,fontWeight:600,borderRadius:7,border:"none",cursor:"pointer",fontFamily:"inherit",background:view===id?theme.primaryGlow:"transparent",color:view===id?"#fff":theme.textMuted}}>{label}</button>
                ))}
              </div>
            )}
            {shopFilter && view === "transactions" && <button onClick={() => setShopFilter(null)} title="Clear shop filter" style={{...pillStyle(true),padding:"4px 10px",fontSize:11,display:"inline-flex",alignItems:"center",gap:6}}>{shopFilter} <span style={{opacity:0.7}}>×</span></button>}
            {(view === "overview" || view === "transactions") && <button onClick={() => setFiltersOpen((o) => !o)} style={{...pillStyle(filtersOpen),padding:"4px 10px",fontSize:11,display:"inline-flex",alignItems:"center",gap:5}}><Icon name="chevronDown" size={12} style={{transform:filtersOpen?"rotate(180deg)":"none",transition:"transform .15s"}}/>Filters{(() => { const n = [yearFilter,catFilter,typeFilter,tagFilter].filter(f=>f!=="All").length + (allRegions?1:0); return n ? ` · ${n}` : ""; })()}</button>}
            {filtersOpen && view === "transactions" && <button onClick={() => setAllRegions((a) => !a)} title="Include entries from every region" style={{...pillStyle(allRegions),padding:"4px 10px",fontSize:11,whiteSpace:"nowrap"}}>All regions</button>}
            {filtersOpen && (view === "overview" || view === "transactions") && <>
            <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} style={{background:theme.inputBg,border:`1px solid ${theme.inputBorder}`,color:theme.text,padding:"4px 8px",borderRadius:6,fontSize:11}}>
              <option value="All">All Years</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select value={catFilter} onChange={e => setCatFilter(e.target.value)} style={{background:theme.inputBg,border:`1px solid ${theme.inputBorder}`,color:theme.text,padding:"4px 8px",borderRadius:6,fontSize:11}}>
              <option value="All">All Categories</option>
              {catList.map(c => <option key={c} value={c}>{getCatIcon(c)} {c}</option>)}
            </select>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{background:theme.inputBg,border:`1px solid ${theme.inputBorder}`,color:theme.text,padding:"4px 8px",borderRadius:6,fontSize:11}}>
              <option value="All">All Types</option>
              <option value="normal">Normal</option>
              <option value="fixed">📌 Fixed</option>
              <option value="outlier">⚡ Outlier</option>
            </select>
            <select value={tagFilter} onChange={e => setTagFilter(e.target.value)} style={{background:theme.inputBg,border:`1px solid ${theme.inputBorder}`,color:theme.text,padding:"4px 8px",borderRadius:6,fontSize:11}}>
              <option value="All">All Tags</option>
              {tags.map(t => <option key={t.name} value={t.name}>{t.icon} {t.name}</option>)}
            </select>
            </>}
          </div>
        )}

        <div style={{padding:isMobile?"0 16px 92px":"0 16px 20px",maxWidth:1080,margin:"0 auto",boxSizing:"border-box"}}>
          {loading && !showingLast ? (
            <div style={{textAlign:"center",padding:50,color:theme.textMuted}}>Loading…</div>
          ) : view === "add" ? (
            <>
              <ToLogStrip requests={sukkiriPending} reload={reloadSukkiri} onOpenRequests={() => { reloadSukkiri(); setView("sukkiri"); }} />
              <AddEntryView recentEntries={recentEntries} allExpenses={RAW} />
              <FrequentTransactionsPanel key={"quick:" + session.user.id + ":" + currency} compact allExpenses={RAW} userId={session.user.id} />
            </>
          ) : view === "overview" ? (
            <OverviewTabs {...{filtered,totalSpend,monthlyAvg,dailyAvg,monthlyData,catData,topShops}} allExpenses={RAW} scope={overviewHidden} onShowAll={showAllOverview} />
          ) : view === "calendar" ? (
            <CalendarView allExpenses={RAW} shopFilter={shopFilter} setShopFilter={setShopFilter} catFilter={catFilter} setCatFilter={setCatFilter} categories={categories} />
          ) : view === "meals" ? (
            <MealCalendarView allExpenses={RAW} />
          ) : view === "missing" ? (
            <MissingEntriesView allExpenses={RAW} />
          ) : view === "transactions" ? (
            <TransactionsView pageTx={pageTx} txPage={txPage} setTxPage={setTxPage} txPages={txPages} />
          ) : view === "smart" || view === "farecalc" || view === "capture" ? (
            <SmartEntryView allExpenses={RAW} dueAdd={dueAdd} userId={session.user.id} pendingSpots={pendingSpots} onPendingSpots={setPendingSpots} />
          ) : view === "outstanding" ? (
            <OutstandingView pending={regionPending} recurring={recurring} refresh={async () => { const { data: p } = await supabase.from("cost_management_pending").select("*").eq("status", "pending").order("due_date"); setPending(p || []); await fetchData(); }} />
          ) : view === "sukkiri" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <RequestInboxView />
              {openOrders.length > 0 && <OrdersInboxView orders={openOrders} reload={reloadOrders} expenses={RAW} purchaseReqs={sukkiriPending} reloadPurchases={reloadSukkiri} />}
              <OrderHistoryView />
              <SukkiriRequestsView requests={sukkiriReqs} reload={reloadSukkiri} />
              <SentToWFView />
            </div>
          ) : (
            <SettingsView allExpenses={RAW}/>
          )}
        </div>

        {/* Mobile bottom tab bar — thumb-reachable primary navigation */}
        {isMobile && !keyboardUp && (
          <nav style={{position:"fixed",left:0,right:0,bottom:0,zIndex:200,background:"rgba(10,10,18,0.94)",backdropFilter:"blur(14px) saturate(140%)",WebkitBackdropFilter:"blur(14px) saturate(140%)",borderTop:`1px solid ${theme.cardBorder}`,padding:"6px 6px calc(6px + env(safe-area-inset-bottom))",display:"grid",gridTemplateColumns:`repeat(${bottomTabs.length + 1 + (regionPending.length>0?1:0)}, 1fr)`,gap:2,boxShadow:"0 -6px 20px rgba(0,0,0,0.35)"}}>
            {bottomTabs.map(tab => {
              const on = view===tab.id || (tab.id==="transactions" && HISTORY_VIEWS.includes(view));
              return (
                <button key={tab.id} onClick={() => { setView(tab.id); setTxPage(0); }} style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3,minHeight:52,border:"none",borderRadius:12,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:600,position:"relative",background:on?theme.primaryGlow:"transparent",color:on?"#fff":theme.textMuted}}>
                  <Icon name={tab.icon} size={19}/>{tab.label}
                  {tab.id==="smart" && pendingSpots>0 && <span title={`${pendingSpots} learned ${pendingSpots===1?"spot":"spots"} to review`} style={{position:"absolute",top:4,right:"50%",marginRight:-20,background:"#f59e0b",color:"#1a1000",fontSize:9,fontWeight:800,borderRadius:9,padding:"1px 5px",lineHeight:1.6}}>{pendingSpots}</span>}
                </button>
              );
            })}
            {regionPending.length>0 && (
              <button onClick={() => setView("outstanding")} style={{position:"relative",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3,minHeight:52,border:"none",borderRadius:12,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:600,background:view==="outstanding"?theme.primaryGlow:"transparent",color:view==="outstanding"?"#fff":theme.textMuted}}>
                <Icon name="inbox" size={19}/>Due
                <span style={{position:"absolute",top:4,right:"50%",marginRight:-20,background:theme.danger,color:"#fff",fontSize:9,fontWeight:700,borderRadius:9,padding:"1px 5px",lineHeight:1.6}}>{regionPending.length}</span>
              </button>
            )}
            <button onClick={() => { reloadSukkiri(); setView("sukkiri"); }} style={{position:"relative",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3,minHeight:52,border:"none",borderRadius:12,cursor:"pointer",fontFamily:"inherit",fontSize:10,fontWeight:600,background:view==="sukkiri"?theme.primaryGlow:"transparent",color:view==="sukkiri"?"#fff":theme.textMuted}}>
              <span style={{fontSize:17,lineHeight:1.1}}>🛒</span>Requests
              {(sukkiriPending.length + openOrders.length)>0 && <span style={{position:"absolute",top:4,right:"50%",marginRight:-22,background:theme.danger,color:"#fff",fontSize:9,fontWeight:700,borderRadius:9,padding:"1px 5px",lineHeight:1.6}}>{sukkiriPending.length + openOrders.length}</span>}
            </button>
          </nav>
        )}

        {/* Purchase-requests reminder — floats on every screen while requests are pending */}
        {!hideFloating && sukkiriPending.length > 0 && !reqReminderHidden && view !== "sukkiri" && view !== "add" && (
          <div style={{ position: "fixed", bottom: isMobile ? 84 : 18, left: "50%", transform: "translateX(-50%)", zIndex: 80, display: "flex", alignItems: "center", gap: 10, background: theme.headerBg, border: `1px solid ${theme.primary}55`, borderRadius: 14, padding: "10px 14px", boxShadow: `0 8px 30px rgba(0,0,0,0.45)`, maxWidth: "92vw" }}>
            <span style={{ fontSize: 16 }}>🛒</span>
            <span style={{ fontSize: 12.5, color: "#fff" }}><b>{sukkiriPending.reduce((s, r) => s + (r.items ? r.items.length : 0), 0)} item{sukkiriPending.reduce((s, r) => s + (r.items ? r.items.length : 0), 0) === 1 ? "" : "s"} to buy</b> · {sukkiriPending.length} request{sukkiriPending.length === 1 ? "" : "s"} waiting</span>
            <button onClick={() => { setView("sukkiri"); setReqReminderHidden(true); }} style={{ border: "none", borderRadius: 8, background: theme.primary, color: "#fff", fontSize: 11.5, fontWeight: 700, padding: "6px 12px", cursor: "pointer", fontFamily: "inherit" }}>Review</button>
            <button onClick={() => setReqReminderHidden(true)} title="Remind me later" style={{ border: "none", background: "none", color: theme.textMuted, fontSize: 14, cursor: "pointer", padding: "2px 4px" }}>✕</button>
          </div>
        )}

        {/* Offline / unsent-work badge — above the stops pill, which sits above the requests reminder */}
        {!hideFloating && (outbox.pending > 0 || outbox.problem || !outbox.online) && (
          <div style={{ position: "fixed", bottom: (isMobile ? 84 : 18) + ((sukkiriPending.length > 0 && !reqReminderHidden && view !== "sukkiri" && view !== "add") ? 56 : 0) + ((openStops.length > 0 && !stopsOpen) ? 56 : 0), left: "50%", transform: "translateX(-50%)", zIndex: 82, display: "flex", alignItems: "center", gap: 10, background: theme.headerBg, border: `1px solid ${outbox.online ? theme.cardBorder : "rgba(239,68,68,0.45)"}`, borderRadius: 14, padding: "9px 13px", boxShadow: "0 8px 30px rgba(0,0,0,0.45)", maxWidth: "92vw" }}>
            <span style={{ width: 8, height: 8, borderRadius: 4, background: outbox.online ? theme.warning : theme.danger, flexShrink: 0 }}/>
            <span role={outbox.blocked || outbox.problem ? "alert" : "status"} style={{ fontSize: 12, color: "#fff", overflowWrap: "anywhere" }}>
              {outbox.problem || (outbox.blocked ? `Sync paused · ${outbox.pending} retained · ${outbox.blocked.table === "cost_management_expenses" ? (outbox.blocked.op === "insert" ? [outbox.blocked.row?.shop, outbox.blocked.row?.date].filter(Boolean).join(" · ") || "Expense insert" : "Expense " + outbox.blocked.op) + " · " : ""}${String(outbox.blocked.err || "Rejected write").slice(0, 100)}` : !outbox.online ? (outbox.pending > 0 ? `Offline · ${outbox.pending} waiting to sync` : "Offline · saving on this device") : `${outbox.pending} waiting to sync`)}
            </span>
            {outbox.online && <button onClick={() => syncNow(true)} style={{ border: "none", borderRadius: 8, background: theme.primary, color: "#fff", fontSize: 11.5, fontWeight: 700, padding: "5px 11px", cursor: "pointer", fontFamily: "inherit" }}>{outbox.blocked || outbox.problem ? "Retry sync" : "Sync now"}</button>}
          </div>
        )}

        {/* Floats, so nothing on the page moves when the newest entries arrive */}
        {loading && showingLast && !hideFloating && (
          <div role="status" data-last-copy style={{ position: "fixed", top: "calc(66px + env(safe-area-inset-top, 0px))", left: "50%", transform: "translateX(-50%)", zIndex: 80, pointerEvents: "none", whiteSpace: "nowrap", background: theme.headerBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: "5px 12px", fontSize: 11.5, color: theme.textMuted }}>Checking for new entries…</div>
        )}

        {/* Stops waiting to be filled in — sits above the requests reminder when both are up */}
        {!hideFloating && openStops.length > 0 && !stopsOpen && (
          <div style={{ position: "fixed", bottom: (isMobile ? 84 : 18) + ((sukkiriPending.length > 0 && !reqReminderHidden && view !== "sukkiri" && view !== "add") ? 56 : 0), left: "50%", transform: "translateX(-50%)", zIndex: 81, display: "flex", alignItems: "center", gap: 10, background: theme.headerBg, border: "1px solid rgba(245,158,11,0.45)", borderRadius: 14, padding: "10px 14px", boxShadow: "0 8px 30px rgba(0,0,0,0.45)", maxWidth: "92vw" }}>
            <Icon name="thumbtack" size={15} style={{ color: "#f59e0b" }}/>
            <span style={{ fontSize: 12.5, color: "#fff" }}><b>{openStops.length} stop{openStops.length === 1 ? "" : "s"} to log</b>{(() => { const u = openStops.filter((s) => !s.shop).length; return u ? ` · ${u} unnamed` : ""; })()}</span>
            <button onClick={() => setStopsOpen(true)} style={{ border: "none", borderRadius: 8, background: theme.primary, color: "#fff", fontSize: 11.5, fontWeight: 700, padding: "6px 12px", cursor: "pointer", fontFamily: "inherit" }}>Fill in</button>
          </div>
        )}

        {stopsOpen && openStops.length > 0 && (
          <StopsPanel stops={openStops} pins={stopPins} branches={branches} allExpenses={RAW} shopAreas={shopAreas} onRemember={rememberStop} onLog={logStop} onDismiss={dismissStop} onBlock={blockStop} onCheckDup={stopDup} onClose={() => setStopsOpen(false)} />
        )}

        {stopDayOpen && <StopDaySheet day={stopDayOpen} setDay={setStopDayOpen} allExpenses={RAW} onFill={() => { setStopDayOpen(null); setStopsOpen(true); }} onClose={() => setStopDayOpen(null)} />}

        {backfillOpen && (
          <BranchBackfillPanel proposals={branchBackfillProposals(RAW, getStops(), branches, currency)} onDone={() => fetchData()} onClose={() => setBackfillOpen(false)} />
        )}

        {hubReport && (
          <Modal sheet onClose={() => { history.replaceState(null, "", window.location.pathname + window.location.search); setHubReport(null); }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 6 }}>Hub visit report</div>
            <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 10 }}>Copy this and send it to Akatsuki as the step 2b reply.</div>
            <pre style={{ fontSize: 10.5, lineHeight: 1.5, color: theme.text, background: theme.inputBg, borderRadius: 10, padding: 10, maxHeight: "50vh", overflow: "auto", whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0 }}>{hubReport}</pre>
            <button onClick={() => { try { navigator.clipboard.writeText(hubReport); flashDue("Report copied"); } catch (e) {} }} style={{ marginTop: 10, width: "100%", padding: 11, borderRadius: 10, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: theme.primary }}>Copy report</button>
          </Modal>
        )}

        {dueModalOpen && dueList.length > 0 && (
          <RecurringDueModal items={dueList} onAdd={dueAdd} onSkip={dueSkip} onSnooze={dueSnooze} onResolve={resolveDue} onClose={dueClose} />
        )}

        {locDueOpen && locDueList.length > 0 && (
          <LocationDueModal items={locDueList} onAdd={locAdd} onSkip={locSkip} onSnooze={locSnooze} onResolve={resolveLoc} onClose={locClose} />
        )}

        {dueToast && (
          <div className="cm-toast" style={{ position: "fixed", top: 16, right: 16, zIndex: 1000, padding: "10px 16px", borderRadius: 10, fontSize: 13, fontWeight: 500, background: theme.primary, color: "#fff", boxShadow: "0 4px 16px rgba(0,0,0,0.3)" }}>
            {dueToast}
          </div>
        )}
      </div>
    </ThemeContext.Provider>
  );
}

// ═══════════════════════════════════════════
//  OFFLINE QUEUE + CROSS-DEVICE SYNC
//
//  Every write the stop and budget features make goes to localStorage FIRST
//  and is queued for Supabase second, so the app stays usable in a basement
//  konbini with no signal. The queue drains in order on reconnect.
//
//  Sync order matters: drain the queue, and only when it is empty adopt the
//  server as truth. That is what makes deletes work — a "never here" you
//  removed on the phone is gone from the server before the laptop reads it
//  back, so a pull cannot resurrect it.
// ═══════════════════════════════════════════
const OUTBOX_KEY = "cm_outbox", OUTBOX_EVT = "cm-outbox-changed";
const missingTable = (m) => /does not exist|schema cache|could not find the table/i.test(String(m || ""));
const netError = (m) => /fetch|network|timeout|failed to send|load failed/i.test(String(m || ""));
let syncOff = false; // set when 011/012 aren't applied — the app then behaves exactly as before
// An unreadable queue is not an empty queue. Never overwrite it on a failed read.
const readOutbox = () => {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    if (raw == null) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.every(o => o && typeof o.qid === "string" && typeof o.table === "string" && typeof o.op === "string") ? list : null;
  } catch (e) { return null; }
};
const getOutbox = () => readOutbox() || [];
const OUTBOX_CAP = 2000;
const OUTBOX_READ_ERROR = "Can't read pending writes on this device. No new write was queued.";
const OUTBOX_WRITE_ERROR = "Device storage couldn't save pending writes. Free space or connect and try again.";
const OUTBOX_FULL_ERROR = "Sync pending entries before adding more writes.";
const notifyOutbox = () => window.dispatchEvent(new Event(OUTBOX_EVT));
const writeOutbox = (list, notify = true) => {
  try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(list)); } catch (e) { return false; }
  if (notify) notifyOutbox();
  return true;
};
const queuedItem = op => ({ qid: "q" + Date.now() + Math.random().toString(36).slice(2, 6), ts: Date.now(), tries: 0, ...op });
const appendOutbox = (ops) => {
  if (syncOff) return { ok: false, error: "Offline sync unavailable — this can't be queued." };
  const existing = readOutbox();
  if (!existing) return { ok: false, error: OUTBOX_READ_ERROR };
  if (existing.length + ops.length > OUTBOX_CAP) return { ok: false, error: OUTBOX_FULL_ERROR };
  const items = ops.map(queuedItem);
  if (!writeOutbox([...existing, ...items])) return { ok: false, error: OUTBOX_WRITE_ERROR };
  if (navigator.onLine) setTimeout(drainOutbox, 0);
  return { ok: true, queued: true, items };
};
const enqueue = (op) => {
  const res = appendOutbox([op]);
  return res.ok ? res.items[0] : null;
};
// Temp-id remap: an insert whose real id later ops depend on carries tempId.
// Rewriting the queued JSON is crude but exact — a temp id is a unique string
// that appears nowhere else, so every reference is caught wherever it sits.
const remapTemp = (list, tempId, realId) => {
  const from = JSON.stringify(tempId), to = typeof realId === "number" ? String(realId) : JSON.stringify(realId);
  try { return JSON.parse(JSON.stringify(list).split(from).join(to)); } catch (e) { return list; }
};
let draining = false, pendingOutboxAck = null, outboxProblem = "";
const setOutboxProblem = (message) => {
  if (outboxProblem !== message) { outboxProblem = message; notifyOutbox(); }
};
// If the server accepted a write but local storage cannot acknowledge it, do
// not send that write again during this page lifetime. Persist the acknowledgement
// first, keeping all entries appended while the request was in flight.
function persistOutboxAck() {
  if (!pendingOutboxAck) return true;
  const { qid, tempId, realId } = pendingOutboxAck;
  const list = readOutbox();
  if (!list || !list.length || list[0].qid !== qid) {
    setOutboxProblem("Sync acknowledgement needs reconciliation. Pending writes were retained.");
    return false;
  }
  let rest = list.slice(1);
  if (tempId && realId != null) rest = remapTemp(rest, tempId, realId);
  if (!writeOutbox(rest, false)) {
    setOutboxProblem("Server accepted a write, but device storage couldn't confirm it. Retry sync without closing the app.");
    return false;
  }
  if (tempId && realId != null) TEMP_IDS[tempId] = realId;
  pendingOutboxAck = null;
  outboxProblem = "";
  notifyOutbox();
  return true;
}
async function drainOutbox(retryRejected = false) {
  if (draining || syncOff || !navigator.onLine) return;
  if (outboxProblem && !pendingOutboxAck && !retryRejected) return;
  // Acquire the lock before awaiting authentication: reconnect, periodic sync
  // and scheduled drains can otherwise send the same head simultaneously.
  draining = true;
  try {
    if (!persistOutboxAck()) return;
    const initial = readOutbox();
    if (!initial) { setOutboxProblem(OUTBOX_READ_ERROR); return; }
    if (!initial.length) { setOutboxProblem(""); return; }
    const { data: sess } = await supabase.auth.getSession();
    if (!sess || !sess.session) return;
    while (navigator.onLine) {
      const list = readOutbox();
      if (!list) { setOutboxProblem(OUTBOX_READ_ERROR); break; }
      if (!list.length) { setOutboxProblem(""); break; }
      const it = list[0];
      if (it.blocked && !retryRejected) break;
      retryRejected = false; // only an explicit retry of the current rejected head
      let error = null, data = null;
      try {
        const t = supabase.from(it.table);
        if (it.op === "upsert") { const r = await t.upsert(it.row, it.onConflict ? { onConflict: it.onConflict } : undefined); error = r.error; }
        else if (it.op === "insert") { const r = await t.insert(it.row).select("id").single(); error = r.error; data = r.data; }
        else if (it.op === "update") { const r = await t.update(it.row).match(it.match); error = r.error; }
        else if (it.op === "delete") { const r = await t.delete().match(it.match); error = r.error; }
        else error = new Error("Unsupported queued operation");
      } catch (e) { error = e; }
      if (error) {
        const msg = error.message || String(error);
        if (missingTable(msg) && it.table === "cost_management_requests") {
          // Optional legacy request migration: the local request copy is re-pushed by syncRequests.
          reqServerOff = true;
          pendingOutboxAck = { qid: it.qid };
          if (!persistOutboxAck()) break;
          continue;
        }
        if (netError(msg) || !navigator.onLine) break;
        if (it.table === "cost_management_hubs") {
          // Hubs keep their own list of what isn't confirmed yet, so a refused one never holds up your entries.
          hubOffNow(msg);
          pendingOutboxAck = { qid: it.qid };
          if (!persistOutboxAck()) break;
          continue;
        }
        // Retain the rejected operation and its dependants in FIFO order. Never
        // drop or rotate a rejected insert ahead of its own edits or deletes.
        const current = readOutbox();
        if (!current || !current.length || current[0].qid !== it.qid ||
            !writeOutbox([{ ...it, tries: (it.tries || 0) + 1, err: msg, blocked: true }, ...current.slice(1)], false)) {
          setOutboxProblem("A queued write was rejected, and device storage couldn't record the error. Pending writes were retained.");
        } else {
          outboxProblem = "";
          notifyOutbox();
        }
        break;
      }
      pendingOutboxAck = { qid: it.qid, tempId: it.tempId, realId: data && data.id };
      if (!persistOutboxAck()) break;
    }
  } catch (e) { console.warn("Pending sync interrupted", e.message || String(e)); }
  finally { draining = false; }
}
// ── One write path. Online: straight to Supabase, exactly as before. Offline, or a
//  network error mid-request: into the outbox, reported as { ok, queued }. If the
//  outbox already holds writes for the same table, this one queues behind them so
//  an edit can never overtake the insert it depends on.
const TEMP_IDS = {}; // tmp id → real id, for rows edited in the gap between sync and refetch
const newTempId = () => "tmp_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const isTempId = (id) => typeof id === "string" && id.startsWith("tmp_");
async function writeThrough(w) {
  if (w.match && w.match.id != null && TEMP_IDS[w.match.id] != null) w = { ...w, match: { ...w.match, id: TEMP_IDS[w.match.id] } };
  const many = w.op === "insert" && Array.isArray(w.row) ? w.row : null;
  const queueIt = () => {
    // Repair an explicitly rejected expense insert from its existing history
    // edit form. Preserve its temporary id and place in the queue. Never mutate
    // an in-flight or acknowledged write, and never discard dependent writes.
    if (!draining && !pendingOutboxAck && w.table === "cost_management_expenses" && w.op === "update" && w.match && isTempId(w.match.id)) {
      const list = readOutbox();
      const head = list && list[0];
      if (head && head.blocked && head.table === w.table && head.op === "insert" && head.tempId === w.match.id) {
        const repaired = { ...head, row: { ...head.row, ...w.row } };
        const rest = list.slice(1);
        // A later pending delete means this entry is already scheduled for
        // removal. Don't claim that editing it succeeded.
        if (rest.some(o => o.table === w.table && o.op === "delete" && o.match && String(o.match.id) === w.match.id))
          return { ok: false, error: "This pending expense is already scheduled for deletion." };
        // Correct the insert so it can sync, but keep a newer user edit at the
        // tail if an older pending update might otherwise overwrite it.
        const needsFollowUp = rest.some(o => o.table === w.table && o.op === "update" && (!o.match || o.match.id == null || String(o.match.id) === w.match.id));
        if (needsFollowUp && list.length >= OUTBOX_CAP) return { ok: false, error: OUTBOX_FULL_ERROR };
        const next = [repaired, ...rest, ...(needsFollowUp ? [queuedItem(w)] : [])];
        // Keep the rejection marker until the user explicitly retries sync.
        if (!writeOutbox(next)) return { ok: false, error: OUTBOX_WRITE_ERROR };
        return { ok: true, queued: true };
      }
    }
    const expenseRows = many || (w.op === "insert" && w.table === "cost_management_expenses" ? [w.row] : null);
    const ops = expenseRows
      ? expenseRows.map(row => ({ table: w.table, op: "insert", row, tempId: newTempId() }))
      : [{ ...w, tempId: w.op === "insert" ? newTempId() : undefined }];
    const res = appendOutbox(ops);
    return res.ok ? { ok: true, queued: true } : res;
  };
  const existing = readOutbox();
  if (!existing) return { ok: false, error: OUTBOX_READ_ERROR };
  if (!navigator.onLine || existing.some((o) => o.table === w.table)) return queueIt();
  if (w.match && isTempId(w.match.id)) return queueIt();
  let error = null;
  try {
    const t = supabase.from(w.table);
    const r = w.op === "insert" ? await t.insert(w.row)
      : w.op === "upsert" ? await t.upsert(w.row, w.onConflict ? { onConflict: w.onConflict } : undefined)
      : w.op === "update" ? await t.update(w.row).match(w.match)
      : await t.delete().match(w.match);
    error = r.error;
  } catch (e) { error = e; }
  if (error) { const msg = error.message || String(error); if (netError(msg)) return queueIt(); return { ok: false, error: msg }; }
  return { ok: true };
}
// Queued expense writes laid over the last server copy, so an entry saved in a
// basement shows up in Recent / History / Calendar at once, marked as waiting.
const matchRow = (r, m) => Object.keys(m || {}).every((k) => String(r[k]) === String(m[k]));
// Your entries and lists as the server last sent them, kept on this device so the next opening can show them at once.
// In the browser's file store, not localStorage, which is small and holds your settings. One copy, for one sign-in.
const LAST_COPY = "cm-last-v1", LAST_COPY_URL = "./last-entries.json";
async function saveLastCopy(uid, parts) {
  try { const c = await caches.open(LAST_COPY); await c.put(LAST_COPY_URL, new Response(JSON.stringify({ uid, ...parts }), { headers: { "Content-Type": "application/json" } })); } catch (e) {}
}
async function readLastCopy(uid) {
  try {
    const hit = await (await caches.open(LAST_COPY)).match(LAST_COPY_URL), c = hit && await hit.json();
    return c && uid && c.uid === uid && Array.isArray(c.expenses) && ["shops", "categories", "tags", "recurring", "pending"].every((k) => Array.isArray(c[k])) ? c : null;
  } catch (e) { return null; }
}
const overlayExpenses = (rows) => {
  const ob = getOutbox().filter((o) => o.table === "cost_management_expenses");
  if (!ob.length) return rows;
  let out = rows.slice();
  ob.forEach((o) => {
    if (o.op === "insert") out.push({ ...o.row, id: o.tempId || o.qid, _pending: true, _ts: o.ts });
    else if (o.op === "delete") out = out.filter((r) => !matchRow(r, o.match));
    else if (o.op === "update") out = out.map((r) => (matchRow(r, o.match) ? { ...r, ...o.row, _pending: true } : r));
  });
  return out;
};
const idOrd = (r) => (r._pending ? 8e15 + (r._ts || 0) : Number(expenseRecord(r).id) || 0);

// ═══════════════════════════════════════════
//  REQUEST INBOX → WEEKLY FOCUS  (Akatsuki R010)
//
//  Cost owns cost_management_requests (013). Ids are made here, so a request
//  written offline keeps its identity through the queue, the hub and WF.
//  Local copy first (cm_requests), Supabase through writeThrough, hub through
//  akatsuki-client's own outbox. WF answers on request.created's reply:
//  done → close, open → reopen, cancelled (task deleted in WF) → cancel here
//  and say so with request.changed. done/open replies are applied silently —
//  echoing them back would be noise, and changed_by = 'wf' stops another
//  device's catch-up sweep from echoing them either.
// ═══════════════════════════════════════════
const REQ_TABLE = "cost_management_requests", REQ_KEY = "cm_requests", REQ_HUB_KEY = "cm_req_hub", REQ_SEQ_KEY = "ak_reply_since", REQ_EVT = "cm-requests-changed";
const REQ_SOURCES = { food_dept: "Food dept", sukkiri: "Sukkiri", own: "Own list" };
const REQ_FIELDS = ["item", "quantity", "unit", "source", "needed_by", "budget_cap", "currency", "preferred_shop", "notes", "status", "expense_id"];
let HUB = null, reqServerOff = false, repliesBusy = false;
const readJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const getRequests = () => { const a = readJSON(REQ_KEY, []); return Array.isArray(a) ? a : []; };
const setRequests = (l) => { try { localStorage.setItem(REQ_KEY, JSON.stringify(l)); } catch (e) {} window.dispatchEvent(new Event(REQ_EVT)); };
const reqHub = () => readJSON(REQ_HUB_KEY, {});
const markReqHub = (id, patch) => { const m = reqHub(); m[id] = { ...(m[id] || {}), ...patch }; try { localStorage.setItem(REQ_HUB_KEY, JSON.stringify(m)); } catch (e) {} window.dispatchEvent(new Event(REQ_EVT)); };
const hubWaitingIds = () => new Set(readJSON("akatsuki_outbox_cost", []).map((p) => p && p.src_addr && p.src_addr.id).filter(Boolean));
const newReqId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
const dropEmpty = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== ""));
const isTmpExp = (v) => typeof v === "string" && v.startsWith("tmp_");
const isoOf = (v) => { const d = new Date(v); return isNaN(d) ? new Date().toISOString() : d.toISOString(); };
// content = what the user sees (tmp expense ids count); sig = what WF has been told (tmp ids don't)
const reqContent = (r) => JSON.stringify(REQ_FIELDS.map((k) => r[k] ?? null));
const reqSig = (r) => JSON.stringify(REQ_FIELDS.map((k) => (k === "expense_id" && isTmpExp(r[k])) ? null : (r[k] ?? null)));
const createdPayload = (r) => dropEmpty({ item: r.item, quantity: r.quantity, source: r.source, unit: r.unit, needed_by: r.needed_by, budget_cap: r.budget_cap, currency: r.currency, preferred_shop: r.preferred_shop, notes: r.notes });
// Full current row. Empty optionals are omitted — absent means cleared.
const reqSnapshot = (r) => dropEmpty({ id: r.id, ...Object.fromEntries(REQ_FIELDS.map((k) => [k, r[k]])), expense_id: isTmpExp(r.expense_id) ? null : r.expense_id, created_at: r.created_at, updated_at: r.updated_at });
const serverRow = (r) => ({ id: r.id, item: r.item, quantity: r.quantity, unit: r.unit || null, source: r.source, needed_by: r.needed_by || null, budget_cap: r.budget_cap ?? null, currency: r.currency || null, preferred_shop: r.preferred_shop || null, notes: r.notes || null, status: r.status, expense_id: r.expense_id ?? null, changed_by: r.changed_by || "cost", created_at: r.created_at, updated_at: r.updated_at });
const fromServer = (s) => ({ ...serverRow(s), quantity: s.quantity == null ? 1 : Number(s.quantity), budget_cap: s.budget_cap == null ? null : Number(s.budget_cap), created_at: isoOf(s.created_at), updated_at: isoOf(s.updated_at) });

function saveReqServer(r) {
  if (reqServerOff) return;
  const w = { table: REQ_TABLE, op: "upsert", row: serverRow(r), onConflict: "id" };
  // A tmp expense id only exists inside the outbox — queue so the drain remaps it to the real id.
  if (isTmpExp(r.expense_id)) { enqueue(w); return; }
  writeThrough(w).then((res) => { if (!res.ok && missingTable(res.error)) reqServerOff = true; });
}
async function publishCreated(r) {
  if (!HUB || (reqHub()[r.id] || {}).created) return;
  try {
    const res = await HUB.publish({ to: "wf", kind: "request.created", addr: { id: r.id }, payload: createdPayload(r), clock: r.updated_at, key: "cost:request.created:" + r.id });
    markReqHub(r.id, { created: true, seq: res && res.seq, err: null, sig: reqSig({ ...r, status: "open", expense_id: null }) });
  } catch (e) { markReqHub(r.id, { err: e.message }); console.warn("[akatsuki] request.created refused", e.message); }
}
async function publishChanged(r) {
  if (!HUB) return; // sweepRequests catches up once the hub exists
  await publishCreated(r);
  const m = reqHub()[r.id] || {}, sig = reqSig(r);
  if (!m.created || m.sig === sig) return; // nothing WF hasn't already been told
  try {
    await HUB.publish({ to: "wf", kind: "request.changed", addr: { id: r.id }, payload: reqSnapshot(r), clock: r.updated_at });
    markReqHub(r.id, { sig, err: null });
  } catch (e) { markReqHub(r.id, { err: e.message }); console.warn("[akatsuki] request.changed refused", e.message); }
}
function createRequest(fields) {
  const now = new Date().toISOString();
  const r = { id: newReqId(), ...fields, status: "open", expense_id: null, changed_by: "cost", created_at: now, updated_at: now };
  setRequests([...getRequests(), r]); saveReqServer(r); publishCreated(r);
  return r;
}
// Returns the new row, or null when nothing actually changed (then nothing is saved or published).
function updateRequest(id, patch, { publish = true, at, by = "cost" } = {}) {
  const list = getRequests(), i = list.findIndex((x) => x.id === id);
  if (i < 0) return null;
  const prev = list[i], next = { ...prev, ...patch };
  if (reqContent(next) === reqContent(prev)) return null;
  next.updated_at = at ? isoOf(at) : new Date().toISOString(); next.changed_by = by;
  list[i] = next; setRequests(list); saveReqServer(next);
  if (publish) publishChanged(next); else markReqHub(id, { sig: reqSig(next) });
  return next;
}
// Server ⇄ local, newest updated_at wins. Local-only rows (made before 013 existed, or while
// it was missing) are pushed up; a tmp expense id the server has since resolved is adopted.
async function syncRequests() {
  if (reqServerOff || !navigator.onLine) return;
  const { data, error } = await supabase.from(REQ_TABLE).select("*");
  if (error) { if (missingTable(error.message)) { reqServerOff = true; console.warn("requests stay on this device — run migrations/013_requests.sql"); } return; }
  const byId = new Map(getRequests().map((r) => [r.id, r])), out = [], push = [];
  (data || []).forEach((s) => {
    const sv = fromServer(s), l = byId.get(sv.id); byId.delete(sv.id);
    if (l && new Date(l.updated_at) > new Date(sv.updated_at)) { out.push(l); push.push(l); }
    else if (l && isTmpExp(l.expense_id) && sv.expense_id != null && !isTmpExp(sv.expense_id)) { const n = { ...sv, updated_at: new Date().toISOString(), changed_by: "cost" }; out.push(n); push.push(n); }
    else out.push(sv);
  });
  byId.forEach((l) => { out.push(l); push.push(l); });
  setRequests(out); push.forEach(saveReqServer);
}
// Anything WF hasn't heard yet: requests made before the hub loaded, or on another device.
// Hub idempotency keys make a repeat of another device's publish a no-op.
async function sweepRequests() {
  if (!HUB) return;
  for (const r of getRequests()) {
    if (!(reqHub()[r.id] || {}).created) await publishCreated(r);
    if ((reqHub()[r.id] || {}).sig === reqSig(r)) continue;
    if (r.changed_by === "wf") markReqHub(r.id, { sig: reqSig(r) }); else await publishChanged(r);
  }
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// src_addr.id as a string — WF echoes Cost's exact src_addr, but ids may arrive as numbers.
const addrKey = (a) => (a && a.id != null ? String(a.id) : null);
async function applyReply(x) {
  const id = addrKey(x.src_addr), st = x.reply && x.reply.status;
  if (!id || !["done", "open", "cancelled"].includes(st)) return;
  const first = !(reqHub()[id] || {}).reply;
  markReqHub(id, { reply: x.reply, replySeq: x.reply_seq, delivered: x.delivered_at || true });
  if (first) console.info("[akatsuki] round trip ✓ request", id, "→ wf →", x.reply);
  let r = getRequests().find((q) => String(q.id) === id);
  if (!r && !reqServerOff && UUID_RE.test(id)) {
    const { data } = await supabase.from(REQ_TABLE).select("*").eq("id", id).maybeSingle();
    if (data) { r = fromServer(data); setRequests([...getRequests(), r]); }
  }
  if (!r || r.status === st) return;
  const at = x.reply.at ? isoOf(x.reply.at) : new Date().toISOString();
  if (new Date(at) < new Date(r.updated_at)) return; // changed here after WF answered — that change is already on its way to WF
  // cancelled = task deleted in WF. Cancel here too (a request WF can't show is a request nobody sees) and
  // tell WF with request.changed; Reopen stays one tap away. done/open: apply, don't echo.
  if (st === "cancelled") updateRequest(r.id, { status: "cancelled" }, { at, by: "cost" });
  else updateRequest(r.id, { status: st }, { at, by: "wf", publish: false });
}
async function pollReplies() {
  if (!HUB || repliesBusy || !navigator.onLine) return;
  repliesBusy = true;
  try {
    let since = Number(localStorage.getItem(REQ_SEQ_KEY)) || 0;
    const rows = await HUB.replies(null, since);
    for (const x of rows || []) {
      await applyReply(x);
      since = Math.max(since, Number(x.reply_seq) || 0);
      localStorage.setItem(REQ_SEQ_KEY, String(since));
    }
  } catch (e) { console.warn("[akatsuki] replies failed", e.message); }
  finally { repliesBusy = false; }
}
// Delivery state for the inbox's status line (sent → delivered → replied).
async function traceRequests() {
  if (!HUB || !navigator.onLine) return;
  try {
    const { data, error } = await supabase.from("akatsuki_requests").select("src_addr,seq,delivered_at,reply,reply_seq").eq("from_app", "cost").eq("kind", "request.created");
    if (error || !data) return;
    const m = reqHub(), local = new Map(getRequests().map((r) => [r.id, r]));
    // A row the hub already has but this device never published (other device / cleared storage):
    // assume WF was told its current state, so the sweep doesn't re-announce it.
    data.forEach((x) => { const id = addrKey(x.src_addr); if (id) m[id] = { ...(m[id] || {}), created: true, seq: x.seq, delivered: x.delivered_at || (m[id] || {}).delivered || null, sig: (m[id] || {}).sig || (local.has(id) ? reqSig(local.get(id)) : undefined), ...(x.reply && (Number(x.reply_seq) || 0) >= (Number((m[id] || {}).replySeq) || 0) ? { reply: x.reply, replySeq: x.reply_seq } : {}) }; });
    localStorage.setItem(REQ_HUB_KEY, JSON.stringify(m)); window.dispatchEvent(new Event(REQ_EVT));
    return data;
  } catch (e) {}
}
function startRequestHub() {
  if (!window.Akatsuki) { console.warn("akatsuki-client.js not loaded — requests stay local and are sent on a later launch"); syncRequests(); return () => {}; }
  if (!HUB) { HUB = window.Akatsuki(supabase, "cost", { log: (...a) => console.debug("[akatsuki]", ...a) }); window.cm.hub = HUB; }
  const catchUp = async () => { try { await HUB.flush(); } catch (e) {} await syncRequests(); await traceRequests(); await sweepRequests(); await pollReplies(); };
  catchUp();
  const vis = () => { if (document.visibilityState === "visible") pollReplies(); };
  const onl = () => setTimeout(catchUp, 1500);
  const t = setInterval(vis, 30000);
  document.addEventListener("visibilitychange", vis); window.addEventListener("online", onl);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); window.removeEventListener("online", onl); };
}
// Close-by-expense needs the expense's id. Online: insert and read it back. Offline: queue with a
// tmp id; the drain remaps it inside the queued request upsert, and this listener fixes the local copy.
async function insertExpenseWithId(row) {
  const T = "cost_management_expenses";
  const queue = () => {
    const tempId = newTempId();
    const res = appendOutbox([{ table: T, op: "insert", row, tempId }]);
    return res.ok ? { ok: true, queued: true, id: tempId } : res;
  };
  const existing = readOutbox();
  if (!existing) return { ok: false, error: OUTBOX_READ_ERROR };
  if (!navigator.onLine || existing.some((o) => o.table === T)) return queue();
  try {
    const { data, error } = await supabase.from(T).insert(row).select("id").single();
    if (error) return netError(error.message) ? queue() : { ok: false, error: error.message };
    return { ok: true, id: data.id };
  } catch (e) { return netError(e.message) ? queue() : { ok: false, error: e.message }; }
}
window.addEventListener(OUTBOX_EVT, () => {
  getRequests().forEach((r) => { if (isTmpExp(r.expense_id) && TEMP_IDS[r.expense_id] != null) updateRequest(r.id, { expense_id: TEMP_IDS[r.expense_id] }); });
});
window.cm.requests = { list: getRequests, hub: reqHub, trace: traceRequests, poll: pollReplies, sync: syncRequests };

// ═══════════════════════════════════════════
//  STOP LOGGING — dwell-detected stops, filled in whenever you have time
//
//  Detection is browser geolocation only: free, unlimited, no Google. A stop
//  is NAMED from your own pins (area spots + location triggers) or stays an
//  "unknown stop" showing its coordinates — no Places lookup is ever fired,
//  so an automatic collector costs nothing. Stops live in localStorage and
//  persist until logged or dismissed (they survive reloads and offline use).
// ═══════════════════════════════════════════
const STOPS_KEY = "cm_stops", STOP_CFG_KEY = "cm_stop_cfg", STOPS_EVT = "cm-stops-changed", STOP_BLOCKS_KEY = "cm_stop_blocks";
// Per-category dwell minutes, seeded from the triage decision: konbini 1,
// supermarket 5, clothing 10, restaurant 20. Categories not listed here use
// cfg.defaultMinutes (4). Every real category is editable in Smart → Places.
const STOP_CAT_SEED = { "Convenience": 1, "Konbini": 1, "コンビニ": 1, "Supermarket": 5, "Asian shop": 5, "Café": 5, "Cafe": 5, "Clothing": 10, "Shopping": 10, "Restaurant": 20, "Daily need stuffs": 4 };
const STOP_CFG_DEFAULT = { enabled: true, defaultMinutes: 4, radius: 70, perCat: {}, cats: {}, unknown: true, blockRadius: 80, autoShops: false };
// Stops are opt-in per category. Only categories you actually walk into and stand
// in are seeded on — Housing, Medical, Gifts, Transportation and the like are places
// you pay FOR, not places a dwell means anything, so they stay off unless switched on.
const stopCatOn = (name, cfg) => { const o = (cfg.cats || {})[name]; return o == null ? STOP_CAT_SEED[name] != null : !!o; };
const getStopCfg = () => { try { return { ...STOP_CFG_DEFAULT, ...(JSON.parse(localStorage.getItem(STOP_CFG_KEY)) || {}) }; } catch (e) { return { ...STOP_CFG_DEFAULT }; } };
const setStopCfg = (c) => { try { localStorage.setItem(STOP_CFG_KEY, JSON.stringify(c)); } catch (e) {} enqueue({ table: "cost_management_stop_settings", op: "upsert", row: { cfg: c, updated_at: new Date().toISOString() }, onConflict: "user_id" }); };
const stopMinutesFor = (cat, cfg) => {
  const per = cfg.perCat || {};
  if (cat && per[cat] != null && per[cat] !== "") return Math.max(0, Number(per[cat]));
  if (cat && STOP_CAT_SEED[cat] != null) return STOP_CAT_SEED[cat];
  return Number(cfg.defaultMinutes) || 4;
};
const getStops = () => { try { const a = JSON.parse(localStorage.getItem(STOPS_KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
// Keep the tail only: logged/dismissed rows are history, not a queue.
const writeStops = (list) => { try { localStorage.setItem(STOPS_KEY, JSON.stringify(list.slice(-150))); } catch (e) {} window.dispatchEvent(new Event(STOPS_EVT)); };
const pushStop = (s) => { const l = getStops(); if (l.some((x) => x.id === s.id)) return; const row = { ...s, updatedAt: Date.now() }; l.push(row); writeStops(l); enqueue({ table: "cost_management_stops", op: "upsert", row: stopToRow(row), onConflict: "user_id,id" }); };
const updateStop = (id, patch) => { const p = { ...patch, updatedAt: Date.now() }; writeStops(getStops().map((x) => (x.id === id ? { ...x, ...p } : x))); const full = getStops().find((x) => x.id === id); if (full) enqueue({ table: "cost_management_stops", op: "upsert", row: stopToRow(full), onConflict: "user_id,id" }); };
const hhmm = (ms) => { const d = new Date(ms); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()); };
const stopMins = (s) => Math.max(1, Math.round(((s.endedAt || Date.now()) - s.startedAt) / 60000));
const stopCoords = (s) => Number(s.lat).toFixed(4) + ", " + Number(s.lng).toFixed(4);
// "Never here" list: places YOU pointed at, one tap on the stop in front of you.
// Nothing is ever added automatically — no auto-learning of ignored places.
const getStopBlocks = () => { try { const a = JSON.parse(localStorage.getItem(STOP_BLOCKS_KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const writeStopBlocks = (l) => { try { localStorage.setItem(STOP_BLOCKS_KEY, JSON.stringify(l.slice(-60))); } catch (e) {} window.dispatchEvent(new Event(STOPS_EVT)); };
const addStopBlock = (pos, label) => { const b = { id: "b" + Date.now(), lat: Number(pos.lat), lng: Number(pos.lng), label: label || null, ts: Date.now() }; writeStopBlocks([...getStopBlocks(), b]); enqueue({ table: "cost_management_stop_blocks", op: "upsert", row: { id: b.id, lat: b.lat, lng: b.lng, label: b.label }, onConflict: "user_id,id" }); };
// ── Branch list: which outlet of a shop a stop was at (Dec 13). One row per outlet you
// confirmed: a shop picked in "Find shops near me", or a branch picked or typed on a stop.
// Nothing is added without your pick. A later stop within BRANCH_MATCH_M of exactly one saved
// outlet is named with it, with no lookup; two or more that close and you choose, never a guess.
// Local copy first (cm_branches); cost_management_branches (migrations/021) keeps devices in
// step. Until 021 runs the list stays on this device and nothing else changes.
const BRANCHES_KEY = "cm_branches", BRANCHES_EVT = "cm-branches-changed", BRANCH_TABLE = "cost_management_branches", BRANCH_MATCH_M = 100;
let branchServerOff = false;
const branchKey = (b) => (b.place_id ? "p:" + b.place_id : "n:" + captureText(b.shop) + "|" + captureText(b.branch));
const getBranches = () => { try { const a = JSON.parse(localStorage.getItem(BRANCHES_KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const writeBranches = (l) => { try { localStorage.setItem(BRANCHES_KEY, JSON.stringify(l.slice(-500))); } catch (e) {} window.dispatchEvent(new Event(BRANCHES_EVT)); };
const coordNum = (v) => (v == null || v === "" ? NaN : Number(v)); // Number(null) is 0, a real place
const branchPos = (p) => ({ lat: coordNum(p && p.lat), lng: coordNum(p && p.lng) });
// Same outlet = same place id, or the same shop + branch label within 150 m. A repeat bumps visits.
function branchMerge(list, b, now = Date.now()) {
  const region = b.region || "JPY";
  const i = list.findIndex((x) => (x.region || "JPY") === region && (
    (b.place_id && x.place_id === b.place_id) ||
    (captureText(x.shop) === captureText(b.shop) && captureText(x.branch) === captureText(b.branch) && distanceMeters(branchPos(x), branchPos(b)) <= 150)));
  if (i < 0) {
    const row = { id: "br" + now.toString(36) + Math.random().toString(36).slice(2, 6), region, shop: b.shop, branch: b.branch || "", place_id: b.place_id || null,
      lat: Number(b.lat), lng: Number(b.lng), source: b.source || "stop", visits: 1, lastSeen: now, updatedAt: now };
    return { list: [...list, row], row, added: true };
  }
  const cur = list[i];
  const row = { ...cur, place_id: cur.place_id || b.place_id || null, branch: cur.branch || b.branch || "", visits: (cur.visits || 1) + 1, lastSeen: now, updatedAt: now };
  const out = list.slice(); out[i] = row;
  return { list: out, row, added: false };
}
// Saved outlets within reach of a position, nearest first.
function branchesNear(pos, branches, region, radius = BRANCH_MATCH_M) {
  const p = branchPos(pos);
  if (!captureCoordinates(p)) return [];
  return (branches || []).filter((b) => (b.region || "JPY") === (region || "JPY") && captureCoordinates(branchPos(b)))
    .map((b) => ({ ...b, _d: Math.round(distanceMeters(p, branchPos(b))) }))
    .filter((b) => b._d <= radius).sort((a, b) => a._d - b._d);
}
// One saved outlet in reach names the stop; none or several → nothing is picked for you.
const branchAuto = (near) => (near && near.length === 1 ? near[0] : null);
const branchToRow = (b) => ({ id: b.id, region: b.region || "JPY", shop: b.shop, branch: b.branch || "", place_id: b.place_id || null, lat: b.lat, lng: b.lng,
  source: b.source || "stop", visits: b.visits || 1, last_seen_at: new Date(b.lastSeen || Date.now()).toISOString(), updated_at: new Date(b.updatedAt || Date.now()).toISOString() });
const rowToBranch = (r) => ({ id: r.id, region: r.region || "JPY", shop: r.shop, branch: r.branch || "", place_id: r.place_id || null, lat: Number(r.lat), lng: Number(r.lng),
  source: r.source || "stop", visits: r.visits || 1, lastSeen: Date.parse(r.last_seen_at) || 0, updatedAt: Date.parse(r.updated_at) || 0 });
const branchServerMissing = (error) => { if (!missingTable(error && error.message)) return false; if (!branchServerOff) console.warn("branches stay on this device — run migrations/021_branches.sql"); branchServerOff = true; return true; };
// Direct upsert, never the outbox: a missing 021 table must not block other queued writes.
async function pushBranch(row) {
  if (branchServerOff || !navigator.onLine || !row) return;
  try {
    const { error } = await supabase.from(BRANCH_TABLE).upsert(branchToRow(row), { onConflict: "user_id,id" });
    if (error && !branchServerMissing(error)) console.warn("[branches] save failed", error.message);
  } catch (e) { console.warn("[branches] save failed", e && e.message); }
}
function saveBranch(b) {
  if (!b || !String(b.shop || "").trim() || !captureCoordinates(branchPos(b))) return null;
  const { list, row } = branchMerge(getBranches(), { ...b, shop: String(b.shop).trim(), branch: String(b.branch || "").trim() });
  writeBranches(list);
  pushBranch(row);
  return row;
}
// Pull: union by id, newest change wins; local rows the server lacks (or has older) are pushed.
async function syncBranches() {
  if (branchServerOff || !navigator.onLine) return;
  let res;
  try { res = await supabase.from(BRANCH_TABLE).select("*"); } catch (e) { return; }
  if (res.error) { branchServerMissing(res.error); return; }
  const byId = {}, server = {};
  getBranches().forEach((b) => { byId[b.id] = b; });
  (res.data || []).forEach((r) => { const b = rowToBranch(r); server[b.id] = b; const cur = byId[b.id]; if (!cur || (b.updatedAt || 0) >= (cur.updatedAt || 0)) byId[b.id] = b; });
  writeBranches(Object.values(byId));
  for (const b of Object.values(byId)) if (!server[b.id] || (b.updatedAt || 0) > (server[b.id].updatedAt || 0)) await pushBranch(b);
}
function useBranches() {
  const [list, setList] = useState(getBranches);
  useEffect(() => { const h = () => setList(getBranches()); window.addEventListener(BRANCHES_EVT, h); return () => window.removeEventListener(BRANCHES_EVT, h); }, []);
  return list;
}
// ── HUBS (migrations/023) · your own groups of areas, the same on every device ──
// An area is in one hub at most. Saved here first (cm_hubs_v1:<sign-in>), then in cost_management_hubs: "unsent" and
// "gone" hold what the server hasn't confirmed, so a change made offline, or before 023 runs, is never lost.
// "copied" hubs come from the names typed in Favourites before this version. Another device may have typed the same
// name, so they are matched by name with the server's hubs before being sent, never sent blind.
const HUB_TABLE = "cost_management_hubs", HUBS_EVT = "cm-hubs-changed", HUB_NAME_MAX = 80;
let hubUser = "", hubServerOff = false, hubSyncBusy = false, hubSyncAgain = false, hubSyncTimer = null, hubSyncLast = 0, hubEdits = 0;
const hubStoreKey = (uid) => "cm_hubs_v1:" + uid;
const cleanHub = (h) => (h && typeof h === "object" && h.id && String(h.name || "").trim() ? { id: String(h.id), region: h.region || "JPY", name: String(h.name).trim().slice(0, HUB_NAME_MAX), areaIds: [...new Set((Array.isArray(h.areaIds) ? h.areaIds : []).map(String))], updatedAt: Number(h.updatedAt) || 0, ...(h.copied ? { copied: true } : {}) } : null);
function readHubs(uid = hubUser) {
  let v = null; try { v = JSON.parse(localStorage.getItem(hubStoreKey(uid)) || "null"); } catch (e) {}
  const map = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  return { list: (v && Array.isArray(v.list) ? v.list : []).map(cleanHub).filter(Boolean), unsent: map(v && v.unsent), gone: map(v && v.gone), copiedFrom: map(v && v.copiedFrom) };
}
function writeHubs(st, uid = hubUser) { try { localStorage.setItem(hubStoreKey(uid), JSON.stringify(st)); } catch (e) { return false; } window.dispatchEvent(new Event(HUBS_EVT)); return true; }
const hubToRow = (h) => ({ id: h.id, region: h.region, name: h.name, area_ids: h.areaIds, updated_at: new Date(h.updatedAt || Date.now()).toISOString() });
const rowToHub = (r) => cleanHub({ id: r.id, region: r.region, name: r.name, areaIds: r.area_ids, updatedAt: Date.parse(r.updated_at) });
// Once per region: hub names typed in Favourites on this device. The old copy is only read, never changed.
function copyOldHubNames(uid = hubUser) {
  const st = readHubs(uid), pre = "cm_favourites_v1:" + uid + ":", suf = ":locations"; let changed = false;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i); if (!k || !k.startsWith(pre) || !k.endsWith(suf)) continue;
    const region = k.slice(pre.length, -suf.length); if (!region || st.copiedFrom[region]) continue;
    let old; try { old = (JSON.parse(localStorage.getItem(k)) || {}).hubs; } catch (e) { continue; }
    if (!old || typeof old !== "object" || !Object.values(old).some((x) => typeof x === "string" && x.trim())) continue;
    const taken = new Set(st.list.filter((h) => h.region === region).flatMap((h) => h.areaIds));
    Object.entries(old).forEach(([areaId, raw]) => {
      const name = typeof raw === "string" ? raw.trim().slice(0, HUB_NAME_MAX) : ""; if (!name || taken.has(String(areaId))) return;
      taken.add(String(areaId));
      const same = st.list.find((h) => h.region === region && h.name === name);
      if (same) { same.areaIds.push(String(areaId)); same.updatedAt = Date.now(); st.unsent[same.id] = same.updatedAt; return; }
      const h = { id: newReqId(), region, name, areaIds: [String(areaId)], updatedAt: Date.now(), copied: true };
      st.list.push(h); st.unsent[h.id] = h.updatedAt;
    });
    st.copiedFrom[region] = Date.now(); changed = true;
  }
  return changed ? writeHubs(st, uid) : true;
}
// What the server holds + what this device hasn't sent yet. Pure, so it can be redone if you edit meanwhile.
function mergeHubs(st, rows) {
  const server = rows.map(rowToHub).filter((h) => h && !st.gone[h.id]), unsent = {}, list = [];
  const mine = st.list.filter((h) => st.unsent[h.id]), replaced = new Set(mine.filter((h) => !h.copied).map((h) => h.id));
  server.forEach((h) => { if (!replaced.has(h.id)) list.push(h); });
  mine.filter((h) => !h.copied).forEach((h) => { list.push(h); unsent[h.id] = st.unsent[h.id]; });
  mine.filter((h) => h.copied).forEach(({ copied, ...h }) => {
    const taken = new Set(list.filter((x) => x.region === h.region).flatMap((x) => x.areaIds)), free = h.areaIds.filter((a) => !taken.has(a));
    const i = list.findIndex((x) => x.region === h.region && x.name.toLowerCase() === h.name.toLowerCase());
    if (i < 0) { list.push({ ...h, areaIds: free }); unsent[h.id] = st.unsent[h.id]; return; }
    if (free.length) { list[i] = { ...list[i], areaIds: [...list[i].areaIds, ...free], updatedAt: Date.now() }; unsent[list[i].id] = list[i].updatedAt; }
  });
  return { ...st, list, unsent };
}
const hubOffNow = (msg) => { if (!missingTable(msg)) return false; if (!hubServerOff) { hubServerOff = true; console.warn("hubs stay on this device — run migrations/023_hubs.sql"); window.dispatchEvent(new Event(HUBS_EVT)); } return true; };
// Through the app's one write path: direct when online, in the queue when offline. Confirmed → no longer unsent.
async function sendHub(id, uid = hubUser) {
  if (hubServerOff || uid !== hubUser) return;
  const st = readHubs(uid), at = st.unsent[id], gone = st.gone[id], h = st.list.find((x) => x.id === id);
  if (!gone && (!at || !h || h.copied)) return;
  const r = await writeThrough(gone ? { table: HUB_TABLE, op: "delete", match: { id } } : { table: HUB_TABLE, op: "upsert", row: hubToRow(h), onConflict: "id" });
  if (!r.ok) { if (!hubOffNow(r.error)) console.warn("[hubs] save failed", r.error); return; }
  if (r.queued || uid !== hubUser) return;
  const now = readHubs(uid); // only what was sent is confirmed: a newer edit stays unsent
  if (gone && now.gone[id] === gone) delete now.gone[id]; else if (!gone && now.unsent[id] === at) delete now.unsent[id]; else return;
  hubEdits++; // a read started before this landed would miss it
  writeHubs(now, uid);
}
const hubsQueued = () => getOutbox().some((o) => o.table === HUB_TABLE);
async function syncHubs() {
  const uid = hubUser;
  if (!uid || hubServerOff || !navigator.onLine || hubsQueued()) return;
  if (hubSyncBusy) { hubSyncAgain = true; return; }
  hubSyncBusy = true; hubSyncLast = Date.now();
  try {
    for (let i = 0; i < 4; i++) {
      const { data: s } = await supabase.auth.getSession(), edits = hubEdits;
      if (!s || !s.session || !s.session.user || s.session.user.id !== uid) return;
      const res = await supabase.from(HUB_TABLE).select("*");
      if (res.error) { if (!hubOffNow(res.error.message)) console.warn("[hubs] read failed", res.error.message); return; }
      if (uid !== hubUser) return;
      if (edits !== hubEdits) continue; // you changed a hub while this was read: read again
      const st = readHubs(uid), next = mergeHubs(st, res.data || []);
      if (JSON.stringify(next) !== JSON.stringify(st) && !writeHubs(next, uid)) return;
      for (const id of [...Object.keys(next.gone), ...Object.keys(next.unsent)]) await sendHub(id, uid);
      return;
    }
  } catch (e) { console.warn("[hubs] sync failed", e && e.message); }
  finally { hubSyncBusy = false; if (hubSyncAgain) { hubSyncAgain = false; syncHubsSoon(); } }
}
const syncHubsSoon = (ms = 800) => { clearTimeout(hubSyncTimer); hubSyncTimer = setTimeout(syncHubs, ms); };
// On opening, on coming back (at most once a minute), on reconnecting and once queued changes have gone out. No timer in between.
function startHubSync(uid) {
  hubUser = uid; copyOldHubNames(); window.dispatchEvent(new Event(HUBS_EVT));
  let queued = hubsQueued();
  const online = () => syncHubsSoon(), back = () => { if (document.visibilityState === "visible" && Date.now() - hubSyncLast > 60000) syncHubsSoon(); };
  const sent = () => { const q = hubsQueued(); if (queued && !q) syncHubsSoon(); queued = q; };
  window.addEventListener("online", online); window.addEventListener(OUTBOX_EVT, sent); document.addEventListener("visibilitychange", back);
  syncHubs();
  return () => { clearTimeout(hubSyncTimer); window.removeEventListener("online", online); window.removeEventListener(OUTBOX_EVT, sent); document.removeEventListener("visibilitychange", back); };
}
// Your edits. An area picked here leaves the hub it was in. Returns "" or what to tell you.
function saveHub({ id, region, name, areaIds }) {
  const st = readHubs(), nm = String(name || "").trim().slice(0, HUB_NAME_MAX), now = Date.now(), ids = [...new Set((areaIds || []).map(String))];
  if (!nm) return "Give the hub a name.";
  if (st.list.some((h) => h.id !== id && h.region === region && h.name.toLowerCase() === nm.toLowerCase())) return `You already have a hub called ${nm}.`;
  const hubId = id || newReqId(), changed = [hubId], old = st.list.find((h) => h.id === hubId);
  st.list = st.list.map((h) => { if (h.id === hubId || h.region !== region || !h.areaIds.some((a) => ids.includes(a))) return h; changed.push(h.id); return { ...h, areaIds: h.areaIds.filter((a) => !ids.includes(a)), updatedAt: now }; });
  const h = { ...(old || {}), id: hubId, region, name: nm, areaIds: ids, updatedAt: now };
  st.list = old ? st.list.map((x) => (x.id === hubId ? h : x)) : [...st.list, h];
  changed.forEach((x) => { st.unsent[x] = now + hubEdits / 1e6; });
  hubEdits++;
  if (!writeHubs(st)) return "This device couldn't save the hub. Free some space and try again.";
  sendHubs(changed); return "";
}
function deleteHub(id) {
  const st = readHubs(), h = st.list.find((x) => x.id === id); if (!h) return "";
  st.list = st.list.filter((x) => x.id !== id); delete st.unsent[id]; if (!h.copied) st.gone[id] = Date.now();
  hubEdits++;
  if (!writeHubs(st)) return "This device couldn't save that. Free some space and try again.";
  sendHubs([id]); return "";
}
async function sendHubs(ids) { for (const id of ids) await sendHub(id); if (readHubs().list.some((h) => h.copied)) syncHubsSoon(); }
function useHubs() {
  const { currency } = useTheme();
  const read = () => ({ ...readHubs(), off: hubServerOff });
  const [st, setSt] = useState(read);
  useEffect(() => { const h = () => setSt(read()); h(); window.addEventListener(HUBS_EVT, h); return () => window.removeEventListener(HUBS_EVT, h); }, []);
  return useMemo(() => {
    const hubs = st.list.filter((h) => h.region === currency).sort((a, b) => a.name.localeCompare(b.name)), ofArea = {};
    [...hubs].sort((a, b) => a.updatedAt - b.updatedAt).forEach((h) => h.areaIds.forEach((a) => { ofArea[a] = h.name; }));
    return { hubs, ofArea, off: st.off, waiting: Object.keys(st.unsent).length + Object.keys(st.gone).length };
  }, [st, currency]);
}
// ── Search near a hub or area: one point each, so one search each ──
// An area is searched at its own position; one saved without a position uses the middle of its spots.
function areaPoint(area, pins) {
  const own = branchPos(area); if (captureCoordinates(own)) return own;
  return middleOf((pins || []).filter((p) => p.areaId === String(area.id)).map(branchPos).filter(captureCoordinates));
}
const middleOf = (pts) => (pts.length ? { lat: pts.reduce((s, p) => s + p.lat, 0) / pts.length, lng: pts.reduce((s, p) => s + p.lng, 0) / pts.length } : null);
const HUB_EDGE_M = 100; // a little past the outermost area, so the shops around it count too
function searchPlaces(hubs, areas, pins) {
  const at = new Map(areas.map((a) => [String(a.id), areaPoint(a, pins)]));
  const near = (kind, id, name, pt, reach) => (pt ? { key: kind + ":" + id, kind, name, ...pt, reach } : null);
  return [...hubs.map((h) => { const pts = h.areaIds.map((a) => at.get(a)).filter(Boolean), c = middleOf(pts); return near("hub", h.id, h.name, c, c ? Math.round(Math.max(...pts.map((p) => distanceMeters(c, p)))) + (pts.length > 1 ? HUB_EDGE_M : 0) : 0); }),
    ...areas.map((a) => near("area", String(a.id), a.name, at.get(String(a.id)), 0))].filter(Boolean);
}
// The hub service searches 300 m with no words, 750 m with words, or 3 km. A hub wider than 300 m is asked for "shops".
function nearSearch(place, query = "", wider = false, kind = "") {
  const all = !query && place.reach > 300;
  return [all ? "shops" : query, wider || (!!(all || query) && place.reach > 750), { reuse: true, kind: all ? "shops" : kind, all, near: place }];
}
function useSearchPlaces() {
  const { favouriteAreas = [], stopPins = [] } = useTheme();
  const { hubs } = useHubs();
  return useMemo(() => searchPlaces(hubs, favouriteAreas, stopPins), [hubs, favouriteAreas, stopPins]);
}
function HubsCard({ onFind }) {
  const { theme, inputStyle, currency, favouriteAreas = [], favouriteAreaStatus = "ready" } = useTheme();
  const { hubs, ofArea, off, waiting } = useHubs();
  const places = useSearchPlaces();
  const [form, setForm] = useState(null), [err, setErr] = useState(""); // form: { id, name, areaIds }
  const nameOf = new Map(favouriteAreas.map((a) => [String(a.id), a.name]));
  const btn = { minHeight: 44, padding: "9px 13px", borderRadius: 10, border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.text, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" };
  const main = { ...btn, width: "100%", background: theme.primary, color: "#fff", border: "none" };
  const close = () => { setForm(null); setErr(""); };
  const save = () => { const e = saveHub({ ...form, region: currency }); if (e) setErr(e); else close(); };
  const remove = (h) => { if (confirm(`Delete the hub ${h.name}?\n\nIts areas and your entries stay as they are.`)) { const e = deleteHub(h.id); setErr(e); if (!e) setForm(null); } };
  const edit = () => (
    <div data-hub-form style={{ borderTop: `1px solid ${theme.cardBorder}`, padding: "12px 0" }}>
      <input aria-label="Hub name" placeholder="Hub name, e.g. Musashi-Urawa" maxLength={HUB_NAME_MAX} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ ...inputStyle, fontSize: 16, minHeight: 44, width: "100%" }}/>
      <div style={{ fontSize: 12.5, color: theme.textMuted, margin: "10px 0 6px" }}>Which areas are in this hub?</div>
      {!favouriteAreas.length && <div style={{ fontSize: 12.5, color: theme.textMuted }}>{favouriteAreaStatus === "loading" ? "Loading your areas…" : favouriteAreaStatus === "error" ? "Your areas couldn't load. You can add them later." : "No areas yet. Add one under Areas below."}</div>}
      {favouriteAreas.map((a) => { const id = String(a.id), on = form.areaIds.includes(id), other = ofArea[id] && !(form.id && (hubs.find((h) => h.id === form.id) || { areaIds: [] }).areaIds.includes(id)) ? ofArea[id] : ""; return (
        <label key={id} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, fontSize: 14, color: theme.text, cursor: "pointer" }}>
          <input type="checkbox" checked={on} onChange={() => setForm({ ...form, areaIds: on ? form.areaIds.filter((x) => x !== id) : [...form.areaIds, id] })} style={{ width: 20, height: 20, margin: 0, flexShrink: 0 }}/>
          <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{a.name}{other && <span style={{ display: "block", fontSize: 11.5, color: theme.textMuted }}>{on ? `Moves here from ${other}` : `In ${other}`}</span>}</span>
        </label>); })}
      {err && <p role="alert" style={{ fontSize: 12.5, color: theme.danger, margin: "8px 0 0" }}>{err}</p>}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button type="button" onClick={close} style={{ ...btn, flex: 1 }}>Cancel</button>
        <button type="button" onClick={save} disabled={!form.name.trim()} style={{ ...main, flex: 1, opacity: form.name.trim() ? 1 : 0.5 }}>Save hub</button>
      </div>
      {form.id && <button type="button" onClick={() => remove(hubs.find((h) => h.id === form.id) || form)} style={{ ...btn, width: "100%", marginTop: 8, background: "transparent", color: theme.danger }}>Delete hub</button>}
    </div>
  );
  return (
    <section data-places="hubs" aria-label="Hubs" style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: "14px 16px", marginBottom: 14 }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>Hubs</div>
      <div style={{ fontSize: 12, color: theme.textMuted, margin: "2px 0 8px" }}>A hub is a group of your areas, like a station and the shops around it.</div>
      {hubs.map((h) => { const names = h.areaIds.map((a) => nameOf.get(a)).filter(Boolean), at = places.find((p) => p.key === "hub:" + h.id); return form && form.id === h.id ? <div key={h.id}>{edit()}</div> : (
        <div key={h.id} data-hub={h.name} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 0", borderTop: `1px solid ${theme.cardBorder}` }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#fff", overflowWrap: "anywhere" }}>{h.name}</div>
            <div style={{ fontSize: 12, color: theme.textMuted, overflowWrap: "anywhere" }}>{names.join(" · ") || (h.areaIds.length && favouriteAreaStatus !== "ready" ? "Areas not loaded" : "No areas yet")}{names.length > 0 && !at ? " · no position saved yet" : ""}</div>
          </div>
          <button type="button" aria-label={`Edit hub ${h.name}`} onClick={() => { setErr(""); setForm({ id: h.id, name: h.name, areaIds: h.areaIds }); }} style={{ ...btn, background: "transparent", color: theme.primary, border: "none", padding: "9px 6px" }}>Edit</button>
          <button type="button" aria-label={`Find shops near ${h.name}`} disabled={!at} onClick={() => onFind(at.key)} style={{ ...btn, whiteSpace: "nowrap", opacity: at ? 1 : 0.45 }}>Find shops here</button>
        </div>); })}
      {form && !form.id ? edit() : <button type="button" onClick={() => { setErr(""); setForm({ id: null, name: "", areaIds: [] }); }} style={{ ...main, marginTop: 8 }}>+ Add hub</button>}
      {err && !form && <p role="alert" style={{ fontSize: 12.5, color: theme.danger }}>{err}</p>}
      {(off || waiting > 0) && hubs.length + waiting > 0 && <div role="status" style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 8 }}>{off ? "Kept on this device for now. Your hubs aren't shared with your other devices yet." : "Saved on this device. Sharing with your other devices…"}</div>}
    </section>
  );
}
// Smart > Places: everything about where you go, in one list.
function SmartPlacesView({ allExpenses, onFind, onPendingSpots }) {
  const { theme, reloadAreas } = useTheme();
  const places = useSearchPlaces(), head = { fontSize: 15, fontWeight: 700, color: "#fff", margin: "4px 2px 8px" };
  return (
    <div className="cm-fade" style={{ maxWidth: 680, margin: "0 auto" }}>
      <HubsCard onFind={onFind}/>
      <section data-places="areas" aria-label="Areas" style={{ marginBottom: 14 }}><div style={head}>Areas</div><ShopAreasPanel allExpenses={allExpenses} onPending={onPendingSpots} onChanged={reloadAreas} canFind={(id) => places.some((p) => p.key === "area:" + id)} onFind={(id) => onFind("area:" + id)}/></section>
      <section data-places="stops" aria-label="Stop logging"><StopSettings/></section>
      <section data-places="triggers" aria-label="Payment triggers"><div style={head}>Payment triggers</div><LocationTriggersView/></section>
    </div>
  );
}

// ── SHARED PATTERNS SETTINGS (migrations/022) · the same groups, trips and answers on every device ──
// Each setting is saved here first, then merged item by item with the shared copy. "base" is the last copy both
// sides agreed on: an item missing here but in base was removed here; one missing in base is new. So changes made
// on two devices, even offline, are both kept. Only the same item changed on both sides is a clash: the later wins.
// Which groups are picked right now, the period and Chain/Branch stay per device. No expense is read or written.
const VIEW_SYNC_TABLE = "cost_management_view_settings", VIEW_SYNC_META = "cost_management_view_sync", VIEW_SYNCED_EVT = "cm-view-synced", VIEW_SYNC_STATE_EVT = "cm-view-sync-state";
const viewStable = (v) => (Array.isArray(v) ? "[" + v.map(viewStable).join(",") + "]" : v && typeof v === "object" ? "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + viewStable(v[k])).join(",") + "}" : JSON.stringify(v === undefined ? null : v));
// A starting group you never changed is made again from its category on each device, so it isn't shared.
const viewPlainGroup = (g) => g.id.startsWith("cat:") && !g.parent && g.name === g.id.slice(4, 44);
const VIEW_SETTINGS = {
  groups: { store: GROUPS_KEY, parts: { groups: "id", cats: "map", shops: "map", entries: "map", views: "id" }, empty: {},
    read: () => { const { pick, ...st } = getGroups(); return { ...st, groups: st.groups.filter((g) => !viewPlainGroup(g)) }; },
    write: (v) => {
      const cur = getGroups(), groups = [...v.groups], has = (id) => groups.some((g) => g.id === id);
      cur.groups.forEach((g) => { if (viewPlainGroup(g) && !has(g.id)) groups.push(g); });
      v.groups.forEach((g) => { if (g.parent.startsWith("cat:") && !has(g.parent)) groups.push({ id: g.parent, name: g.parent.slice(4, 44), parent: "" }); });
      return setGroups(cleanGroups({ ...v, groups, pick: cur.pick }), true);
    } },
  trips: { store: PATTERN_TRIPS_KEY, parts: { list: "id" }, empty: {}, read: () => ({ list: getTrips() }), write: (v) => setTrips(v.list, true) },
  matches: { store: PLACES_KEY, parts: { same: "item", diff: "item", addr: "map" }, empty: {}, read: getPlaceMatches, write: (v) => setPlaceMatches(cleanPlaceMatches(v), true) },
  leave: { store: PATTERN_LEAVE_KEY, parts: { types: "item", cats: "item", shops: "item", places: "item", ids: "item" }, empty: DEFAULT_PATTERN_LEAVE,
    read: getPatternLeaveOut, write: (v) => { const { places, ...rest } = v; return setPatternLeaveOut(places.length ? v : rest, true); } },
};
const viewItems = (kind, v) => new Map(kind === "map" ? Object.entries(v && typeof v === "object" && !Array.isArray(v) ? v : {})
  : (Array.isArray(v) ? v : []).filter((x) => x != null && (kind !== "id" || x.id)).map((x) => [kind === "id" ? String(x.id) : viewStable(x), x]));
const viewShape = (parts, v) => Object.fromEntries(Object.entries(parts).map(([p, kind]) => { const m = viewItems(kind, v && v[p]); return [p, kind === "map" ? Object.fromEntries(m) : [...m.values()]]; }));
// The same items, whatever their order.
const viewSame = (parts, a, b) => Object.entries(parts).every(([p, kind]) => { const x = viewItems(kind, a && a[p]), y = viewItems(kind, b && b[p]); return x.size === y.size && [...x].every(([k, v]) => y.has(k) && viewStable(v) === viewStable(y.get(k))); });
// mine / theirs against base. The shared order comes first, then what is new here.
function viewMerge(parts, base, mine, theirs, mineLater) {
  return Object.fromEntries(Object.entries(parts).map(([p, kind]) => {
    const b = viewItems(kind, base && base[p]), m = viewItems(kind, mine && mine[p]), t = viewItems(kind, theirs && theirs[p]), out = new Map();
    const s = (x, k) => (x.has(k) ? viewStable(x.get(k)) : "");
    [...new Set([...t.keys(), ...m.keys()])].forEach((k) => {
      const from = s(m, k) === s(t, k) || s(m, k) === s(b, k) ? t : s(t, k) === s(b, k) ? m : !b.has(k) || (m.has(k) && t.has(k)) ? (mineLater ? m : t) : m.has(k) ? m : t;
      if (from.has(k)) out.set(k, from.get(k));
    });
    return [p, kind === "map" ? Object.fromEntries(out) : [...out.values()]];
  }));
}
function getViewSyncMeta() { try { const m = JSON.parse(localStorage.getItem(VIEW_SYNC_META) || "null") || {}; return { uid: String(m.uid || ""), base: m.base && typeof m.base === "object" ? m.base : {}, at: m.at && typeof m.at === "object" ? m.at : {} }; } catch (e) { return { uid: "", base: {}, at: {} }; } }
function setViewSyncMeta(m) { try { localStorage.setItem(VIEW_SYNC_META, JSON.stringify(m)); return true; } catch (e) { return false; } }
const viewReadable = (name) => { try { const s = localStorage.getItem(VIEW_SETTINGS[name].store); return s != null && !!JSON.parse(s); } catch (e) { return false; } };
const viewNow = (name) => viewShape(VIEW_SETTINGS[name].parts, VIEW_SETTINGS[name].read());
let viewSyncState = "", viewSyncBusy = null, viewSyncAgain = false, viewSyncTimer = null, viewSyncLast = 0;
const setViewSyncState = (s) => { if (s === viewSyncState) return; viewSyncState = s; window.dispatchEvent(new Event(VIEW_SYNC_STATE_EVT)); };
const syncViewSoon = (ms = 1500) => { clearTimeout(viewSyncTimer); viewSyncTimer = setTimeout(() => { syncViewSettings(); }, ms); };
// A setting changed on this device: note when (it decides a clash), and share it a moment later.
function noteViewChange(name) {
  const m = getViewSyncMeta(); if (viewReadable(name) && viewSame(VIEW_SETTINGS[name].parts, viewNow(name), m.base[name] || VIEW_SETTINGS[name].empty)) return;
  setViewSyncMeta({ ...m, at: { ...m.at, [name]: Date.now() } }); syncViewSoon();
}
// One setting: merge, save the shared copy if this device adds something, then take the result here.
// Throws the server's error.
async function syncViewSetting(name, first) {
  const S = VIEW_SETTINGS[name]; let row = first;
  for (let tries = 0; tries < 4; tries++) {
    const meta = getViewSyncMeta(), mine = viewNow(name), at = Number(meta.at[name]) || 0;
    // A lost or damaged copy here is not "you removed everything": without a base nothing counts as removed.
    const base = viewReadable(name) && meta.base[name] ? meta.base[name] : S.empty, start = viewReadable(name) ? mine : viewShape(S.parts, S.empty);
    const theirs = row ? viewShape(S.parts, row.value) : viewShape(S.parts, base);
    const merged = viewMerge(S.parts, base, start, theirs, at > (row ? Date.parse(row.updated_at) || 0 : 0));
    if (!viewSame(S.parts, merged, row ? theirs : S.empty)) {
      const next = { value: merged, updated_at: new Date(at || Date.now()).toISOString() }, t = supabase.from(VIEW_SYNC_TABLE);
      const r = row ? await t.update({ ...next, rev: row.rev + 1 }).eq("key", name).eq("rev", row.rev).select("key") : await t.insert({ ...next, key: name, rev: 1 }).select("key");
      if (r.error && r.error.code !== "23505") throw r.error;
      if (r.error || !(r.data || []).length) { // another device saved in between: read it and merge again
        const again = await supabase.from(VIEW_SYNC_TABLE).select("key,value,rev,updated_at").eq("key", name);
        if (again.error) throw again.error; row = (again.data || [])[0] || null; continue;
      }
    }
    // Anything you changed here while that was being saved is kept, and shared next.
    const cur = viewReadable(name) ? viewNow(name) : start, next = viewMerge(S.parts, start, cur, merged, true), changed = !viewSame(S.parts, next, viewNow(name));
    // If this phone can't store it, keep the old base. Otherwise the missing items would look removed next time.
    if (changed && S.write(next) === false) throw new Error("storage");
    const m = getViewSyncMeta(); setViewSyncMeta({ ...m, base: { ...m.base, [name]: merged } });
    if (!viewSame(S.parts, next, merged)) viewSyncAgain = true;
    // Refresh the screen at once, so the next tap builds on what just arrived.
    if (changed) window.dispatchEvent(new Event(VIEW_SYNCED_EVT));
    return;
  }
  viewSyncAgain = true;
}
function syncViewSettings() {
  if (viewSyncState === "off") return Promise.resolve();
  if (viewSyncBusy) { viewSyncAgain = true; return viewSyncBusy; }
  if (!navigator.onLine) { setViewSyncState("offline"); return Promise.resolve(); }
  viewSyncAgain = false; viewSyncLast = Date.now();
  viewSyncBusy = (async () => {
    try {
      const { data: s } = await supabase.auth.getSession(), uid = s && s.session && s.session.user && s.session.user.id;
      if (!uid) return;
      const meta = getViewSyncMeta();
      if (meta.uid && meta.uid !== uid) { setViewSyncState("other"); return; } // never mix two people's settings
      const res = await supabase.from(VIEW_SYNC_TABLE).select("key,value,rev,updated_at");
      if (res.error) throw res.error;
      if (!meta.uid) setViewSyncMeta({ ...getViewSyncMeta(), uid });
      for (const name of Object.keys(VIEW_SETTINGS)) await syncViewSetting(name, (res.data || []).find((r) => r.key === name) || null);
      setViewSyncState("on");
    } catch (e) {
      if (missingTable(e && e.message)) { console.warn("Patterns settings stay on this device — run migrations/022_view_settings.sql"); setViewSyncState("off"); }
      else { console.warn("[patterns] sharing settings failed", e && e.message); setViewSyncState(navigator.onLine ? "error" : "offline"); }
    } finally {
      viewSyncBusy = null;
      if (viewSyncAgain && viewSyncState === "on") syncViewSoon();
    }
  })();
  return viewSyncBusy;
}
// On opening, on coming back to Cost (at most once a minute) and when the connection returns. No timer runs in between.
function startViewSync() {
  const change = (e) => noteViewChange(e.detail), online = () => syncViewSoon(500), back = () => { if (document.visibilityState === "visible" && Date.now() - viewSyncLast > 60000) syncViewSoon(500); };
  window.addEventListener(VIEW_CHANGE_EVT, change); window.addEventListener("online", online); document.addEventListener("visibilitychange", back);
  syncViewSettings();
  return () => { clearTimeout(viewSyncTimer); window.removeEventListener(VIEW_CHANGE_EVT, change); window.removeEventListener("online", online); document.removeEventListener("visibilitychange", back); };
}
const VIEW_SYNC_TEXT = {
  on: "Your groups, saved views, trips and answers are the same on every device you sign in to.",
  off: "Your groups, saved views, trips and answers are kept on this device for now. They aren't shared with your other devices yet.",
  offline: "You're offline. Your changes are saved on this device and will be shared when you're back online.",
  error: "Your changes are saved on this device, but couldn't be shared just now. Cost will try again.",
  other: "The groups and answers on this device were made with another sign-in, so they aren't shared.",
};
function ViewSyncNote() {
  const { theme } = useTheme();
  const [s, setS] = useState(viewSyncState);
  useEffect(() => { const h = () => setS(viewSyncState); h(); window.addEventListener(VIEW_SYNC_STATE_EVT, h); return () => window.removeEventListener(VIEW_SYNC_STATE_EVT, h); }, []);
  return VIEW_SYNC_TEXT[s] ? <div data-view-sync={s} role="status" style={{ fontSize: 11.5, color: s === "error" || s === "other" ? theme.warning : theme.textMuted, margin: "0 2px 10px" }}>{VIEW_SYNC_TEXT[s]}</div> : null;
}
// ── END SHARED PATTERNS SETTINGS

// Past entries logged from a stop with only the shop name. A stop is tied to ONE entry only when
// the day, the shop (when the stop knows it) and the log time (within 10 min) all agree; then a
// saved branch of that shop within reach of the stop is offered. Several branches → you choose.
function branchBackfillProposals(expenses, stops, branches, region) {
  const out = [], used = new Set();
  const seen = new Set(), rows = (expenses || []).filter((e) => e && e.id != null && !seen.has(e.id) && seen.add(e.id));
  for (const s of stops || []) {
    if (s.status !== "logged" || !captureCoordinates(branchPos(s)) || (s.region || "JPY") !== (region || "JPY")) continue;
    if (!s.shop && !s.loggedAt) continue; // nothing to tie the stop to one entry
    const day = ymdLocal(new Date(s.startedAt));
    const cands = rows.filter((e) => !used.has(e.id) && e.date === day && !String(e.place_name || "").trim() &&
      (!s.shop || e.shop === s.shop) &&
      (!s.loggedAt || (e.created_at && Math.abs(Date.parse(e.created_at) - s.loggedAt) <= 600000)));
    if (cands.length !== 1) continue;
    const e = cands[0];
    const options = branchesNear(s, (branches || []).filter((b) => b.shop === e.shop), region);
    if (!options.length) continue;
    used.add(e.id);
    out.push({ id: e.id, expense: e, stop: s, options, pick: options.length === 1 ? 0 : null });
  }
  return out;
}
// Spend per shop, split by branch, for shops with at least one entry that names its branch.
function branchBreakdown(rows, limit = 5) {
  const m = new Map();
  for (const r of rows || []) {
    const shop = String(r.shop || "").trim(); if (!shop || r._tripSummary || r._leg) continue;
    const s = m.get(shop) || { shop, total: 0, named: 0, branches: new Map() };
    const amt = Number(r.amount) || 0, name = String(r.place_name || "").trim();
    s.total += amt; if (name) s.named += 1;
    const b = s.branches.get(name) || { name: name || "No branch saved", total: 0, visits: 0, none: !name };
    b.total += amt; b.visits += 1; s.branches.set(name, b); m.set(shop, s);
  }
  return [...m.values()].filter((s) => s.named > 0).sort((a, b) => b.total - a.total).slice(0, limit)
    .map((s) => ({ shop: s.shop, total: s.total, branches: [...s.branches.values()].sort((a, b) => (a.none - b.none) || b.total - a.total) }));
}
const removeStopBlock = (id) => { writeStopBlocks(getStopBlocks().filter((b) => b.id !== id)); enqueue({ table: "cost_management_stop_blocks", op: "delete", match: { id } }); };
const blockedAt = (pos, cfg) => { const R = Number((cfg || getStopCfg()).blockRadius) || 80; return getStopBlocks().find((b) => distanceMeters(pos, b) <= R) || null; };
// ── Find shops at stops automatically (Smart → Places → Stop logging; OFF unless you switch it on) ──
// A new open stop that no saved shop or branch names gets ONE lookup at its own coordinates,
// through hubPlacesNearby (each call counts against the monthly limit, even a failed one).
// The answer is a pick list only: nothing is saved until you log the stop. The suggestions stay
// on this device (stop.nearbyShops / shopsLookedUpAt never go into stopToRow).
// No lookup when: the switch is off · the stop already has a shop · one or more saved branches
// are within 100 m (one names the stop, several ask you) · the spot is on the Never here list ·
// the same spot (150 m) was looked up in the last 30 days (that answer is reused) · 10 automatic
// lookups already ran today (Japan time) · the phone is offline or the app is not on screen ·
// the monthly limit was reached this month.
const STOP_SHOP_SPOTS_KEY = "cm_stop_shop_spots", STOP_SHOP_AUTO_KEY = "cm_stop_shop_auto";
const STOP_SHOP_DAY_MAX = 10, STOP_SHOP_SPOT_M = 150, STOP_SHOP_SPOT_MS = 30 * 86400000, STOP_SHOP_SPOT_MAX = 200;
const jstDay = (t) => new Date(t + 9 * 3600000).toISOString().slice(0, 10); // midnight Japan time
const getStopShopAuto = () => { try { const v = JSON.parse(localStorage.getItem(STOP_SHOP_AUTO_KEY)); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
const setStopShopAuto = (v) => { try { localStorage.setItem(STOP_SHOP_AUTO_KEY, JSON.stringify(v)); } catch (e) {} };
const stopShopCappedNow = (now = Date.now()) => getStopShopAuto().cappedMonth === jstDay(now).slice(0, 7);
const getStopShopSpots = () => { try { const a = JSON.parse(localStorage.getItem(STOP_SHOP_SPOTS_KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const rememberStopShopSpot = (pos, results, now) => { try { localStorage.setItem(STOP_SHOP_SPOTS_KEY, JSON.stringify([...getStopShopSpots(), { lat: pos.lat, lng: pos.lng, t: now, results }].slice(-STOP_SHOP_SPOT_MAX))); } catch (e) {} };
// Change a stop on this device only: not queued for sync and updatedAt left alone.
const patchStopLocal = (id, patch) => writeStops(getStops().map((x) => (x.id === id ? { ...x, ...patch } : x)));
// A hub answer → the stop's pick list: shop, branch, its own coordinates, distance, category guess.
function stopShopSuggestions(res, pos, catalogue, allExpenses, validCats) {
  const places = (res.candidates || []).filter((c) => c && typeof c === "object").map((c) => ({ ...c, place_types: Array.isArray(c.types) ? c.types : [], source: "google" }));
  return rankCaptureShops(places, catalogue, "", pos, 300).filter((c) => captureCoordinates(c)).map((c) => {
    const p = capturePlace(c, allExpenses, catalogue);
    const inf = inferCategory(p.shop, allExpenses, c.place_types || [], validCats);
    return { shop: p.shop, branch: p.place_name || "", place_id: p.place_id, lat: c.lat, lng: c.lng, _d: c.distance_m, known: c.known, cat: inf && inf.category, ...(c.address ? { address: c.address } : {}) };
  });
}
// env: { cfg, branches, now, online, visible, lookup(pos) → hub reply, suggest(res, pos) → list }
async function autoFindStopShops(stop, env) {
  const { cfg, now } = env;
  if (!cfg || !cfg.autoShops) return { status: "off" };
  if (!stop || stop.status !== "open" || stop.shop || stop.shopsLookedUpAt) return { status: "skip" };
  const pos = branchPos(stop);
  if (!captureCoordinates(pos)) return { status: "skip" };
  const near = branchesNear(pos, env.branches || [], stop.region || "JPY");
  if (near.length) return { status: near.length === 1 ? "named" : "ask" };
  if (blockedAt(pos, cfg)) return { status: "blocked" };
  const spot = getStopShopSpots().filter((x) => now - x.t >= 0 && now - x.t < STOP_SHOP_SPOT_MS && distanceMeters(pos, x) <= STOP_SHOP_SPOT_M)
    .sort((a, b) => distanceMeters(pos, a) - distanceMeters(pos, b))[0];
  if (spot) {
    const shops = (spot.results || []).map((r) => ({ ...r, _d: captureCoordinates(r) ? Math.round(distanceMeters(pos, r)) : r._d })).sort((a, b) => a._d - b._d);
    patchStopLocal(stop.id, { nearbyShops: shops, shopsLookedUpAt: now });
    return { status: "reused", shops };
  }
  if (stopShopCappedNow(now)) return { status: "capped-month" };
  const day = jstDay(now), auto = getStopShopAuto(), n = auto.day === day ? Number(auto.n) || 0 : 0;
  if (n >= STOP_SHOP_DAY_MAX) return { status: "daily" };
  if (!env.online) return { status: "offline" };
  if (!env.visible) return { status: "hidden" };
  // Counted before the call: the hub takes its unit before asking Google, even if this fails.
  setStopShopAuto({ ...auto, day, n: n + 1 });
  patchStopLocal(stop.id, { shopsLookedUpAt: now });
  let res;
  try { ({ res } = await env.lookup(pos)); } catch (e) { return { status: "failed" }; }
  if (res && res.status === "capped") { setStopShopAuto({ ...getStopShopAuto(), cappedMonth: day.slice(0, 7) }); return { status: "capped" }; }
  if (!res || !Array.isArray(res.candidates)) return { status: "failed" };
  const shops = env.suggest(res, pos).sort((a, b) => a._d - b._d);
  rememberStopShopSpot(pos, shops, now);
  patchStopLocal(stop.id, { nearbyShops: shops, shopsLookedUpAt: now });
  return { status: "looked", shops };
}
const stopDayLabel = (s) => { const d = new Date(s.startedAt), t = new Date(); const sameDay = ymdLocal(d) === ymdLocal(t);
  return sameDay ? "today" : `${WEEKDAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth() + 1]}`; };
// Nearest pin whose own radius contains the position. Pins are free to match — pure maths.
const matchPin = (pos, pins) => {
  let best = null, bestD = Infinity;
  (pins || []).forEach((p) => { const d = distanceMeters(pos, p); if (d <= (p.radius || 200) && d < bestD) { best = p; bestD = d; } });
  return best ? { ...best, _d: Math.round(bestD) } : null;
};

// The panel: every unlogged stop, oldest first, each one an amount away from being an expense.
// Nearest saved shop pin within 400 m, even outside its own radius — a memory jog
// for an unnamed stop, never an answer: it only offers the shop, it doesn't pick it.
const nearestShopPin = (pos, pins) => {
  let best = null, bestD = 400;
  (pins || []).forEach((p) => { if (!p.shop) return; const d = distanceMeters(pos, p); if (d <= bestD) { best = p; bestD = d; } });
  return best ? { shop: best.shop, d: Math.round(bestD / 10) * 10 } : null;
};
const stopMapUrl = (s) => "https://www.google.com/maps/search/?api=1&query=" + Number(s.lat).toFixed(6) + "," + Number(s.lng).toFixed(6);

// ── "Shopped here? Add it to Cost" (Akatsuki R077) ──
// Akatsuki's phone notification opens Cost with the stay in the address:
//   ?ak=shop_prompt&device=<device>&since=<stay start, UTC with microseconds>   (both percent-encoded)
// (hub_visit=<device>|<since> is read too.) Cost finds that stay in the hub and adds it to
// "Stops to log", so the usual picker (branches in reach, PR #44) asks which shop it was.
// Nothing is saved until you log it. A quiet note, and nothing else, when you're signed out,
// the stay can't be found, it began more than 3 hours ago, it's a Never-here place, or Cost's
// own stop prompt already asked about the same visit.
const SHOP_PROMPT_MAX_AGE_MS = 3 * 3600000, SHOP_PROMPT_SAME_M = 100, SHOP_PROMPT_SLACK_MS = 15 * 60000;
function readShopPromptLink(search) {
  let p; try { p = new URLSearchParams(search || ""); } catch (e) { return null; }
  const ours = p.get("ak") === "shop_prompt", legacy = p.has("hub_visit");
  if (!ours && !legacy) return null;
  let device = null, since = null;
  if (ours) { device = p.get("device"); since = p.get("since"); }
  else { const v = p.get("hub_visit") || "", i = v.lastIndexOf("|"); if (i > 0) { device = v.slice(0, i); since = v.slice(i + 1); } }
  device = device && device.trim(); since = since && since.trim();
  if (!device || !since || !Number.isFinite(Date.parse(since))) return { bad: true };
  return { device, since };
}
function stripShopPromptLink() {
  try {
    const u = new URL(window.location.href);
    if (u.searchParams.get("ak") === "shop_prompt") ["ak", "device", "since"].forEach((k) => u.searchParams.delete(k));
    u.searchParams.delete("hub_visit");
    window.history.replaceState(window.history.state, "", u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "") + u.hash);
  } catch (e) {}
}
const hubStopId = (link) => "hv" + Date.parse(link.since) + ":" + String(link.device).slice(0, 60);
// env: { signedIn, now, region, stops, blocked(pos) → bool, name(pos) → pin|null, lookup(device, since) → stay|null }
// A stay is { since, until, last_seen_at, lat, lng, place_label, anchor_label }.
async function resolveShopPrompt(link, env) {
  if (!link) return null;
  if (link.bad) return { status: "bad", note: "That link from Akatsuki couldn't be read." };
  if (!env.signedIn) return { status: "signed-out", note: "Sign in to Cost to log that stay." };
  const start = Date.parse(link.since);
  if (env.now - start > SHOP_PROMPT_MAX_AGE_MS) return { status: "old", note: "That stay was more than 3 hours ago, so Cost didn't open it." };
  let stay;
  try { stay = await env.lookup(link.device, link.since); } catch (e) { return { status: "unreachable", note: "Couldn't reach the hub to find that stay." }; }
  if (!stay || !captureCoordinates(branchPos(stay))) return { status: "not-found", note: "Cost couldn't find that stay." };
  const pos = { lat: Number(stay.lat), lng: Number(stay.lng) };
  if (env.blocked(pos)) return { status: "blocked", note: "That's a place you marked Never here, so Cost won't ask." };
  const id = hubStopId(link);
  const end = Date.parse(stay.until || stay.last_seen_at || "") || null;
  // Don't ask twice: Cost's own stop prompt for the same visit (same place, overlapping time).
  const same = (env.stops || []).find((s) => s.id === id || (captureCoordinates(branchPos(s)) && distanceMeters(branchPos(s), pos) <= SHOP_PROMPT_SAME_M
    && s.startedAt <= (end || env.now) + SHOP_PROMPT_SLACK_MS && (s.endedAt || s.startedAt) >= start - SHOP_PROMPT_SLACK_MS));
  if (same) return same.status === "open" ? { status: "open-existing", stop: same } : { status: "asked", note: "Cost already asked about this stay." };
  const pin = env.name ? env.name(pos) : null;
  return { status: "new", stop: { id, region: env.region || "JPY", lat: pos.lat, lng: pos.lng, startedAt: start, endedAt: end, status: "open",
    shop: pin ? pin.shop : null, category: pin ? pin.category : null, place: pin ? pin.shop : null,
    near: stay.place_label || stay.anchor_label || null, pinned: !!pin, source: "hub" } };
}
// The stay, read the way Cost already reads the hub: akatsuki_visits_recent by (device, since) as
// Akatsuki's contract says, then the stay's position from akatsuki_visits (as the Meals view does).
async function hubStayLookup(device, since) {
  const r = await supabase.from("akatsuki_visits_recent").select("device,since,until,place_label,anchor_label").eq("device", device).eq("since", since).limit(1);
  if (r.error) throw r.error;
  const row = (r.data || [])[0]; if (!row) return null;
  const v = await supabase.from("akatsuki_visits").select("lat,lng,last_seen_at,until").eq("device", device).eq("since", since).is("merged_into", null).limit(1);
  if (v.error) throw v.error;
  const at = (v.data || [])[0]; if (!at) return null;
  return { ...row, lat: at.lat, lng: at.lng, last_seen_at: at.last_seen_at, until: at.until != null ? at.until : row.until };
}

// ── ONE SHOP, ONE BRANCH (step 5) · the suggestion shared by Find near me, Stops to log and adding by hand ──
// The shop and branch you joined ("Same shop, keep as one") that a nearby result belongs to, or null.
// A result with no branch says only which chain it is, so it never counts as one place.
function placeOfResult(places, c) {
  if (!places || !places.groups) return null;
  const byPid = c.place_id ? places.groups.filter((g) => g.pids.includes(c.place_id)) : [];
  if (byPid.length) return byPid.length === 1 && !byPid[0].bare ? byPid[0] : null;
  if (!captureText(c.branch)) return null;
  const hit = new Set([...places.leaves.values()].filter((l) => l.region === (c.region || "JPY") && captureText(l.shop) === captureText(c.shop) && captureText(l.branch) === captureText(c.branch)).map((l) => places.ofKey(l.key)));
  return hit.size === 1 ? [...hit][0] : null;
}
// Nearby rows with joined names shown once, under the name you kept. Rows far apart stay separate.
function joinNearbyRows(rows, places, placeOf) {
  const out = [], at = new Map();
  rows.forEach((c) => {
    const p = placeOf(c), g = placeOfResult(places, p), kept = g && captureText(p.shop) === captureText(g.main.shop) && captureText(p.branch) === captureText(g.main.branch);
    const i = g && at.has(g.id) ? at.get(g.id) : -1;
    if (i < 0 || !captureCoordinates(c) || !captureCoordinates(out[i].c) || distanceMeters(c, out[i].c) > PLACE_FAR_M) { if (g && i < 0) at.set(g.id, out.length); out.push({ c, kept }); return; }
    const best = kept && !out[i].kept ? c : out[i].c, less = best === c ? out[i].c : c;
    out[i] = { c: { ...best, known: best.known || less.known, priority: Math.max(best.priority, less.priority) }, kept: kept || out[i].kept };
  });
  return out.map((x) => x.c);
}
function usePlaces(expenses) {
  const { shops } = useTheme();
  const branches = useBranches();
  const [matches, setMatches] = useState(getPlaceMatches);
  useEffect(() => { const h = () => setMatches(getPlaceMatches()); window.addEventListener(PLACES_EVT, h); return () => window.removeEventListener(PLACES_EVT, h); }, []);
  return useMemo(() => buildPlaces(expenses, branches, shops, matches), [expenses, branches, shops, matches]);
}
// "You already have this branch". Only a tap uses it; "different" is remembered so it isn't asked again.
function PlaceHint({ places, q, here = null, onUse, disabled = false }) {
  const { theme } = useTheme();
  const s = useMemo(() => suggestPlaces(places, q, here), [places, q.shop, q.branch, q.place_id, q.address, q.lat, q.lng, here]);
  if (!s.best) return null;
  const b = s.best, what = b.bare ? "shop" : "branch", btn = { borderRadius: 9, padding: "8px 11px", fontSize: 12, fontWeight: 650, cursor: "pointer", minHeight: 38, fontFamily: "inherit" };
  const facts = [b.d != null ? `${b.d} m away` : "", b.count ? patN(b.count, "entry", "entries") : "", b.last ? `last on ${patDayLabel(b.last)}` : ""].filter(Boolean).join(" · ");
  return (
    <div data-place-hint={b.label} style={{ border: `1px solid ${theme.primary}`, background: theme.primaryGlow, borderRadius: 10, padding: 10, margin: "0 0 10px" }}>
      <div style={{ fontSize: 11, color: theme.textMuted }}>{b.score >= 4 ? `You already have this ${what}` : `Is it this ${what} you already have?`}</div>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", overflowWrap: "anywhere" }}>{b.label}</div>
      {facts && <div style={{ fontSize: 11, color: theme.textMuted }}>{facts}</div>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
        <button type="button" disabled={disabled} onClick={() => onUse(b)} style={{ ...btn, border: "none", background: theme.primary, color: "#fff" }}>Use this {what}</button>
        <button type="button" disabled={disabled} onClick={() => setPlaceMatches(placeDiff(getPlaceMatches(), s.key, b.id))} style={{ ...btn, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.text }}>It's a different {what}</button>
      </div>
      {s.more.length > 0 && <div style={{ fontSize: 11, color: theme.textMuted, marginTop: 8 }}>Other matches: {s.more.map((g) => <button type="button" key={g.id} disabled={disabled} onClick={() => onUse(g)} style={{ background: "none", border: "none", color: "#60a5fa", padding: "4px 8px 4px 0", fontSize: 11.5, cursor: "pointer", fontFamily: "inherit" }}>{g.label}{g.d != null ? ` (${g.d} m)` : ""}</button>)}</div>}
    </div>
  );
}

// ── A DAY OF STOPS · each day's stops in time order, with the entry logged from each ──
// A view only. A stop keeps its shop but not the amount, so the amount is read from your entries, and an edited
// entry shows its new amount. The entry saved within minutes of logging the stop is the one; otherwise only a single
// possible entry is used. Two or more possible entries are never guessed between.
const STOP_LOG_MS = 10 * 60000;
function stopDay(stops, expenses, day, region) {
  const list = stops.filter((s) => !s.blocked && Number.isFinite(s.startedAt) && (s.region || "JPY") === region && ymdLocal(new Date(s.startedAt)) === day).sort((a, b) => a.startedAt - b.startedAt);
  const entries = expenses.filter((e) => e.date === day), used = new Set(), found = new Map();
  const logged = list.filter((s) => s.status === "logged"), at = (e) => (e._ts ? e._ts : Date.parse(e.created_at || "") || 0);
  const fits = (s) => entries.filter((e) => !used.has(e) && captureText(e.shop) === captureText(s.shop));
  const take = (s, e) => { used.add(e); found.set(s, e); };
  // Closest in time first, over the whole day, so one stop can't take another's entry.
  logged.flatMap((s) => (s.loggedAt || s.updatedAt ? fits(s).map((e) => ({ s, e, d: at(e) ? Math.abs(at(e) - (s.loggedAt || s.updatedAt)) : Infinity })) : [])).filter((x) => x.d <= STOP_LOG_MS).sort((a, b) => a.d - b.d)
    .forEach(({ s, e }) => { if (!found.has(s) && !used.has(e)) take(s, e); });
  logged.filter((s) => !found.has(s)).forEach((s) => { const c = fits(s); if (c.length === 1 && logged.filter((x) => !found.has(x) && captureText(x.shop) === captureText(s.shop)).length === 1) take(s, c[0]); });
  const rows = list.map((s) => ({ stop: s, entry: found.get(s) || null, kind: s.status === "logged" ? (found.has(s) ? "logged" : fits(s).length ? "several" : "missing") : s.status === "dismissed" ? "none" : "open" }));
  const sum = (a) => a.reduce((t, e) => t + (Number(e.amount) || 0), 0), other = entries.filter((e) => !used.has(e));
  return { rows, other, total: sum(entries), otherTotal: sum(other) };
}
const shiftDay = (iso, n) => { const d = dateOfIso(iso); d.setDate(d.getDate() + n); return ymdLocal(d); };
function StopDaySheet({ day, setDay, allExpenses = [], onFill, onClose }) {
  const { theme, currency, getCatIcon } = useTheme();
  const [stops, setStops] = useState(getStops);
  useEffect(() => { const h = () => setStops(getStops()); window.addEventListener(STOPS_EVT, h); return () => window.removeEventListener(STOPS_EVT, h); }, []);
  const v = useMemo(() => stopDay(stops, allExpenses, day, currency), [stops, allExpenses, day, currency]);
  const today = ymdToday(), d = dateOfIso(day);
  const btn = { minWidth: 44, minHeight: 44, borderRadius: 10, border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.text, fontFamily: "inherit", fontSize: 15, cursor: "pointer" };
  const dot = { logged: theme.success, open: theme.warning, none: theme.textDim, several: theme.warning, missing: theme.textDim };
  const note = { open: "Not logged yet", none: "Didn't spend", several: "Logged · more than one entry here that day, so no amount is shown", missing: "Logged · no matching entry found that day" };
  return (
    <Modal sheet onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <button type="button" aria-label="Day before" onClick={() => setDay(shiftDay(day, -1))} style={btn}>‹</button>
        <div style={{ flex: 1, minWidth: 0, textAlign: "center" }}>
          <div data-stop-day={day} style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{day === today ? "Today" : `${WEEKDAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth() + 1]}`}</div>
          <div style={{ fontSize: 12, color: theme.textMuted }}>{v.rows.length} {v.rows.length === 1 ? "stop" : "stops"} · {fmt(v.total)} spent that day</div>
        </div>
        <button type="button" aria-label="Day after" disabled={day >= today} onClick={() => setDay(shiftDay(day, 1))} style={{ ...btn, opacity: day >= today ? 0.35 : 1 }}>›</button>
        <button type="button" aria-label="Close" onClick={onClose} style={btn}>×</button>
      </div>
      {!v.rows.length && <p style={{ fontSize: 13, color: theme.textMuted, margin: "18px 0", textAlign: "center" }}>No stops noted on this day. Cost keeps your last 150 stops.</p>}
      <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {v.rows.map(({ stop: s, entry: e, kind }, i) => (
          <li key={s.id} data-stop-row={kind} style={{ display: "flex", gap: 10 }}>
            <span style={{ width: 44, flexShrink: 0, fontSize: 13, fontWeight: 700, color: theme.text, paddingTop: 1 }}>{hhmm(s.startedAt)}</span>
            <span aria-hidden="true" style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
              <span style={{ width: 11, height: 11, borderRadius: 6, marginTop: 4, background: kind === "logged" ? dot[kind] : "transparent", border: `2px solid ${dot[kind]}`, boxSizing: "border-box" }}/>
              {i < v.rows.length - 1 && <span style={{ flex: 1, width: 2, background: theme.cardBorder, margin: "3px 0 0" }}/>}
            </span>
            <span style={{ flex: 1, minWidth: 0, paddingBottom: 16 }}>
              <span style={{ display: "flex", gap: 10, justifyContent: "space-between" }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: kind === "none" ? theme.textMuted : "#fff", overflowWrap: "anywhere" }}>{e ? `${getCatIcon(e.category)} ${expenseShopLabel(e)}` : s.shop || s.place || "Unknown stop"}</span>
                {e && <strong style={{ fontSize: 14, color: "#fff", whiteSpace: "nowrap" }}>{fmt(e.amount)}</strong>}
              </span>
              <span style={{ display: "block", fontSize: 12, color: kind === "open" ? theme.warning : theme.textMuted, marginTop: 2 }}>{note[kind] ? note[kind] + " · " : ""}{s.endedAt ? `${stopMins(s)} min` : "still there"}{!s.shop && s.near ? ` · near ${s.near}` : ""}</span>
              {kind === "open" && onFill && <button type="button" onClick={onFill} style={{ ...btn, fontSize: 13, fontWeight: 600, padding: "0 14px", marginTop: 6, color: theme.primary }}>Fill in</button>}
            </span>
          </li>
        ))}
      </ol>
      {v.other.length > 0 && (
        <div data-stop-other style={{ borderTop: `1px solid ${theme.cardBorder}`, paddingTop: 10 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: theme.textMuted, marginBottom: 6 }}>Also added that day, not from a stop · {fmt(v.otherTotal)}</div>
          {v.other.map((e) => <div key={e.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, color: theme.text, padding: "4px 0" }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{getCatIcon(e.category)} {expenseShopLabel(e)}</span><span style={{ whiteSpace: "nowrap" }}>{fmt(e.amount)}</span></div>)}
        </div>
      )}
    </Modal>
  );
}

function StopsPanel({ stops, pins, branches = [], allExpenses = [], shopAreas = {}, onRemember, onLog, onDismiss, onBlock, onCheckDup, onClose }) {
  const { theme, shops, categories = [], currency, getCatIcon, getCatColor, inputStyle, openStopDay } = useTheme();
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [fadingId, setFadingId] = useState(null);
  const [err, setErr] = useState("");
  const [openList, setOpenList] = useState({});
  const [looks, setLooks] = useState({}); // stop id → { busy, results, msg } from a tapped "Find branch nearby"
  const catalogue = useMemo(() => captureCatalogue(allExpenses, shops), [allExpenses, shops]);
  const validCats = useMemo(() => categories.map((c) => c.name), [categories]);
  // Saved outlets in reach of each stop. Exactly one → filled in; several → the stop asks.
  const places = usePlaces(allExpenses);
  // Two saved names you joined as one branch count as one here, so the stop doesn't ask between them.
  const nearBy = useMemo(() => {
    const m = {}, one = (list) => { const seen = new Map(); list.forEach((b) => { const g = places.ofKey(placeLeafKey(b)), k = g ? g.id : b.id, cur = seen.get(k); if (!cur || (g && placeLeafKey(cur) !== g.id && placeLeafKey(b) === g.id)) seen.set(k, b); }); return [...seen.values()]; };
    stops.forEach((s) => { m[s.id] = one(branchesNear(s, branches, s.region || currency)); }); return m;
  }, [stops, branches, currency, places]);
  // A found shop you joined with a saved branch in this list is that branch, so it isn't listed again.
  const isJoined = (s, r, b) => { const g = placeOfResult(places, { ...r, region: s.region || currency }); return !!g && g === placeOfResult(places, { ...b, region: s.region || currency }); };
  const fromBranch = (b, kind) => ({ shop: b.shop, branch: b.branch || "", place_id: b.place_id || null, blat: Number(b.lat), blng: Number(b.lng), bkind: kind, bd: b._d, cat: b.cat || null, address: b.address || "" });
  const draftOf = (s) => {
    if (drafts[s.id]) return drafts[s.id];
    const auto = branchAuto(nearBy[s.id]);
    if (auto) return { amount: "", remember: true, saveBranch: true, ...fromBranch(auto, "saved") };
    return { shop: s.shop || "", amount: "", remember: true, saveBranch: true, branch: "", place_id: null, bkind: null };
  };
  // An unknown stop named with a shop: remember it only when the shop is in exactly one area.
  const spotFor = (s, shop) => { if (s.pinned || !shop || !onRemember) return null; const a = shopAreas[shop] || []; return { area: a.length === 1 ? a[0] : null, count: a.length }; };
  const setDraft = (s, patch) => setDrafts((p) => ({ ...p, [s.id]: { ...draftOf(s), ...patch } }));
  const pickBranch = (s, b, kind) => { setDraft(s, { ...fromBranch(b, kind), saveBranch: true }); setOpenList((p) => ({ ...p, [s.id]: false })); };
  const clearBranch = (s) => { setDraft(s, { branch: "", place_id: null, bkind: null, bd: null }); setOpenList((p) => ({ ...p, [s.id]: false })); };
  const catOf = (name) => { const sh = shops.find((x) => x.name === name); return sh ? sh.category : null; };
  const shopList = useMemo(() => [...shops].sort((a, b) => (b.is_favorite ? 1 : 0) - (a.is_favorite ? 1 : 0) || a.name.localeCompare(b.name)), [shops]);
  // The paid lookup runs only on this tap, at the stop's own coordinates (cached corners are free).
  const findBranch = async (s) => {
    if (looks[s.id] && looks[s.id].busy) return;
    setLooks((p) => ({ ...p, [s.id]: { busy: true } }));
    try {
      const pos = branchPos(s);
      const { res } = await hubPlacesNearby({ ...pos, mode: "cost_shops", query: "", wider: false });
      if (res && res.status === "capped") { setLooks((p) => ({ ...p, [s.id]: { msg: "Monthly lookup limit reached. Pick the shop and type the branch." } })); return; }
      if (!res || !Array.isArray(res.candidates)) { setLooks((p) => ({ ...p, [s.id]: { msg: (res && res.reason) || "Shop search is unavailable right now." } })); return; }
      const results = stopShopSuggestions(res, pos, catalogue, allExpenses, validCats);
      setLooks((p) => ({ ...p, [s.id]: { results, msg: results.length ? "" : "No shops found within 300 m of this stop." } }));
      setOpenList((p) => ({ ...p, [s.id]: true }));
    } catch (e) {
      setLooks((p) => ({ ...p, [s.id]: { msg: e && e.blocked ? "Shop search is offline." : "Couldn't search nearby shops." } }));
    }
  };
  const doLog = async (s) => {
    const dr = draftOf(s), amt = parseInt(dr.amount, 10);
    if (busyId || !dr.shop || !(amt > 0)) return;
    setBusyId(s.id); setErr("");
    const branch = String(dr.branch || "").trim();
    const res = await onLog(s, { shop: dr.shop, amount: amt, category: catOf(dr.shop) || dr.cat || s.category || "Other", place_name: branch || null, place_id: branch ? dr.place_id : null });
    setBusyId(null);
    if (!res || !res.ok) { setErr(res && res.msg ? res.msg : "Couldn't save that one."); return; }
    // A saved outlet counts the visit. A new one is kept only because you picked or typed it,
    // and only if the tick box stayed on. Lookup results keep the shop's own coordinates.
    if (branch && (dr.bkind === "saved" || dr.saveBranch !== false)) {
      const at = captureCoordinates(branchPos({ lat: dr.blat, lng: dr.blng })) ? { lat: dr.blat, lng: dr.blng } : branchPos(s);
      saveBranch({ region: s.region || currency, shop: dr.shop, branch, place_id: dr.place_id || null, ...at, source: dr.bkind === "lookup" ? "capture" : "stop" });
    }
    if (branch && dr.bkind === "lookup") rememberPlaceAddress(dr.place_id, dr.address);
    const sp = spotFor(s, dr.shop);
    if (sp && sp.area && dr.remember !== false) onRemember(s, dr.shop, sp.area);
    setFadingId(s.id); setTimeout(() => setFadingId(null), 300);
  };
  const logBtn = { flex: 1, padding: "9px 6px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: `linear-gradient(135deg,${theme.primary},${theme.accent})` };
  const dropBtn = { padding: "9px 12px", borderRadius: 9, cursor: "pointer", fontSize: 12, fontWeight: 600, color: theme.textMuted, background: "transparent", border: `1px solid ${theme.cardBorder}`, fontFamily: "inherit" };
  const linkBtn = { border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.primary, borderRadius: 7, padding: "5px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", minHeight: 30 };
  const optBtn = (on) => ({ display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", fontFamily: "inherit", color: theme.text, background: on ? theme.primaryGlow : "transparent", border: `1px solid ${on ? theme.primary : theme.cardBorder}`, borderRadius: 9, padding: "7px 10px", marginBottom: 5, cursor: "pointer", minHeight: 42 });
  return (
    <Modal sheet onClose={onClose}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", gap: 8 }}><Icon name="thumbtack" size={16}/>Stops to log</div>
          <div style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 3 }}>{stops.length} {stops.length === 1 ? "place" : "places"} you stopped at · tap Map to see where · just passing? "Didn't spend"</div>
          {openStopDay && <button type="button" onClick={() => openStopDay(ymdLocal(new Date(stops[stops.length - 1].startedAt)))} style={{ border: "none", background: "none", color: theme.primary, fontSize: 12.5, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", padding: "9px 0 2px" }}>See the whole day ›</button>}
        </div>
        <button onClick={onClose} style={{ border: "none", background: theme.inputBg, color: theme.textMuted, width: 30, height: 30, borderRadius: 15, fontSize: 17, cursor: "pointer", boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, flexShrink: 0 }}>×</button>
      </div>
      {err && <div style={{ fontSize: 11.5, color: theme.danger, marginBottom: 9 }}>{err}</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: "62vh", overflowY: "auto" }}>
        {stops.map((s) => {
          const dr = draftOf(s), busy = busyId === s.id, amt = parseInt(dr.amount, 10);
          const cat = catOf(dr.shop) || dr.cat || s.category;
          const col = getCatColor(cat);
          const ready = !!dr.shop && amt > 0;
          const dup = ready && onCheckDup ? onCheckDup(s, dr.shop, amt) : null;
          const near = s.pinned ? null : nearestShopPin(s, pins);
          const saved = nearBy[s.id] || [], tapped = looks[s.id] || {};
          // Shops found automatically at this stop (if switched on) are the pick list until you search yourself.
          const autoShops = !tapped.results && Array.isArray(s.nearbyShops) && s.nearbyShops.length ? s.nearbyShops : null;
          const look = autoShops ? { ...tapped, results: autoShops } : tapped;
          const choose = !dr.branch && saved.length > 1; // several saved outlets in reach: ask, never guess
          const showList = choose || (openList[s.id] != null ? openList[s.id] : (!!autoShops && !dr.shop));
          const hasBranch = !!String(dr.branch || "").trim();
          const isNew = hasBranch && dr.bkind !== "saved";
          return (
            <div key={s.id} className={fadingId === s.id ? "cm-fade-out" : undefined} style={{ borderRadius: 12, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${s.pinned || dr.bkind === "saved" ? theme.cardBorder : "rgba(245,158,11,0.35)"}`, padding: "11px 12px", opacity: busy ? 0.6 : 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}>
                <span style={{ width: 30, height: 30, borderRadius: 9, background: `${col}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>{cat ? getCatIcon(cat) : "📍"}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{hasBranch ? dr.shop + " · " + dr.branch : (s.place || "Unknown stop")}</div>
                  <div style={{ fontSize: 10.5, color: theme.textDim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{stopDayLabel(s)} {hhmm(s.startedAt)}{s.endedAt ? "–" + hhmm(s.endedAt) : ""} · {stopMins(s)} min · {s.pinned ? "pinned shop" : (s.near ? "near " + s.near : stopCoords(s))}</div>
                </div>
              </div>
              {hasBranch && !showList && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, padding: "7px 9px", borderRadius: 9, background: isNew ? "rgba(245,158,11,0.08)" : "rgba(16,185,129,0.08)", border: `1px solid ${isNew ? "rgba(245,158,11,0.4)" : "rgba(16,185,129,0.35)"}` }}>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 11, color: theme.textMuted }}>{dr.bkind === "saved" ? `Saved branch · ${dr.bd} m away` : dr.bkind === "lookup" ? `New branch · ${dr.bd} m away` : "New branch · typed by you"}</span>
                  <button onClick={() => setOpenList((p) => ({ ...p, [s.id]: true }))} disabled={busy} style={linkBtn}>Change</button>
                </div>
              )}
              {showList && (
                <div style={{ marginBottom: 7 }}>
                  <div style={{ fontSize: 11, color: choose ? theme.warning : theme.textMuted, fontWeight: choose ? 700 : 500, marginBottom: 5 }}>{choose ? `${saved.length} saved branches are close together. Which one?` : autoShops ? "Shops found near this stop · pick one, nothing is saved until you log" : "Which branch?"}</div>
                  {saved.map((b) => <button key={b.id} onClick={() => pickBranch(s, b, "saved")} disabled={busy} style={optBtn(dr.bkind === "saved" && branchKey(b) === branchKey(dr))}><span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 12.5, color: "#fff" }}>{b.shop}{b.branch ? " · " + b.branch : ""}</span><span style={{ fontSize: 10.5, color: theme.textMuted }}>{b._d} m · saved branch{b.visits > 1 ? ` · ${b.visits} visits` : ""}</span></span></button>)}
                  {(look.results || []).filter((r) => !saved.some((b) => (r.place_id && b.place_id === r.place_id) || isJoined(s, r, b))).map((r, i) => <button key={(r.place_id || r.shop) + i} onClick={() => pickBranch(s, r, "lookup")} disabled={busy} style={optBtn(dr.bkind === "lookup" && dr.place_id && dr.place_id === r.place_id)}><span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 12.5, color: "#fff" }}>{r.shop}{r.branch ? " · " + r.branch : ""}</span><span style={{ fontSize: 10.5, color: theme.textMuted }}>{r._d} m · {r.cat ? r.cat + " · " : ""}{r.known ? "a shop you use · " : ""}not saved yet</span></span></button>)}
                  <button onClick={() => clearBranch(s)} disabled={busy} style={optBtn(false)}><span style={{ fontSize: 12, color: theme.textMuted }}>None of these · pick the shop below</span></button>
                </div>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: theme.textMuted, marginBottom: 7, flexWrap: "wrap" }}>
                {!s.pinned && <a href={stopMapUrl(s)} target="_blank" rel="noopener noreferrer" style={{ border: `1px solid ${theme.cardBorder}`, color: theme.primary, borderRadius: 7, padding: "3px 9px", fontSize: 11, fontWeight: 600, textDecoration: "none", flexShrink: 0 }}>📍 Map ↗</a>}
                {!tapped.results && <button onClick={() => findBranch(s)} disabled={busy || tapped.busy} style={linkBtn}>{tapped.busy ? "Searching…" : autoShops ? "Search again" : "Find branch nearby"}</button>}
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{look.msg || (!hasBranch && near ? `≈ ${near.d} m from ${near.shop}` : "")}</span>
                {!hasBranch && near && dr.shop !== near.shop && <button onClick={() => setDraft(s, { shop: near.shop })} disabled={busy} style={{ ...linkBtn, flexShrink: 0 }}>Use</button>}
              </div>
              <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                <select value={dr.shop} onChange={(e) => setDraft(s, { shop: e.target.value, ...(e.target.value !== dr.shop ? { branch: "", place_id: null, bkind: null, bd: null, cat: null } : {}) })} disabled={busy} style={{ ...inputStyle, flex: 1, minWidth: 0, padding: "9px 10px", fontSize: 13 }}>
                  <option value="">Which shop?</option>
                  {dr.shop && !shopList.some((sh) => sh.name === dr.shop) && <option value={dr.shop}>{dr.shop}</option>}
                  {shopList.map((sh) => <option key={sh.id} value={sh.name}>{sh.name}</option>)}
                </select>
                <input type="number" inputMode="numeric" value={dr.amount} onChange={(e) => setDraft(s, { amount: e.target.value })} placeholder={CUR.symbol + " amount"} disabled={busy} style={{ ...inputStyle, width: 118, flexShrink: 0, padding: "9px 10px", fontSize: 13, fontWeight: 600 }} />
              </div>
              {dr.shop && dr.bkind !== "saved" && dr.bkind !== "lookup" && (
                <input aria-label="Branch" value={dr.branch || ""} onChange={(e) => setDraft(s, { branch: e.target.value, place_id: null, bkind: e.target.value.trim() ? "typed" : null, blat: null, blng: null })} placeholder="Branch (optional), e.g. Station East Exit" disabled={busy} style={{ ...inputStyle, width: "100%", padding: "8px 10px", fontSize: 13, marginBottom: 6 }} />
              )}
              {dr.shop && !showList && dr.bkind !== "saved" && <PlaceHint places={places} disabled={busy} here={branchPos(s)} q={{ region: s.region || currency, shop: dr.shop, branch: dr.branch, place_id: dr.place_id, address: dr.address, ...(dr.blat != null ? { lat: dr.blat, lng: dr.blng } : hasBranch ? branchPos(s) : {}) }}
                onUse={(g) => setDraft(s, { shop: g.shop, branch: g.branch, place_id: dr.place_id || g.pids[0] || null, cat: dr.cat || g.category || null, ...(g.pos ? { bkind: "saved", bd: Math.round(distanceMeters(branchPos(s), g.pos)), ...(dr.blat != null ? {} : { blat: g.pos.lat, blng: g.pos.lng }) } : { bkind: g.branch ? dr.bkind || "typed" : null }) })} />}
              {isNew && (
                <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, color: theme.textMuted, marginBottom: 6, cursor: "pointer" }}>
                  <input type="checkbox" checked={dr.saveBranch !== false} onChange={(e) => setDraft(s, { saveBranch: e.target.checked })} disabled={busy} style={{ margin: 0 }} />
                  <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Save {dr.branch} as a {dr.shop} branch for next time</span>
                </label>
              )}
              {(() => {
                const sp = spotFor(s, dr.shop); if (!sp) return null;
                if (!sp.area) return <div style={{ fontSize: 10.5, color: theme.textDim, marginBottom: 6 }}>Spot not saved: {dr.shop} {sp.count ? `is in ${sp.count} areas` : "isn't in an area"} — add it in Smart → Places to have stops here named.</div>;
                return (
                  <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, color: theme.textMuted, marginBottom: 6, cursor: "pointer" }}>
                    <input type="checkbox" checked={dr.remember !== false} onChange={(e) => setDraft(s, { remember: e.target.checked })} disabled={busy} style={{ margin: 0 }} />
                    <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Remember this spot for {dr.shop} ({sp.area.name})</span>
                  </label>
                );
              })()}
              {dup && <div style={{ fontSize: 10.5, fontWeight: 600, color: theme.warning, marginBottom: 6 }}>⚠ possible duplicate — {fmt(dup.amount)} at {dup.shop} already logged on {dup.date}</div>}
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => doLog(s)} disabled={busy || !ready} style={{ ...logBtn, opacity: ready ? 1 : 0.5, cursor: ready ? "pointer" : "not-allowed", background: dup ? theme.warning : logBtn.background, color: dup ? "#1a1000" : "#fff" }}>{dup ? "Log anyway" : "Log"}{ready && !dup ? " " + fmt(amt) : ""}</button>
                <button onClick={() => onDismiss(s)} disabled={busy} style={dropBtn}>Didn't spend</button>
                <button onClick={() => { if (confirm(`Never raise a stop here again?\n\n${s.place || "This place"} · ${stopCoords(s)}\n\nUndo it any time in Smart → Places.`)) onBlock(s); }} disabled={busy} title="Home, the office — somewhere you never spend" style={{ ...dropBtn, padding: "9px 11px" }}>Never here</button>
              </div>
            </div>
          );
        })}
      </div>
      <button onClick={onClose} style={{ width: "100%", marginTop: 14, padding: "11px", borderRadius: 11, border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.textMuted, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
        Close — keep them for later
      </button>
    </Modal>
  );
}

// Fill branches on past entries logged from a stop. Proposals only: nothing changes until you tap Fill.
function BranchBackfillPanel({ proposals, onDone, onClose }) {
  const { theme, inputStyle } = useTheme();
  const [list] = useState(proposals);
  const [picks, setPicks] = useState(() => Object.fromEntries(proposals.map((p) => [p.id, p.pick])));
  const [on, setOn] = useState(() => Object.fromEntries(proposals.map((p) => [p.id, p.pick != null])));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const chosen = list.filter((p) => on[p.id] && picks[p.id] != null);
  const fill = async () => {
    if (busy || !chosen.length) return;
    setBusy(true); setMsg("");
    let done = 0, failed = 0;
    for (const p of chosen) {
      const b = p.options[picks[p.id]];
      const res = await writeThrough({ table: "cost_management_expenses", op: "update", row: { place_name: b.branch || null, place_id: b.place_id || null }, match: { id: p.id } });
      if (res && res.ok) done += 1; else failed += 1;
    }
    setBusy(false);
    setMsg(`Filled ${done} ${done === 1 ? "entry" : "entries"}${failed ? ` · ${failed} couldn't be saved` : ""}.`);
    onDone && onDone();
  };
  return (
    <Modal sheet onClose={onClose}>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 4 }}>Fill branches on past stop entries</div>
      <div style={{ fontSize: 11.5, color: theme.textMuted, marginBottom: 12, lineHeight: 1.5 }}>Entries you logged from a stop with only the shop name. Each is matched by day, shop and log time to one stop, and that stop to a saved branch within {BRANCH_MATCH_M} m. Nothing changes until you tap Fill.</div>
      {!list.length && <div style={{ fontSize: 12.5, color: theme.textMuted, padding: "10px 0" }}>Nothing to fill yet. Save a few branches first (Find near me, or a branch picked on a stop), then check again.</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 7, maxHeight: "55vh", overflowY: "auto" }}>
        {list.map((p) => (
          <label key={p.id} style={{ display: "flex", gap: 9, alignItems: "flex-start", background: theme.inputBg, borderRadius: 10, padding: "9px 11px", cursor: "pointer" }}>
            <input type="checkbox" checked={!!on[p.id]} disabled={busy || picks[p.id] == null} onChange={(e) => setOn((o) => ({ ...o, [p.id]: e.target.checked }))} style={{ margin: "3px 0 0", width: 18, height: 18 }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12.5, color: "#fff" }}><span style={{ overflowWrap: "anywhere" }}>{p.expense.shop}</span><b>{fmt(Number(p.expense.amount))}</b></span>
              <span style={{ display: "block", fontSize: 10.5, color: theme.textDim }}>{p.expense.date} · stop {hhmm(p.stop.startedAt)}</span>
              {p.options.length === 1
                ? <span style={{ display: "block", fontSize: 11.5, color: theme.success, marginTop: 3 }}>→ {p.options[0].branch || "(no label)"} · {p.options[0]._d} m</span>
                : <select aria-label={`Branch for ${p.expense.shop} ${p.expense.date}`} value={picks[p.id] == null ? "" : String(picks[p.id])} disabled={busy}
                    onChange={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); setPicks((x) => ({ ...x, [p.id]: v })); setOn((o) => ({ ...o, [p.id]: v != null })); }}
                    style={{ ...inputStyle, marginTop: 5, padding: "7px 9px", fontSize: 13, width: "100%" }}>
                    <option value="">{p.options.length} branches close together · which one?</option>
                    {p.options.map((b, i) => <option key={b.id} value={i}>{b.branch || "(no label)"} · {b._d} m</option>)}
                  </select>}
            </span>
          </label>
        ))}
      </div>
      {msg && <div role="status" style={{ fontSize: 12, color: theme.success, marginTop: 10 }}>{msg}</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        {list.length > 0 && !msg && <button onClick={fill} disabled={busy || !chosen.length} style={{ flex: 1, padding: 11, borderRadius: 10, border: "none", cursor: chosen.length ? "pointer" : "not-allowed", opacity: chosen.length ? 1 : 0.5, fontSize: 13, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: theme.primary }}>{busy ? "Filling…" : `Fill ${chosen.length} ${chosen.length === 1 ? "entry" : "entries"}`}</button>}
        <button onClick={onClose} style={{ flex: list.length && !msg ? "none" : 1, padding: "11px 14px", borderRadius: 10, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{msg ? "Done" : "Close"}</button>
      </div>
    </Modal>
  );
}

// Settings block: switch, thresholds, and a test stop (GPS dwell can't be waited out in a preview).
function StopSettings() {
  const { theme, inputStyle, labelStyle, categories, simulateStop, stopStatus, stopPins, openBranchBackfill, openStopDay } = useTheme();
  const [cfg, setCfgState] = useState(getStopCfg);
  const [history, setHistory] = useState(() => getStops().filter((s) => s.status !== "open").length);
  const [blocks, setBlocks] = useState(getStopBlocks);
  const [picking, setPicking] = useState(false);
  // You can also block a place you aren't standing in: any pinned spot, or any stop
  // you've already seen. Nothing here is automatic — each entry is one deliberate tap.
  const blockable = useMemo(() => {
    const seen = new Set(), out = [];
    getStops().slice().reverse().forEach((s) => { const k = Number(s.lat).toFixed(3) + "," + Number(s.lng).toFixed(3); if (seen.has(k)) return; seen.add(k); out.push({ key: "s" + s.id, lat: s.lat, lng: s.lng, label: s.place || s.near || "Unnamed stop", sub: stopDayLabel(s) + " · " + stopCoords(s) }); });
    (stopPins || []).forEach((p, i) => { const k = Number(p.lat).toFixed(3) + "," + Number(p.lng).toFixed(3); if (seen.has(k)) return; seen.add(k); out.push({ key: "p" + i, lat: p.lat, lng: p.lng, label: p.shop || p.label || p.areaName || "Pinned spot", sub: "pinned · " + Number(p.lat).toFixed(4) + ", " + Number(p.lng).toFixed(4) }); });
    return out.filter((x) => !blockedAt(x)).slice(0, 25);
  }, [blocks, stopPins, picking]);
  useEffect(() => { const h = () => setBlocks(getStopBlocks()); window.addEventListener(STOPS_EVT, h); return () => window.removeEventListener(STOPS_EVT, h); }, []);
  useEffect(() => { const h = () => setHistory(getStops().filter((s) => s.status !== "open").length); window.addEventListener(STOPS_EVT, h); return () => window.removeEventListener(STOPS_EVT, h); }, []);
  const save = (patch) => { const n = { ...cfg, ...patch }; setCfgState(n); setStopCfg(n); };
  const savePer = (cat, v) => { const per = { ...(cfg.perCat || {}) }; if (v === "" || v == null) delete per[cat]; else per[cat] = Math.max(0, Number(v)); save({ perCat: per }); };
  const saveCat = (cat, on) => { const cats = { ...(cfg.cats || {}) }; if (on === (STOP_CAT_SEED[cat] != null)) delete cats[cat]; else cats[cat] = on; save({ cats }); };
  const clearHistory = () => writeStops(getStops().filter((s) => s.status === "open"));
  const num = { ...inputStyle, width: 74, padding: "7px 9px", fontSize: 13, textAlign: "center" };
  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: "14px 14px 12px", marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 4 }}>
        <Icon name="thumbtack" size={15} style={{ color: "#f59e0b" }}/>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff" }}>Stop logging</div>
          <div style={{ fontSize: 11, color: theme.textDim }}>Notices where you stay put, then waits for you to fill in the amount.</div>
        </div>
        <button onClick={() => save({ enabled: !cfg.enabled })} style={{ border: "none", cursor: "pointer", fontFamily: "inherit", borderRadius: 999, padding: "6px 13px", fontSize: 11.5, fontWeight: 700, flexShrink: 0, background: cfg.enabled ? theme.primary : theme.inputBg, color: cfg.enabled ? "#fff" : theme.textMuted, boxShadow: cfg.enabled ? "none" : `inset 0 0 0 1px ${theme.cardBorder}` }}>{cfg.enabled ? "On" : "Off"}</button>
      </div>
      <div style={{ fontSize: 10.5, color: theme.textDim, margin: "8px 0 12px", lineHeight: 1.5 }}>Names come from your pinned spots, triggers and saved branches. A stop at one saved branch is named with it; several close together and it asks. Unrecognised stops show their coordinates; "Find branch nearby" looks up shops when you tap it.</div>
      <div style={{ display: "flex", alignItems: "center", gap: 9, background: theme.inputBg, borderRadius: 10, padding: "8px 10px", marginBottom: 4 }}>
        <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, color: theme.text }}>Find shops at my stops automatically</span>
        <button aria-pressed={!!cfg.autoShops} aria-label="Find shops at my stops automatically" onClick={() => save({ autoShops: !cfg.autoShops })} style={{ border: "none", cursor: "pointer", fontFamily: "inherit", borderRadius: 999, padding: "4px 10px", fontSize: 10.5, fontWeight: 700, flexShrink: 0, background: cfg.autoShops ? theme.primary : "transparent", color: cfg.autoShops ? "#fff" : theme.textMuted, boxShadow: cfg.autoShops ? "none" : `inset 0 0 0 1px ${theme.cardBorder}` }}>{cfg.autoShops ? "On" : "Off"}</button>
      </div>
      <div style={{ fontSize: 10.5, color: theme.textDim, margin: "0 0 12px", lineHeight: 1.5 }}>A new stop that isn't at a saved shop looks up nearby shops once, so you can pick one when you log it. At most 10 a day; the same spot is not looked up twice in a month.</div>
      {cfg.autoShops && stopShopCappedNow() && <div role="status" style={{ fontSize: 10.5, color: theme.textMuted, margin: "-6px 0 12px" }}>This month's shop search limit is reached, so automatic finding is paused until next month.</div>}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 12 }}>
        <div><span style={labelStyle}>Default stay</span><div style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="number" min="0" value={cfg.defaultMinutes} onChange={(e) => save({ defaultMinutes: e.target.value })} style={num}/><span style={{ fontSize: 11.5, color: theme.textMuted }}>min</span></div></div>
        <div><span style={labelStyle}>Same-place radius</span><div style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="number" min="20" value={cfg.radius} onChange={(e) => save({ radius: e.target.value })} style={num}/><span style={{ fontSize: 11.5, color: theme.textMuted }}>m</span></div></div>
      </div>
      <span style={labelStyle}>Which categories make a stop</span>
      <div style={{ fontSize: 10.5, color: theme.textDim, margin: "-2px 0 8px", lineHeight: 1.5 }}>Only shops in the categories switched on here can raise a stop. Standing still at a Housing or Medical spot means nothing, so those stay off.</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 10 }}>
        {categories.map((c) => {
          const seeded = STOP_CAT_SEED[c.name];
          const val = (cfg.perCat || {})[c.name];
          const on = stopCatOn(c.name, cfg);
          return (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 9, background: theme.inputBg, borderRadius: 10, padding: "6px 10px", opacity: on ? 1 : 0.5 }}>
              <span style={{ fontSize: 15 }}>{c.icon}</span>
              <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, color: theme.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
              {on ? <><input type="number" min="0" value={val == null ? "" : val} onChange={(e) => savePer(c.name, e.target.value)} placeholder={String(seeded != null ? seeded : cfg.defaultMinutes)} style={{ ...num, width: 62, padding: "5px 7px" }}/>
                <span style={{ fontSize: 11, color: theme.textDim, width: 24 }}>min</span></>
                : <span style={{ fontSize: 11, color: theme.textDim, width: 90, textAlign: "right" }}>no stops</span>}
              <button onClick={() => saveCat(c.name, !on)} title={on ? "Stop noticing this category" : "Notice stops in this category"} style={{ border: "none", cursor: "pointer", fontFamily: "inherit", borderRadius: 999, padding: "4px 10px", fontSize: 10.5, fontWeight: 700, flexShrink: 0, background: on ? theme.primary : "transparent", color: on ? "#fff" : theme.textMuted, boxShadow: on ? "none" : `inset 0 0 0 1px ${theme.cardBorder}` }}>{on ? "On" : "Off"}</button>
            </div>
          );
        })}
        <div style={{ display: "flex", alignItems: "center", gap: 9, background: theme.inputBg, borderRadius: 10, padding: "6px 10px", opacity: cfg.unknown ? 1 : 0.5 }}>
          <span style={{ fontSize: 15 }}>📍</span>
          <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, color: theme.text }}>Somewhere not pinned yet</span>
          <span style={{ fontSize: 11, color: theme.textDim, width: 90, textAlign: "right" }}>{cfg.unknown ? `after ${Number(cfg.defaultMinutes) || 4} min` : "no stops"}</span>
          <button onClick={() => save({ unknown: !cfg.unknown })} style={{ border: "none", cursor: "pointer", fontFamily: "inherit", borderRadius: 999, padding: "4px 10px", fontSize: 10.5, fontWeight: 700, flexShrink: 0, background: cfg.unknown ? theme.primary : "transparent", color: cfg.unknown ? "#fff" : theme.textMuted, boxShadow: cfg.unknown ? "none" : `inset 0 0 0 1px ${theme.cardBorder}` }}>{cfg.unknown ? "On" : "Off"}</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center" }}>
        <button onClick={simulateStop} style={{ border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: "#fff", borderRadius: 10, padding: "8px 13px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", display: "inline-flex", alignItems: "center", gap: 6 }}><Icon name="crosshair" size={13}/>Add a stop here now</button>
        {openStopDay && <button onClick={() => openStopDay()} style={{ border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: "#fff", borderRadius: 10, padding: "8px 13px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>See stops by day</button>}
        {openBranchBackfill && <button onClick={openBranchBackfill} title="Past entries logged from a stop with only the shop name" style={{ border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: "#fff", borderRadius: 10, padding: "8px 13px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Fill branches on past stop entries</button>}
        {history > 0 && <button onClick={clearHistory} style={{ border: "none", background: "none", color: theme.textDim, fontSize: 11.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Clear {history} finished</button>}
        {stopStatus && <span style={{ fontSize: 11.5, color: theme.textMuted }}>{stopStatus}</span>}
      </div>
      <div style={{ marginTop: 12, paddingTop: 10, borderTop: `1px solid ${theme.cardBorder}` }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
          <span style={{ ...labelStyle, marginBottom: 0 }}>Never here{blocks.length ? " · " + blocks.length : ""}</span>
          <button onClick={() => setPicking((v) => !v)} style={{ border: `1px solid ${theme.cardBorder}`, background: picking ? theme.inputBg : "transparent", color: picking ? "#fff" : theme.primary, borderRadius: 8, padding: "4px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{picking ? "Done" : "+ Add a place"}</button>
        </div>
        {!blocks.length && !picking && <div style={{ fontSize: 10.5, color: theme.textDim, lineHeight: 1.5 }}>Nowhere is blocked yet. Add home or the office here, or press “Never here” on a stop when one appears.</div>}
        {picking && (
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 8 }}>
            <div style={{ fontSize: 10.5, color: theme.textDim, marginBottom: 2 }}>Pick a place you never spend at — no need to be standing there.</div>
            {blockable.length === 0 && <div style={{ fontSize: 11.5, color: theme.textMuted }}>No stops or pins to choose from yet.</div>}
            {blockable.map((x) => (
              <button key={x.key} onClick={() => { addStopBlock(x, x.label); }} style={{ display: "flex", alignItems: "center", gap: 9, background: theme.inputBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 10, padding: "7px 10px", cursor: "pointer", fontFamily: "inherit", textAlign: "left", width: "100%" }}>
                <span style={{ fontSize: 14 }}>📍</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 12.5, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.label}</span>
                  <span style={{ display: "block", fontSize: 10, color: theme.textDim }}>{x.sub}</span>
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: theme.primary, whiteSpace: "nowrap" }}>Never here</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {blocks.length > 0 && (
        <div style={{ marginTop: 6 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            {blocks.map((b) => (
              <div key={b.id} style={{ display: "flex", alignItems: "center", gap: 9, background: theme.inputBg, borderRadius: 10, padding: "6px 10px" }}>
                <span style={{ fontSize: 14 }}>🚫</span>
                <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: theme.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.label || "Unnamed place"} <span style={{ color: theme.textDim, fontSize: 10.5 }}>{Number(b.lat).toFixed(4)}, {Number(b.lng).toFixed(4)}</span></span>
                <button onClick={() => removeStopBlock(b.id)} style={{ border: "none", background: "none", color: theme.primary, fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>Notice again</button>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 10, color: theme.textDim, marginTop: 6 }}>Anything within {Number(cfg.blockRadius) || 80} m of these never raises a stop. Only you add to this list — nothing is learned automatically.</div>
        </div>
      )}
    </div>
  );
}

// ── Google Places (R018 step 1 · G3) ──
// Akatsuki owns the lookup now: akatsuki-places-nearby caches corners, counts calls and caps
// the month across devices. Cost keeps no cap, counter or corner cache of its own; the old
// localStorage copies are cleared once here. cost_management_places_cache / _usage are left
// in the database untouched and are no longer read or written.
try { ["cm_places_cache", "cm_places_calls", "cm_places_cfg"].forEach((k) => localStorage.removeItem(k)); } catch (e) {}
// Akatsuki's shop lookup (verified live Oct 5: status fetched, 5 candidates, place_id present).
// A non-2xx answer (429 "capped") is a FunctionsHttpError whose body sits on error.context;
// a FunctionsFetchError (never reached the function) throws `blocked`.
async function hubPlacesNearby(body) {
  // Pass the user's JWT explicitly so the hub's auth check never depends on supabase-js defaults.
  const { data: s } = await supabase.auth.getSession();
  const tok = s && s.session ? s.session.access_token : null;
  if (!tok) return { res: { status: "error", reason: "Signed out on this device — sign in again." }, http: 401 };
  const { data, error } = await supabase.functions.invoke("akatsuki-places-nearby", { body, headers: { Authorization: "Bearer " + tok } });
  if (!error) return { res: data, http: 200 };
  const ctx = error.context;
  if (ctx && typeof ctx.json === "function") { let j = null; try { j = await ctx.json(); } catch (e) {} return { res: j, http: ctx.status }; }
  throw Object.assign(new Error(error.message || "blocked"), { blocked: true });
}
// ── Sync mapping and the pull half of the loop (queue-drain half is above) ──
const stopToRow = (s) => ({ id: s.id, region: s.region || "JPY", lat: s.lat, lng: s.lng, started_at: new Date(s.startedAt).toISOString(), ended_at: s.endedAt ? new Date(s.endedAt).toISOString() : null, status: s.status || "open", shop: s.shop || null, category: s.category || null, place: s.place || null, near: s.near || null, pinned: !!s.pinned, blocked: !!s.blocked, updated_at: new Date(s.updatedAt || Date.now()).toISOString() });
const rowToStop = (r) => ({ id: r.id, region: r.region, lat: r.lat, lng: r.lng, startedAt: new Date(r.started_at).getTime(), endedAt: r.ended_at ? new Date(r.ended_at).getTime() : null, status: r.status, shop: r.shop, category: r.category, place: r.place, near: r.near, pinned: !!r.pinned, blocked: !!r.blocked, updatedAt: new Date(r.updated_at).getTime() });

async function syncPull() {
  if (syncOff || !navigator.onLine) return false;
  const [s, b, cfgRes] = await Promise.all([
    supabase.from("cost_management_stops").select("*"),
    supabase.from("cost_management_stop_blocks").select("*"),
    supabase.from("cost_management_stop_settings").select("cfg").maybeSingle(),
  ]);
  const firstErr = [s, b, cfgRes].map((r) => r && r.error && r.error.message).find(Boolean);
  if (firstErr && missingTable(firstErr)) { syncOff = true; console.warn("sync off — run migration 011_stops.sql:", firstErr); return false; }
  if (s.error || b.error) return false;
  // Stops: union by id, newest change wins — so a stop logged on the laptop
  // leaves the phone's panel on its next pull.
  const byId = {};
  getStops().forEach((x) => { byId[x.id] = x; });
  // Shop suggestions live on this device only, so a newer server row keeps them.
  (s.data || []).forEach((r) => { const rs = rowToStop(r), cur = byId[rs.id]; if (!cur || (rs.updatedAt || 0) >= (cur.updatedAt || 0)) byId[rs.id] = cur && cur.nearbyShops ? { ...rs, nearbyShops: cur.nearbyShops, shopsLookedUpAt: cur.shopsLookedUpAt } : (cur && cur.shopsLookedUpAt ? { ...rs, shopsLookedUpAt: cur.shopsLookedUpAt } : rs); });
  writeStops(Object.values(byId).sort((a, b2) => a.startedAt - b2.startedAt));
  // Blocks and cache: the queue is empty by the time we get here, so the server
  // is authoritative — that is what lets a removal propagate instead of coming back.
  writeStopBlocks((b.data || []).map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, label: r.label, ts: new Date(r.created_at).getTime() })));
  if (cfgRes && cfgRes.data && cfgRes.data.cfg) { try { localStorage.setItem(STOP_CFG_KEY, JSON.stringify({ ...STOP_CFG_DEFAULT, ...cfgRes.data.cfg })); } catch (e) {} window.dispatchEvent(new Event(STOPS_EVT)); }
  return true;
}
const SYNC_SEEDED_KEY = "cm_sync_seeded";
// One-time backfill. Everything created before v27 was written locally with no
// queue behind it, so the server starts empty — and syncPull() deliberately
// replaces blocks and the corner cache wholesale (that is what makes a delete on
// one device propagate to the other). Without this, the first device to pull
// would erase its own pre-v27 "never here" list and remembered corners.
//
// Two guards keep it a ONE-time thing: `seedTried` means it is attempted at most
// once successfully queued per page load; the persistent flag is only set once the drain confirmed
// the writes landed. The seed appends behind whatever is already queued, or
// fails without modifying it if capacity is insufficient. It is the ONLY route to the
// flag, so a pull can never happen on a device whose seed has not landed.
let seedTried = false;
function seedSyncFromLocal() {
  if (syncOff || seedTried || localStorage.getItem(SYNC_SEEDED_KEY)) return false;
  try {
    const ops = [
      ...getStops().map(s => ({ table: "cost_management_stops", op: "upsert", row: stopToRow({ ...s, updatedAt: s.updatedAt || s.startedAt || Date.now() }), onConflict: "user_id,id" })),
      ...getStopBlocks().map(b => ({ table: "cost_management_stop_blocks", op: "upsert", row: { id: b.id, lat: b.lat, lng: b.lng, label: b.label || null }, onConflict: "user_id,id" })),
      { table: "cost_management_stop_settings", op: "upsert", row: { cfg: getStopCfg(), updated_at: new Date().toISOString() }, onConflict: "user_id" }
    ];
    // All seed operations must fit and persist together; a partial seed must
    // never set the synced flag or allow a server pull over local data.
    const result = appendOutbox(ops);
    seedTried = result.ok;
    return result.ok;
  } catch (e) { console.warn("sync seed failed — will retry", e); return false; }
}
async function syncNow(retryRejected = false) {
  if (syncOff || !navigator.onLine) return;
  // Seed only once signed in — a signed-out drain sends nothing, and seeding into a
  // queue that cannot move would just sit there.
  const { data: sess } = await supabase.auth.getSession();
  if (!sess || !sess.session) return;
  seedSyncFromLocal();
  await drainOutbox(retryRejected);
  if (syncOff) { seedTried = false; return; }
  const remaining = readOutbox();
  if (!remaining || remaining.length || pendingOutboxAck || outboxProblem) return; // never pull over unsent or unreadable local work
  // The flag is set ONLY when the seed was enqueued (this load) and the queue it
  // sat in has fully drained. A device whose flag is unset and whose seed has not
  // run this load never reaches the pull below.
  if (!localStorage.getItem(SYNC_SEEDED_KEY)) {
    if (!seedTried) return;
    try { localStorage.setItem(SYNC_SEEDED_KEY, String(Date.now())); } catch (e) { return; }
  }
  await syncPull();
}
const useOutbox = () => {
  const read = () => {
    const list = readOutbox();
    return { pending: list ? list.length : 0, blocked: list && list.find(o => o.blocked), problem: outboxProblem || (!list ? OUTBOX_READ_ERROR : ""), online: navigator.onLine, off: syncOff };
  };
  const [v, setV] = useState(read);
  useEffect(() => {
    const h = () => setV(read());
    window.addEventListener(OUTBOX_EVT, h); window.addEventListener("online", h); window.addEventListener("offline", h);
    const iv = setInterval(h, 5000);
    return () => { window.removeEventListener(OUTBOX_EVT, h); window.removeEventListener("online", h); window.removeEventListener("offline", h); clearInterval(iv); };
  }, []);
  return v;
};

// ═══════════════════════════════════════════
//  CALENDAR VIEW (read-only dot calendar + day panel)
// ═══════════════════════════════════════════
const pillish = (on, theme) => ({
  padding: "4px 10px", fontSize: 11, fontWeight: 600, borderRadius: 8, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", lineHeight: 1.6,
  background: on ? "rgba(96,165,250,0.16)" : theme.inputBg,
  color: on ? "#60a5fa" : theme.textMuted,
  border: "1px solid " + (on ? "rgba(96,165,250,0.45)" : theme.cardBorder),
});

// ═══════════════════════════════════════════
//  PRINTABLE FOCUS SHEET — light ink, A4. The screen preview is the same
//  markup the printer gets; the toolbar drops out under @media print.
// ═══════════════════════════════════════════
function PrintSheet({ tasks = [], anchorDate, onClose }) {
  const [mode, setMode] = useState("week");
  const [offset, setOffset] = useState(0);
  const base = anchorDate ? dateOfIso(anchorDate) : new Date();
  const byDate = groupTasksByDate(tasks);
  const loose = tasks.filter((t) => !t.date);
  const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const ink = { head: "#111827", body: "#1f2937", soft: "#6b7280", rule: "#d1d5db", faint: "#eef0f3" };

  const weekStart = addDays(mondayOfDate(base), offset * 7);
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));
  const monthAnchor = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const rangeLabel = mode === "week"
    ? MONTHS_FULL[weekStart.getMonth()].slice(0, 3) + " " + weekStart.getDate() + " – " + MONTHS_FULL[weekDays[6].getMonth()].slice(0, 3) + " " + weekDays[6].getDate() + ", " + weekDays[6].getFullYear()
    : MONTHS_FULL[monthAnchor.getMonth()] + " " + monthAnchor.getFullYear();

  const TaskLine = ({ t, size = 10.5 }) => (
    <div style={{ display: "flex", gap: 5, alignItems: "flex-start", padding: "2.5px 0", borderBottom: "1px dotted " + ink.faint }}>
      <span style={{ width: 9, height: 9, minWidth: 9, marginTop: 3, border: "1px solid " + ink.soft, borderRadius: 2, background: t.done ? ink.soft : "#fff" }}></span>
      <span style={{ fontSize: size, lineHeight: 1.3, color: t.done ? ink.soft : ink.body, textDecoration: t.done ? "line-through" : "none" }}>
        {t.time ? <b style={{ color: ink.soft, fontWeight: 700 }}>{t.time} </b> : null}
        {t.title}
        {t.category ? <span style={{ color: ink.soft }}> · {t.category}</span> : null}
      </span>
    </div>
  );
  const BlankLines = ({ n }) => (
    <React.Fragment>
      {Array.from({ length: Math.max(0, n) }).map((_, i) => (
        <div key={"b" + i} style={{ display: "flex", gap: 5, alignItems: "flex-start", padding: "2.5px 0", borderBottom: "1px dotted " + ink.faint }}>
          <span style={{ width: 9, height: 9, minWidth: 9, marginTop: 3, border: "1px solid " + ink.rule, borderRadius: 2 }}></span>
          <span style={{ fontSize: 10.5, lineHeight: 1.3, color: "transparent" }}>·</span>
        </div>
      ))}
    </React.Fragment>
  );

  const btn = { padding: "6px 12px", fontSize: 12, fontWeight: 600, borderRadius: 8, border: "1px solid #d1d5db", background: "#fff", color: "#111827", cursor: "pointer", fontFamily: "inherit" };
  const btnOn = { ...btn, background: "#111827", color: "#fff", borderColor: "#111827" };

  return ReactDOM.createPortal(
    <div className="cm-print-portal" style={{ position: "fixed", inset: 0, zIndex: 9000, background: "#e9ecef", overflow: "auto", padding: "16px 12px 40px" }}>
      <div className="cm-print-toolbar" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
        <button onClick={() => setMode("week")} style={mode === "week" ? btnOn : btn}>Week</button>
        <button onClick={() => setMode("month")} style={mode === "month" ? btnOn : btn}>Month</button>
        <button onClick={() => setOffset((o) => o - 1)} style={btn}>‹</button>
        <button onClick={() => setOffset(0)} style={btn}>{rangeLabel}</button>
        <button onClick={() => setOffset((o) => o + 1)} style={btn}>›</button>
        <button onClick={() => window.print()} style={{ ...btnOn, background: "#2563eb", borderColor: "#2563eb" }}>Print</button>
        <button onClick={onClose} style={btn}>Close</button>
      </div>

      <div className="cm-print-sheet" style={{ width: "277mm", maxWidth: "100%", margin: "0 auto", background: "#fff", color: ink.body, padding: "8mm 9mm", boxShadow: "0 6px 24px rgba(0,0,0,0.18)" }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", borderBottom: "2px solid " + ink.head, paddingBottom: 6, marginBottom: 10 }}>
          <div>
            <div style={{ fontSize: 19, fontWeight: 700, color: ink.head, letterSpacing: -0.2 }}>Weekly Focus</div>
            <div style={{ fontSize: 11, color: ink.soft, marginTop: 2, whiteSpace: "nowrap" }}>{mode === "week" ? "Week of " : ""}{rangeLabel}</div>
          </div>
          <div style={{ fontSize: 10, color: ink.soft, textAlign: "right", whiteSpace: "nowrap", paddingLeft: 16 }}>
            {tasks.filter((t) => !t.done).length} open · {tasks.length} total<br/>printed {todayStr()}
          </div>
        </div>

        {mode === "week" ? (
          <React.Fragment>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", border: "1px solid " + ink.rule, borderRight: "none" }}>
              {weekDays.map((d, i) => {
                const iso = ymdLocal(d);
                const list = byDate[iso] || [];
                const weekend = i >= 5;
                return (
                  <div key={iso} style={{ borderRight: "1px solid " + ink.rule, minHeight: "128mm", display: "flex", flexDirection: "column" }}>
                    <div style={{ padding: "4px 6px", borderBottom: "1px solid " + ink.rule, background: weekend ? "#f6f7f9" : "#fff" }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: ink.head, textTransform: "uppercase", letterSpacing: 0.6 }}>{DAY_NAMES[i]}</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: weekend ? ink.soft : ink.head, lineHeight: 1.1 }}>{d.getDate()}</div>
                    </div>
                    <div style={{ padding: "3px 6px 6px", flex: 1 }}>
                      {list.map((t) => <TaskLine key={t.id} t={t}/>)}
                      <BlankLines n={Math.max(2, 14 - list.length)}/>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginTop: 9, border: "1px solid " + ink.rule, padding: "6px 8px" }}>
              <div>
                <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, color: ink.head, marginBottom: 3 }}>Anytime this week</div>
                {loose.length ? loose.slice(0, 6).map((t) => <TaskLine key={t.id} t={t} size={10}/>) : <BlankLines n={4}/>}
              </div>
              <div>
                <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, color: ink.head, marginBottom: 3 }}>Notes</div>
                <BlankLines n={4}/>
              </div>
              <div>
                <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, color: ink.head, marginBottom: 3 }}>Carry over</div>
                <BlankLines n={4}/>
              </div>
            </div>
          </React.Fragment>
        ) : (() => {
            const y = monthAnchor.getFullYear(), mo = monthAnchor.getMonth();
            const dim = new Date(y, mo + 1, 0).getDate();
            const jsFirst = new Date(y, mo, 1).getDay();
            const lead = jsFirst === 0 ? 6 : jsFirst - 1;
            const cells = Array.from({ length: lead }).map(() => null).concat(Array.from({ length: dim }).map((_, i) => i + 1));
            while (cells.length % 7) cells.push(null);
            return (
              <div style={{ border: "1px solid " + ink.rule, borderRight: "none", borderBottom: "none" }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
                  {DAY_NAMES.map((d) => (
                    <div key={d} style={{ borderRight: "1px solid " + ink.rule, borderBottom: "1px solid " + ink.rule, padding: "3px 6px", fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, color: ink.head, background: "#f6f7f9" }}>{d}</div>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
                  {cells.map((day, i) => {
                    const iso = day ? y + "-" + pad2(mo + 1) + "-" + pad2(day) : null;
                    const list = iso ? (byDate[iso] || []) : [];
                    return (
                      <div key={i} style={{ borderRight: "1px solid " + ink.rule, borderBottom: "1px solid " + ink.rule, minHeight: "27mm", padding: "3px 5px", background: day ? "#fff" : "#fafbfc" }}>
                        {day ? <div style={{ fontSize: 11, fontWeight: 700, color: ink.head, marginBottom: 2 }}>{day}</div> : null}
                        {list.slice(0, 4).map((t) => (
                          <div key={t.id} style={{ fontSize: 9.5, lineHeight: 1.3, color: t.done ? ink.soft : ink.body, textDecoration: t.done ? "line-through" : "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>▢ {t.title}</div>
                        ))}
                        {list.length > 4 ? <div style={{ fontSize: 9, color: ink.soft }}>+{list.length - 4} more</div> : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
      </div>
    </div>,
    document.body
  );
}

// ═══════════════════════════════════════════
//  MEAL GAPS ENGINE (v100) · read-only. Builds the meal and train-fare calendars and the
//  Missing Entries list from records the app already has: expenses, the home-cooked lunch
//  marker, stops, hub visits, saved branches and pins. A gap means "no record explains this
//  meal", never "money was spent": nothing here creates, changes or totals an expense, and it
//  makes no paid lookup and starts no GPS.
//  Until the owner confirms the rules, only explicit meal labels count (a Breakfast, Lunch,
//  Snacks or Dinner tag on an expense, or the home-cooked lunch marker) and only completed
//  days are judged. Each open decision is a setting in "Meal rules".
// ═══════════════════════════════════════════
const MEALS = ["breakfast", "lunch", "snacks", "dinner"];
// History tab views: List and Calendar are the existing views; Meals and Missing are read-only.
const HISTORY_VIEWS = ["transactions", "calendar", "meals", "missing"];
const MEAL_NAME = { breakfast: "Breakfast", lunch: "Lunch", snacks: "Snacks", dinner: "Dinner" };
// Meal windows in Japan time, minutes after midnight. The end is the cutoff: after it the meal
// counts as elapsed. Cutoffs only matter for today, and only with "Judge today" on.
const MEAL_WINDOW = { breakfast: [360, 600], lunch: [660, 900], snacks: [900, 1080], dinner: [1080, 1380] };
const MEAL_CFG_KEY = "cm_meal_rules", MEAL_CFG_EVT = "cm-meal-rules-changed";
const MEAL_CFG_DEFAULT = { start: "", canteenLunch: false, canteenShop: "Company canteen", snacksDaily: false, includeToday: false };
const getMealCfg = () => { try { return { ...MEAL_CFG_DEFAULT, ...(JSON.parse(localStorage.getItem(MEAL_CFG_KEY)) || {}) }; } catch (e) { return { ...MEAL_CFG_DEFAULT }; } };
const setMealCfg = (c) => { try { localStorage.setItem(MEAL_CFG_KEY, JSON.stringify(c)); } catch (e) {} try { window.dispatchEvent(new Event(MEAL_CFG_EVT)); } catch (e) {} };
const JST_MS = 9 * 3600000; // Japan has no daylight saving
const jstYmd = (ms) => new Date(ms + JST_MS).toISOString().slice(0, 10);
const jstMin = (ms) => { const d = new Date(ms + JST_MS); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const jstHHMM = (ms) => new Date(ms + JST_MS).toISOString().slice(11, 16);
const jstNow = (ms = Date.now()) => ({ today: jstYmd(ms), nowMin: jstMin(ms) });
const ymdAdd = (ymd, n) => new Date(Date.parse(ymd + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const ymdValid = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) && !isNaN(Date.parse(s + "T00:00:00Z"));
function ymdRange(from, to) { const out = []; if (!ymdValid(from) || !ymdValid(to)) return out; for (let d = from; d <= to && out.length < 1500; d = ymdAdd(d, 1)) out.push(d); return out; }
const ymdWeekday = (ymd) => new Date(ymd + "T00:00:00Z").getUTCDay(); // 0 = Sunday
const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ymdLabel = (ymd) => `${WEEKDAY_SHORT[ymdWeekday(ymd)]} ${Number(ymd.slice(8, 10))} ${MONTH_SHORT[Number(ymd.slice(5, 7)) - 1]}`;
const mealText = (v) => String(v || "").normalize("NFKC").trim().toLowerCase();
// Explicit meal labels: a tag on the expense. Japanese words count too.
const MEAL_TAG = { breakfast: "breakfast", lunch: "lunch", snack: "snacks", snacks: "snacks", dinner: "dinner", "朝食": "breakfast", "朝ごはん": "breakfast", "昼食": "lunch", "昼ごはん": "lunch", "間食": "snacks", "おやつ": "snacks", "夕食": "dinner", "晩ごはん": "dinner" };
function mealOfRow(r) {
  for (const t of String((r && r.tags) || "").split(",")) { const m = MEAL_TAG[mealText(t)]; if (m) return m; }
  return null;
}
const MEAL_FOOD_CATS = new Set(["restaurant", "café", "cafe", "convenience", "konbini", "コンビニ", "food", "dining out"]);
const MEAL_ONLINE_RE = /amazon|rakuten|楽天|yahoo|mercari|メルカリ|online|uber ?eats|出前館|demae/i;
const isOnlineRow = (r) => MEAL_ONLINE_RE.test(String((r && r.shop) || "")) || /(^|,)\s*online\s*(,|$)/i.test(String((r && r.tags) || ""));
const isFareRow = (r) => String((r && r.category) || "") === "Transportation";
const isFoodRow = (r) => !isOnlineRow(r) && !isFareRow(r) && (MEAL_FOOD_CATS.has(mealText(r.category)) || /(^|,)\s*(food|dining out)\s*(,|$)/i.test(String(r.tags || "")));
const isCanteenRow = (r, cfg) => !!(cfg && cfg.canteenShop) && mealText(r.shop) === mealText(cfg.canteenShop);
const rowsTotal = (rows) => rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
// Tracking start when the owner has not chosen one: the first day with a meal label or a
// home/skipped marker, otherwise the first day of the current month.
function mealDefaultStart(expenses, statuses, today) {
  const dates = [...(expenses || []).filter((r) => mealOfRow(r)).map((r) => r.date), ...(statuses || []).map((s) => s.date)].filter(ymdValid).sort();
  return dates[0] && dates[0] <= today ? dates[0] : today.slice(0, 8) + "01";
}
// statuses: [{ date, meal, status: "home" | "skipped" }]. Today only "home" lunch exists (the
// existing marker); "skipped" is already understood so the saving step can add it later.
// Cell states: recorded · home · skipped · review · missing · pending · optional · before · future
function mealDays({ expenses = [], statuses = [], cfg = MEAL_CFG_DEFAULT, today, nowMin = 0, from, to }) {
  const start = ymdValid(cfg.start) ? cfg.start : mealDefaultStart(expenses, statuses, today);
  const byDate = new Map();
  (expenses || []).forEach((r) => { if (!ymdValid(r.date)) return; const l = byDate.get(r.date) || []; l.push(r); byDate.set(r.date, l); });
  const st = new Map();
  (statuses || []).forEach((s) => { if (s && MEALS.includes(s.meal) && ymdValid(s.date)) st.set(s.date + "|" + s.meal, s.status); });
  return ymdRange(from, to).map((date) => {
    const rows = (byDate.get(date) || []).filter((r) => !isFareRow(r));
    const used = new Set();
    const meals = {};
    MEALS.forEach((meal) => {
      const labelled = rows.filter((r) => mealOfRow(r) === meal);
      labelled.forEach((r) => used.add(r));
      const canteen = meal === "lunch" ? rows.filter((r) => !mealOfRow(r) && isCanteenRow(r, cfg)) : [];
      const mark = st.get(date + "|" + meal) || null;
      const elapsed = date < today || (date === today && !!cfg.includeToday && nowMin >= MEAL_WINDOW[meal][1]);
      const cell = { meal, state: "missing", rows: [], amount: 0, mark, canteen, note: "" };
      if (date < start) { cell.state = "before"; meals[meal] = cell; return; }
      if (date > today) { cell.state = "future"; meals[meal] = cell; return; }
      const canteenCounts = cfg.canteenLunch && canteen.length > 0;
      if (canteenCounts) canteen.forEach((r) => used.add(r));
      const paid = labelled.length ? labelled : canteenCounts ? canteen : [];
      if (paid.length && mark) {
        Object.assign(cell, { state: "review", rows: paid, amount: rowsTotal(paid),
          note: mark === "skipped" ? "A purchase is recorded but the meal is marked skipped" : "A purchase is recorded but the meal is marked home cooked" });
      } else if (paid.length) {
        Object.assign(cell, { state: "recorded", rows: paid, amount: rowsTotal(paid), via: labelled.length ? "label" : "canteen",
          note: paid.length > 1 ? `${paid.length} receipts · one meal` : "" });
      } else if (mark === "home" || mark === "skipped") {
        cell.state = mark;
      } else if (meal === "snacks" && !cfg.snacksDaily) {
        cell.state = "optional";
      } else {
        cell.state = elapsed ? "missing" : "pending";
      }
      meals[meal] = cell;
    });
    const unassigned = rows.filter((r) => !used.has(r) && !mealOfRow(r) && isFoodRow(r));
    return { date, weekday: ymdWeekday(date), meals, unassigned, rows, start };
  });
}
// One gap per elapsed meal no record explains, plus the conflicts that need the owner.
function mealGaps(days) {
  const out = [];
  (days || []).forEach((d) => MEALS.forEach((meal) => {
    const c = d.meals[meal];
    if (c && (c.state === "missing" || c.state === "review")) out.push({ id: d.date + "|" + meal, kind: "meal", date: d.date, meal, state: c.state, cell: c, day: d });
  }));
  return out;
}
const MEAL_STATE_WORD = { recorded: "Recorded", home: "Home cooked", skipped: "Skipped", review: "Needs review", missing: "Missing", pending: "Upcoming", optional: "Not expected", before: "Before tracking", future: "" };

// ── Train fare. A leg is a Transportation expense named "A → B" (return legs are already
// split out). A fare gap is flagged only when travel evidence asks for it: a journey back to
// your usual station with no recorded way there, or a journey out with no way back that day or
// the next. A day with cycling, a bus or any other travel entry is never flagged. Quiet days
// produce nothing.
const fareEnds = (r) => { const s = journeyStops(r.shop); return s.length >= 2 && s[0] !== s[s.length - 1] ? { from: s[0], to: s[s.length - 1] } : null; };
function fareHome(legs) {
  const n = new Map();
  (legs || []).forEach((r) => { const e = fareEnds(r); if (!e) return; [e.from, e.to].forEach((x) => n.set(x, (n.get(x) || 0) + 1)); });
  let best = null, bn = 0;
  n.forEach((v, k) => { if (v > bn || (v === bn && best != null && k < best)) { best = k; bn = v; } });
  return best;
}
function fareDays({ expenses = [], today, cfg = MEAL_CFG_DEFAULT, from, to }) {
  const travel = (expenses || []).filter(isFareRow);
  const legs = travel.filter(fareEnds);
  const home = fareHome(legs);
  const byDate = new Map(), otherByDate = new Map();
  travel.forEach((r) => { const m = fareEnds(r) ? byDate : otherByDate; const l = m.get(r.date) || []; l.push(r); m.set(r.date, l); });
  const arrives = (date, x) => (byDate.get(date) || []).some((r) => fareEnds(r).to === x);
  const departs = (date, x) => (byDate.get(date) || []).some((r) => fareEnds(r).from === x);
  const lastJudged = cfg.includeToday ? today : ymdAdd(today, -1);
  return ymdRange(from, to).map((date) => {
    const dayLegs = byDate.get(date) || [], other = otherByDate.get(date) || [];
    const flags = [];
    if (home && dayLegs.length && !other.length && date <= lastJudged) {
      dayLegs.forEach((r) => {
        const e = fareEnds(r);
        if (e.to === home && e.from !== home && !arrives(date, e.from) && !arrives(ymdAdd(date, -1), e.from) && !flags.some((f) => f.station === e.from))
          flags.push({ type: "outward", station: e.from, text: `Fare to ${e.from} may be missing`, reason: `You recorded ${e.from} → ${home} but no journey to ${e.from} that day or the day before.` });
        const next = ymdAdd(date, 1);
        if (e.from === home && e.to !== home && !departs(date, e.to) && next <= lastJudged && !departs(next, e.to) && !flags.some((f) => f.station === e.to))
          flags.push({ type: "return", station: e.to, text: `Fare back from ${e.to} may be missing`, reason: `You recorded ${home} → ${e.to} but no journey from ${e.to} that day or the next.` });
      });
    }
    return { date, weekday: ymdWeekday(date), legs: dayLegs, other, total: rowsTotal(dayLegs) + rowsTotal(other), flags, home };
  });
}
function fareGaps(days) {
  const out = [];
  (days || []).forEach((d) => d.flags.forEach((f) => out.push({ id: d.date + "|fare|" + f.type + "|" + f.station, kind: "fare", date: d.date, meal: null, state: "missing", flag: f, day: d })));
  return out;
}

// ── Same-day hints. Events come from the owner's own records only. Timed events (a stop or a
// hub visit) are strong; an expense's entry time is weak; an untimed purchase at a known branch
// or a station on a fare is weaker still. Online purchases are never a visit.
const HINT_NAME_M = 120;
function nameSpot(pos, namers) {
  let best = null;
  (namers || []).forEach((n) => {
    if (!n || !n.area || !isFinite(n.lat) || !isFinite(n.lng)) return;
    const d = distanceMeters(pos, { lat: n.lat, lng: n.lng });
    if (d <= HINT_NAME_M && (!best || d < best.d)) best = { ...n, d };
  });
  return best;
}
// namers: [{ lat, lng, area, label }] built from pins, saved branches and named stops.
function mealNamers({ pins = [], branches = [], stops = [] }) {
  const out = [];
  pins.forEach((p) => { const area = p.areaName || p.label || p.shop; if (area) out.push({ lat: Number(p.lat), lng: Number(p.lng), area, label: p.shop || p.label || area }); });
  branches.forEach((b) => { if (b.shop) out.push({ lat: Number(b.lat), lng: Number(b.lng), area: b.branch ? `${b.shop} ${b.branch}` : b.shop, label: b.branch ? `${b.shop} · ${b.branch}` : b.shop }); });
  stops.forEach((s) => { const area = s.near || s.place || s.shop; if (area) out.push({ lat: Number(s.lat), lng: Number(s.lng), area, label: s.shop || area }); });
  return out;
}
function dayEvents(date, { expenses = [], stops = [], visits = [], namers = [] } = {}) {
  const ev = [];
  const timedStops = [];
  (stops || []).forEach((s) => {
    if (!s || s.blocked || !isFinite(s.startedAt) || jstYmd(s.startedAt) !== date) return;
    const end = isFinite(s.endedAt) && s.endedAt ? s.endedAt : s.startedAt;
    const named = s.near || s.place || s.shop ? null : nameSpot({ lat: Number(s.lat), lng: Number(s.lng) }, namers);
    const area = s.near || s.place || s.shop || (named && named.area) || null;
    const label = s.shop ? (s.place && s.place !== s.shop ? `${s.shop} · ${s.place}` : s.shop) : (area ? `Stop near ${area}` : "Stop at an unnamed spot");
    timedStops.push({ start: s.startedAt, end, lat: Number(s.lat), lng: Number(s.lng) });
    ev.push({ kind: "stop", timed: true, start: s.startedAt, end, area, label, weak: false });
  });
  (visits || []).forEach((v) => {
    const start = Date.parse(v.since), end = Date.parse(v.until || v.last_seen_at || v.since);
    if (!isFinite(start) || jstYmd(start) !== date || v.merged_into != null) return;
    const pos = { lat: Number(v.lat), lng: Number(v.lng) };
    // A stop already covers this time and place.
    if (timedStops.some((t) => t.start <= (end || start) && start <= t.end && distanceMeters(pos, t) <= 150)) return;
    const named = nameSpot(pos, namers);
    ev.push({ kind: "visit", timed: true, start, end: isFinite(end) ? end : start, area: named ? named.area : null,
      label: named ? `Stayed near ${named.label}` : "Stayed at an unnamed spot", weak: false });
  });
  (expenses || []).forEach((r) => {
    if (r.date !== date || isOnlineRow(r)) return;
    const amt = fmt(Number(r.amount) || 0);
    const ends = isFareRow(r) ? fareEnds(r) : null;
    if (ends) { ev.push({ kind: "fare", timed: false, areas: [ends.from, ends.to], area: ends.to, label: `Train ${r.shop} ${amt}`, weak: true, row: r }); return; }
    if (isFareRow(r)) { ev.push({ kind: "travel", timed: false, area: null, label: `${r.shop || "Travel"} ${amt}`, weak: true, row: r }); return; }
    const at = Date.parse(r.created_at || "");
    const entered = isFinite(at) && jstYmd(at) === date;
    const area = r.place_name ? `${r.shop} ${r.place_name}` : null;
    ev.push({ kind: "purchase", timed: entered, start: entered ? at : null, end: entered ? at : null, area,
      label: `${r.place_name ? `${r.shop} · ${r.place_name}` : r.shop || r.category} ${amt}`, weak: true, entered, row: r });
  });
  return ev.sort((a, b) => (a.timed === b.timed ? (a.start || 0) - (b.start || 0) : a.timed ? -1 : 1));
}
const eventClock = (e) => (e.end && e.end - e.start >= 60000 ? `${jstHHMM(e.start)}–${jstHHMM(e.end)}` : jstHHMM(e.start));
const eventTime = (e) => (e.timed ? (e.kind === "purchase" ? `entered ${eventClock(e)}` : eventClock(e)) : "time not recorded");
// One record in a hint's reason: purchases carry the time they were entered, which is weaker than a stop's.
const eventPhrase = (e) => (!e.timed ? `${e.label}, time not recorded` : e.kind === "purchase" ? `${e.label}, entered at ${eventClock(e)}` : `${e.label} at ${eventClock(e)}`);
function mealHint(meal, events) {
  const [a, b] = MEAL_WINDOW[meal] || [0, 1440];
  const areas = new Map();
  const add = (area, ev, w, side, gap) => {
    if (!area) return;
    const k = mealText(area);
    const x = areas.get(k) || { area, score: 0, sides: new Set(), support: [] };
    x.score += w; x.sides.add(side); x.support.push({ ev, gap, w }); areas.set(k, x);
  };
  (events || []).forEach((ev) => {
    if (ev.timed) {
      const s = jstMin(ev.start), e = Math.max(s, jstMin(ev.end || ev.start));
      const gap = e < a ? a - e : s > b ? s - b : 0;
      if (gap > 150) return;
      const w = (ev.weak ? 0.35 : 1) / (1 + gap / 45);
      add(ev.area, ev, w, gap === 0 ? "inside" : e < a ? "before" : "after", gap);
    } else if (ev.kind === "fare") {
      // The day's train stations alone (a commute both ways) say little about one meal: they only
      // add to other evidence for the same place.
      (ev.areas || []).forEach((st) => add(st, ev, 0.12, "day", 999));
    } else if (ev.kind === "purchase" && ev.area) {
      add(ev.area, ev, 0.25, "day", 999);
    }
  });
  const ranked = [...areas.values()].map((x) => ({ ...x, score: x.score + (x.sides.has("inside") || (x.sides.has("before") && x.sides.has("after")) ? 0.5 : 0) }))
    .sort((p, q) => q.score - p.score || p.area.localeCompare(q.area));
  const top = ranked[0];
  // Train stations only back up other evidence; on their own they never name a meal's area.
  if (!top || top.score < 0.3 || top.support.every((x) => x.ev.kind === "fare")) return { area: null, strength: 0, text: "Location unknown", reason: "No record from that day places you near this meal.", support: [], alternatives: [] };
  const support = top.support.slice().sort((p, q) => p.gap - q.gap || q.w - p.w).slice(0, 2).map((s) => s.ev);
  const alternatives = ranked.slice(1).filter((x) => x.score >= top.score * 0.6).slice(0, 2).map((x) => ({ area: x.area, why: x.support.slice().sort((p, q) => p.gap - q.gap)[0].ev }));
  const reason = `You recorded ${support.map(eventPhrase).join(", and ")}.` + (alternatives.length ? ` Other records point to ${alternatives.map((x) => x.area).join(" or ")}.` : "");
  return { area: top.area, strength: Math.round(top.score * 100) / 100, text: `Possibly near ${top.area}`, reason, support, alternatives };
}
// Attach a hint to each gap. A canteen purchase on a missing lunch is shown as its own clue.
function gapHints(gaps, ctx, dismissed = new Set()) {
  const evCache = new Map();
  const eventsOf = (date) => { if (!evCache.has(date)) evCache.set(date, dayEvents(date, ctx)); return evCache.get(date); };
  return (gaps || []).map((g) => {
    const events = eventsOf(g.date);
    if (g.kind === "fare") return { ...g, events, hint: { area: g.flag.station, strength: 1, text: g.flag.text, reason: g.flag.reason, support: [], alternatives: [] }, canteenNote: "" };
    const canteen = g.cell && g.cell.canteen && g.cell.canteen.length && g.cell.state === "missing" ? g.cell.canteen : [];
    const canteenNote = canteen.length ? `${canteen[0].shop} purchase recorded that day (${fmt(rowsTotal(canteen))}). It isn't counted as lunch until you confirm canteen means lunch.` : "";
    const hint = dismissed.has(g.id) ? { area: null, strength: 0, text: "Hint dismissed", reason: "", support: [], alternatives: [], dismissed: true } : mealHint(g.meal, events);
    return { ...g, events, hint, canteenNote, rank: hint.strength + (canteen.length ? 1.5 : 0) };
  });
}
// Missing Entries scope: filters, order and batch. Counts are of the whole match, before the batch.
const MISSING_SCOPE_KEY = "cm_missing_scope";
const MISSING_SCOPE_DEFAULT = { cat: "meals", meal: "all", days: "all", area: "", hintsOnly: false, order: "hints", batch: 10, from: "", to: "" };
function missingSelect(items, scope) {
  const s = { ...MISSING_SCOPE_DEFAULT, ...(scope || {}) };
  const match = (items || []).filter((g) => {
    if (s.meal !== "all" && g.kind === "meal" && g.meal !== s.meal) return false;
    const wd = ymdWeekday(g.date), weekend = wd === 0 || wd === 6;
    if (s.days === "weekdays" && weekend) return false;
    if (s.days === "weekends" && !weekend) return false;
    if (s.hintsOnly && !(g.hint && g.hint.area) && !g.canteenNote) return false;
    if (s.area && !(g.hint && g.hint.area && mealText(g.hint.area) === mealText(s.area))) return false;
    return true;
  });
  const mealOrder = (g) => (g.meal ? MEALS.indexOf(g.meal) : 0);
  const sorted = match.slice().sort((p, q) =>
    s.order === "oldest" ? p.date.localeCompare(q.date) || mealOrder(p) - mealOrder(q)
    : s.order === "newest" ? q.date.localeCompare(p.date) || mealOrder(p) - mealOrder(q)
    : ((q.rank != null ? q.rank : (q.hint ? q.hint.strength : 0)) - (p.rank != null ? p.rank : (p.hint ? p.hint.strength : 0))) || q.date.localeCompare(p.date) || mealOrder(p) - mealOrder(q));
  const n = s.batch === "all" ? sorted.length : Math.max(1, Number(s.batch) || 10);
  return { total: match.length, shown: sorted.slice(0, n) };
}
// ═══ END MEAL GAPS ENGINE

function CalendarView({ allExpenses = [], shopFilter = null, setShopFilter = () => {}, catFilter = "All", setCatFilter = () => {}, categories = [] }) {
  const { theme, supabase, fetchData, getCatIcon, getTagIcon, setView, setPresetDate, currency, openStopDay } = useTheme();
  const { openEdit, addReturnJourney, requestDelete, insertExpense, notify, modals } = useExpenseMutations({ onChange: fetchData });
  // Quick add: with a shop filtered, the day panel only needs an amount.
  const [quickAmt, setQuickAmt] = useState("");
  const [quickSaving, setQuickSaving] = useState(false);
  // Multi-day fill: pick several missing days, type all the amounts in one window.
  const [multiMode, setMultiMode] = useState(false);
  const [picked, setPicked] = useState([]);
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchAmts, setBatchAmts] = useState({});
  const [batchHomeCooked, setBatchHomeCooked] = useState([]);
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchMsg, setBatchMsg] = useState("");
  const batchRefs = useRef({});
  // Home-cooked lunches are deliberately separate from expenses: they never enter totals.
  const [homeCookedDates, setHomeCookedDates] = useState([]);
  const [homeCookedLoading, setHomeCookedLoading] = useState(true);
  const [homeCookedError, setHomeCookedError] = useState("");
  const [homeCookedBusy, setHomeCookedBusy] = useState(false);
  const [homeCookedMode, setHomeCookedMode] = useState(false);
  const [homeCookedPicked, setHomeCookedPicked] = useState([]);
  // ── Shop + category filter (shared with History via App state) ──
  const cat = catFilter && catFilter !== "All" ? catFilter : null;
  const filtering = !!(cat || shopFilter);
  const [pickSheet, setPickSheet] = useState(null); // "cat" | "shop" | "search" | null
  const [searchQ, setSearchQ] = useState("");
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditShown, setAuditShown] = useState(30);
  const matchesFilter = (e) => (!cat || e.category === cat) && (!shopFilter || e.shop === shopFilter);
  const matched = useMemo(() => filtering ? allExpenses.filter(matchesFilter) : allExpenses, [allExpenses, cat, shopFilter]);
  const matchedByDate = useMemo(() => { const m = {}; matched.forEach(e => { (m[e.date] = m[e.date] || { n: 0, sum: 0, items: [] }); m[e.date].n++; m[e.date].sum += Number(e.amount) || 0; m[e.date].items.push(e); }); return m; }, [matched]);
  const shopCounts = useMemo(() => { const m = {}; allExpenses.forEach(e => { if (!cat || e.category === cat) m[e.shop] = (m[e.shop] || 0) + 1; }); return Object.keys(m).map(s => ({ name: s, n: m[s], cat: (allExpenses.find(e => e.shop === s) || {}).category })).sort((a, b) => b.n - a.n); }, [allExpenses, cat]);
  const catCounts = useMemo(() => { const m = {}; allExpenses.forEach(e => { m[e.category] = (m[e.category] || 0) + 1; }); return m; }, [allExpenses]);
  const catList = useMemo(() => Object.keys(catCounts).sort((a, b) => catCounts[b] - catCounts[a]), [catCounts]);
  const searchHits = useMemo(() => { const q = searchQ.trim().toLowerCase(); if (!q) return []; return [
    ...shopCounts.filter(s => s.name.toLowerCase().includes(q)).map(s => ({ kind: "shop", value: s.name, n: s.n, icon: getCatIcon(s.cat) })),
    ...catList.filter(c => c.toLowerCase().includes(q)).map(c => ({ kind: "cat", value: c, n: catCounts[c], icon: getCatIcon(c) })),
  ].sort((a, b) => b.n - a.n); }, [searchQ, shopCounts, catList, catCounts]);
  const pickShopF = (name) => { setShopFilter(name); const c = (allExpenses.find(e => e.shop === name) || {}).category; if (c && cat && c !== cat) setCatFilter("All"); setPickSheet(null); setSearchQ(""); setAuditShown(30); };
  const pickCatF = (name) => { setCatFilter(name || "All"); if (name && shopFilter && (allExpenses.find(e => e.shop === shopFilter) || {}).category !== name) setShopFilter(null); setPickSheet(null); setSearchQ(""); setAuditShown(30); };
  const clearFilter = () => { setShopFilter(null); setCatFilter("All"); setAuditOpen(false); };
  // Audit: every matching entry, newest first, with same shop+amount duplicates and gaps ≥ 3 days flagged.
  const AUDIT_GAP_DAYS = 3;
  const auditDays = useMemo(() => Object.keys(matchedByDate).sort().reverse().map(d => { const g = matchedByDate[d]; const seen = {}; let dupe = false; g.items.forEach(e => { const k = e.shop + "|" + Number(e.amount); if (seen[k]) dupe = true; seen[k] = 1; }); return { date: d, ...g, dupe }; }), [matchedByDate]);
  const gapBefore = (i) => { if (i + 1 >= auditDays.length) return 0; const a = dateOfIso(auditDays[i + 1].date), b = dateOfIso(auditDays[i].date); const d = Math.round((b - a) / 86400000) - 1; return d >= AUDIT_GAP_DAYS ? d : 0; };
  const auditDupes = auditDays.filter(d => d.dupe).length;
  const auditGaps = auditDays.reduce((s, _, i) => s + (gapBefore(i) ? 1 : 0), 0);
  const matchedTotal = matched.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const fpill = (on) => ({ ...pillish(on, theme), padding: "6px 11px", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6, border: "1px solid " + (on ? "rgba(96,165,250,0.45)" : theme.cardBorder) });
  const [viewDate, setViewDate] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [panelDate, setPanelDate] = useState(null); // ISO date string of the open day panel, or null
  // ── Weekly Focus tasks: read from the shared localStorage key and kept
  //    in sync while the app is open, so edits made in the other app show
  //    up here without a reload.
  const [tasks, setTasks] = useState(() => getFocusTasks());
  const [showTasks, setShowTasks] = useState(true);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importMsg, setImportMsg] = useState("");
  const [printOpen, setPrintOpen] = useState(false);
  useEffect(() => {
    const sync = () => setTasks(getFocusTasks());
    const onStorage = (e) => { if (!e.key || e.key === FOCUS_TASKS_KEY || LEGACY_TASK_KEYS.indexOf(e.key) >= 0) sync(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", sync);
    const iv = setInterval(sync, 15000);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("focus", sync); clearInterval(iv); };
  }, []);
  const tasksByDate = groupTasksByDate(tasks);
  const openTasks = tasks.filter((t) => !t.done).length;
  const toggleTask = (id) => {
    const next = getFocusTasks().map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    setFocusTasks(next); setTasks(next);
  };
  const doImport = () => {
    let parsed;
    try { parsed = JSON.parse(importText); }
    catch (e) {
      const lines = importText.split("\n").map((l) => l.replace(/^[-*\u2022\s\[\]x]+/i, "").trim()).filter(Boolean);
      if (!lines.length) { setImportMsg("Couldn't read that — paste JSON, or one task per line."); return; }
      parsed = lines;
    }
    const res = mergeFocusTasks(parsed);
    setTasks(res.list); setImportText("");
    setImportMsg(res.added ? res.added + " task" + (res.added === 1 ? "" : "s") + " imported." : "Nothing new — those tasks were already here.");
  };

  const daysInMonth = new Date(viewDate.year, viewDate.month + 1, 0).getDate();
  const firstDayJS = new Date(viewDate.year, viewDate.month, 1).getDay();
  const firstDayOfWeek = firstDayJS === 0 ? 6 : firstDayJS - 1;

  const isoOf = (day) => `${viewDate.year}-${String(viewDate.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const isToday = (day) => {
    const t = new Date();
    return viewDate.year === t.getFullYear() && viewDate.month === t.getMonth() && day === t.getDate();
  };

  // Expense-type indicators for a date
  const getDateIndicators = (day) => {
    const dateStr = isoOf(day);
    const dayExp = allExpenses.filter(e => e.date === dateStr);
    if (dayExp.length === 0) return null;
    const types = new Set(dayExp.map(e => e.expense_type || "normal"));
    const indicators = [];
    if (types.has("fixed")) indicators.push("📌");
    if (types.has("outlier")) indicators.push("⚡");
    if (types.has("normal")) indicators.push("●");
    return indicators;
  };

  // Entries for the currently open day panel
  const panelAllCount = panelDate ? allExpenses.filter(e => e.date === panelDate).length : 0;
  const panelExpenses = panelDate ? allExpenses.filter(e => e.date === panelDate && (!filtering || matchesFilter(e))) : [];
  const panelTotal = panelExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  // Quick-add context: shop + its category are fixed by the filter; suggest the last amount paid there.
  const quickShop = shopFilter;
  const quickCat = quickShop ? (cat || (allExpenses.find(e => e.shop === quickShop) || {}).category || null) : null;
  const lastAmt = useMemo(() => { if (!quickShop) return null; const rows = allExpenses.filter(e => e.shop === quickShop).sort((a, b) => b.date.localeCompare(a.date)); return rows.length ? Number(rows[0].amount) : null; }, [allExpenses, quickShop]);
  const quickAdd = async (amt) => {
    const n = Number(amt); if (!(n > 0) || !panelDate || !quickShop || !quickCat || quickSaving) return;
    setQuickSaving(true);
    const res = await insertExpense({ region: currency, date: panelDate, category: quickCat, shop: quickShop, amount: n, notes: "", expense_type: "normal", tags: "" });
    setQuickSaving(false);
    if (res.ok) setQuickAmt("");
  };
  const openPanel = (iso) => { setPanelDate(iso); setQuickAmt(""); };
  const homeCookedSet = useMemo(() => new Set(homeCookedDates), [homeCookedDates]);
  const loadHomeCooked = useCallback(async () => {
    setHomeCookedLoading(true);
    const { data, error } = await supabase.from("cost_management_home_cooked_lunches").select("lunch_date").order("lunch_date");
    setHomeCookedLoading(false);
    if (error) {
      const missingTable = error.code === "42P01" || error.code === "PGRST205" || /does not exist|schema cache/i.test(error.message || "");
      setHomeCookedError(missingTable ? "Home-cooked marking needs migration 018 before it can save." : "Couldn't load home-cooked lunches: " + error.message);
      return;
    }
    setHomeCookedError("");
    setHomeCookedDates((data || []).map(row => row.lunch_date));
  }, [supabase]);
  useEffect(() => { loadHomeCooked(); }, [loadHomeCooked]);
  const saveHomeCooked = async (dates, { quiet = false } = {}) => {
    const uniqueDates = [...new Set(dates)].filter(Boolean);
    if (!uniqueDates.length || homeCookedBusy) return false;
    setHomeCookedBusy(true); setHomeCookedError("");
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setHomeCookedBusy(false);
      setHomeCookedError("Sign in again before saving a home-cooked lunch.");
      return false;
    }
    const rows = uniqueDates.map(lunch_date => ({ user_id: authData.user.id, lunch_date }));
    const { error } = await supabase.from("cost_management_home_cooked_lunches").upsert(rows, { onConflict: "user_id,lunch_date", ignoreDuplicates: true });
    setHomeCookedBusy(false);
    if (error) {
      setHomeCookedError(error.code === "42P01" ? "Home-cooked marking needs migration 018 before it can save." : "Couldn't save home-cooked lunch: " + error.message);
      return false;
    }
    setHomeCookedDates(current => [...new Set([...current, ...uniqueDates])].sort());
    if (!quiet) notify("success", uniqueDates.length === 1 ? "Home-cooked lunch saved" : uniqueDates.length + " home-cooked lunches saved");
    return true;
  };
  const removeHomeCooked = async (date) => {
    if (!date || homeCookedBusy) return;
    setHomeCookedBusy(true); setHomeCookedError("");
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setHomeCookedBusy(false);
      setHomeCookedError("Sign in again before removing a home-cooked lunch.");
      return;
    }
    const { error } = await supabase.from("cost_management_home_cooked_lunches").delete().eq("user_id", authData.user.id).eq("lunch_date", date);
    setHomeCookedBusy(false);
    if (error) {
      setHomeCookedError("Couldn't remove home-cooked lunch: " + error.message);
      return;
    }
    setHomeCookedDates(current => current.filter(item => item !== date));
    notify("success", "Home-cooked lunch removed");
  };
  const toggleHomeCookedPicked = (iso) => setHomeCookedPicked(current => current.includes(iso) ? current.filter(date => date !== iso) : [...current, iso]);
  const exitHomeCookedMode = () => { setHomeCookedMode(false); setHomeCookedPicked([]); };
  const savePickedHomeCooked = async () => { if (await saveHomeCooked(homeCookedPicked)) exitHomeCookedMode(); };
  // ── Multi-day fill ──
  const canMulti = !!(quickShop && quickCat);
  const toggleDay = (iso) => setPicked(p => p.indexOf(iso) >= 0 ? p.filter(d => d !== iso) : [...p, iso]);
  const pickedSorted = useMemo(() => [...picked].sort(), [picked]);
  const pickedOffMonth = picked.filter(d => d.slice(0,7) !== `${viewDate.year}-${String(viewDate.month+1).padStart(2,"0")}`).length;
  const exitMulti = () => { setMultiMode(false); setPicked([]); setBatchOpen(false); setBatchAmts({}); setBatchHomeCooked([]); setBatchMsg(""); };
  // Changing or clearing the shop mid-pick would write the old picks against a new shop — drop them.
  useEffect(() => { if (multiMode) exitMulti(); }, [shopFilter]);
  const pickEmptyThisMonth = () => { const out = []; for (let d = 1; d <= daysInMonth; d++) { const iso = isoOf(d); if (!matchedByDate[iso]) out.push(iso); } setPicked(out); };
  const batchLunchDates = pickedSorted.filter(date => batchHomeCooked.includes(date));
  const batchPaidDates = pickedSorted.filter(date => !batchHomeCooked.includes(date));
  const batchExpenseDates = batchPaidDates.filter(date => Number(batchAmts[date]) > 0);
  const batchTotal = batchExpenseDates.reduce((sum, date) => sum + Number(batchAmts[date]), 0);
  const batchCount = batchExpenseDates.length + batchLunchDates.length;
  const batchSaving = batchBusy || homeCookedBusy;
  const toggleBatchLunch = (date) => {
    setBatchHomeCooked(dates => dates.includes(date) ? dates.filter(day => day !== date) : [...dates, date]);
  };
  const fillAll = (value) => {
    setBatchAmts(amounts => {
      const next = { ...amounts };
      batchPaidDates.forEach(date => { next[date] = String(value); });
      return next;
    });
  };
  const focusNext = (date) => {
    const next = batchPaidDates[batchPaidDates.indexOf(date) + 1];
    if (next) batchRefs.current[next]?.focus();
  };
  const saveBatch = async () => {
    if (!batchCount || batchSaving) return;
    setBatchBusy(true);
    setBatchMsg("");
    const failedExpenses = [];
    let expenseError = "";
    let failedLunches = batchLunchDates;
    try {
      for (const date of batchExpenseDates) {
        try {
          const result = await insertExpense({
            region: currency, date, category: quickCat, shop: quickShop,
            amount: Number(batchAmts[date]), notes: "", expense_type: "normal", tags: "",
          }, { quiet: true });
          if (result?.ok) continue;
          expenseError = result?.error || "";
        } catch (error) {
          expenseError = error.message;
        }
        failedExpenses.push(date);
      }
      if (batchLunchDates.length) {
        try {
          if (await saveHomeCooked(batchLunchDates, { quiet: true })) failedLunches = [];
        } catch {
          setHomeCookedBusy(false);
          setHomeCookedError("Couldn’t save home-cooked lunches. Try again.");
        }
      }
      const expensesSaved = batchExpenseDates.length - failedExpenses.length;
      const lunchesSaved = batchLunchDates.length - failedLunches.length;
      const failed = [...failedExpenses, ...failedLunches];
      const saved = expensesSaved + lunchesSaved;
      if (!failed.length) {
        const summary = [];
        if (expensesSaved) summary.push(expensesSaved + (expensesSaved === 1 ? " expense" : " expenses"));
        if (lunchesSaved) summary.push(lunchesSaved + (lunchesSaved === 1 ? " home-cooked lunch" : " home-cooked lunches"));
        notify("success", "Saved " + summary.join(" and "));
        exitMulti();
      } else {
        setBatchAmts(Object.fromEntries(failedExpenses.map(date => [date, batchAmts[date]])));
        setBatchHomeCooked(failedLunches);
        setPicked(failed);
        setBatchMsg(saved + " saved · " + failed.length + " still to save. Try again." + (expenseError ? " " + expenseError : ""));
      }
      if (expensesSaved) fetchData();
    } finally {
      setBatchBusy(false);
    }
  };

  return (
    <div>
      <div style={{background:theme.cardBg,borderRadius:12,padding:16,border:`1px solid ${theme.cardBorder}`}}>
        {/* Home-cooked lunch markers stay separate from the expense-entry workflow. */}
        {!homeCookedMode ? (
          <button onClick={() => { exitMulti(); setHomeCookedMode(true); setHomeCookedPicked([]); }} disabled={!!homeCookedError || homeCookedLoading} style={{width:"100%",marginBottom:12,padding:"12px",borderRadius:11,border:"1px solid rgba(245,158,11,0.4)",background:"rgba(245,158,11,0.1)",color:"#f59e0b",cursor:"pointer",fontWeight:700,fontSize:13.5,fontFamily:"inherit",textAlign:"left",opacity:(homeCookedError||homeCookedLoading)?0.55:1}}>
            🍳 Mark home-cooked lunches
            <span style={{display:"block",fontWeight:500,fontSize:10.5,color:theme.textMuted,marginTop:2}}>Pick one or more dates without creating an expense</span>
          </button>
        ) : (
          <div style={{marginBottom:12,background:"rgba(245,158,11,0.1)",border:"1px solid rgba(245,158,11,0.35)",borderRadius:11,padding:"11px 12px"}}>
            <div style={{fontSize:13.5,fontWeight:700,color:"#f59e0b",marginBottom:2}}>🍳 Home-cooked lunches</div>
            <div style={{fontSize:11.5,color:"#fff",fontWeight:600,marginBottom:9}}>Tap every date you cooked lunch at home · {homeCookedPicked.length} selected</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
              {homeCookedPicked.length > 0 && <button onClick={() => setHomeCookedPicked([])} style={{...fpill(false),fontSize:11,color:theme.textDim}}>Clear</button>}
              <button onClick={exitHomeCookedMode} style={{...fpill(false),fontSize:11,color:theme.textDim}}>Cancel</button>
              <button onClick={savePickedHomeCooked} disabled={!homeCookedPicked.length || homeCookedBusy} style={{marginLeft:"auto",padding:"8px 14px",borderRadius:9,border:"none",background:"#f59e0b",color:"#261500",fontWeight:700,fontSize:12.5,cursor:"pointer",fontFamily:"inherit",opacity:(homeCookedPicked.length&&!homeCookedBusy)?1:0.4}}>{homeCookedBusy ? "Saving…" : "Save " + homeCookedPicked.length}</button>
            </div>
          </div>
        )}
        {homeCookedError && <div role="alert" style={{fontSize:11.5,color:theme.danger,background:`${theme.danger}12`,border:`1px solid ${theme.danger}55`,borderRadius:9,padding:"8px 10px",marginBottom:12}}>{homeCookedError}</div>}
        {/* Add missing entries — first thing in the card, above the month nav */}
        {canMulti && !multiMode && !homeCookedMode && (
          <button onClick={() => { setMultiMode(true); setPicked([]); }} style={{width:"100%",marginBottom:12,padding:"12px",borderRadius:11,border:"1px solid rgba(34,197,94,0.4)",background:"rgba(34,197,94,0.1)",color:"#22c55e",cursor:"pointer",fontWeight:700,fontSize:13.5,fontFamily:"inherit",textAlign:"left"}}>
            + Add missing entries
            <span style={{display:"block",fontWeight:500,fontSize:10.5,color:theme.textMuted,marginTop:2}}>Pick the days you visited {quickShop}, then type the amounts</span>
          </button>
        )}
        {multiMode && (
          <div style={{marginBottom:12,background:"rgba(34,197,94,0.1)",border:"1px solid rgba(34,197,94,0.35)",borderRadius:11,padding:"11px 12px"}}>
            <div style={{fontSize:13.5,fontWeight:700,color:"#22c55e",marginBottom:2}}>Add missing entries</div>
            <div style={{fontSize:11.5,color:"#fff",fontWeight:600,marginBottom:9}}>Tap the days you visited {quickShop} — {picked.length} selected{pickedOffMonth ? <span style={{color:theme.textMuted,fontWeight:500}}> ({pickedOffMonth} in other months)</span> : null}</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
              <button onClick={pickEmptyThisMonth} style={{...fpill(false),fontSize:11}}>All empty days this month</button>
              {picked.length > 0 && <button onClick={() => setPicked([])} style={{...fpill(false),fontSize:11,color:theme.textDim}}>Clear</button>}
              <button onClick={exitMulti} style={{...fpill(false),fontSize:11,color:theme.textDim}}>Cancel</button>
              <button onClick={() => { setBatchMsg(""); setBatchOpen(true); }} disabled={!picked.length} style={{marginLeft:"auto",padding:"8px 14px",borderRadius:9,border:"none",background:"#22c55e",color:"#06210f",fontWeight:700,fontSize:12.5,cursor:"pointer",fontFamily:"inherit",opacity:picked.length?1:0.4}}>Review selected days →</button>
            </div>
          </div>
        )}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <button onClick={() => setViewDate(v => v.month===0?{year:v.year-1,month:11}:{...v,month:v.month-1})} style={{background:theme.inputBg,border:"none",borderRadius:6,width:30,height:30,cursor:"pointer",color:theme.textMuted,display:"inline-flex",alignItems:"center",justifyContent:"center"}}><Icon name="chevronLeft" size={16}/></button>
          <div style={{fontSize:14,fontWeight:600,color:"#fff"}}>{MONTHS_FULL[viewDate.month]} {viewDate.year}</div>
          <button onClick={() => setViewDate(v => v.month===11?{year:v.year+1,month:0}:{...v,month:v.month+1})} style={{background:theme.inputBg,border:"none",borderRadius:6,width:30,height:30,cursor:"pointer",color:theme.textMuted,display:"inline-flex",alignItems:"center",justifyContent:"center"}}><Icon name="chevronRight" size={16}/></button>
        </div>
        {/* Weekly Focus task controls */}
        <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center",justifyContent:"center",marginBottom:10}}>
          <button onClick={() => setShowTasks(s => !s)} style={pillish(showTasks, theme)}>{showTasks ? "☑" : "☐"} Focus tasks</button>
          <button onClick={() => { setTasks(getFocusTasks()); setImportMsg(""); setImportOpen(true); }} style={pillish(false, theme)}>Import</button>
          <button onClick={() => setPrintOpen(true)} style={pillish(false, theme)}>🖨 Print sheet</button>
          <span style={{fontSize:10,color:theme.textDim}}>{openTasks} open · {tasks.length} total</span>
        </div>
        {/* Shop + category filter — shared with History, remembered until cleared */}
        <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center",marginBottom:10}}>
          <button onClick={() => setPickSheet("cat")} style={fpill(!!cat)}>{cat ? <>{getCatIcon(cat)} {cat}</> : "All categories"}<span style={{opacity:0.6,fontSize:10}}>▾</span></button>
          <button onClick={() => setPickSheet("shop")} style={{...fpill(!!shopFilter),maxWidth:"55%"}}><span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{shopFilter || "All shops"}</span><span style={{opacity:0.6,fontSize:10}}>▾</span></button>
          <button onClick={() => { setSearchQ(""); setPickSheet("search"); }} title="Search shops and categories" style={{...fpill(false),padding:"6px 8px"}}><Icon name="search" size={14}/></button>
          {filtering && <button onClick={clearFilter} style={{...fpill(false),color:theme.textDim}}>Clear</button>}
        </div>
        {filtering && (
          <div style={{background:"rgba(96,165,250,0.09)",border:"1px solid rgba(96,165,250,0.25)",borderRadius:11,padding:"9px 12px",marginBottom:10,display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
            <div style={{minWidth:0}}>
              <div style={{fontSize:12.5,fontWeight:700,color:"#fff",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{shopFilter || cat}</div>
              <div style={{fontSize:10.5,color:theme.textMuted,marginTop:1}}>{matched.length} {matched.length===1?"entry":"entries"} on {auditDays.length} days · all time</div>
            </div>
            <div style={{fontSize:14,fontWeight:700,color:theme.primary,whiteSpace:"nowrap"}}>{fmt(matchedTotal)}</div>
          </div>
        )}
        {/* Multi-day fill — kept above the grid so it is reachable without scrolling */}

        <div className="cm-calendar-legend">
          <span className="cm-calendar-lunch">🍳 Home-cooked</span>
          {filtering ? <span className="cm-calendar-amount">Blue · {shopFilter ? "shop" : "category"} expense</span> : (
            <><span><span style={{color:"#4ade80"}}>●</span> Normal</span><span>📌 Fixed</span><span>⚡ Outlier</span></>
          )}
        </div>
        <div className="cm-calendar-month">
          <div className="cm-calendar-grid cm-calendar-weekdays">
            {["Mo","Tu","We","Th","Fr","Sa","Su"].map(day => <span key={day}>{day}</span>)}
          </div>
          <div className="cm-calendar-grid">
            {Array.from({length:firstDayOfWeek}).map((_,i) => <div key={`e-${i}`}/>)}
            {Array.from({length:daysInMonth}).map((_,i) => {
              const day = i + 1;
              const iso = isoOf(day);
              const today = isToday(day);
              const indicators = filtering ? null : getDateIndicators(day);
              const dayTasks = showTasks ? (tasksByDate[iso] || []) : [];
              const dayOpen = dayTasks.filter(task => !task.done).length;
              const hit = filtering ? matchedByDate[iso] : null;
              const cooked = homeCookedSet.has(iso);
              const selected = homeCookedMode ? homeCookedPicked.includes(iso) : multiMode && picked.includes(iso);
              return (
                <button
                  key={day}
                  className="cm-calendar-day"
                  data-cooked={cooked || undefined}
                  data-expense={!!hit || undefined}
                  data-selected={selected ? (homeCookedMode ? "lunch" : "expense") : undefined}
                  aria-current={today ? "date" : undefined}
                  aria-pressed={homeCookedMode || multiMode ? selected : undefined}
                  aria-label={`${iso}${cooked ? ", home-cooked lunch saved" : ""}${hit ? ", " + fmt(hit.sum) : ""}`}
                  onClick={() => homeCookedMode ? toggleHomeCookedPicked(iso) : multiMode ? toggleDay(iso) : openPanel(iso)}
                >
                  <span className="cm-calendar-day-top">
                    <span className="cm-calendar-day-number">{day}</span>
                    {dayTasks.length > 0 && (
                      <span className="cm-calendar-task" title={dayTasks.map(task => task.title).join(", ")}>{dayOpen || "✓"}</span>
                    )}
                  </span>
                  {cooked && (
                    <span className="cm-calendar-lunch" aria-hidden="true">
                      <span className="cm-calendar-lunch-icon">🍳</span>
                      <span className="cm-calendar-lunch-full">Home-cooked</span>
                      <span className="cm-calendar-lunch-short">Home</span>
                    </span>
                  )}
                  {hit && <span className="cm-calendar-amount">{hit.n > 1 ? hit.n + "×" : fmt(hit.sum)}</span>}
                  {indicators && (
                    <span className="cm-calendar-indicators">
                      {indicators.map((indicator, idx) => (
                        <span key={idx} style={{color:indicator === "●" ? "#4ade80" : undefined}}>{indicator}</span>
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        {filtering && (
          <button onClick={() => setAuditOpen(o => !o)} style={{marginTop:10,width:"100%",padding:"10px",borderRadius:10,border:`1px solid ${theme.cardBorder}`,background:theme.inputBg,color:"#fff",cursor:"pointer",fontWeight:600,fontSize:12.5,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            {auditOpen ? "Hide entries" : "Check entries"}
            {(auditDupes > 0 || auditGaps > 0) && <span style={{fontSize:10.5,fontWeight:700,color:"#f59e0b",background:"rgba(245,158,11,0.14)",padding:"2px 7px",borderRadius:6}}>{auditDupes ? auditDupes + " possible double" + (auditDupes===1?"":"s") : ""}{auditDupes && auditGaps ? " · " : ""}{auditGaps ? auditGaps + " gap" + (auditGaps===1?"":"s") : ""}</span>}
          </button>
        )}
      </div>

      {/* Inline audit list: newest first, 30 at a time */}
      {filtering && auditOpen && (
        <div style={{marginTop:12}}>
          <div style={{fontSize:10,fontWeight:700,letterSpacing:0.8,textTransform:"uppercase",color:theme.textDim,marginBottom:7}}>Every entry · newest first · {auditDays.length} days</div>
          <div style={{display:"flex",flexDirection:"column",gap:5}}>
            {auditDays.slice(0, auditShown).map((d, i) => {
              const gap = gapBefore(i);
              const inMonth = d.date.slice(0,7) === `${viewDate.year}-${String(viewDate.month+1).padStart(2,"0")}`;
              return (
                <React.Fragment key={d.date}>
                  <button onClick={() => { const [y,m] = d.date.split("-").map(Number); setViewDate({year:y,month:m-1}); openPanel(d.date); }} style={{display:"flex",alignItems:"center",gap:11,background:theme.cardBg,border:`1px solid ${d.dupe?"rgba(245,158,11,0.45)":inMonth?"rgba(96,165,250,0.3)":theme.cardBorder}`,borderRadius:11,padding:"9px 12px",cursor:"pointer",textAlign:"left",fontFamily:"inherit",width:"100%"}}>
                    <span style={{textAlign:"center",minWidth:34}}>
                      <span style={{display:"block",fontSize:14,fontWeight:700,color:"#fff",lineHeight:1.1}}>{Number(d.date.slice(8))}</span>
                      <span style={{display:"block",fontSize:9,color:theme.textDim}}>{MONTHS_SHORT[Number(d.date.slice(5,7))]} {d.date.slice(0,4)}</span>
                    </span>
                    <span style={{flex:1,minWidth:0}}>
                      <span style={{display:"block",fontSize:12.5,fontWeight:600,color:"#fff",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{[...new Set(d.items.map(e => shopFilter ? e.category : e.shop))].join(" · ")}</span>
                      <span style={{display:"block",fontSize:10.5,color:d.dupe?"#f59e0b":theme.textMuted,marginTop:1}}>{d.dupe ? "Same shop + amount twice — check for a double" : d.n > 1 ? d.n + " entries" : "1 entry"}</span>
                    </span>
                    <span style={{fontSize:13.5,fontWeight:700,color:"#fff",whiteSpace:"nowrap"}}>{fmt(d.sum)}</span>
                  </button>
                  {gap > 0 && (
                    <div style={{display:"flex",alignItems:"center",gap:8,padding:"2px 2px"}}>
                      <span style={{flex:1,height:1,background:"repeating-linear-gradient(90deg,rgba(245,158,11,0.5) 0 4px,transparent 4px 8px)"}}></span>
                      <span style={{fontSize:10,color:"#f59e0b",fontWeight:600,whiteSpace:"nowrap"}}>{gap} days with nothing logged</span>
                      <span style={{flex:1,height:1,background:"repeating-linear-gradient(90deg,rgba(245,158,11,0.5) 0 4px,transparent 4px 8px)"}}></span>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
            {auditDays.length > auditShown && (
              <button onClick={() => setAuditShown(n => n + 30)} style={{padding:"10px",borderRadius:10,border:`1px dashed ${theme.cardBorder}`,background:"transparent",color:theme.primary,cursor:"pointer",fontWeight:600,fontSize:12,fontFamily:"inherit"}}>Load {Math.min(30, auditDays.length - auditShown)} more · {auditDays.length - auditShown} left</button>
            )}
          </div>
        </div>
      )}

      {/* Filter pick sheets */}
      {pickSheet && (
        <Modal sheet onClose={() => setPickSheet(null)}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:15,fontWeight:700,color:"#fff"}}>{pickSheet==="cat"?"Category":pickSheet==="shop"?"Shop":"Search"}</div>
            <button onClick={() => setPickSheet(null)} style={{background:theme.inputBg,border:"none",borderRadius:8,width:30,height:30,cursor:"pointer",color:theme.textMuted,fontSize:16,lineHeight:1}}>×</button>
          </div>
          {pickSheet==="search" && <input autoFocus value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Shop or category…" style={{width:"100%",boxSizing:"border-box",background:theme.inputBg,border:`1px solid ${theme.inputBorder}`,borderRadius:10,padding:"11px 12px",fontSize:14,color:theme.text,outline:"none",fontFamily:"inherit",marginBottom:10}}/>}
          <div style={{display:"flex",flexDirection:"column",gap:5,maxHeight:"55vh",overflowY:"auto"}}>
            {pickSheet==="cat" && <>
              <button onClick={() => pickCatF(null)} style={{display:"flex",alignItems:"center",gap:10,background:theme.inputBg,border:"none",borderRadius:10,padding:"11px 12px",cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:"inherit",color:cat?theme.textMuted:"#fff"}}>All categories</button>
              {catList.map(c => <button key={c} onClick={() => pickCatF(c)} style={{display:"flex",alignItems:"center",gap:10,background:theme.inputBg,border:"none",borderRadius:10,padding:"11px 12px",cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:"inherit",color:cat===c?theme.primary:theme.text}}><span style={{fontSize:16}}>{getCatIcon(c)}</span><span style={{flex:1,textAlign:"left"}}>{c}</span><span style={{fontSize:11,color:theme.textDim}}>{catCounts[c]}</span></button>)}
            </>}
            {pickSheet==="shop" && <>
              <button onClick={() => { setShopFilter(null); setPickSheet(null); }} style={{display:"flex",alignItems:"center",gap:10,background:theme.inputBg,border:"none",borderRadius:10,padding:"11px 12px",cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:"inherit",color:shopFilter?theme.textMuted:"#fff"}}>All shops{cat ? " in " + cat : ""}</button>
              {shopCounts.map(s => <button key={s.name} onClick={() => pickShopF(s.name)} style={{display:"flex",alignItems:"center",gap:10,background:theme.inputBg,border:"none",borderRadius:10,padding:"11px 12px",cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:"inherit",color:shopFilter===s.name?theme.primary:theme.text}}><span style={{fontSize:15}}>{getCatIcon(s.cat)}</span><span style={{flex:1,textAlign:"left",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.name}</span><span style={{fontSize:11,color:theme.textDim}}>{s.n}</span></button>)}
            </>}
            {pickSheet==="search" && (searchQ.trim() ? (searchHits.length ? searchHits.map(h => <button key={h.kind+h.value} onClick={() => h.kind==="shop" ? pickShopF(h.value) : pickCatF(h.value)} style={{display:"flex",alignItems:"center",gap:10,background:theme.inputBg,border:"none",borderRadius:10,padding:"11px 12px",cursor:"pointer",fontSize:13,fontWeight:600,fontFamily:"inherit",color:theme.text}}><span style={{fontSize:15}}>{h.icon}</span><span style={{flex:1,textAlign:"left",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.value}</span><span style={{fontSize:9.5,color:theme.textDim,textTransform:"uppercase",letterSpacing:0.5}}>{h.kind==="shop"?"shop":"category"}</span><span style={{fontSize:11,color:theme.textMuted,minWidth:18,textAlign:"right"}}>{h.n}</span></button>) : <div style={{fontSize:12,color:theme.textDim,padding:"8px 2px"}}>Nothing matches “{searchQ}”.</div>) : <div style={{fontSize:12,color:theme.textDim,padding:"8px 2px"}}>Type part of a shop or category name.</div>)}
          </div>
        </Modal>
      )}
      {/* Batch form: each selected day can be a paid expense or a home-cooked lunch. */}
      {batchOpen && (
        <Modal sheet onClose={() => !batchSaving && setBatchOpen(false)}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <div>
              <div style={{fontSize:15,fontWeight:700,color:"#fff"}}>{getCatIcon(quickCat)} {quickShop}</div>
              <div style={{fontSize:11,color:theme.textMuted}}>{pickedSorted.length} days · {quickCat}</div>
            </div>
            <button disabled={batchSaving} onClick={() => setBatchOpen(false)} aria-label="Close batch" style={{background:theme.inputBg,border:"none",borderRadius:8,width:30,height:30,cursor:"pointer",color:theme.textMuted,fontSize:16}}>×</button>
          </div>
          <div className="cm-calendar-batch-actions">
            <button
              className="cm-calendar-lunch-toggle"
              aria-pressed={batchLunchDates.length > 0 && !batchPaidDates.length}
              disabled={batchSaving || !pickedSorted.length}
              onClick={() => setBatchHomeCooked(batchPaidDates.length ? pickedSorted : [])}
            >{batchPaidDates.length ? "🍳 Mark all home-cooked" : "Use amounts for all"}</button>
            {lastAmt != null && batchPaidDates.length > 0 && (
              <button disabled={batchSaving} onClick={() => fillAll(lastAmt)} style={{...fpill(false),fontSize:11}}>Fill amounts with {fmt(lastAmt)}</button>
            )}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:6,paddingRight:2}}>
            {pickedSorted.map(date => {
              const cooked = batchHomeCooked.includes(date);
              const dupe = matchedByDate[date]?.n || 0;
              return (
                <div key={date} className="cm-calendar-batch-row" style={{background:theme.inputBg,borderColor:dupe ? "rgba(245,158,11,0.4)" : theme.cardBorder}}>
                  <span className="cm-calendar-batch-date">
                    <strong>{Number(date.slice(8))} {MONTHS_SHORT[Number(date.slice(5,7))]}</strong>
                    <span>{dupe ? "Already " + dupe : WEEKDAYS_SHORT[dateOfIso(date).getDay()]}</span>
                  </span>
                  {cooked ? (
                    <span className="cm-calendar-batch-no-expense">No expense</span>
                  ) : (
                    <input
                      ref={el => { batchRefs.current[date] = el; }}
                      type="number" inputMode="decimal" min="0"
                      aria-label={`Amount for ${date}`}
                      disabled={batchSaving}
                      value={batchAmts[date] || ""}
                      onChange={e => setBatchAmts(amounts => ({ ...amounts, [date]: e.target.value }))}
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); focusNext(date); } }}
                      placeholder={lastAmt != null ? fmt(lastAmt) : "Amount"}
                      style={{minWidth:0,width:"100%",background:theme.cardBg,border:`1px solid ${theme.inputBorder}`,borderRadius:9,padding:"8px 10px",fontSize:15,color:theme.text,fontFamily:"inherit"}}
                    />
                  )}
                  <button
                    className="cm-calendar-lunch-toggle"
                    aria-pressed={cooked}
                    aria-label={`Home-cooked on ${date}`}
                    disabled={batchSaving}
                    onClick={() => toggleBatchLunch(date)}
                  >{cooked ? "🍳 Home-cooked ✓" : "🍳 Home-cooked"}</button>
                  <button
                    className="cm-calendar-batch-drop"
                    disabled={batchSaving}
                    onClick={() => {
                      setPicked(days => days.filter(day => day !== date));
                      setBatchHomeCooked(days => days.filter(day => day !== date));
                      setBatchAmts(amounts => { const next = { ...amounts }; delete next[date]; return next; });
                    }}
                    aria-label={`Drop ${date} from batch`}
                  >×</button>
                </div>
              );
            })}
          </div>
          {(batchMsg || (batchLunchDates.length > 0 && homeCookedError)) && (
            <div role="alert" style={{fontSize:11,color:"#fbbf24",marginTop:8}}>
              {batchMsg} {batchLunchDates.length > 0 && homeCookedError}
            </div>
          )}
          <div style={{display:"flex",alignItems:"center",gap:10,marginTop:12,position:"sticky",bottom:-16,background:"#1a1a2e",padding:"10px 0 4px",borderTop:`1px solid ${theme.cardBorder}`}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:16,fontWeight:700,color:"#fff"}}>{fmt(batchTotal)}</div>
              <div style={{fontSize:11,color:"#cbd5e1"}}>{batchExpenseDates.length} paid · {batchLunchDates.length} home-cooked</div>
            </div>
            <button onClick={saveBatch} disabled={batchSaving || !batchCount} style={{padding:"12px 16px",borderRadius:11,border:"none",background:"#22c55e",color:"#06210f",fontWeight:700,fontSize:13.5,cursor:"pointer",fontFamily:"inherit",opacity:(batchSaving||!batchCount)?0.45:1}}>{batchSaving ? "Saving…" : "Save " + batchCount}</button>
          </div>
        </Modal>
      )}
      {panelDate && (
        <Modal sheet onClose={() => setPanelDate(null)}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div>
              <div style={{fontSize:15,fontWeight:700,color:"#fff"}}>{panelDate}</div>
              <div style={{fontSize:11,color:theme.textMuted}}>{panelExpenses.length} {panelExpenses.length===1?"entry":"entries"} · {fmt(panelTotal)}{filtering && panelExpenses.length < panelAllCount ? ` · filtered, ${panelAllCount - panelExpenses.length} hidden` : ""}</div>
            </div>
            <button onClick={() => setPanelDate(null)} style={{background:theme.inputBg,border:"none",borderRadius:8,width:30,height:30,cursor:"pointer",color:theme.textMuted,fontSize:16,lineHeight:1}}>×</button>
          </div>
          {openStopDay && (() => { const n = stopDay(getStops(), [], panelDate, currency).rows.length; return n > 0 && <button onClick={() => { const day = panelDate; setPanelDate(null); openStopDay(day); }} style={{...fpill(false),minHeight:44,width:"100%",justifyContent:"space-between",marginBottom:10,boxSizing:"border-box"}}><span>📍 {n} {n === 1 ? "stop" : "stops"} this day</span><span style={{color:theme.primary}}>See in order ›</span></button>; })()}
          <div style={{marginBottom:14,background:"rgba(245,158,11,0.09)",border:"1px solid rgba(245,158,11,0.3)",borderRadius:11,padding:"10px 12px",display:"flex",alignItems:"center",gap:10}}>
            <span aria-hidden="true" style={{fontSize:20}}>🍳</span>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:12.5,fontWeight:700,color:"#fff"}}>Home-cooked lunch</div>
              <div style={{fontSize:10.5,color:theme.textMuted}}>{homeCookedSet.has(panelDate) ? "Saved · does not affect spending" : "Account for lunch without adding an expense"}</div>
            </div>
            {homeCookedSet.has(panelDate) ?
              <button onClick={() => removeHomeCooked(panelDate)} disabled={homeCookedBusy} style={{...fpill(false),color:theme.danger,opacity:homeCookedBusy?0.5:1}}>Remove</button> :
              <button onClick={() => saveHomeCooked([panelDate])} disabled={homeCookedBusy || !!homeCookedError} style={{...fpill(true),borderColor:"rgba(245,158,11,0.45)",background:"rgba(245,158,11,0.18)",color:"#f59e0b",opacity:(homeCookedBusy||homeCookedError)?0.5:1}}>{homeCookedBusy ? "Saving…" : "Mark"}</button>}
          </div>
          {(tasksByDate[panelDate] || []).length > 0 && (
            <div style={{marginBottom:14}}>
              <div style={{fontSize:10,fontWeight:700,letterSpacing:0.5,textTransform:"uppercase",color:theme.textDim,marginBottom:6}}>Focus tasks</div>
              <div style={{display:"flex",flexDirection:"column",gap:5}}>
                {(tasksByDate[panelDate] || []).map(t => (
                  <button key={t.id} onClick={() => toggleTask(t.id)} style={{display:"flex",alignItems:"center",gap:9,background:theme.inputBg,border:"none",borderRadius:10,padding:"9px 12px",cursor:"pointer",textAlign:"left",fontFamily:"inherit"}}>
                    <span style={{width:16,height:16,flexShrink:0,borderRadius:5,border:`1.5px solid ${t.done ? "#22c55e" : theme.cardBorder}`,background:t.done?"#22c55e":"transparent",color:"#06210f",fontSize:11,display:"inline-flex",alignItems:"center",justifyContent:"center"}}>{t.done ? "✓" : ""}</span>
                    <span style={{flex:1,minWidth:0,fontSize:13,fontWeight:600,color:t.done?theme.textDim:"#fff",textDecoration:t.done?"line-through":"none"}}>{t.title}</span>
                    {t.time && <span style={{fontSize:11,color:theme.textMuted,flexShrink:0}}>{t.time}</span>}
                    {t.category && <span style={{fontSize:10,color:theme.textMuted,background:theme.cardBg,padding:"2px 7px",borderRadius:6,flexShrink:0}}>{t.category}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
          {panelExpenses.length === 0 ? (
            <div style={{textAlign:"center",padding:"24px 0",color:theme.textMuted,fontSize:13}}>No entries for this day.</div>
          ) : (
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {panelExpenses.map(e => (
                <div key={e.id} style={{display:"flex",alignItems:"center",gap:10,background:theme.inputBg,borderRadius:10,padding:"10px 12px"}}>
                  <span style={{fontSize:18}} title={e.category}>{getCatIcon(e.category)}</span>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:6}}>
                      <span style={{fontSize:13,fontWeight:600,color:"#fff",whiteSpace:"normal",overflowWrap:"anywhere"}} title={expenseShopLabel(e)}>{expenseShopLabel(e)}</span>
                      {e._pending && <span title="Saved on this device · waiting to sync" style={{fontSize:9.5,fontWeight:700,color:theme.warning,border:`1px solid ${theme.warning}66`,borderRadius:5,padding:"0 5px",flexShrink:0}}>waiting</span>}
                      {EXPENSE_TYPES[e.expense_type]?.icon && <span style={{fontSize:11}}>{EXPENSE_TYPES[e.expense_type].icon}</span>}
                    </div>
                    {(e.tags||"").split(",").filter(Boolean).length > 0 && (
                      <div style={{display:"flex",gap:3,marginTop:2}}>
                        {(e.tags||"").split(",").filter(Boolean).map(t => (
                          <span key={t} title={t} style={{fontSize:11}}>{getTagIcon(t)}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span style={{fontSize:14,fontWeight:700,color:"#fff",whiteSpace:"nowrap"}}>{fmt(e.amount)}</span>
                  <div style={{display:"flex",alignItems:"center",flexShrink:0}}>
                    {canAddReturnJourney(e) && <button onClick={() => addReturnJourney(e)} style={{background:theme.primaryGlow,border:`1px solid ${theme.cardBorder}`,borderRadius:7,color:theme.text,padding:"6px 8px",fontSize:11,cursor:"pointer"}}>Add return</button>}
                    <button title={hasReturnJourney(e) ? "Edit round trip" : "Edit"} onClick={() => openEdit(e)} style={{background:"none",border:"none",cursor:"pointer",opacity:0.85,padding:"3px 5px",color:theme.textMuted,display:"inline-flex"}}><Icon name="pencil" size={15}/></button>
                    <button title="Delete" onClick={() => requestDelete(e)} style={{background:"none",border:"none",cursor:"pointer",opacity:0.85,padding:"3px 5px",color:theme.danger,display:"inline-flex"}}><Icon name="trash" size={15}/></button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {/* Quick add: shop + category come from the filter, so only the amount is typed here */}
          {quickShop && quickCat && (
            <div style={{marginTop:12,background:"rgba(96,165,250,0.09)",border:"1px solid rgba(96,165,250,0.25)",borderRadius:11,padding:"10px 12px"}}>
              <div style={{fontSize:10,fontWeight:700,letterSpacing:0.5,textTransform:"uppercase",color:theme.textDim,marginBottom:6}}>Add {getCatIcon(quickCat)} {quickShop} on {Number(panelDate.slice(8))} {MONTHS_SHORT[Number(panelDate.slice(5,7))]}</div>
              <div style={{display:"flex",gap:6,alignItems:"center"}}>
                <input type="number" inputMode="decimal" min="0" autoFocus={panelExpenses.length===0} value={quickAmt} onChange={e => setQuickAmt(e.target.value)} onKeyDown={e => { if (e.key==="Enter") quickAdd(quickAmt); }} placeholder={lastAmt != null ? fmt(lastAmt) : "Amount"} style={{flex:1,minWidth:0,background:theme.inputBg,border:`1px solid ${theme.inputBorder}`,borderRadius:10,padding:"10px 12px",fontSize:15,fontWeight:600,color:theme.text,outline:"none",fontFamily:"inherit"}}/>
                {lastAmt != null && <button onClick={() => quickAdd(lastAmt)} disabled={quickSaving} title="Same as last time" style={{...fpill(false),padding:"9px 11px",whiteSpace:"nowrap",opacity:quickSaving?0.5:1}}>= {fmt(lastAmt)}</button>}
                <button onClick={() => quickAdd(quickAmt)} disabled={quickSaving || !(Number(quickAmt) > 0)} style={{padding:"9px 14px",borderRadius:10,border:"none",background:theme.primary,color:"#fff",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"inherit",opacity:(quickSaving || !(Number(quickAmt) > 0))?0.45:1}}>{quickSaving ? "…" : "Save"}</button>
              </div>
              {panelExpenses.length > 0 && <div style={{fontSize:10.5,color:"#f59e0b",marginTop:6}}>Already {panelExpenses.length} {quickShop} {panelExpenses.length===1?"entry":"entries"} this day — saving adds another.</div>}
            </div>
          )}
          {/* Full Add tab pre-dated to this day, for anything the quick box can't do */}
          <button onClick={() => { setPresetDate(panelDate); setView("add"); setPanelDate(null); }}
            style={{marginTop:quickShop?8:12,width:"100%",padding:"10px",borderRadius:10,border:`1px dashed ${theme.cardBorder}`,background:quickShop?"transparent":theme.inputBg,color:quickShop?theme.textMuted:theme.primary,cursor:"pointer",fontWeight:600,fontSize:12,fontFamily:"inherit"}}>
            {quickShop ? "Open full Add form instead" : "+ Add entry"}
          </button>
        </Modal>
      )}

      {/* Import tasks from the Weekly Focus app */}
      {importOpen && (
        <Modal onClose={() => setImportOpen(false)}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
            <div>
              <div style={{fontSize:15,fontWeight:700,color:"#fff"}}>Weekly Focus tasks</div>
              <div style={{fontSize:11,color:theme.textMuted,marginTop:2}}>Auto-read from <code style={{color:theme.primary}}>{FOCUS_TASKS_KEY}</code> · {tasks.length} loaded</div>
            </div>
            <button onClick={() => setImportOpen(false)} style={{background:theme.inputBg,border:"none",borderRadius:8,width:30,height:30,cursor:"pointer",color:theme.textMuted,fontSize:16,lineHeight:1}}>×</button>
          </div>
          <div style={{fontSize:11.5,color:theme.textMuted,lineHeight:1.5,marginBottom:8}}>
            Paste JSON from the Weekly Focus app — an array, {"{tasks:[…]}"} or {"{days:{mon:[…]}}"} — or just one task per line.
          </div>
          <textarea value={importText} onChange={(e) => { setImportText(e.target.value); setImportMsg(""); }} rows={7}
            placeholder={'[{"title":"Draft the report","date":"2026-08-31","time":"09:00","category":"Work"}]'}
            style={{width:"100%",background:theme.inputBg,border:`1px solid ${theme.inputBorder}`,borderRadius:10,color:theme.text,padding:"10px 12px",fontSize:12,fontFamily:"ui-monospace, SFMono-Regular, Menlo, monospace",resize:"vertical"}}/>
          {importMsg && <div style={{fontSize:11.5,color:theme.primary,marginTop:8}}>{importMsg}</div>}
          <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}>
            <button onClick={doImport} style={{flex:1,minWidth:120,padding:"10px",borderRadius:10,border:"none",background:theme.primary,color:"#fff",fontWeight:700,fontSize:12.5,cursor:"pointer",fontFamily:"inherit"}}>Import</button>
            <button onClick={() => { setTasks(getFocusTasks()); setImportMsg("Reloaded from the Weekly Focus app."); }} style={{padding:"10px 14px",borderRadius:10,border:`1px solid ${theme.cardBorder}`,background:theme.inputBg,color:theme.text,fontWeight:600,fontSize:12.5,cursor:"pointer",fontFamily:"inherit"}}>Reload</button>
            <button onClick={() => { if (tasks.length && confirm("Remove all " + tasks.length + " imported tasks?")) { setFocusTasks([]); setTasks([]); setImportMsg("Cleared."); } }} style={{padding:"10px 14px",borderRadius:10,border:`1px solid ${theme.cardBorder}`,background:"transparent",color:theme.danger,fontWeight:600,fontSize:12.5,cursor:"pointer",fontFamily:"inherit"}}>Clear</button>
          </div>
        </Modal>
      )}

      {printOpen && <PrintSheet tasks={tasks} anchorDate={panelDate || (new Date().getFullYear() === viewDate.year && new Date().getMonth() === viewDate.month ? todayStr() : isoOf(1))} onClose={() => setPrintOpen(false)}/>}

      {/* Edit/delete modals from the shared hook. Wrapped in a stacking
          context above the day-panel sheet (sheet zIndex=300) so they layer
          OVER the open panel; closing them returns to the still-open panel. */}
      <div style={{position:"relative",zIndex:400}}>{modals}</div>
    </div>
  );
}

// ═══════════════════════════════════════════
//  TAG SELECTOR (Multi-select chips)
// ═══════════════════════════════════════════
// ═══════════════════════════════════════════
//  MEALS CALENDAR + MISSING ENTRIES (v100) · read-only views on the same records as History.
//  Neither view writes anything except its own display choices (rules, filters, dismissed
//  hints) in this browser. Saving a correction comes in a later step.
// ═══════════════════════════════════════════
function useMealCfg() {
  const [cfg, setCfg] = useState(getMealCfg);
  useEffect(() => { const h = () => setCfg(getMealCfg()); window.addEventListener(MEAL_CFG_EVT, h); return () => window.removeEventListener(MEAL_CFG_EVT, h); }, []);
  const update = (patch) => { const next = { ...getMealCfg(), ...patch }; setMealCfg(next); setCfg(next); };
  return [cfg, update];
}
function useNarrow() {
  const q = "(max-width: 720px)";
  const [narrow, setNarrow] = useState(() => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(q).matches : false));
  useEffect(() => { if (!window.matchMedia) return; const m = window.matchMedia(q), h = () => setNarrow(m.matches); h(); m.addEventListener ? m.addEventListener("change", h) : m.addListener(h); return () => (m.removeEventListener ? m.removeEventListener("change", h) : m.removeListener(h)); }, []);
  return narrow;
}
// Everything the views read besides expenses: the home-cooked lunch marker, stops, saved
// branches and pins (to name places). Hub visits come from useHubVisits. All read-only.
function useMealEvidence() {
  const { supabase, stopPins = [] } = useTheme();
  const branches = useBranches();
  const [homeDates, setHomeDates] = useState([]);
  const [homeNote, setHomeNote] = useState("");
  const [stops, setStops] = useState(getStops);
  useEffect(() => { const h = () => setStops(getStops()); window.addEventListener(STOPS_EVT, h); return () => window.removeEventListener(STOPS_EVT, h); }, []);
  useEffect(() => {
    let dead = false;
    (async () => {
      const { data, error } = await supabase.from("cost_management_home_cooked_lunches").select("lunch_date").order("lunch_date");
      if (dead) return;
      if (error) { setHomeNote("Home-cooked lunches couldn't be read, so they show as missing."); return; }
      setHomeNote(""); setHomeDates((data || []).map((r) => r.lunch_date));
    })();
    return () => { dead = true; };
  }, [supabase]);
  const statuses = useMemo(() => homeDates.map((date) => ({ date, meal: "lunch", status: "home" })), [homeDates]);
  const namers = useMemo(() => mealNamers({ pins: stopPins, branches, stops }), [stopPins, branches, stops]);
  return { statuses, stops, namers, homeNote };
}
// Hub visits (coordinates and times) for the dates in view, read once per range; hints fall
// back to stops and purchases when they can't be read.
function useHubVisits(from, to) {
  const { supabase } = useTheme();
  const [visits, setVisits] = useState([]);
  useEffect(() => {
    let dead = false;
    if (!ymdValid(from) || !ymdValid(to) || !navigator.onLine) return;
    (async () => {
      try {
        const { data, error } = await supabase.from("akatsuki_visits").select("since,until,last_seen_at,lat,lng,merged_into")
          .gte("since", `${from}T00:00:00+09:00`).lte("since", `${to}T23:59:59+09:00`).order("since").limit(3000);
        if (!dead && !error) setVisits(data || []);
      } catch (e) { /* hints fall back to stops and purchases */ }
    })();
    return () => { dead = true; };
  }, [supabase, from, to]);
  return visits;
}
const MEAL_DISMISS_KEY = "cm_meal_hint_dismissed";
const getDismissedHints = () => { try { const a = JSON.parse(localStorage.getItem(MEAL_DISMISS_KEY)); return new Set(Array.isArray(a) ? a : []); } catch (e) { return new Set(); } };
const setDismissedHints = (set) => { try { localStorage.setItem(MEAL_DISMISS_KEY, JSON.stringify([...set].slice(-2000))); } catch (e) {} };
function mealStateStyle(state, theme) {
  const c = { recorded: theme.success, home: "#f59e0b", skipped: theme.textMuted, review: theme.warning, missing: theme.danger, pending: theme.textDim }[state];
  if (!c) return { color: theme.textDim, background: "transparent", border: `1px dashed ${theme.cardBorder}` };
  return { color: c, background: `${c}1a`, border: `1px solid ${c}55` };
}
function mealCellText(cell) {
  if (!cell) return "";
  if (cell.state === "recorded") return cell.via === "canteen" ? `Canteen ${fmt(cell.amount)}` : fmt(cell.amount);
  if (cell.state === "review") return "Check";
  if (cell.state === "optional" || cell.state === "before" || cell.state === "future") return "—";
  return MEAL_STATE_WORD[cell.state];
}
function MealRulesPanel({ cfg, update, defaultStart }) {
  const { theme, inputStyle } = useTheme();
  const [open, setOpen] = useState(false);
  const start = ymdValid(cfg.start) ? cfg.start : defaultStart;
  const tick = (key, label, help) => (
    <label style={{ display: "flex", gap: 9, alignItems: "flex-start", fontSize: 12, color: theme.text, cursor: "pointer", padding: "6px 0" }}>
      <input type="checkbox" checked={!!cfg[key]} onChange={(e) => update({ [key]: e.target.checked })} style={{ marginTop: 2 }}/>
      <span>{label}<span style={{ display: "block", fontSize: 10.5, color: theme.textMuted }}>{help}</span></span>
    </label>
  );
  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 11, padding: "8px 12px", marginBottom: 10 }}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} style={{ all: "unset", cursor: "pointer", display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 11, color: theme.textMuted, lineHeight: 1.5 }}>
          <b style={{ color: "#fff", fontWeight: 600 }}>Meal rules</b> · from {ymdLabel(start)} · meal tags only{cfg.canteenLunch ? " + canteen = lunch" : ""} · snacks {cfg.snacksDaily ? "daily" : "optional"} · {cfg.includeToday ? "today after cutoffs" : "completed days"}
        </span>
        <Icon name="chevronDown" size={13} style={{ transform: open ? "rotate(180deg)" : "none", flexShrink: 0, color: theme.textMuted }}/>
      </button>
      {open && (
        <div style={{ marginTop: 8, borderTop: `1px solid ${theme.cardBorder}`, paddingTop: 8 }}>
          <div style={{ fontSize: 10.5, color: theme.textMuted, marginBottom: 6 }}>A meal counts as recorded when an expense carries a Breakfast, Lunch, Snacks or Dinner tag, or lunch is marked home cooked. These settings stay on this device.</div>
          <label style={{ fontSize: 12, color: theme.text, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "4px 0" }}>Tracking starts
            <input type="date" value={start} onChange={(e) => update({ start: e.target.value })} style={{ ...inputStyle, width: "auto", padding: "5px 8px", fontSize: 12 }}/>
            {ymdValid(cfg.start) && <button onClick={() => update({ start: "" })} style={pillish(false, theme)}>Use default</button>}
          </label>
          {tick("canteenLunch", `${cfg.canteenShop || "Company canteen"} counts as lunch`, "Off: a canteen purchase is shown as a clue but doesn't close lunch.")}
          {tick("snacksDaily", "Expect snacks every day", "Off: snacks show only when you record them.")}
          {tick("includeToday", "Judge today after each cutoff", "Cutoffs in Japan time: breakfast 10:00, lunch 15:00, snacks 18:00, dinner 23:00.")}
        </div>
      )}
    </div>
  );
}
function MealDetail({ date, meal, cell, day, events, hint, onClose }) {
  const { theme } = useTheme();
  const box = { background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 11, padding: "10px 12px", margin: "6px 0 10px" };
  return (
    <div style={box} role="region" aria-label={`${ymdLabel(date)} ${MEAL_NAME[meal] || "Train fare"}`}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#fff" }}>{ymdLabel(date)} · {MEAL_NAME[meal] || "Train fare"}{cell ? <span style={{ fontWeight: 500, color: theme.textMuted }}> · {MEAL_STATE_WORD[cell.state] || ""}</span> : null}</div>
        <button onClick={onClose} aria-label="Close" style={{ border: "none", background: "none", color: theme.textMuted, cursor: "pointer", fontSize: 14 }}>×</button>
      </div>
      {cell && cell.note && <div style={{ fontSize: 11.5, color: cell.state === "review" ? theme.warning : theme.textMuted, marginBottom: 6 }}>{cell.note}</div>}
      {cell && cell.rows.length > 0 && cell.rows.map((r) => (
        <div key={r.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: theme.text, padding: "3px 0" }}>
          <span>{r.shop}{r.place_name ? ` · ${r.place_name}` : ""}</span><span style={{ fontWeight: 600 }}>{fmt(Number(r.amount))}</span>
        </div>
      ))}
      {cell && cell.state === "home" && <div style={{ fontSize: 11.5, color: theme.textMuted }}>Marked home cooked. No expense, no change to spending.</div>}
      {cell && cell.canteen && cell.canteen.length > 0 && cell.state !== "recorded" && <div style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 4 }}>{cell.canteen[0].shop} purchase that day: {fmt(rowsTotal(cell.canteen))}.</div>}
      {hint && (cell ? cell.state === "missing" : true) && (
        <div style={{ marginTop: 6, fontSize: 11.5, color: theme.text }}><b>{hint.text}.</b> <span style={{ color: theme.textMuted }}>{hint.reason}</span></div>
      )}
      <MealDayTimeline events={events} day={day}/>
    </div>
  );
}
function MealDayTimeline({ events = [], day }) {
  const { theme } = useTheme();
  const extra = day && day.unassigned ? day.unassigned.filter((r) => !events.some((e) => e.row === r)) : [];
  if (!events.length && !extra.length) return <div style={{ fontSize: 11, color: theme.textDim, marginTop: 8 }}>No other records that day.</div>;
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 9.5, letterSpacing: 0.5, textTransform: "uppercase", color: theme.textMuted, marginBottom: 4 }}>That day, in time order</div>
      {events.map((e, i) => (
        <div key={i} style={{ display: "flex", gap: 10, fontSize: 11.5, padding: "2px 0", color: e.timed && !e.weak ? theme.text : theme.textMuted }}>
          <span style={{ minWidth: 92, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{eventTime(e)}</span><span>{e.label}</span>
        </div>
      ))}
    </div>
  );
}
const MEAL_VIEW_KEY = "cm_meal_view";
function MealCalendarView({ allExpenses = [] }) {
  const { theme } = useTheme();
  const narrow = useNarrow();
  const [cfg, update] = useMealCfg();
  const { today, nowMin } = jstNow();
  const [vs, setVs] = useState(() => { try { return { month: today.slice(0, 7), cat: "meals", sel: null, ...(JSON.parse(localStorage.getItem(MEAL_VIEW_KEY)) || {}) }; } catch (e) { return { month: today.slice(0, 7), cat: "meals", sel: null }; } });
  const setView2 = (patch) => setVs((v) => { const next = { ...v, ...patch }; try { localStorage.setItem(MEAL_VIEW_KEY, JSON.stringify(next)); } catch (e) {} return next; });
  const from = vs.month + "-01", to = ymdAdd(ymdAdd(from, 32).slice(0, 7) + "-01", -1);
  const ev = useMealEvidence();
  const visits = useHubVisits(from, to);
  const days = useMemo(() => mealDays({ expenses: allExpenses, statuses: ev.statuses, cfg, today, nowMin, from, to }), [allExpenses, ev.statuses, cfg, today, nowMin, from, to]);
  const fares = useMemo(() => fareDays({ expenses: allExpenses, today, cfg, from, to }), [allExpenses, today, cfg, from, to]);
  const defaultStart = mealDefaultStart(allExpenses, ev.statuses, today);
  const ctx = { expenses: allExpenses, stops: ev.stops, visits, namers: ev.namers };
  const shiftMonth = (n) => { const [y, m] = vs.month.split("-").map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); setView2({ month: d.toISOString().slice(0, 7) }); };
  const counts = {};
  days.forEach((d) => MEALS.forEach((m) => { const s = d.meals[m].state; counts[s] = (counts[s] || 0) + 1; }));
  const fareFlags = fares.reduce((s, d) => s + d.flags.length, 0), fareLegs = fares.reduce((s, d) => s + d.legs.length, 0), fareTotal = fares.reduce((s, d) => s + d.total, 0);
  const sel = vs.sel; // "date|meal" or "date|fare"
  const selDate = sel ? sel.split("|")[0] : null, selMeal = sel ? sel.split("|")[1] : null;
  const pick = (date, meal) => setView2({ sel: sel === `${date}|${meal}` ? null : `${date}|${meal}` });
  const detailFor = (d) => {
    if (!sel || selDate !== d.date) return null;
    const events = dayEvents(d.date, ctx);
    if (selMeal === "fare") { const f = fares.find((x) => x.date === d.date); return <MealDetail date={d.date} meal="fare" cell={null} day={null} events={events} hint={f && f.flags[0] ? { text: f.flags[0].text, reason: f.flags[0].reason } : null} onClose={() => setView2({ sel: null })}/>; }
    const cell = d.meals[selMeal];
    if (!cell) return null;
    return <MealDetail date={d.date} meal={selMeal} cell={cell} day={d} events={events} hint={cell.state === "missing" ? mealHint(selMeal, events) : null} onClose={() => setView2({ sel: null })}/>;
  };
  const chip = (cell, date, meal) => {
    const st = mealStateStyle(cell.state, theme), on = sel === `${date}|${meal}`;
    return (
      <button key={meal} onClick={() => pick(date, meal)} aria-pressed={on} aria-label={`${ymdLabel(date)} ${MEAL_NAME[meal]}: ${MEAL_STATE_WORD[cell.state] || "not expected"}`}
        style={{ ...st, borderRadius: 8, padding: "5px 6px", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", width: "100%", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", outline: on ? `2px solid ${theme.primary}` : "none" }}>
        {mealCellText(cell)}{cell.state === "recorded" && cell.rows.length > 1 ? ` · ${cell.rows.length}` : ""}
      </button>
    );
  };
  const seg = (id, label) => <button onClick={() => setView2({ cat: id })} style={pillish(vs.cat === id, theme)}>{label}</button>;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 8 }}>
        <button onClick={() => shiftMonth(-1)} aria-label="Previous month" style={{ background: theme.inputBg, border: "none", borderRadius: 6, width: 30, height: 30, cursor: "pointer", color: theme.textMuted, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icon name="chevronLeft" size={16}/></button>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>{MONTHS_FULL[Number(vs.month.slice(5, 7)) - 1]} {vs.month.slice(0, 4)}</div>
        <button onClick={() => shiftMonth(1)} aria-label="Next month" style={{ background: theme.inputBg, border: "none", borderRadius: 6, width: 30, height: 30, cursor: "pointer", color: theme.textMuted, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icon name="chevronRight" size={16}/></button>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
        {seg("meals", "🍱 Meals")}{seg("fare", "🚃 Train fare")}
        <span style={{ fontSize: 10.5, color: theme.textMuted, marginLeft: "auto" }}>
          {vs.cat === "meals" ? `${counts.missing || 0} missing · ${counts.review || 0} to check · ${counts.recorded || 0} recorded · ${(counts.home || 0) + (counts.skipped || 0)} home or skipped` : `${fareLegs} ${fareLegs === 1 ? "journey" : "journeys"} · ${fmt(fareTotal)} · ${fareFlags} to check`}
        </span>
      </div>
      {vs.cat === "meals" && <MealRulesPanel cfg={cfg} update={update} defaultStart={defaultStart}/>}
      {ev.homeNote && <div role="status" style={{ fontSize: 11, color: theme.warning, marginBottom: 8 }}>{ev.homeNote}</div>}
      <div style={{ fontSize: 10.5, color: theme.textMuted, marginBottom: 8 }}>Reading only: nothing here changes your expenses or totals.</div>
      {vs.cat === "meals" ? (
        narrow ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {days.slice().reverse().filter((d) => d.date <= today).map((d) => (
              <div key={d.date} style={{ background: theme.cardBg, border: `1px solid ${d.date === today ? theme.primary + "66" : theme.cardBorder}`, borderRadius: 12, padding: "9px 11px" }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#fff", marginBottom: 6 }}>{ymdLabel(d.date)}{d.date === today ? " · Today" : ""}{d.date < d.start ? <span style={{ fontWeight: 500, color: theme.textDim }}> · before tracking</span> : null}</div>
                {MEALS.map((m) => (
                  <div key={m} style={{ display: "grid", gridTemplateColumns: "84px 1fr", gap: 8, alignItems: "center", padding: "2px 0" }}>
                    <span style={{ fontSize: 11.5, color: theme.textMuted }}>{MEAL_NAME[m]}</span>{chip(d.meals[m], d.date, m)}
                  </div>
                ))}
                {d.unassigned.length > 0 && <div style={{ fontSize: 10.5, color: theme.textMuted, marginTop: 5 }}>Food without a meal tag: {d.unassigned.map((r) => `${r.shop} ${fmt(Number(r.amount))}`).join(" · ")}</div>}
                {detailFor(d)}
              </div>
            ))}
          </div>
        ) : (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "110px repeat(4, minmax(0, 1fr)) minmax(0, 1.3fr)", gap: 6, fontSize: 9.5, letterSpacing: 0.5, textTransform: "uppercase", color: theme.textMuted, padding: "0 4px 6px" }}>
              <span>Date</span>{MEALS.map((m) => <span key={m}>{MEAL_NAME[m]}</span>)}<span>Food without a meal tag</span>
            </div>
            {days.filter((d) => d.date <= today).map((d) => (
              <div key={d.date}>
                <div style={{ display: "grid", gridTemplateColumns: "110px repeat(4, minmax(0, 1fr)) minmax(0, 1.3fr)", gap: 6, alignItems: "center", padding: "3px 4px", borderRadius: 8, background: d.date === today ? theme.primaryGlow : "transparent" }}>
                  <span style={{ fontSize: 12, color: d.weekday === 0 || d.weekday === 6 ? theme.textMuted : theme.text }}>{ymdLabel(d.date)}</span>
                  {MEALS.map((m) => chip(d.meals[m], d.date, m))}
                  <span style={{ fontSize: 10.5, color: theme.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={d.unassigned.map((r) => `${r.shop} ${fmt(Number(r.amount))}`).join(" · ")}>{d.unassigned.map((r) => `${r.shop} ${fmt(Number(r.amount))}`).join(" · ") || "—"}</span>
                </div>
                {detailFor(d)}
              </div>
            ))}
          </div>
        )
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: narrow ? 8 : 4 }}>
          {fares.filter((d) => d.date <= today).slice().reverse().map((d) => {
            const quiet = !d.legs.length && !d.other.length, on = sel === `${d.date}|fare`;
            return (
              <div key={d.date} style={{ background: quiet ? "transparent" : theme.cardBg, border: `1px solid ${d.flags.length ? theme.warning + "66" : quiet ? "transparent" : theme.cardBorder}`, borderRadius: 11, padding: quiet ? "2px 11px" : "8px 11px" }}>
                <button onClick={() => !quiet && pick(d.date, "fare")} aria-pressed={on} disabled={quiet} style={{ all: "unset", cursor: quiet ? "default" : "pointer", display: "flex", width: "100%", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12, fontWeight: quiet ? 400 : 700, color: quiet ? theme.textDim : "#fff", minWidth: 96 }}>{ymdLabel(d.date)}</span>
                  {quiet ? <span style={{ fontSize: 11, color: theme.textDim }}>No travel recorded</span> : (
                    <span style={{ fontSize: 11.5, color: theme.text, flex: 1, minWidth: 0 }}>{[...d.legs, ...d.other].map((r) => `${r.shop} ${fmt(Number(r.amount))}`).join(" · ")}</span>
                  )}
                  {!quiet && <span style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>{fmt(d.total)}</span>}
                </button>
                {d.flags.map((f) => <div key={f.type + f.station} style={{ fontSize: 11, color: theme.warning, marginTop: 4 }}>⚠ {f.text}</div>)}
                {on && detailFor({ date: d.date })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
function MissingEntriesView({ allExpenses = [] }) {
  const { theme, inputStyle } = useTheme();
  const narrow = useNarrow();
  const [cfg] = useMealCfg();
  const { today, nowMin } = jstNow();
  const [scope, setScopeRaw] = useState(() => { try { return { ...MISSING_SCOPE_DEFAULT, ...(JSON.parse(localStorage.getItem(MISSING_SCOPE_KEY)) || {}) }; } catch (e) { return { ...MISSING_SCOPE_DEFAULT }; } });
  const setScope = (patch) => setScopeRaw((s) => { const next = { ...s, ...patch }; try { localStorage.setItem(MISSING_SCOPE_KEY, JSON.stringify(next)); } catch (e) {} return next; });
  const [dismissed, setDismissed] = useState(getDismissedHints);
  const [open, setOpen] = useState(null);
  const [alts, setAlts] = useState(null);
  const ev = useMealEvidence();
  const defaultStart = mealDefaultStart(allExpenses, ev.statuses, today);
  const lastDay = cfg.includeToday ? today : ymdAdd(today, -1);
  const from = ymdValid(scope.from) ? scope.from : (ymdValid(cfg.start) ? cfg.start : defaultStart);
  const to = ymdValid(scope.to) ? (scope.to > lastDay ? lastDay : scope.to) : lastDay;
  const visits = useHubVisits(from, to);
  const items = useMemo(() => {
    const gaps = scope.cat === "fare"
      ? fareGaps(fareDays({ expenses: allExpenses, today, cfg, from, to }))
      : mealGaps(mealDays({ expenses: allExpenses, statuses: ev.statuses, cfg, today, nowMin, from, to }));
    return gapHints(gaps, { expenses: allExpenses, stops: ev.stops, visits, namers: ev.namers }, dismissed);
  }, [scope.cat, allExpenses, ev.statuses, ev.stops, visits, ev.namers, cfg, today, nowMin, from, to, dismissed]);
  const { total, shown } = useMemo(() => missingSelect(items, scope), [items, scope]);
  const areas = useMemo(() => [...new Set(items.map((g) => g.hint && g.hint.area).filter(Boolean))].sort(), [items]);
  const dismiss = (id, on) => { const next = new Set(dismissed); on ? next.add(id) : next.delete(id); setDismissedHints(next); setDismissed(next); };
  const pill = (on) => pillish(on, theme);
  const selStyle = { background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.text, padding: "4px 8px", borderRadius: 6, fontSize: 11, fontFamily: "inherit" };
  const orderName = { hints: "clearest hints first", newest: "newest first", oldest: "oldest first" }[scope.order];
  return (
    <div>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", marginBottom: 2 }}>Missing entries</div>
      <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 10 }}>A few gaps at a time, with what else happened that day. A gap means nothing explains that meal yet, not that money was spent.</div>
      <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: "10px 12px", marginBottom: 10, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <button onClick={() => setScope({ cat: "meals", area: "" })} style={pill(scope.cat === "meals")}>🍱 Meals</button>
          <button onClick={() => setScope({ cat: "fare", area: "" })} style={pill(scope.cat === "fare")}>🚃 Train fare</button>
          <label style={{ fontSize: 11, color: theme.textMuted, display: "inline-flex", gap: 5, alignItems: "center", marginLeft: narrow ? 0 : "auto" }}>From
            <input type="date" value={from} max={to} onChange={(e) => setScope({ from: e.target.value })} style={{ ...inputStyle, width: "auto", padding: "4px 6px", fontSize: 11 }}/></label>
          <label style={{ fontSize: 11, color: theme.textMuted, display: "inline-flex", gap: 5, alignItems: "center" }}>to
            <input type="date" value={to} min={from} max={lastDay} onChange={(e) => setScope({ to: e.target.value })} style={{ ...inputStyle, width: "auto", padding: "4px 6px", fontSize: 11 }}/></label>
          {(scope.from || scope.to) && <button onClick={() => setScope({ from: "", to: "" })} style={{ ...pill(false), color: theme.textDim }}>Reset dates</button>}
        </div>
        {scope.cat === "meals" && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["all", ...MEALS].map((m) => <button key={m} onClick={() => setScope({ meal: m })} style={pill(scope.meal === m)}>{m === "all" ? "All meals" : MEAL_NAME[m]}</button>)}
          </div>
        )}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <select aria-label="Days" value={scope.days} onChange={(e) => setScope({ days: e.target.value })} style={selStyle}><option value="all">All days</option><option value="weekdays">Weekdays</option><option value="weekends">Weekends</option></select>
          {areas.length > 0 && <select aria-label="Area" value={scope.area} onChange={(e) => setScope({ area: e.target.value })} style={selStyle}><option value="">Any area</option>{areas.map((a) => <option key={a} value={a}>{a}</option>)}</select>}
          <button onClick={() => setScope({ hintsOnly: !scope.hintsOnly })} aria-pressed={!!scope.hintsOnly} style={pill(!!scope.hintsOnly)}>With hints only</button>
          <select aria-label="Order" value={scope.order} onChange={(e) => setScope({ order: e.target.value })} style={selStyle}><option value="hints">Clearest hints first</option><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 11, color: theme.textMuted }}>Batch</span>
          {[5, 10, 20, "all"].map((b) => <button key={b} onClick={() => setScope({ batch: b })} aria-pressed={String(scope.batch) === String(b)} style={pill(String(scope.batch) === String(b))}>{b === "all" ? "All" : b}</button>)}
        </div>
      </div>
      <div role="status" style={{ fontSize: 12, color: "#fff", fontWeight: 600, marginBottom: 8 }}>
        {total === 0 ? "Nothing to review in this scope." : `${total} ${total === 1 ? "gap matches" : "gaps match"} · showing ${shown.length}, ${orderName}`}
        {total > shown.length && <span style={{ display: "block", fontSize: 10.5, color: theme.textMuted, fontWeight: 400 }}>The other {total - shown.length} stay out of view until you pick a bigger batch.</span>}
      </div>
      {ev.homeNote && <div role="status" style={{ fontSize: 11, color: theme.warning, marginBottom: 8 }}>{ev.homeNote}</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {shown.map((g) => {
          const isOpen = open === g.id, st = mealStateStyle(g.state, theme), h = g.hint;
          return (
            <div key={g.id} style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: "10px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{ymdLabel(g.date)} · {g.kind === "fare" ? "Train fare" : MEAL_NAME[g.meal]}</div>
                <span style={{ ...st, borderRadius: 8, padding: "2px 8px", fontSize: 10.5, fontWeight: 700, whiteSpace: "nowrap" }}>{g.kind === "fare" ? "Check" : MEAL_STATE_WORD[g.state]}</span>
              </div>
              {g.state === "review" && g.cell && <div style={{ fontSize: 11.5, color: theme.warning, marginTop: 4 }}>{g.cell.note}: {g.cell.rows.map((r) => `${r.shop} ${fmt(Number(r.amount))}`).join(" · ")}.</div>}
              {g.canteenNote && <div style={{ fontSize: 11.5, color: theme.text, marginTop: 5 }}>🍱 {g.canteenNote}</div>}
              {g.state !== "review" && (
                <div style={{ fontSize: 11.5, marginTop: 5, color: h.area ? theme.text : theme.textMuted }}>
                  📍 <b style={{ fontWeight: 600 }}>{h.text}.</b> {h.reason && <span style={{ color: theme.textMuted }}>{h.reason}</span>}
                </div>
              )}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                <button onClick={() => setOpen(isOpen ? null : g.id)} aria-expanded={isOpen} style={pill(isOpen)}>{isOpen ? "Hide the day" : "View the day's entries"}</button>
                {h.alternatives && h.alternatives.length > 0 && <button onClick={() => setAlts(alts === g.id ? null : g.id)} style={pill(alts === g.id)}>Other areas</button>}
                {g.kind === "meal" && g.state === "missing" && (h.dismissed ? <button onClick={() => dismiss(g.id, false)} style={pill(false)}>Show hint again</button> : h.area ? <button onClick={() => dismiss(g.id, true)} style={{ ...pill(false), color: theme.textDim }}>Dismiss hint</button> : null)}
              </div>
              {alts === g.id && h.alternatives.map((x) => <div key={x.area} style={{ fontSize: 11, color: theme.textMuted, marginTop: 5 }}>Or near {x.area}: {eventPhrase(x.why)}.</div>)}
              {isOpen && <MealDayTimeline events={g.events} day={g.day}/>}
            </div>
          );
        })}
      </div>
      {shown.length > 0 && <div style={{ fontSize: 10.5, color: theme.textDim, marginTop: 10 }}>Reading only for now. Adding, linking or marking a meal comes in the next step, and none of this changes spending.</div>}
    </div>
  );
}

function TagSelector({ selectedTags, onChange }) {
  const { theme, tags, getTagIcon, getTagColor } = useTheme();
  const toggle = (name) => {
    onChange(selectedTags.includes(name) ? selectedTags.filter(t => t !== name) : [...selectedTags, name]);
  };
  return (
    <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
      {tags.map(tag => {
        const sel = selectedTags.includes(tag.name);
        return (
          <button key={tag.name} onClick={() => toggle(tag.name)} style={{
            padding:"5px 10px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,
            display:"flex",alignItems:"center",gap:4,
            background:sel?`${tag.color}30`:theme.cardBg,
            color:sel?tag.color:theme.textMuted,
            outline:sel?`2px solid ${tag.color}`:`1px solid ${theme.cardBorder}`,
          }}>
            <span>{tag.icon}</span>{tag.name}
          </button>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════
//  ADD ENTRY VIEW
// ═══════════════════════════════════════════
// ═══════════════════════════════════════════
//  ADD ENTRY VIEW  (redesigned: Quick / Same shop / Different)
// ═══════════════════════════════════════════
// ── Areas + anchors live in Akatsuki (R018 step 1 · G2). Cost reads the hub views and writes
// through the hub RPCs; cost_management_areas / _area_points are no longer read or written.
// Hub ids are uuid text; Cost's shop_locations.area_id is uuid. Every id is normalised to a
// string on read, so all comparisons below are string === string.
const HUB_AREAS = "akatsuki_cost_areas", HUB_POINTS = "akatsuki_cost_area_points";
const normArea = (a) => ({ ...a, id: String(a.id) });
const normPoint = (p) => ({ ...p, id: String(p.id), area_id: String(p.area_id) });
const normLink = (l) => ({ ...l, area_id: String(l.area_id) });
const shopRef = (name) => (name ? { app: "cost", kind: "shop", name } : null);
const hubId = (d) => { const v = Array.isArray(d) ? d[0] : d; if (v == null) return null; return String(typeof v === "object" ? (v.id ?? Object.values(v)[0]) : v); };
// Contract errors are shown, never retried.
const hubAreaMsg = (e) => { const c = String((e && e.code) || ""), m = String((e && e.message) || e || "");
  if (c === "42501" || /42501|not signed in/i.test(m)) return "Not signed in to the hub — sign in again.";
  if (c === "AK102" || /AK102/.test(m)) return "Hub refused: a required field is missing (AK102).";
  if (c === "AK114" || /AK114/.test(m)) return "That spot is no longer in the hub (AK114).";
  if (c === "AK115" || /AK115/.test(m)) return "That area is no longer in the hub (AK115).";
  return m || "Hub request failed."; };
async function hubRpc(fn, args) { const { data, error } = await supabase.rpc(fn, args); if (error) throw error; return data; }
// p_country takes the currency code; the hub maps it and hands it back as `region`.
const hubAreaAdd = (label, lat, lng, radius, region) => hubRpc("akatsuki_area_add", { p_label: label, p_lat: lat, p_lng: lng, p_radius_m: radius, p_country: region || null, p_app: "cost" });
// patch: label, lat, lng, radius_m, region, retire — "delete" is retire: true (nothing destroyed).
const hubAreaEdit = (id, patch) => hubRpc("akatsuki_area_edit", { p_id: id, p_patch: patch, p_app: "cost" });
// 'auto' lands unconfirmed; an auto sighting merged within 30 m never demotes or re-sizes the anchor.
const hubAnchorAdd = (areaId, lat, lng, label, ref, source, radius = 200) => hubRpc("akatsuki_anchor_add", { p_area_id: areaId, p_lat: lat, p_lng: lng, p_label: label, p_entity_ref: ref, p_source: source, p_app: "cost", p_radius_m: radius });
const hubAnchorEdit = (id, patch) => hubRpc("akatsuki_anchor_edit", { p_id: id, p_patch: patch, p_app: "cost" });
let _rid = 0; // module-scoped so row ids stay stable across re-renders
let _areaPickMem = null; // manual area choice survives tab switches: { id, at: {lat,lng} }
// Distance from a fix to an area = distance to its nearest confirmed spot (legacy lat/lng when it has none).
const areaFix = (a, pts, pos) => {
  const spots = pts.filter((p) => p.area_id === a.id && p.confirmed !== false);
  const cands = spots.length ? spots : (a.lat != null ? [{ lat: a.lat, lng: a.lng, radius_m: a.radius_m || 500 }] : []);
  let best = null;
  if (pos) cands.forEach((p) => { const d = distanceMeters(pos, { lat: p.lat, lng: p.lng }); if (best == null || d < best._d) best = { _d: d, _in: d <= (p.radius_m || 200) }; });
  return { ...a, _spots: spots.length, _d: best ? best._d : null, _in: !!(best && best._in) };
};
const sortByFix = (a, b) => a._d != null && b._d != null ? a._d - b._d : a._d != null ? -1 : b._d != null ? 1 : a.name.localeCompare(b.name);
// How far a candidate spot sits beyond the area that proposed it. Measured spot-to-area, so
// it is fixed at learn time and reads the same whether you review it there or at home a week later.
const spotGap = (p, a, pts) => {
  const spots = pts.filter((q) => q.area_id === a.id && q.confirmed !== false);
  const cands = spots.length ? spots : (a.lat != null ? [{ lat: a.lat, lng: a.lng }] : []);
  let best = null;
  cands.forEach((q) => { const d = distanceMeters(p, q); if (best == null || d < best) best = d; });
  return best;
};
function AddEntryView({ recentEntries, allExpenses }) {
  const { theme, supabase, fetchData, categories, shops, tags, presetDate, setPresetDate, currency } = useTheme();
  const C = {
    text: theme.text, muted: theme.textMuted, dim: theme.textDim,
    card: theme.cardBg, border: theme.cardBorder, input: theme.inputBg, primary: theme.primary,
  };
  const ADD_EMOJI = ["🛒","🏪","🍜","🌏","☕","🧹","🚗","🏠","📦","🍕","💊","🎮","📚","👕","💡","✈️","🎁","💰","🍎","🛍️"];
  const ADD_COLOR = ["#2563eb","#f59e0b","#10b981","#ef4444","#8b5cf6","#ec4899","#06b6d4","#f97316","#14b8a6","#a78bfa","#64748b","#84cc16"];
  const today = new Date(); const yest = new Date(Date.now() - 86400000);
  const isoOfDate = (d) => ymdLocal(d);
  const blankRow = (d) => ({ id: ++_rid, date: d, cat: null, shop: null, place: null, type: "normal", tags: [], amount: "" });

  const [mode, setMode] = useState("quick"); // quick | same | list
  const [batchOpen, setBatchOpen] = useState(false); // reveals the multi-entry mode switcher
  const [moreOpen, setMoreOpen] = useState(false); // reveals type + tags in quick mode
  const [amount, setAmount] = useState("");
  // A pre-set date from the Calendar day panel seeds quick-mode for same-day stacking.
  const [dates, setDates] = useState(() => presetDate ? [presetDate] : [isoOfDate(today)]);
  const [cat, setCat] = useState(null);
  const [shop, setShop] = useState(null);
  const [place, setPlace] = useState(null); // the branch you picked: { shop, branch, place_id }. Counts only while that shop is chosen.
  const [etype, setEtype] = useState("normal");
  const [etags, setEtags] = useState([]);
  const [rows, setRows] = useState([]);
  const [activeRow, setActiveRow] = useState(-1); // expanded review row (multi); -1 = none
  const [catSheetOpen, setCatSheetOpen] = useState(false);
  const [shopSheetOpen, setShopSheetOpen] = useState(false);
  const [calOpen, setCalOpen] = useState(false);
  const [padOpen, setPadOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [flash, setFlash] = useState(null);
  const [toast, setToast] = useState(null);
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCat, setNewCat] = useState({ name: "", icon: "📦", color: "#8b5cf6" });
  const [newShopOpen, setNewShopOpen] = useState(false);
  const [newShop, setNewShop] = useState({ name: "", fav: false });
  const [dupDialog, setDupDialog] = useState(null); // { multi, queue: [{ record, existing, rowIdx }], idx, kept, view }
  const [removingRow, setRemovingRow] = useState(null); // row index fading out before removal
  // ── areas: shops tagged near the current area rank first in the shop sheet ──
  const [areas, setAreas] = useState([]);
  const [areaPts, setAreaPts] = useState([]);
  const [areaLinks, setAreaLinks] = useState([]);
  const [pos, setPos] = useState(null);
  const [areaPick, setAreaPick] = useState(() => _areaPickMem ? _areaPickMem.id : null); // null = follow GPS, "" = all areas, else area id
  const [stripOpen, setStripOpen] = useState(false);
  const [farOpen, setFarOpen] = useState(false);
  useEffect(() => {
    (async () => {
      const [a, p, l] = await Promise.all([
        supabase.from(HUB_AREAS).select("id,name,region,lat,lng,radius_m"),
        supabase.from(HUB_POINTS).select("id,area_id,lat,lng,radius_m,confirmed"),
        supabase.from("cost_management_shop_locations").select("area_id,shop_id"),
      ]);
      if (!a.error) setAreas((a.data || []).map(normArea));
      if (!p.error) setAreaPts((p.data || []).map(normPoint));
      if (!l.error) setAreaLinks((l.data || []).map(normLink));
    })();
    if ("geolocation" in navigator) navigator.geolocation.getCurrentPosition(
      (p) => {
        const here = { lat: p.coords.latitude, lng: p.coords.longitude };
        setPos(here);
        // A manual pick expires once you've moved on (>1km from where you made it).
        if (_areaPickMem && _areaPickMem.at && distanceMeters(here, _areaPickMem.at) > 1000) { _areaPickMem = null; setAreaPick(null); }
      }, () => {},
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, []);
  const regionAreas = useMemo(() => areas.filter((a) => !a.region || a.region === currency).map((a) => areaFix(a, areaPts, pos)).sort(sortByFix), [areas, areaPts, currency, pos]);
  const gpsArea = regionAreas.find((a) => a._in) || null;
  const activeArea = areaPick === null ? gpsArea : areaPick === "" ? null : regionAreas.find((a) => a.id === areaPick) || null;
  const stripVisible = stripOpen || (!gpsArea && areaPick === null && regionAreas.length > 0);
  const pickArea = (id) => { vibrate(8); setAreaPick(id); _areaPickMem = id === null ? null : { id, at: pos }; setStripOpen(false); setFarOpen(false); };
  const shopUse = useMemo(() => { const m = {}; allExpenses.forEach((e) => { m[e.shop] = (m[e.shop] || 0) + 1; }); return m; }, [allExpenses]);
  const inActive = useMemo(() => new Set(activeArea ? areaLinks.filter((l) => l.area_id === activeArea.id).map((l) => String(l.shop_id)) : []), [activeArea, areaLinks]);
  // Auto-learning: a same-day save at a shop tagged to exactly one area, from outside all of that
  // area's spots but within 1.5km, records a candidate spot. Nothing changes until you Keep it.
  const learnSpot = async (shopName, catName) => {
    if (!pos || !areaPts.length) return;
    const shopObj = shops.find((s) => s.name === shopName && s.category === catName); if (!shopObj) return;
    const tagged = areaLinks.filter((l) => String(l.shop_id) === String(shopObj.id)); if (tagged.length !== 1) return;
    const area = regionAreas.find((a) => a.id === tagged[0].area_id); if (!area) return;
    if (area._d == null || area._d > 1500 || regionAreas.some((a) => a._in)) return;
    if (areaPts.some((p) => p.area_id === area.id && distanceMeters(pos, p) <= 150)) return;
    try {
      const id = hubId(await hubAnchorAdd(area.id, pos.lat, pos.lng, shopName, shopRef(shopName), "auto", 200));
      const { data } = id != null ? await supabase.from(HUB_POINTS).select("id,area_id,lat,lng,radius_m,confirmed").eq("id", id).maybeSingle() : { data: null };
      if (data) setAreaPts((ps) => [...ps.filter((x) => x.id !== String(data.id)), normPoint(data)]);
    } catch (e) { console.warn("[areas] learned spot not sent to hub:", hubAreaMsg(e)); }
  };

  // presetDate is consumed once (into `dates` above); clear it so a later
  // normal visit to the Add tab doesn't carry a stale preset date.
  useEffect(() => { if (presetDate) setPresetDate(null); }, []);

  const isDiff = mode === "list";
  const isSame = mode === "same";
  const isMulti = isDiff || isSame;
  const activeIdx = activeRow >= 0 && activeRow < rows.length ? activeRow : -1;
  const aRow = activeIdx >= 0 ? rows[activeIdx] : null;

  const curAmountStr = isMulti ? (aRow ? aRow.amount : "") : amount;
  const curCat = isDiff ? (aRow ? aRow.cat : null) : cat;
  const curShop = isDiff ? (aRow ? aRow.shop : null) : shop;
  const curPlace = isDiff ? (aRow ? aRow.place : null) : place;
  const curType = isDiff ? (aRow ? aRow.type : "normal") : etype;
  const curTags = isDiff ? (aRow ? aRow.tags : []) : etags;

  const catObj = categories.find((c) => c.name === curCat);
  const accent = catObj ? catObj.color : theme.primary;
  const favSort = (a, b) => (b.is_favorite ? 1 : 0) - (a.is_favorite ? 1 : 0);
  const rankShops = (a, b) => favSort(a, b) || (shopUse[b.name] || 0) - (shopUse[a.name] || 0) || a.name.localeCompare(b.name);
  const catShops = shops.filter((s) => s.category === curCat).sort(favSort);
  const nearShops = activeArea ? catShops.filter((s) => inActive.has(String(s.id))).sort(rankShops) : [];
  const farShops = (activeArea ? catShops.filter((s) => !inActive.has(String(s.id))) : catShops.slice()).sort(rankShops);
  const amt = Number(curAmountStr) || 0;
  const valid = amt > 0 && curCat && curShop;

  const whenLabel = (s) => s === isoOfDate(today) ? "Today" : s === isoOfDate(yest) ? "Yesterday"
    : `${MONTHS_SHORT[Number(s.slice(5, 7))]} ${Number(s.slice(8, 10))}`;
  const dayCount = new Set(rows.map((r) => r.date)).size;
  const dateLabel = isMulti
    ? (rows.length === 0 ? "Select days" : `${dayCount} day${dayCount !== 1 ? "s" : ""} · ${rows.length} entr${rows.length !== 1 ? "ies" : "y"}`)
    : whenLabel(dates[0]);

  const updRow = (patch) => { if (activeIdx < 0) return; setRows((rs) => rs.map((r, i) => (i === activeIdx ? { ...r, ...patch } : r))); };
  const press = (key) => {
    vibrate(10);
    setSaved(false);
    const apply = (a) => key === "del" ? a.slice(0, -1) : key === "00" ? (a === "" ? "" : (a.length < 8 ? a + "00" : a)) : (a.length < 9 ? (a === "0" ? key : a + key) : a);
    if (isMulti) { if (activeIdx < 0) return; setRows((rs) => rs.map((r, i) => (i === activeIdx ? { ...r, amount: apply(r.amount) } : r))); } else setAmount((a) => apply(a));
  };
  const setCurCat = (name) => { if (isDiff) updRow({ cat: name, shop: null }); else { setCat(name); setShop(null); } };
  const setCurShop = (name, branch = null) => { if (isDiff) updRow({ shop: name, place: branch }); else { setShop(name); setPlace(branch); } };
  // Branches you already have, for the shop you chose, and matches while you type a new one.
  const places = usePlaces(allExpenses);
  const placeCols = (name, p) => (p && p.shop === name && p.branch ? { place_name: p.branch, place_id: p.place_id || null } : {});
  const pickPlace = (g) => {
    const listed = shops.filter((s) => captureText(s.name) === captureText(g.shop)), c = (listed.find((s) => s.category === curCat) || listed[0] || {}).category || curCat || g.category, branch = g.branch ? { shop: g.shop, branch: g.branch, place_id: g.pids[0] || null } : null;
    if (isDiff) updRow({ cat: c, shop: g.shop, place: branch }); else { setCat(c); setShop(g.shop); setPlace(branch); }
    vibrate(8); setNewShop({ name: "", fav: false }); setNewShopOpen(false); setShopSheetOpen(false);
  };
  const shopBranches = useMemo(() => (curShop ? places.groups.filter((g) => g.region === CUR.code && g.branch && captureText(g.shop) === captureText(curShop)).map((g) => ({ ...g, d: pos && g.pos ? distanceMeters(pos, g.pos) : null }))
    .sort((a, b) => (a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d) || b.count - a.count).slice(0, 8) : []), [places, curShop, pos]);
  const setCurType = (t) => { if (isDiff) updRow({ type: t }); else setEtype(t); };
  const setCurTags = (list) => { if (isDiff) updRow({ tags: list }); else setEtags(list); };
  const pickCat = (c) => { setCurCat(c.name); setNewCatOpen(false); setNewShopOpen(false); setCatSheetOpen(false); setFarOpen(false); setShopSheetOpen(true); };
  const pickShop = (name) => { setCurShop(name); setNewShopOpen(false); setShopSheetOpen(false); };

  // the multi-date selection drives the review list: one editable row per picked day,
  // keeping whatever was already entered for days that stay selected
  const applyDates = (counts) => {
    setRows((prev) => {
      const out = [];
      Object.keys(counts).sort().forEach((d) => {
        const existing = prev.filter((r) => r.date === d);
        for (let k = 0; k < counts[d]; k++) out.push(existing[k] || blankRow(d));
      });
      return out;
    });
    setActiveRow(-1);
  };
  const openCal = () => setCalOpen(true);
  const removeRow = (i) => {
    vibrate(10);
    setRemovingRow(i);
    setTimeout(() => {
      setRemovingRow(null);
      setRows((rs) => rs.filter((_, j) => j !== i));
      setActiveRow((a) => (a === i ? -1 : i < a ? a - 1 : a));
    }, 280);
  };
  const addDayRow = (d) => { vibrate(10); setRows((rs) => [...rs, blankRow(d)]); setActiveRow(rows.length); };
  // Quick → Different: whatever is on the Quick form becomes row 1, plus a blank row on the same date,
  // so ライフ ¥1,200 + セブン ¥450 go out in one save.
  const addShopSameDay = () => {
    vibrate(10);
    const d = dates[0] || isoOfDate(today);
    const hasAny = amount || cat || shop;
    const first = { ...blankRow(d), cat, shop, place, amount, type: etype, tags: etags || [] };
    const next = hasAny ? [first, blankRow(d)] : [blankRow(d), blankRow(d)];
    setCalOpen(false); setNewCatOpen(false); setNewShopOpen(false); setCatSheetOpen(false); setShopSheetOpen(false); setPadOpen(false); setDupDialog(null);
    setMode("list"); setBatchOpen(true);
    setRows(next); setActiveRow(1);
    setAmount(""); setShop(null); setCat(null); setEtags([]); setEtype("normal");
  };

  const switchMode = (m) => {
    setMode(m); setCalOpen(false); setNewCatOpen(false); setNewShopOpen(false); setCatSheetOpen(false); setShopSheetOpen(false); setPadOpen(false); setActiveRow(-1); setDupDialog(null);
    if (m === "quick") setDates([isoOfDate(today)]); else setDates([]);
  };

  const showToast = (type, msg) => { setToast({ type, msg }); setTimeout(() => setToast(null), 3000); };
  const insertExpenses = async (records) => {
    setSaving(true);
    const res = await writeThrough({ table: "cost_management_expenses", op: "insert", row: records.map((r) => ({ region: CUR.code, ...r })) });
    setSaving(false);
    if (!res.ok) { showToast("error", res.error); return false; }
    if (res.queued) showToast("success", "Saved on this device · will sync");
    await fetchData();
    return true;
  };

  // ── duplicate detection: same date + same shop + same amount already in the table ──
  const findDuplicate = (date, shopName, amountVal) =>
    allExpenses.find((e) => e.date === date && e.shop === shopName && Number(e.amount) === Number(amountVal)) || null;

  const quickDup = !isMulti && valid ? findDuplicate(dates[0], shop, amt) : null;

  const commitQuick = async (records) => {
    const ok = await insertExpenses(records);
    if (!ok) return;
    if (records.length === 1 && records[0].date === isoOfDate(today)) learnSpot(records[0].shop, records[0].category);
    vibrate(10);
    setSaved(true); setFlash(fmt(records.reduce((s, r) => s + r.amount, 0)));
    setTimeout(() => { setAmount(""); setShop(null); setCat(null); setEtags([]); setEtype("normal"); setTagsOpen(false); setSaved(false); }, 900);
    setTimeout(() => setFlash(null), 1700);
  };
  const save = () => {
    if (!valid || saving) return;
    const record = { date: dates[0], category: cat, shop, ...placeCols(shop, place), amount: amt, notes: "", expense_type: etype, tags: (etags || []).join(",") };
    const existing = findDuplicate(record.date, record.shop, record.amount);
    if (existing) { setDupDialog({ multi: false, queue: [{ record, existing }], idx: 0, kept: [], view: false }); return; }
    commitQuick([record]);
  };
  const rowCatOf = (r) => (isSame ? cat : r.cat);
  const rowShopOf = (r) => (isSame ? shop : r.shop);
  const isRowFilled = (r) => rowCatOf(r) && rowShopOf(r) && Number(r.amount) > 0;
  const rowDup = (r) => (isRowFilled(r) ? findDuplicate(r.date, rowShopOf(r), Number(r.amount)) : null);
  const buildRecord = (r) => ({ date: r.date, category: rowCatOf(r), shop: rowShopOf(r), ...placeCols(rowShopOf(r), isSame ? place : r.place), amount: Number(r.amount), notes: "", expense_type: isSame ? etype : (r.type || "normal"), tags: ((isSame ? etags : r.tags) || []).join(",") });
  const filledEntries = rows.map((r, i) => ({ r, i })).filter(({ r }) => isRowFilled(r));
  const flaggedCount = filledEntries.filter(({ r }) => rowDup(r)).length;
  const rowsTotal = rows.reduce((s, r) => s + Number(r.amount || 0), 0);

  const commitMulti = async (entries) => { // entries: [{ record, rowIdx }] — saved rows leave the list, the rest stay editable
    if (!entries.length) return;
    const ok = await insertExpenses(entries.map((e) => e.record));
    if (!ok) return;
    vibrate(10);
    const savedIdx = new Set(entries.map((e) => e.rowIdx));
    const remaining = rows.filter((_, i) => !savedIdx.has(i));
    setSaved(true);
    setFlash(`${entries.length} item${entries.length > 1 ? "s" : ""} · ${fmt(entries.reduce((s, e) => s + e.record.amount, 0))}`);
    if (remaining.length) showToast("success", `${entries.length} saved · ${remaining.length} still in the list`);
    setTimeout(() => {
      setRows(remaining); setActiveRow(-1); setSaved(false);
      if (!remaining.length && isSame) { setShop(null); setCat(null); setEtags([]); setEtype("normal"); }
    }, 900);
    setTimeout(() => setFlash(null), 1700);
  };
  const saveMulti = () => {
    if (!filledEntries.length || saving) return;
    const flagged = [], clean = [];
    filledEntries.forEach(({ r, i }) => {
      const existing = rowDup(r);
      const entry = { record: buildRecord(r), existing, rowIdx: i };
      (existing ? flagged : clean).push(entry);
    });
    if (!flagged.length) { commitMulti(clean); return; }
    // confirm flagged rows one by one (Add anyway / Cancel per row, not per batch)
    setDupDialog({ multi: true, queue: flagged, idx: 0, kept: clean, view: false });
  };

  // Add-anyway / Cancel for the entry the duplicate dialog is showing;
  // when the queue is exhausted, insert whatever was kept
  const dupAdvance = (keep) => {
    const d = dupDialog; if (!d) return;
    const cur = d.queue[d.idx];
    const kept = keep ? [...d.kept, { record: cur.record, rowIdx: cur.rowIdx }] : d.kept;
    if (d.idx + 1 < d.queue.length) { setDupDialog({ ...d, kept, idx: d.idx + 1, view: false }); return; }
    setDupDialog(null);
    if (d.multi) commitMulti(kept);
    else if (kept.length) commitQuick(kept.map((k) => k.record));
  };

  const addCategory = async () => {
    const name = newCat.name.trim(); if (!name) return;
    const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (!existing) {
      const { error } = await supabase.from("cost_management_categories").insert({ name, icon: newCat.icon, color: newCat.color, sort_order: categories.length + 1 });
      if (error) { showToast("error", error.message.includes("duplicate") ? "Exists" : error.message); return; }
      await fetchData();
    }
    setNewCat({ name: "", icon: "📦", color: "#8b5cf6" });
    pickCat(existing || { name });
  };
  const addShop = async () => {
    const name = newShop.name.trim(); if (!name || !curCat) return;
    if (!shops.some((s) => s.name === name && s.category === curCat)) {
      const { data, error } = await supabase.from("cost_management_shops").insert({ region: CUR.code, name, category: curCat, is_favorite: newShop.fav }).select("id").single();
      if (error) { showToast("error", error.message.includes("duplicate") ? "Shop exists" : error.message); return; }
      // A shop created while standing in an area belongs to it — tag it so it ranks here next time.
      if (activeArea && data && data.id != null) {
        const { error: le } = await supabase.from("cost_management_shop_locations").insert({ area_id: activeArea.id, shop_id: data.id });
        if (!le) setAreaLinks((ls) => [...ls, { area_id: activeArea.id, shop_id: data.id }]);
      }
      await fetchData();
    }
    setNewShop({ name: "", fav: false });
    pickShop(name);
  };
  const repeat = (e) => {
    vibrate(10);
    const p = e.place_name ? { shop: e.shop, branch: e.place_name, place_id: e.place_id || null } : null;
    if (!isDiff) setPlace(p);
    if (isDiff) updRow({ cat: e.category, shop: e.shop, place: p, amount: String(e.amount), type: e.expense_type || "normal" });
    else if (isSame) { setCat(e.category); setShop(e.shop); updRow({ amount: String(e.amount) }); }
    else { setCat(e.category); setShop(e.shop); setAmount(String(e.amount)); setEtype(e.expense_type || "normal"); }
  };

  // styles
  const chip = (active, color) => ({ padding: "9px 13px", borderRadius: 11, border: "none", cursor: "pointer", fontSize: 13, fontFamily: "inherit", whiteSpace: "nowrap", flexShrink: 0, transition: "all .15s", display: "flex", alignItems: "center", gap: 6, background: active ? `${color}26` : C.input, color: active ? "#fff" : C.muted, boxShadow: active ? `inset 0 0 0 1.5px ${color}` : `inset 0 0 0 1px ${C.border}` });
  const sLbl = { fontSize: 10.5, letterSpacing: 1.4, textTransform: "uppercase", color: C.dim, margin: "0 0 9px", fontWeight: 600 };
  const closeBtn = { border: "none", background: C.input, color: C.muted, width: 30, height: 30, borderRadius: 15, fontSize: 17, cursor: "pointer", boxShadow: `inset 0 0 0 1px ${C.border}`, flexShrink: 0 };
  const newChip = (on) => ({ padding: "8px 12px", borderRadius: 11, cursor: "pointer", fontSize: 13, fontFamily: "inherit", whiteSpace: "nowrap", flexShrink: 0, display: "flex", alignItems: "center", gap: 5, color: theme.primary, fontWeight: 600, background: on ? `${theme.primary}22` : "transparent", border: `1.5px dashed ${on ? theme.primary : theme.primary + "70"}` });
  const creatorCard = { marginTop: 12, background: C.card, borderRadius: 14, padding: 14, boxShadow: `inset 0 0 0 1px ${C.border}` };
  const fieldInput = { width: "100%", padding: "11px 13px", borderRadius: 11, border: "none", background: C.input, color: "#fff", fontSize: 14.5, fontFamily: "inherit", boxShadow: `inset 0 0 0 1px ${C.border}`, outline: "none" };
  const emojiBtn = (on) => ({ width: 34, height: 34, borderRadius: 9, border: "none", cursor: "pointer", fontSize: 16, background: on ? `${theme.primary}26` : C.input, boxShadow: on ? `inset 0 0 0 1.5px ${theme.primary}` : `inset 0 0 0 1px ${C.border}` });
  const swatch = (col, on) => ({ width: 28, height: 28, borderRadius: 8, border: on ? "2px solid #fff" : "none", background: col, cursor: "pointer", boxShadow: on ? "0 0 0 2px rgba(255,255,255,0.18)" : "none" });
  const ghostBtn = { flex: 1, height: 44, borderRadius: 12, border: "none", background: C.input, color: C.muted, fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", boxShadow: `inset 0 0 0 1px ${C.border}` };
  const okBtn = (en) => ({ flex: 2, height: 44, borderRadius: 12, border: "none", color: en ? "#fff" : C.dim, fontSize: 13.5, fontWeight: 700, cursor: en ? "pointer" : "not-allowed", fontFamily: "inherit", background: en ? `linear-gradient(135deg, ${theme.primary}, ${theme.accent})` : C.input });
  const ctaStyle = (en) => ({ width: "100%", height: 54, borderRadius: 15, border: "none", fontFamily: "inherit", fontSize: 16, fontWeight: 700, cursor: en && !saving ? "pointer" : "not-allowed", transition: "all .2s", background: saved ? theme.success : en ? `linear-gradient(135deg, ${accent}, ${theme.accent})` : C.input, boxShadow: en && !saved ? `0 8px 24px ${accent}44` : "none", color: en || saved ? "#fff" : C.dim, opacity: saving ? 0.7 : 1 });

  // ── compact entry chips — the grid lives in the bottom sheets below ──
  const catChipsRow = (<>
    <div style={{ display: "flex", gap: 8 }}>
      <button onClick={() => { setShopSheetOpen(false); setCatSheetOpen(true); }} style={{ ...chip(!!curCat, accent), flex: 1, justifyContent: "center", minWidth: 0 }}>
        <span style={{ fontSize: 15 }}>{catObj ? catObj.icon : "📂"}</span>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{curCat || "Category"}</span>
      </button>
      <button onClick={() => { if (curCat) setShopSheetOpen(true); else setCatSheetOpen(true); }} style={{ ...chip(!!curShop, accent), flex: 1, justifyContent: "center", minWidth: 0 }}>
        <span style={{ fontSize: 15 }}>🏪</span>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{curShop || "Shop"}</span>
      </button>
    </div>
    {curShop && shopBranches.length > 0 && <div data-place="hand-branches" style={{ display: "flex", gap: 6, alignItems: "center", overflowX: "auto", scrollbarWidth: "none", marginTop: 8 }}>
      <span style={{ fontSize: 11.5, color: C.dim, flexShrink: 0 }}>Branch</span>
      {shopBranches.map((g) => { const on = !!curPlace && curPlace.shop === curShop && captureText(curPlace.branch) === captureText(g.branch); return <button key={g.id} aria-pressed={on} onClick={() => { vibrate(8); setCurShop(curShop, on ? null : { shop: curShop, branch: g.branch, place_id: g.pids[0] || null }); }} style={{ ...chip(on, accent), padding: "7px 11px", fontSize: 12.5 }}>{g.branch}{g.d != null && g.d < 5000 && <span style={{ fontSize: 10.5, opacity: 0.7 }}>{fmtDist(g.d)}</span>}</button>; })}
    </div>}
  </>);

  const typeRow = (
    <div style={{ display: "flex", gap: 8 }}>
      {Object.entries(EXPENSE_TYPES).map(([key, cfg]) => (
        <button key={key} onClick={() => setCurType(key)} style={{ ...chip(curType === key, cfg.color !== "transparent" ? cfg.color : theme.primary), flex: 1, justifyContent: "center", padding: "7px 8px", fontSize: 12 }}>{cfg.icon} {cfg.label}</button>
      ))}
    </div>
  );

  const tagsRow = (
    <div>
      <button onClick={() => setTagsOpen((o) => !o)} style={{ ...sLbl, marginBottom: tagsOpen ? 7 : 0, background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: 6 }}>
        Tags {(curTags || []).length > 0 && <span style={{ color: accent }}>· {curTags.length}</span>} <span style={{ fontSize: 9 }}>{tagsOpen ? "▴" : "▾"}</span>
      </button>
      {tagsOpen && (
        <div className="cm-slide-in" style={{ marginTop: 4 }}>
          <TagSelector selectedTags={curTags || []} onChange={setCurTags} />
        </div>
      )}
    </div>
  );

  // ── category bottom sheet (full grid + new-category creator) ──
  const catSheet = catSheetOpen && (
    <Modal sheet onClose={() => { setCatSheetOpen(false); setNewCatOpen(false); }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ ...sLbl, margin: 0 }}>Category</div>
        <button onClick={() => { setCatSheetOpen(false); setNewCatOpen(false); }} style={closeBtn}>×</button>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {categories.map((c) => (
          <button key={c.id || c.name} onClick={() => pickCat(c)} style={chip(curCat === c.name, c.color)}>
            <span style={{ fontSize: 15 }}>{c.icon}</span>{c.name}
          </button>
        ))}
        <button onClick={() => { setNewCatOpen((o) => !o); setNewShopOpen(false); }} style={newChip(newCatOpen)}>＋ New</button>
      </div>
      {newCatOpen && (
        <div className="cm-slide-in" style={creatorCard}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <span style={{ width: 38, height: 38, borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, flexShrink: 0, background: `${newCat.color}22`, boxShadow: `inset 0 0 0 1.5px ${newCat.color}` }}>{newCat.icon}</span>
            <input autoFocus enterKeyHint="done" value={newCat.name} onChange={(e) => setNewCat((n) => ({ ...n, name: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing && newCat.name.trim()) { e.preventDefault(); addCategory(); } }} placeholder="Category name" style={fieldInput} />
          </div>
          <div style={{ ...sLbl, marginBottom: 7 }}>Icon</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 13 }}>
            {ADD_EMOJI.map((em) => <button key={em} onClick={() => setNewCat((n) => ({ ...n, icon: em }))} style={emojiBtn(newCat.icon === em)}>{em}</button>)}
          </div>
          <div style={{ ...sLbl, marginBottom: 7 }}>Color</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 15 }}>
            {ADD_COLOR.map((col) => <button key={col} onClick={() => setNewCat((n) => ({ ...n, color: col }))} style={swatch(col, newCat.color === col)} />)}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setNewCatOpen(false)} style={ghostBtn}>Cancel</button>
            <button onClick={addCategory} disabled={!newCat.name.trim()} style={okBtn(!!newCat.name.trim())}>Add category</button>
          </div>
        </div>
      )}
    </Modal>
  );

  // ── shop bottom sheet (filtered to the picked category + new-shop creator) ──
  const shopSheet = shopSheetOpen && (
    <Modal sheet onClose={() => { setShopSheetOpen(false); setNewShopOpen(false); }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <button onClick={() => { setShopSheetOpen(false); setNewShopOpen(false); setCatSheetOpen(true); }} style={{ border: "none", background: "none", color: C.muted, cursor: "pointer", fontSize: 12.5, fontWeight: 600, padding: 0, fontFamily: "inherit" }}>‹ Categories</button>
        <button onClick={() => { setShopSheetOpen(false); setNewShopOpen(false); }} style={closeBtn}>×</button>
      </div>
      {regionAreas.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          {!stripVisible ? (
            <button onClick={() => setStripOpen(true)} style={{ display: "flex", alignItems: "center", gap: 6, width: "100%", background: "none", border: "none", padding: "2px 0", cursor: "pointer", fontFamily: "inherit", color: C.muted, fontSize: 12.5, textAlign: "left" }}>
              {areaPick === null && <span style={{ fontSize: 11 }}>📍</span>}
              <span style={{ color: C.text, fontWeight: 600 }}>{activeArea ? activeArea.name : "All areas"}</span>
              {areaPick !== null && <span style={{ fontSize: 10, color: C.dim }}>chosen</span>}
              <span style={{ marginLeft: "auto", fontSize: 11.5, color: C.primary, fontWeight: 600 }}>change</span>
            </button>
          ) : (<>
            <div style={{ ...sLbl, display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span>Area</span>
              {!gpsArea && <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 500 }}>{pos ? "Not near a tagged area — pick one" : "No GPS fix yet"}</span>}
            </div>
            <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2, scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}>
              {gpsArea && areaPick !== null && <button onClick={() => pickArea(null)} style={{ ...chip(false, C.primary), padding: "7px 11px", fontSize: 12.5 }}>📍 Auto</button>}
              {regionAreas.map((a) => {
                const on = activeArea && activeArea.id === a.id;
                return (
                  <button key={a.id} onClick={() => pickArea(a.id)} style={{ ...chip(on, C.primary), padding: "7px 11px", fontSize: 12.5, display: "flex", alignItems: "center", gap: 5 }}>
                    {a._in && <span style={{ fontSize: 11 }}>📍</span>}
                    {a.name}
                    {a._d != null && !a._in && <span style={{ fontSize: 10.5, opacity: 0.7 }}>{fmtDist(a._d)}</span>}
                  </button>
                );
              })}
              <button onClick={() => pickArea("")} style={{ ...chip(!activeArea, C.primary), padding: "7px 11px", fontSize: 12.5 }}>All</button>
            </div>
          </>)}
        </div>
      )}
      <div style={sLbl}>{catObj ? `${catObj.icon} ${curCat} · ${activeArea ? `shops in ${activeArea.name}` : "shops"}` : "Pick a category first"}</div>
      {activeArea && nearShops.length === 0 && catObj && (
        <div style={{ fontSize: 12.5, color: C.dim, margin: "0 0 10px", lineHeight: 1.5 }}>No {curCat} shops tagged in {activeArea.name} yet — pick one below or add a new shop and it'll be tagged here.</div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {nearShops.map((s) => (
          <button key={s.id || s.name} onClick={() => pickShop(s.name)} style={chip(curShop === s.name, accent)}>{s.is_favorite ? "⭐ " : ""}{s.name}</button>
        ))}
        {activeArea && farShops.length > 0 && (
          <button onClick={() => { vibrate(8); setFarOpen((o) => !o); }} style={{ ...newChip(farOpen), color: C.muted }}>{farOpen ? "▴" : "▾"} Other areas · {farShops.length}</button>
        )}
        {(!activeArea || farOpen) && farShops.map((s) => (
          <button key={s.id || s.name} onClick={() => pickShop(s.name)} style={{ ...chip(curShop === s.name, accent), opacity: activeArea && curShop !== s.name ? 0.72 : 1 }}>{s.is_favorite ? "⭐ " : ""}{s.name}</button>
        ))}
        <button onClick={() => { setNewShopOpen((o) => !o); setNewCatOpen(false); }} style={newChip(newShopOpen)}>＋ New shop</button>
      </div>
      {newShopOpen && (
        <div className="cm-slide-in" style={creatorCard}>
          <input autoFocus enterKeyHint="done" value={newShop.name} onChange={(e) => setNewShop((s) => ({ ...s, name: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing && newShop.name.trim()) { e.preventDefault(); addShop(); } }} placeholder={`New shop in ${curCat}`} style={fieldInput} />
          <div style={{ marginTop: 10 }}><PlaceHint places={places} q={{ region: CUR.code, shop: newShop.name, branch: "" }} here={pos} onUse={pickPlace} /></div>
          <label style={{ display: "flex", alignItems: "center", gap: 9, margin: "13px 2px 15px", fontSize: 13.5, color: C.muted, cursor: "pointer" }}>
            <input type="checkbox" checked={newShop.fav} onChange={(e) => setNewShop((s) => ({ ...s, fav: e.target.checked }))} style={{ width: 17, height: 17, accentColor: accent }} />
            ⭐ Mark as favorite (shows first)
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setNewShopOpen(false)} style={ghostBtn}>Cancel</button>
            <button onClick={addShop} disabled={!newShop.name.trim()} style={okBtn(!!newShop.name.trim())}>Add shop</button>
          </div>
        </div>
      )}
    </Modal>
  );

  // ── non-blocking duplicate warning: Add anyway / View / Cancel ──
  const dupModal = dupDialog && (() => {
    const cur = dupDialog.queue[dupDialog.idx];
    const ex = cur.existing;
    const exType = EXPENSE_TYPES[ex.expense_type || "normal"] || EXPENSE_TYPES.normal;
    const dlgBtn = { flex: 1, padding: "10px 6px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit" };
    return (
      <Modal onClose={() => dupAdvance(false)}>
        <h4 style={{ color: theme.warning, fontSize: 14, margin: "0 0 8px" }}>⚠ Possible duplicate{dupDialog.queue.length > 1 ? ` · ${dupDialog.idx + 1} of ${dupDialog.queue.length}` : ""}</h4>
        <p style={{ fontSize: 13, color: theme.text, margin: "0 0 12px", lineHeight: 1.55 }}>
          <b>{fmt(cur.record.amount)}</b> at <b>{cur.record.shop}</b> already logged on <b>{cur.record.date}</b>.
        </p>
        {dupDialog.view && (
          <div className="cm-slide-in" style={{ background: theme.inputBg, borderRadius: 10, padding: 12, marginBottom: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: 1, textTransform: "uppercase", color: theme.textDim, marginBottom: 8 }}>Existing entry</div>
            {[["Date", ex.date], ["Shop", ex.shop], ["Amount", fmt(ex.amount)], ["Type", `${exType.icon ? exType.icon + " " : ""}${exType.label}`], ["Notes", ex.notes || "—"]].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12, padding: "3px 0" }}>
                <span style={{ color: theme.textMuted }}>{k}</span>
                <span style={{ color: "#fff", fontWeight: 500, textAlign: "right" }}>{v}</span>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => dupAdvance(false)} style={{ ...dlgBtn, background: "transparent", color: theme.textMuted, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}` }}>Cancel</button>
          <button onClick={() => setDupDialog((d) => ({ ...d, view: !d.view }))} style={{ ...dlgBtn, background: theme.inputBg, color: "#fff", boxShadow: `inset 0 0 0 1px ${theme.cardBorder}` }}>{dupDialog.view ? "Hide" : "View"}</button>
          <button onClick={() => dupAdvance(true)} style={{ ...dlgBtn, background: `linear-gradient(135deg, ${theme.primary}, ${theme.accent})`, color: "#fff" }}>Add anyway</button>
        </div>
      </Modal>
    );
  })();

  const keypad = (h) => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
      {["7","8","9","4","5","6","1","2","3","00","0","del"].map((k) => (
        <button key={k} className="cm-chip" onClick={() => press(k)} style={{ height: h, borderRadius: 12, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: k === "del" ? 18 : 22, fontWeight: 600, color: k === "del" ? C.muted : "#fff", background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${C.border}` }}>{k === "del" ? "⌫" : k}</button>
      ))}
    </div>
  );

  // ── per-entry editable review list (multi modes): tap a row to edit it inline ──
  const reviewList = (
    <div style={{ marginTop: 2, marginBottom: 16 }}>
      {isSame && (
        <div style={{ marginBottom: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ ...sLbl, margin: 0 }}>Shop · applies to every day</div>
          {catChipsRow}
          {typeRow}
          {tagsRow}
        </div>
      )}
      <div style={sLbl}>Entries · {rows.length}{rowsTotal > 0 ? ` · ${fmt(rowsTotal)}` : ""}</div>
      {rows.length === 0 ? (
        <div style={{ padding: "18px 14px", borderRadius: 12, background: C.card, boxShadow: `inset 0 0 0 1px ${C.border}`, fontSize: 12.5, color: C.dim, textAlign: "center" }}>
          Pick days with the date control above — one editable entry per day shows up here{isDiff ? "; ＋ shop adds another shop on the same day" : ""}.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(() => {
            const groups = [];
            rows.forEach((r, i) => {
              let g = groups.find((g) => g.date === r.date);
              if (!g) { g = { date: r.date, items: [] }; groups.push(g); }
              g.items.push({ r, i });
            });
            return groups.map((g) => (
              <div key={g.date} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "2px 2px 0" }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.muted }}>{whenLabel(g.date)}</span>
                  {g.items.length > 1 && <span style={{ fontSize: 10, fontWeight: 700, color: C.dim, background: C.input, borderRadius: 6, padding: "1px 6px" }}>{g.items.length} entries</span>}
                  <span style={{ flex: 1 }} />
                  <button onClick={() => addDayRow(g.date)} style={{ border: "none", background: "none", color: theme.primary, cursor: "pointer", fontSize: 11.5, fontWeight: 700, padding: "2px 4px" }}>{isDiff ? "＋ shop" : "＋ another"}</button>
                </div>
                {g.items.map(({ r, i }) => {
                  const rCat = rowCatOf(r), rShop = rowShopOf(r);
                  const rc = categories.find((c) => c.name === rCat);
                  const expanded = i === activeIdx;
                  const ringColor = rc ? rc.color : theme.primary;
                  const rType = isSame ? etype : (r.type || "normal");
                  const dup = rowDup(r);
                  return (
                    <div key={r.id} className={removingRow === i ? "cm-fade-out" : undefined} style={{ borderRadius: 12, background: expanded ? `${ringColor}14` : C.input, boxShadow: expanded ? `inset 0 0 0 1.5px ${ringColor}` : `inset 0 0 0 1px ${dup ? `${theme.warning}88` : C.border}` }}>
                      <div onClick={() => setActiveRow(expanded ? -1 : i)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", cursor: "pointer" }}>
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: expanded ? "#fff" : C.muted, minWidth: 56 }}>{whenLabel(r.date)}</span>
                        <span style={{ width: 26, height: 26, borderRadius: 8, background: `${rc ? rc.color : "#888"}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 }}>{rc ? rc.icon : "▫"}</span>
                        <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: rShop ? C.text : C.dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{rShop || (isSame ? "set the shop above" : "tap to set shop")}</span>
                        {EXPENSE_TYPES[rType]?.icon && <span style={{ fontSize: 12 }}>{EXPENSE_TYPES[rType].icon}</span>}
                        {dup && <span title={`Possible duplicate — ${fmt(dup.amount)} at ${dup.shop} already logged on ${dup.date}`} style={{ fontSize: 13, color: theme.warning }}>⚠</span>}
                        <span style={{ fontSize: 13.5, fontWeight: 700, color: r.amount ? "#fff" : C.dim }}>{r.amount ? fmt(Number(r.amount)) : CUR.symbol + "–"}</span>
                        <button onClick={(e) => { e.stopPropagation(); removeRow(i); }} style={{ border: "none", background: "none", color: C.dim, cursor: "pointer", fontSize: 17, lineHeight: 1, padding: "0 2px" }}>×</button>
                      </div>
                      {expanded && (
                        <div className="cm-slide-in" style={{ padding: "2px 12px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
                          <input type="date" value={r.date} onChange={(e) => e.target.value && updRow({ date: e.target.value })} style={{ ...fieldInput, colorScheme: "dark" }} />
                          {isDiff && catChipsRow}
                          {keypad(42)}
                          {isDiff && typeRow}
                          {isDiff && tagsRow}
                          {dup && (
                            <div style={{ fontSize: 11.5, fontWeight: 600, color: theme.warning }}>⚠ {fmt(dup.amount)} at {dup.shop} already logged on {dup.date}</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ));
          })()}
        </div>
      )}
      {rows.length > 0 && (
        <div style={{ marginTop: 12, fontSize: 11, color: C.dim, textAlign: "center" }}>{isSame ? "Tap a day to edit its amount or date" : "Tap a row to set its shop, amount, date & type"}</div>
      )}
    </div>
  );

  const recentBlock = recentEntries && recentEntries.length > 0 ? (
    <div style={{ marginTop: 22 }}>
      <div style={sLbl}>Recent · tap to repeat</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {recentEntries.slice(0, 5).map((e) => {
          const ec = categories.find((c) => c.name === e.category);
          return (
            <button key={e.id} onClick={() => repeat(e)} style={{ display: "flex", alignItems: "center", gap: 11, padding: "10px 4px", background: "none", border: "none", borderBottom: `1px solid ${C.border}`, cursor: "pointer", textAlign: "left", width: "100%" }}>
              <span style={{ width: 30, height: 30, borderRadius: 9, background: `${ec ? ec.color : "#888"}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 }}>{ec ? ec.icon : "📦"}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 13.5, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={expenseShopLabel(e)}>{expenseShopLabel(e)}</span>
                <span style={{ display: "block", fontSize: 10.5, color: C.dim }}>{e.category} · {whenLabel(e.date)}{e._pending && <span style={{ color: theme.warning, fontWeight: 700 }}> · waiting to sync</span>}</span>
              </span>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: "#fff" }}>{fmt(e.amount)}</span>
              <span style={{ color: C.dim, fontSize: 15, marginLeft: 2 }}>↻</span>
            </button>
          );
        })}
      </div>
    </div>
  ) : null;
  return (
    <div style={{ maxWidth: 460, margin: "0 auto", position: "relative" }}>
      {toast && (
        <div className="cm-toast" style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 999, padding: "12px 20px", borderRadius: 10, fontSize: 13, fontWeight: 500, background: toast.type === "success" ? theme.success : theme.danger, color: "#fff" }}>
          {toast.type === "success" ? "✅" : "❌"} {toast.msg}
        </div>
      )}
      {flash && (
        <div className="cm-fade" style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, background: "rgba(8,11,22,0.8)", backdropFilter: "blur(6px)" }}>
          <div style={{ width: 76, height: 76, borderRadius: 38, background: theme.success, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="38" height="38" viewBox="0 0 38 38" fill="none"><path d="M10 20l6 6 12-13" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#fff" }}>Added {flash}</div>
        </div>
      )}

      {/* batch toggle — the 3-mode switcher lives behind it */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
        <button onClick={() => { if (batchOpen && isMulti) switchMode("quick"); setBatchOpen((o) => !o); }} style={{ border: "none", background: "none", color: batchOpen ? theme.primary : C.muted, cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, fontWeight: 600, padding: "2px 4px", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4 }}>Batch add<Icon name="chevronDown" size={12} style={{ transform: batchOpen ? "rotate(180deg)" : "none", transition: "transform .15s" }}/></button>
      </div>
      {batchOpen && (
      <div className="cm-slide-in" style={{ display: "flex", gap: 3, padding: 3, background: theme.headerBg, borderRadius: 12, border: `1px solid ${C.border}`, marginTop: 2 }}>
        {[{ k: "quick", label: "Quick", sub: "one entry" }, { k: "same", label: "Same shop", sub: "many days" }, { k: "list", label: "Different", sub: "many shops" }].map((m) => (
          <button key={m.k} onClick={() => switchMode(m.k)} style={{ flex: 1, padding: "6px 4px", borderRadius: 9, border: "none", cursor: "pointer", fontFamily: "inherit", background: mode === m.k ? theme.primaryGlow : "transparent", boxShadow: mode === m.k ? `inset 0 0 0 1px ${theme.primary}` : "none" }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: mode === m.k ? "#fff" : C.muted }}>{m.label}</div>
            <div style={{ fontSize: 8.5, color: mode === m.k ? "rgba(255,255,255,0.7)" : C.dim, marginTop: 1 }}>{m.sub}</div>
          </button>
        ))}
      </div>
      )}

      {/* date control — on top, all modes; single date for Quick, multi-date otherwise */}
      <div style={{ marginTop: 12 }}>
        <button onClick={() => (calOpen ? setCalOpen(false) : openCal())} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 14px", borderRadius: 12, border: "none", cursor: "pointer", fontFamily: "inherit", background: C.input, boxShadow: `inset 0 0 0 1px ${C.border}` }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600, color: "#fff" }}><Icon name="calendar" size={15}/>{dateLabel}</span>
          <span style={{ color: C.muted, fontSize: 11, display: "inline-flex", alignItems: "center" }}><Icon name="chevronDown" size={14} style={{ transform: calOpen ? "rotate(180deg)" : "none", transition: "transform .15s" }}/></span>
        </button>
        {calOpen && (
          <div className="cm-slide-in" style={{ marginTop: 8 }}>
            <AddCalSheet dates={dates} setDates={setDates} today={today} yest={yest} C={C} chip={chip} theme={theme}
              single={!isMulti} confirmLabel={isMulti ? "Use these days" : "Done"}
              initialCounts={rows.reduce((m, r) => { m[r.date] = (m[r.date] || 0) + 1; return m; }, {})}
              onConfirm={(counts) => applyDates(counts)}
              onClose={() => setCalOpen(false)} />
          </div>
        )}
      </div>

      {/* amount hero — tap to open the keypad (quick only) */}
      {!isMulti && (
        <div onClick={() => setPadOpen((o) => !o)} style={{ padding: "14px 0 12px", textAlign: "center", cursor: "pointer" }}>
          <div style={{ fontSize: 50, fontWeight: 700, letterSpacing: -2, lineHeight: 1, color: amt > 0 ? "#fff" : C.dim, display: "inline-flex", alignItems: "center", gap: 8, padding: "2px 14px", borderRadius: 14, boxShadow: padOpen ? `inset 0 0 0 1.5px ${accent}66` : "none", transition: "box-shadow .15s" }}>{amt > 0 ? fmt(amt) : CUR.symbol + "0"}</div>
          <div style={{ fontSize: 12.5, color: C.muted, marginTop: 8, minHeight: 18 }}>
            {curCat && curShop ? <span><span style={{ color: catObj.color }}>{catObj.icon} {curCat}</span> · {curShop}{!padOpen && amt === 0 ? <span style={{ color: C.dim }}> · tap {CUR.symbol} to enter amount</span> : ""}</span>
              : curCat ? <span style={{ color: catObj.color }}>{catObj.icon} {curCat} — pick a shop</span>
              : "Tap " + CUR.symbol + " for the keypad · pick a category"}
          </div>
        </div>
      )}

      {/* live duplicate hint — date + shop + amount all match an existing entry */}
      {quickDup && (
        <div className="cm-fade" style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 10, fontSize: 11.5, fontWeight: 600, color: theme.warning, background: `${theme.warning}1a`, boxShadow: `inset 0 0 0 1px ${theme.warning}55` }}>
            ⚠ possible duplicate — {fmt(quickDup.amount)} at {quickDup.shop} already logged
          </span>
        </div>
      )}

      {/* numpad — only when the amount is tapped */}
      {padOpen && !isMulti && (
        <div className="cm-sheet-in" style={{ padding: "0 0 12px" }}>{keypad(48)}</div>
      )}

      {/* entry body */}
      <div>
        {isMulti && reviewList}
        {mode === "quick" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {catChipsRow}
            <div>
              <button onClick={() => setMoreOpen((o) => !o)} style={{ border: "none", background: "none", color: (etype !== "normal" || etags.length > 0) ? theme.primary : C.dim, cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, fontWeight: 600, padding: 0, whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4 }}>More options{etype !== "normal" ? ` · ${EXPENSE_TYPES[etype].label}` : ""}{etags.length > 0 ? ` · ${etags.length} tag${etags.length > 1 ? "s" : ""}` : ""}<Icon name="chevronDown" size={12} style={{ transform: moreOpen ? "rotate(180deg)" : "none", transition: "transform .15s" }}/></button>
              {moreOpen && (
                <div className="cm-slide-in" style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 10 }}>
                  {typeRow}
                  {tagsRow}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* action bar */}
      <div style={{ padding: "6px 0 24px" }}>
        {!isMulti ? (
          <button onClick={save} disabled={!valid || saving} style={ctaStyle(valid)}>
            {saving ? "Saving…" : saved ? "✓ Saved" : valid ? `Add ${fmt(amt)} · ${dateLabel}` : "Enter amount, category & shop"}
          </button>
        ) : null}
        {!isMulti && !saving && !saved && (
          <button onClick={addShopSameDay} style={{ display: "block", margin: "10px auto 0", border: "none", background: "none", color: theme.primary, cursor: "pointer", fontFamily: "inherit", fontSize: 12.5, fontWeight: 700, padding: "6px 10px" }}>＋ Another shop on {dateLabel}</button>
        )}
        {isMulti && (
          <button onClick={saveMulti} disabled={!filledEntries.length || saving} style={ctaStyle(!!filledEntries.length)}>
            {saving ? "Saving…" : saved ? "✓ Saved" : filledEntries.length ? `Save all (${filledEntries.length}) · ${fmt(filledEntries.reduce((s, e) => s + Number(e.r.amount), 0))}${flaggedCount ? ` · ⚠${flaggedCount}` : ""}` : (isSame ? "Set a shop & amounts" : "Fill in shops & amounts")}
          </button>
        )}
      </div>

      {recentBlock}
      {catSheet}
      {shopSheet}
      {dupModal}
    </div>
  );
}

// Shared date picker for Add and Smart Fare.
function AddCalSheet({ dates, setDates, today, yest, C, chip, theme, onClose, onConfirm = () => {}, initialCounts = {}, confirmLabel = "Done", single = false, uniqueDays = false, openingDate = today }) {
  const [view, setView] = useState({ y: openingDate.getFullYear(), m: openingDate.getMonth() });
  const [counts, setCounts] = useState(initialCounts);
  const dim = new Date(view.y, view.m + 1, 0).getDate();
  const fd = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const isoOf = (day) => `${view.y}-${String(view.m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const fmtDay = (s) => `${MONTHS_SHORT[Number(s.slice(5, 7))]} ${Number(s.slice(8, 10))}`;
  const bump = (s, delta) => setCounts((c) => {
    const n = (c[s] || 0) + delta;
    const next = { ...c };
    if (n <= 0) delete next[s]; else next[s] = n;
    return next;
  });
  const choose = (s) => {
    if (single) { setDates([s]); onClose(); return; }
    if (uniqueDays) {
      setCounts(current => {
        const next = { ...current };
        if (next[s]) delete next[s]; else next[s] = 1;
        return next;
      });
    } else bump(s, 1);
  };
  const confirm = () => { if (!single) onConfirm(counts); onClose(); };
  const countLabel = uniqueDays ? `${total} day${total === 1 ? "" : "s"}` : `${total} entr${total === 1 ? "y" : "ies"}`;
  const stepBtn = { width: 26, height: 26, borderRadius: 8, border: "none", background: C.input, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", lineHeight: 1 };
  return (
    <div style={{ background: C.card, borderRadius: 16, padding: 14, boxShadow: `inset 0 0 0 1px ${C.border}` }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={() => choose(ymdLocal(today))} style={{ ...chip(single ? (dates.length === 1 && dates[0] === ymdLocal(today)) : (counts[ymdLocal(today)] > 0), theme.primary), flex: 1, justifyContent: "center" }}>Today</button>
        <button onClick={() => choose(ymdLocal(yest))} style={{ ...chip(single ? (dates.length === 1 && dates[0] === ymdLocal(yest)) : (counts[ymdLocal(yest)] > 0), theme.primary), flex: 1, justifyContent: "center" }}>Yesterday</button>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <button aria-label="Previous month" onClick={() => setView((v) => v.m === 0 ? { y: v.y - 1, m: 11 } : { ...v, m: v.m - 1 })} style={{ background: C.input, border: "none", color: C.muted, width: 28, height: 28, borderRadius: 8, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icon name="chevronLeft" size={15}/></button>
        <span style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{MONTHS_FULL[view.m]} {view.y}</span>
        <button aria-label="Next month" onClick={() => setView((v) => v.m === 11 ? { y: v.y + 1, m: 0 } : { ...v, m: v.m + 1 })} style={{ background: C.input, border: "none", color: C.muted, width: 28, height: 28, borderRadius: 8, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icon name="chevronRight" size={15}/></button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 3 }}>
        {["M","T","W","T","F","S","S"].map((d, i) => <div key={i} style={{ textAlign: "center", fontSize: 9, color: C.dim, padding: 2 }}>{d}</div>)}
        {Array.from({ length: fd }).map((_, i) => <div key={"e" + i} />)}
        {Array.from({ length: dim }).map((_, i) => {
          const day = i + 1; const s = isoOf(day);
          const cnt = single ? 0 : (counts[s] || 0);
          const sel = single ? dates.includes(s) : cnt > 0;
          return (
            <button key={day} aria-label={s} aria-pressed={sel} onClick={() => choose(s)} style={{ position: "relative", aspectRatio: "1", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, background: sel ? theme.primary : "transparent", color: sel ? "#fff" : C.text, fontWeight: sel ? 700 : 400 }}>
              {day}
              {cnt > 1 && <span style={{ position: "absolute", top: 1, right: 2, minWidth: 13, height: 13, borderRadius: 7, background: "#fff", color: theme.primary, fontSize: 8.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 2px" }}>{cnt}</span>}
            </button>
          );
        })}
      </div>
      {uniqueDays && total > 0 && <p aria-live="polite" style={{ color: C.text, fontSize: 12 }}>{Object.keys(counts).sort().map(fmtDay).join(" · ")}</p>}
      {!single && !uniqueDays && total > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 12 }}>
          {Object.keys(counts).sort().map((s) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ flex: 1, fontSize: 12.5, color: C.text }}>{fmtDay(s)}</span>
              <button onClick={() => bump(s, -1)} style={stepBtn}>−</button>
              <span style={{ minWidth: 20, textAlign: "center", fontSize: 13.5, fontWeight: 700, color: "#fff" }}>{counts[s]}</span>
              <button onClick={() => bump(s, 1)} style={stepBtn}>＋</button>
            </div>
          ))}
        </div>
      )}
      <button onClick={confirm} disabled={!single && total === 0} style={{ width: "100%", marginTop: 10, height: 38, borderRadius: 11, border: "none", background: (single ? dates.length : total) ? theme.primary : C.input, color: "#fff", fontSize: 13, fontWeight: 600, cursor: (!single && total === 0) ? "default" : "pointer", opacity: (!single && total === 0) ? 0.55 : 1, fontFamily: "inherit" }}>
        {confirmLabel}{single ? (dates.length > 1 ? ` · ${dates.length} days` : "") : (total > 0 ? ` · ${countLabel}` : "")}
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════
//  SETTINGS VIEW (Categories + Tags + Recurring)
// ═══════════════════════════════════════════
//  AREAS — shops grouped by the places you visit them.
//  Phase 1: create/rename/merge/delete areas, capture a position,
//  and put shops in them. Ranking the Add screen comes later.
// ═══════════════════════════════════════════
const fmtDist = (m) => m == null || !isFinite(m) ? null : m < 950 ? Math.round(m / 10) * 10 + "m" : (m / 1000).toFixed(m < 9500 ? 1 : 0) + "km";
function ShopAreasPanel({ allExpenses = [], onPending, onChanged, canFind, onFind }) {
  const { theme, supabase, categories, shops, getCatIcon, currency, fetchData } = useTheme();
  const [areas, setAreas] = useState([]);
  const [points, setPoints] = useState([]);
  const [ptsErr, setPtsErr] = useState("");
  const [spotLabel, setSpotLabel] = useState("");
  const [spotRadius, setSpotRadius] = useState(200);
  const [spotCoord, setSpotCoord] = useState("");
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [pos, setPos] = useState(null);
  const [posMsg, setPosMsg] = useState("");
  const [locating, setLocating] = useState(false);
  const [scopeCat, setScopeCat] = useState("");     // "" = all categories
  const [picker, setPicker] = useState(null);       // area being filled
  const [picked, setPicked] = useState([]);
  const [newIn, setNewIn] = useState(null);         // category whose "+ new" field is open in the picker
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState(null);     // area being edited
  const [newOpen, setNewOpen] = useState(false);
  const [draft, setDraft] = useState({ name: "", lat: "", lng: "" });
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const flash = (m, ms = 2600) => { setToast(m); setTimeout(() => setToast(""), ms); };

  // PostgREST reports a missing table two ways: "does not exist" (SQL) and
  // "Could not find the table ... in the schema cache" (PGRST205). Match both.
  const isMissingTable = (m = "") => m.includes("does not exist") || m.includes("schema cache");
  const loadedOnce = useRef(false);
  const load = useCallback(async () => {
    setLoading(true);
    const [aRes, lRes, pRes] = await Promise.all([
      supabase.from(HUB_AREAS).select("*"),
      supabase.from("cost_management_shop_locations").select("*"),
      supabase.from(HUB_POINTS).select("*"),
    ]);
    if (aRes.error) setErr("Couldn't read areas from Akatsuki: " + hubAreaMsg(aRes.error));
    else { setErr(""); setAreas((aRes.data || []).map(normArea)); setLinks((lRes.data || []).map(normLink)); }
    if (pRes.error) { setPoints([]); setPtsErr("Couldn't read spots from Akatsuki: " + hubAreaMsg(pRes.error)); }
    else { setPoints((pRes.data || []).map(normPoint)); setPtsErr(""); }
    setLoading(false);
    if (loadedOnce.current && onChanged) onChanged(); // you changed an area: the hub and search lists follow
    loadedOnce.current = true;
  }, [supabase]);
  useEffect(() => { load(); }, [load]);
  // Re-read on every modal open, with maximumAge 0 so this matches what capture() will store —
  // a cached fix here would preview a different position than the one Add spot writes.
  // Keyed on the area id, not the `editing` object: the name/region inputs replace that object
  // on every keystroke, which would refire high-accuracy GPS per character.
  useEffect(() => {
    if (!("geolocation" in navigator)) { setPosMsg("No GPS here — type coordinates instead."); setLocating(false); return; }
    setPosMsg(""); setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude }); setPosMsg(""); setLocating(false); },
      () => { setPosMsg("Location unavailable — type coordinates instead."); setLocating(false); },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  }, [editing && editing.id]);

  const usage = useMemo(() => { const m = {}; allExpenses.forEach(e => { m[e.shop] = (m[e.shop] || 0) + 1; }); return m; }, [allExpenses]);
  const sid = (s) => String(s.id);
  const scopedShops = useMemo(() => scopeCat ? shops.filter(s => s.category === scopeCat) : shops, [shops, scopeCat]);
  const shopById = useMemo(() => { const m = {}; shops.forEach(s => { m[sid(s)] = s; }); return m; }, [shops]);
  const byArea = useMemo(() => { const m = {}; links.forEach(l => { (m[l.area_id] = m[l.area_id] || []).push(String(l.shop_id)); }); return m; }, [links]);
  const linkedIds = useMemo(() => new Set(links.map(l => String(l.shop_id))), [links]);
  // Region-less areas show in every profile until tagged. Distance = nearest confirmed spot.
  const visible = useMemo(() => areas.filter(a => !a.region || a.region === currency).map(a => areaFix(a, points, pos)).sort(sortByFix), [areas, points, currency, pos]);
  const spotsOf = (areaId) => points.filter(p => p.area_id === areaId && p.confirmed !== false);
  const pendingOf = (areaId) => points.filter(p => p.area_id === areaId && p.confirmed === false);
  // Report the review backlog upward so Settings can badge it without a second query.
  // Gated on `loading` so the initial empty `points` can't zero the shared count on mount.
  useEffect(() => { if (onPending && !loading) { const ids = new Set(areas.filter(a => !a.region || a.region === currency).map(a => a.id)); onPending(points.filter(p => p.confirmed === false && ids.has(p.area_id)).length); } }, [points, loading, areas, currency]);
  const untagged = useMemo(() => scopedShops.filter(s => !linkedIds.has(sid(s)))
    .sort((a, b) => (usage[b.name] || 0) - (usage[a.name] || 0)), [scopedShops, linkedIds, usage]);
  // Category groups inside the picker, most-used category first.
  const pickerGroups = useMemo(() => {
    if (!picker) return [];
    const inArea = new Set(byArea[picker.id] || []);
    const m = {};
    const tickedOut = scopeCat ? shops.filter(s => s.category !== scopeCat && picked.indexOf(sid(s)) >= 0) : [];
    [...scopedShops, ...tickedOut].forEach(s => { (m[s.category] = m[s.category] || []).push(s); });
    return Object.entries(m).map(([cat, list]) => ({
      cat, weight: list.reduce((n, s) => n + (usage[s.name] || 0), 0),
      list: list.sort((a, b) => (usage[b.name] || 0) - (usage[a.name] || 0)).map(s => ({ ...s, _in: inArea.has(sid(s)) })),
    })).sort((a, b) => b.weight - a.weight);
  }, [picker, scopedShops, shops, scopeCat, picked, byArea, usage]);

  const capture = () => new Promise((res) => {
    if (!("geolocation" in navigator)) { res(null); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  });
  const createArea = async () => {
    const name = draft.name.trim(); if (!name || busy) return;
    const lat = draft.lat === "" ? null : Number(draft.lat), lng = draft.lng === "" ? null : Number(draft.lng);
    setBusy(true);
    try {
      const id = hubId(await hubAreaAdd(name, lat, lng, 500, currency));
      // Same as before: a located area also gets one 500 m spot named after it.
      if (id != null && lat != null && lng != null) await hubAnchorAdd(id, lat, lng, name, null, "manual", 500);
    } catch (e) { setBusy(false); flash(hubAreaMsg(e), 4000); return; }
    setBusy(false);
    setDraft({ name: "", lat: "", lng: "" }); setNewOpen(false); flash("Area added"); load();
  };
  const useHere = async () => {
    setBusy(true); const p = await capture(); setBusy(false);
    if (!p) { flash("Couldn't read your location"); return; }
    setDraft(d => ({ ...d, lat: p.lat.toFixed(5), lng: p.lng.toFixed(5) }));
  };
  // Rename / region go through the hub; only changed keys are sent.
  const saveEdit = async (patch) => {
    const a = areas.find(x => x.id === editing.id) || {};
    const p = {};
    if (patch.name !== a.name) p.label = patch.name;
    if ((patch.region || null) !== (a.region || null)) p.region = patch.region || null;
    if (!Object.keys(p).length) { setEditing(null); return; }
    setBusy(true);
    try { await hubAreaEdit(editing.id, p); } catch (e) { setBusy(false); flash(hubAreaMsg(e), 4000); return; }
    setBusy(false); setEditing(null); load();
  };
  // Delete = retire in the hub: the area and its spots leave the views, nothing is destroyed.
  // Shop links to it are removed here, as the old cascade did, so those shops read "No area yet".
  const removeArea = async () => {
    if (!confirm(`Delete ${editing.name}? Its shops go back to "No area yet".`)) return;
    setBusy(true);
    try { await hubAreaEdit(editing.id, { retire: true }); } catch (e) { setBusy(false); flash(hubAreaMsg(e), 4000); return; }
    await supabase.from("cost_management_shop_locations").delete().eq("area_id", editing.id);
    setBusy(false); setEditing(null); flash("Area deleted"); load();
  };
  // Merge: shop links move (Cost's table), spots move via the hub, the emptied source is retired.
  const mergeInto = async (targetId) => {
    const target = areas.find(a => a.id === targetId); if (!target) return;
    setBusy(true);
    const here = new Set(byArea[targetId] || []);
    const moving = (byArea[editing.id] || []).filter(id => !here.has(id));
    if (moving.length) {
      const { error } = await supabase.from("cost_management_shop_locations")
        .insert(moving.map(shop_id => ({ area_id: targetId, shop_id })));
      if (error) { setBusy(false); flash(error.message); return; }
    }
    try {
      for (const p of points.filter(p => p.area_id === editing.id)) await hubAnchorEdit(p.id, { area_id: targetId });
      await hubAreaEdit(editing.id, { retire: true });
    } catch (e) { setBusy(false); flash(hubAreaMsg(e), 4000); load(); return; }
    // Source is retired in the hub; its links are now dead, drop them (the old cascade did this).
    const { error: le } = await supabase.from("cost_management_shop_locations").delete().eq("area_id", editing.id);
    if (le) { setBusy(false); flash(le.message); load(); return; }
    setBusy(false);
    setEditing(null); flash(`Merged into ${target.name}`); load();
  };
  const addPicked = async () => {
    if (!picked.length || busy) return;
    setBusy(true);
    const { error } = await supabase.from("cost_management_shop_locations")
      .insert(picked.map(shop_id => ({ area_id: picker.id, shop_id })));
    setBusy(false);
    if (error) { flash(error.message); return; }
    flash(`${picked.length} added to ${picker.name}`); setPicker(null); setPicked([]); load();
  };
  // Create a shop from inside the picker and put it straight into this area.
  const addNewShop = async () => {
    const name = newName.trim(); if (!name || busy || !picker || !newIn) return;
    // A name is unique per region (shops_user_name_region_uniq), so a second "Aeon" under another
    // category can't be created: tick the existing one, say where it lives, and keep it visible
    // in the picker even when a category scope would hide it (pickerGroups shows ticked shops).
    const dup = shops.find(s => s.name.trim().toLowerCase() === name.toLowerCase());
    if (dup) {
      const inArea = (byArea[picker.id] || []).indexOf(sid(dup)) >= 0;
      if (!inArea) setPicked(p => p.indexOf(sid(dup)) >= 0 ? p : [...p, sid(dup)]);
      setNewName(""); setNewIn(null);
      const where = dup.category !== newIn ? ` under ${dup.category}` : "";
      flash(inArea ? `${dup.name} is already in ${picker.name}${where}` : `${dup.name} already exists${where} — ticked it${where ? " (change its category in Shops)" : ""}`, where ? 4000 : undefined);
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.from("cost_management_shops").insert({ region: CUR.code, name, category: newIn, is_favorite: false }).select("id").single();
    if (error) { setBusy(false); flash(error.message.includes("duplicate") ? "Shop exists" : error.message, 4000); return; }
    const { error: le } = await supabase.from("cost_management_shop_locations").insert({ area_id: picker.id, shop_id: data.id });
    setBusy(false);
    if (le) { flash("Shop created, but couldn't add it to " + picker.name + ": " + le.message, 4000); fetchData(); return; }
    setNewName(""); setNewIn(null); flash(`${name} added to ${picker.name}`); fetchData(); load();
  };
  const unlink = async (areaId, shopId) => {
    const { error } = await supabase.from("cost_management_shop_locations").delete().eq("area_id", areaId).eq("shop_id", shopId);
    if (error) { flash(error.message); return; }
    load();
  };
  // Spots: an area matches when you stand inside any of them.
  const addSpotHere = async () => {
    if (busy || !editing) return;
    setBusy(true);
    const raw = spotCoord.trim();
    const m = raw.match(/^(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)$/);
    // Typed-but-unparseable must not fall through to GPS — that would file a spot at the
    // current position and report success for coordinates the user never asked for.
    if (raw && !m) { setBusy(false); flash("Couldn't read those coordinates — use the format 35.84201, 139.66957", 4000); return; }
    const p = m ? { lat: Number(m[1]), lng: Number(m[3]) } : await capture();
    if (!p) { setBusy(false); flash("Couldn't read your location — type lat, lng instead"); return; }
    if (!m) setPos(p); // reconcile the preview/distance to the fix actually stored
    const label = spotLabel.trim() || null;
    // A label that is exactly one of my shops makes this a shop pin (entity_ref); anything else is a plain anchor.
    const isShop = !!label && shops.some(s => s.name === label);
    try { await hubAnchorAdd(editing.id, p.lat, p.lng, label, isShop ? shopRef(label) : null, "manual", spotRadius); }
    catch (e) { setBusy(false); flash(hubAreaMsg(e), 4000); return; }
    setBusy(false);
    setSpotLabel(""); setSpotCoord(""); flash(`Spot added at ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`, 4000); load();
  };
  // Keep = confirmed, radius change = radius_m, Drop / × = retire. Nothing is hard-deleted.
  const patchSpot = async (p, patch) => {
    try { await hubAnchorEdit(p.id, patch === null ? { retire: true } : patch); }
    catch (e) { flash(hubAreaMsg(e), 4000); if (/AK114/.test(String(e && (e.code || e.message)))) load(); return; }
    load();
  };

  const S = {
    head: { display: "flex", alignItems: "center", gap: 8, margin: "14px 0 7px" },
    rule: { flex: 1, height: 1, background: theme.cardBorder },
    chip: { display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 11px", borderRadius: 14, fontSize: 12, fontWeight: 500, background: theme.inputBg, color: theme.text, border: `1px solid ${theme.cardBorder}`, fontFamily: "inherit", cursor: "pointer" },
    add: { display: "inline-flex", alignItems: "center", gap: 5, padding: "7px 11px", borderRadius: 14, fontSize: 12, fontWeight: 600, background: "transparent", color: theme.textDim, border: `1px dashed ${theme.cardBorder}`, fontFamily: "inherit", cursor: "pointer" },
    field: { width: "100%", padding: "9px 11px", borderRadius: 9, border: `1px solid ${theme.inputBorder}`, background: theme.inputBg, color: theme.text, fontSize: 13, outline: "none", fontFamily: "inherit", boxSizing: "border-box" },
    cta: { padding: "10px 16px", borderRadius: 10, border: "none", background: "#22c55e", color: "#06210f", fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" },
  };
  const Pin = ({ c = "#22c55e", s = 11 }) => (<svg width={s} height={s} viewBox="0 0 24 24" fill={c} aria-hidden="true"><path d="M12 2C8.7 2 6 4.7 6 8c0 4.5 6 14 6 14s6-9.5 6-14c0-3.3-2.7-6-6-6zm0 8.5A2.5 2.5 0 1 1 12 5.5a2.5 2.5 0 0 1 0 5z"/></svg>);

  if (err) return <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 16, fontSize: 12, color: theme.textMuted }}>{err}</div>;

  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 16 }}>
      {toast && <div style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 1200, maxWidth: "90vw", background: theme.primary, color: "#fff", borderRadius: 9, padding: "10px 16px", fontSize: 12, fontWeight: 600, boxShadow: "0 8px 24px rgba(0,0,0,.45)" }}>{toast}</div>}
      <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginBottom: 4 }}>
        <div style={{ display: "flex", gap: 3, padding: 3, background: theme.inputBg, borderRadius: 9, border: `1px solid ${theme.cardBorder}` }}>
          <button onClick={() => setScopeCat("")} style={{ padding: "4px 11px", fontSize: 11, fontWeight: 600, borderRadius: 7, border: "none", cursor: "pointer", fontFamily: "inherit", background: scopeCat ? "transparent" : theme.primary, color: scopeCat ? theme.textMuted : "#fff" }}>All categories</button>
          <button onClick={() => setScopeCat(scopeCat || (categories[0] || {}).name || "")} style={{ padding: "4px 11px", fontSize: 11, fontWeight: 600, borderRadius: 7, border: "none", cursor: "pointer", fontFamily: "inherit", background: scopeCat ? theme.primary : "transparent", color: scopeCat ? "#fff" : theme.textMuted }}>One category</button>
        </div>
        {scopeCat && (
          <select value={scopeCat} onChange={e => setScopeCat(e.target.value)} style={{ ...S.field, width: "auto", padding: "5px 9px", fontSize: 11.5, cursor: "pointer" }}>
            {categories.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
          </select>
        )}
      </div>
      <p style={{ fontSize: 10.5, color: theme.textDim, margin: "6px 0 2px" }}>{pos ? "Sorted by distance from you." : posMsg || "Locating…"} Areas and spots come from Akatsuki.{ptsErr ? ` ${ptsErr}` : ""}</p>

      {loading ? <div style={{ fontSize: 12, color: theme.textDim, padding: "18px 0", textAlign: "center" }}>Loading areas…</div> : <>
        {visible.map(a => {
          const ids = byArea[a.id] || [];
          const list = ids.map(id => shopById[id]).filter(s => s && (!scopeCat || s.category === scopeCat));
          const d = fmtDist(a._d);
          const pending = pendingOf(a.id);
          const nSpots = a._spots || (a.lat != null ? 1 : 0);
          return (
            <div key={a.id}>
              <div style={S.head}>
                <b style={{ fontSize: 12.5, color: "#22c55e", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}><Pin/>{a.name}</b>
                <span style={{ fontSize: 10.5, color: theme.textDim }}>{a._in ? "· here " : d ? `· ${d} ` : nSpots === 0 ? "· no position " : ""}· {nSpots} {nSpots === 1 ? "spot" : "spots"} · {list.length} {list.length === 1 ? "shop" : "shops"}</span>
                {!a.region && <span title="Captured without a region" style={{ fontSize: 9.5, fontWeight: 700, color: "#f59e0b", border: "1px solid rgba(245,158,11,0.4)", borderRadius: 8, padding: "1px 6px" }}>set region</span>}
                <i style={S.rule}></i>
                <button onClick={() => setEditing(a)} style={{ background: "none", border: "none", color: theme.primary, fontSize: 10.5, cursor: "pointer", fontFamily: "inherit", padding: 0 }}>edit</button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {list.map(s => (
                  <span key={sid(s)} style={S.chip}>{getCatIcon(s.category)} {s.name}
                    <button onClick={() => unlink(a.id, s.id)} title="Remove from this area" style={{ background: "none", border: "none", color: theme.textDim, cursor: "pointer", fontSize: 14, lineHeight: 1, padding: 0, fontFamily: "inherit" }}>×</button>
                  </span>
                ))}
                <button onClick={() => { setPicked([]); setNewIn(null); setNewName(""); setPicker(a); }} style={S.add}>+ shop</button>
                {onFind && (!canFind || canFind(a.id)) && <button type="button" aria-label={`Find shops near ${a.name}`} onClick={() => onFind(a.id)} style={{ ...S.chip, minHeight: 44, fontSize: 13, fontWeight: 600, borderRadius: 10, marginLeft: "auto" }}>Find shops here</button>}
              </div>
              {pending.map(p => {
                const gap = spotGap(p, a, points);
                return (
                <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, padding: "8px 10px", borderRadius: 10, background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.3)" }}>
                  <span style={{ fontSize: 11.5, color: theme.text, flex: 1, minWidth: 0 }}>Learned a spot near <b>{p.label || "a shop"}</b>{gap != null && isFinite(gap) ? ` · ${fmtDist(gap)} past ${a.name}'s nearest spot` : ""}</span>
                  <button onClick={() => patchSpot(p, { confirmed: true })} style={{ ...S.cta, padding: "6px 11px", fontSize: 11.5 }}>Keep</button>
                  <button onClick={() => patchSpot(p, null)} style={{ padding: "6px 10px", borderRadius: 9, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, cursor: "pointer", fontSize: 11.5, fontFamily: "inherit" }}>Drop</button>
                </div>
                );
              })}
            </div>
          );
        })}
        <div style={S.head}>
          <b style={{ fontSize: 12.5, color: theme.textDim, fontWeight: 700 }}>No area yet</b>
          <span style={{ fontSize: 10.5, color: theme.textDim }}>· {untagged.length}</span>
          <i style={S.rule}></i>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {untagged.length === 0 ? <span style={{ fontSize: 11.5, color: theme.textDim }}>Everything is tagged.</span>
            : untagged.map(s => <span key={sid(s)} style={{ ...S.chip, opacity: 0.7 }}>{getCatIcon(s.category)} {s.name}<span style={{ fontSize: 9.5, color: theme.textDim }}>{usage[s.name] || 0}</span></span>)}
        </div>

        {!newOpen ? (
          <button onClick={() => setNewOpen(true)} style={{ marginTop: 14, width: "100%", padding: "10px", borderRadius: 10, border: "1px solid rgba(34,197,94,0.4)", background: "rgba(34,197,94,0.1)", color: "#22c55e", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>◎ New area</button>
        ) : (
          <div style={{ marginTop: 14, background: theme.inputBg, borderRadius: 11, padding: 12 }}>
            <input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="Area name (西船橋)" style={{ ...S.field, marginBottom: 8 }}/>
            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              <input value={draft.lat} onChange={e => setDraft({ ...draft, lat: e.target.value })} placeholder="lat" inputMode="decimal" style={{ ...S.field, flex: 1, minWidth: 0 }}/>
              <input value={draft.lng} onChange={e => setDraft({ ...draft, lng: e.target.value })} placeholder="lng" inputMode="decimal" style={{ ...S.field, flex: 1, minWidth: 0 }}/>
            </div>
            <button onClick={useHere} disabled={busy} style={{ ...S.add, width: "100%", justifyContent: "center", marginBottom: 8, padding: "9px" }}>◎ Use my location</button>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => { setNewOpen(false); setDraft({ name: "", lat: "", lng: "" }); }} style={{ flex: 1, padding: "9px", borderRadius: 9, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, cursor: "pointer", fontSize: 11.5, fontFamily: "inherit" }}>Cancel</button>
              <button onClick={createArea} disabled={busy || !draft.name.trim()} style={{ ...S.cta, flex: 1, opacity: (busy || !draft.name.trim()) ? 0.45 : 1 }}>Create</button>
            </div>
          </div>
        )}
      </>}

      {picker && (
        <Modal sheet onClose={() => setPicker(null)}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", gap: 6 }}><Pin s={13}/>Add shops to {picker.name}</div>
          <p style={{ fontSize: 11, color: theme.textMuted, margin: "2px 0 12px" }}>Tap to tick · already-added shops are ticked · ＋ new creates a shop here</p>
          <div style={{ maxHeight: "52vh", overflowY: "auto" }}>
            {pickerGroups.map(g => (
              <div key={g.cat}>
                <div style={{ fontSize: 10, letterSpacing: 0.8, textTransform: "uppercase", color: theme.textDim, fontWeight: 700, margin: "10px 0 6px" }}>{getCatIcon(g.cat)} {g.cat}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {g.list.map(s => {
                    const on = s._in || picked.indexOf(sid(s)) >= 0;
                    return (
                      <button key={sid(s)} disabled={s._in} onClick={() => setPicked(p => p.indexOf(sid(s)) >= 0 ? p.filter(x => x !== sid(s)) : [...p, sid(s)])}
                        style={{ ...S.chip, cursor: s._in ? "default" : "pointer", background: on ? "rgba(34,197,94,0.14)" : theme.inputBg, borderColor: on ? "#22c55e" : theme.cardBorder, color: on ? "#fff" : theme.text, fontWeight: on ? 600 : 500, opacity: s._in ? 0.6 : 1 }}>
                        {on && <span style={{ color: "#22c55e", fontSize: 11 }}>✓</span>}{s.name}
                      </button>
                    );
                  })}
                  {newIn !== g.cat && <button onClick={() => { setNewIn(g.cat); setNewName(""); }} style={S.add}>＋ new</button>}
                </div>
                {newIn === g.cat && (
                  <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                    <input autoFocus enterKeyHint="done" value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing && newName.trim()) { e.preventDefault(); addNewShop(); } }} placeholder={`New ${g.cat} shop`} style={{ ...S.field, flex: 1, minWidth: 0 }}/>
                    <button onClick={() => { setNewIn(null); setNewName(""); }} style={{ padding: "8px 10px", borderRadius: 9, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, cursor: "pointer", fontSize: 11.5, fontFamily: "inherit" }}>Cancel</button>
                    <button onClick={addNewShop} disabled={busy || !newName.trim()} style={{ ...S.cta, opacity: (busy || !newName.trim()) ? 0.45 : 1 }}>Add</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, paddingTop: 10, borderTop: `1px solid ${theme.cardBorder}` }}>
            <span style={{ flex: 1, fontSize: 11, color: theme.textDim }}>{picked.length} selected</span>
            <button onClick={addPicked} disabled={!picked.length || busy} style={{ ...S.cta, opacity: (!picked.length || busy) ? 0.45 : 1 }}>{busy ? "Adding…" : `Add ${picked.length || ""}`.trim()}</button>
          </div>
        </Modal>
      )}

      {editing && (
        <Modal sheet onClose={() => setEditing(null)}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}><Pin s={13}/>{editing.name}</div>
          <input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} style={{ ...S.field, marginBottom: 8 }}/>
          <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
            <select value={editing.region || ""} onChange={e => setEditing({ ...editing, region: e.target.value || null })} style={{ ...S.field, flex: 1, cursor: "pointer" }}>
              <option value="">No region — shows everywhere</option>
              {CURRENCY_KEYS.map(k => <option key={k} value={k}>{k} · {CURRENCIES[k].name}</option>)}
            </select>
          </div>
          <div style={{ fontSize: 10, letterSpacing: 0.8, textTransform: "uppercase", color: theme.textDim, fontWeight: 700, margin: "4px 0 4px" }}>Spots · you're in {editing.name} inside any of these</div>
          {(() => {
            // Implausible-gap check, once per area rather than once per row: the widest pair says it
            // all, and printing it on both members is what made this read as two problems.
            const sp = spotsOf(editing.id);
            let worst = null;
            for (let i = 0; i < sp.length; i++) for (let j = i + 1; j < sp.length; j++) { const d = distanceMeters(sp[i], sp[j]); if (isFinite(d) && (worst == null || d > worst.d)) worst = { d, a: sp[i], b: sp[j] }; }
            if (!worst || worst.d <= 3000) return null;
            return <div style={{ fontSize: 10.5, color: theme.warning, background: theme.warning + "14", border: `1px solid ${theme.warning}33`, borderRadius: 8, padding: "6px 9px", marginBottom: 6, lineHeight: 1.45 }}>{worst.a.label || "Unlabelled"} and {worst.b.label || "Unlabelled"} are {fmtDist(worst.d)} apart — check for a mistyped digit.</div>;
          })()}
          <div style={{ maxHeight: "28vh", overflowY: "auto", padding: "0 8px", margin: "0 -8px 8px" }}>
            {spotsOf(editing.id).length === 0 && <div style={{ fontSize: 11.5, color: theme.textDim, padding: "6px 0" }}>{editing.lat != null ? "Using the area's original pin. Add a spot to replace it." : "No spots yet — add one from where you stand."}</div>}
            {spotsOf(editing.id).map(p => {
              const dHere = pos ? distanceMeters(pos, p) : null;
              const inside = dHere != null && isFinite(dHere) && dHere <= (p.radius_m || 200);
              return (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", margin: "0 -8px", borderRadius: inside ? 9 : 0, background: inside ? theme.success + "1a" : "transparent", borderBottom: `1px solid ${theme.cardBorder}` }}>
                <Pin/>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, color: inside ? theme.success : theme.text, fontWeight: inside ? 700 : 400, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.label || "Unlabelled spot"}{inside ? " · you're here" : ""}</div>
                  <div style={{ fontSize: 10.5, color: theme.textDim }}>{Number(p.lat).toFixed(5)}, {Number(p.lng).toFixed(5)}{dHere != null && isFinite(dHere) && !inside ? ` · ${fmtDist(dHere)} away` : ""}{p.source === "auto" ? " · learned" : ""}</div>
                </div>
                <select value={p.radius_m} onChange={e => patchSpot(p, { radius_m: Number(e.target.value) })} style={{ ...S.field, width: "auto", padding: "4px 6px", fontSize: 11, cursor: "pointer" }}>
                  {[100, 150, 200, 300, 500, 800].concat([100, 150, 200, 300, 500, 800].includes(p.radius_m) ? [] : [p.radius_m]).sort((x, y) => x - y).map(r => <option key={r} value={r}>{r}m</option>)}
                </select>
                <button onClick={() => patchSpot(p, null)} title="Remove spot" style={{ background: "none", border: "none", color: theme.textDim, cursor: "pointer", fontSize: 16, lineHeight: 1, padding: "0 2px", fontFamily: "inherit" }}>×</button>
              </div>
              );
            })}
          </div>
          <div style={{ background: theme.inputBg, borderRadius: 10, padding: 8, marginBottom: 10 }}>
            <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
              <input value={spotLabel} onChange={e => setSpotLabel(e.target.value)} placeholder="Label (home, station…)" style={{ ...S.field, flex: 1, minWidth: 0 }}/>
              <select value={spotRadius} onChange={e => setSpotRadius(Number(e.target.value))} style={{ ...S.field, width: "auto", cursor: "pointer" }}>
                {[100, 150, 200, 300, 500].map(r => <option key={r} value={r}>{r}m</option>)}
              </select>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <input value={spotCoord} onChange={e => setSpotCoord(e.target.value)} placeholder={pos ? `blank = here (${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)})` : "lat, lng (blank = where I stand)"} inputMode="decimal" style={{ ...S.field, flex: 1, minWidth: 0 }}/>
              <button onClick={addSpotHere} disabled={busy} style={{ ...S.cta, whiteSpace: "nowrap", opacity: busy ? 0.45 : 1 }}>◎ Add spot</button>
            </div>
            <div style={{ fontSize: 10.5, color: posMsg && !locating ? theme.warning : theme.textDim, marginTop: 5 }}>{locating ? "Locating…" : pos ? `Here: ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)} — leave the box blank to use it` : posMsg || "No fix yet — press Add spot to retry, or type lat, lng"}</div>
          </div>
          <select onChange={e => { if (e.target.value) mergeInto(e.target.value); }} defaultValue="" style={{ ...S.field, marginBottom: 10, cursor: "pointer" }}>
            <option value="">Merge into another area…</option>
            {visible.filter(a => a.id !== editing.id).map(a => <option key={a.id} value={a.id}>{a.name} — spots move across</option>)}
          </select>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={removeArea} style={{ padding: "9px 13px", borderRadius: 9, border: `1px solid ${theme.danger}55`, background: "transparent", color: theme.danger, cursor: "pointer", fontSize: 11.5, fontWeight: 600, fontFamily: "inherit" }}>Delete</button>
            <button onClick={() => setEditing(null)} style={{ flex: 1, padding: "9px", borderRadius: 9, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, cursor: "pointer", fontSize: 11.5, fontFamily: "inherit" }}>Cancel</button>
            <button onClick={() => saveEdit({ name: editing.name.trim(), region: editing.region })} disabled={busy || !editing.name.trim()} style={{ ...S.cta, opacity: (busy || !editing.name.trim()) ? 0.45 : 1 }}>Save</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function SettingsView({ allExpenses }) {
  const { theme, themeName, changeTheme, inputStyle, labelStyle, supabase, fetchData, categories, tags, shops, getCatIcon } = useTheme();
  const [activeTab, setActiveTab] = useState("categories");
  const [toast, setToast] = useState(null);

  // Category state
  const [editingCat, setEditingCat] = useState(null);
  const [newCat, setNewCat] = useState({ name: "", icon: "📦", color: "#8b5cf6" });
  const [showAddCat, setShowAddCat] = useState(false);

  // Tag state
  const [editingTag, setEditingTag] = useState(null);
  const [newTag, setNewTag] = useState({ name: "", icon: "🏷️", color: "#6b7280" });
  const [showAddTag, setShowAddTag] = useState(false);

  // Shop state
  const [selectedShopCategory, setSelectedShopCategory] = useState("");
  const [editingShop, setEditingShop] = useState(null);
  const [newShop, setNewShop] = useState({ name: "", category: "", is_favorite: false });
  const [showAddShop, setShowAddShop] = useState(false);

  const EMOJI_OPTIONS = ["🛒","🏪","🌏","🍜","📦","🧹","🍕","☕","🚗","💊","🎮","📚","👕","🏠","💡","🎬","✈️","🎁","💰","🏥","🍎","🍇","🚃","🏷️","👨‍👩‍👧","📄","🛍️"];
  const COLOR_OPTIONS = ["#2563eb","#f59e0b","#10b981","#ef4444","#8b5cf6","#ec4899","#06b6d4","#84cc16","#f97316","#6366f1","#64748b","#a855f7"];

  const getCategoryUsage = (n) => allExpenses.filter(e => e.category === n).length;
  const getTagUsage = (n) => allExpenses.filter(e => (e.tags||"").split(",").includes(n)).length;
  const getShopUsage = (n) => allExpenses.filter(e => e.shop === n).length;

  // Get shops for selected category
  const filteredShops = useMemo(() => {
    if (!selectedShopCategory) return shops;
    return shops.filter(s => s.category === selectedShopCategory);
  }, [shops, selectedShopCategory]);
  // Grouped by category, busiest category first — matches the "+ shop" picker in Areas.
  const shopUsage = useMemo(() => { const m = {}; allExpenses.forEach(e => { m[e.shop] = (m[e.shop] || 0) + 1; }); return m; }, [allExpenses]);
  const shopGroups = useMemo(() => {
    const m = {};
    filteredShops.forEach(s => { (m[s.category] = m[s.category] || []).push(s); });
    return Object.entries(m).map(([cat, list]) => ({
      cat, weight: list.reduce((n, s) => n + (shopUsage[s.name] || 0), 0),
      list: list.slice().sort((a, b) => (shopUsage[b.name] || 0) - (shopUsage[a.name] || 0) || a.name.localeCompare(b.name)),
    })).sort((a, b) => b.weight - a.weight);
  }, [filteredShops, shopUsage]);

  // Category handlers
  const handleAddCategory = async () => {
    if (!newCat.name.trim()) { showToast("error","Enter name"); return; }
    const { error } = await supabase.from("cost_management_categories").insert({ name: newCat.name.trim(), icon: newCat.icon, color: newCat.color, sort_order: categories.length + 1 });
    if (error) showToast("error", error.message.includes("duplicate") ? "Exists" : error.message);
    else { showToast("success","Added"); setNewCat({ name: "", icon: "📦", color: "#8b5cf6" }); setShowAddCat(false); fetchData(); }
  };
  const handleUpdateCategory = async () => {
    if (!editingCat?.name.trim()) return;
    const res = await writeThrough({ table: "cost_management_categories", op: "update", row: { name: editingCat.name, icon: editingCat.icon, color: editingCat.color }, match: { id: editingCat.id } });
    if (res.ok && editingCat.originalName !== editingCat.name) {
      const expenses = await writeThrough({ table: "cost_management_expenses", op: "update", row: { category: editingCat.name }, match: { category: editingCat.originalName } });
      const shops = await writeThrough({ table: "cost_management_shops", op: "update", row: { category: editingCat.name }, match: { category: editingCat.originalName } });
      if (!expenses.ok || !shops.ok) { showToast("error", "Category saved, but related records weren't all updated: " + (expenses.error || shops.error)); fetchData(); return; }
    }
    if (!res.ok) showToast("error", res.error); else { showToast("success", res.queued ? "Updated · will sync" : "Updated"); setEditingCat(null); fetchData(); }
  };

  // Tag handlers
  const handleAddTag = async () => {
    if (!newTag.name.trim()) { showToast("error","Enter name"); return; }
    const { error } = await supabase.from("cost_management_tags").insert({ name: newTag.name.trim(), icon: newTag.icon, color: newTag.color, sort_order: tags.length + 1 });
    if (error) showToast("error", error.message.includes("duplicate") ? "Exists" : error.message);
    else { showToast("success","Added"); setNewTag({ name: "", icon: "🏷️", color: "#6b7280" }); setShowAddTag(false); fetchData(); }
  };
  const handleUpdateTag = async () => {
    if (!editingTag?.name.trim()) return;
    const res = await writeThrough({ table: "cost_management_tags", op: "update", row: { name: editingTag.name, icon: editingTag.icon, color: editingTag.color }, match: { id: editingTag.id } });
    if (res.ok && editingTag.originalName !== editingTag.name) {
      // rows come from the local copy (works offline); one queued update per row, same as before
      const oldT = editingTag.originalName;
      for (const exp of allExpenses.filter((e) => (e.tags || "").split(",").includes(oldT))) {
        const newTags = (exp.tags || "").split(",").map(t => t === oldT ? editingTag.name : t).join(",");
        const updated = await writeThrough({ table: "cost_management_expenses", op: "update", row: { tags: newTags }, match: { id: exp.id } });
        if (!updated.ok) { showToast("error", "Tag saved, but not all expenses were updated: " + updated.error); fetchData(); return; }
      }
    }
    if (!res.ok) showToast("error", res.error); else { showToast("success", res.queued ? "Updated · will sync" : "Updated"); setEditingTag(null); fetchData(); }
  };
  const handleDeleteTag = async (id) => {
    const res = await writeThrough({ table: "cost_management_tags", op: "delete", match: { id } });
    if (!res.ok) showToast("error", res.error); else { showToast("success", res.queued ? "Deleted · will sync" : "Deleted"); fetchData(); }
  };

  // Shop handlers
  const handleAddShop = async () => {
    if (!newShop.name.trim() || !newShop.category) { showToast("error","Enter name and category"); return; }
    const { error } = await supabase.from("cost_management_shops").insert({ 
      region: CUR.code, name: newShop.name.trim(), 
      category: newShop.category, 
      is_favorite: newShop.is_favorite 
    });
    if (error) showToast("error", error.message.includes("duplicate") ? "Shop exists" : error.message);
    else { showToast("success","Added"); setNewShop({ name: "", category: selectedShopCategory || "", is_favorite: false }); setShowAddShop(false); fetchData(); }
  };
  const handleUpdateShop = async () => {
    if (!editingShop?.name.trim()) return;
    const res = await writeThrough({ table: "cost_management_shops", op: "update", row: { name: editingShop.name, category: editingShop.category, is_favorite: editingShop.is_favorite }, match: { id: editingShop.id } });
    // Update expenses if shop name changed
    if (res.ok && editingShop.originalName !== editingShop.name) {
      const updated = await writeThrough({ table: "cost_management_expenses", op: "update", row: { shop: editingShop.name }, match: { shop: editingShop.originalName } });
      if (!updated.ok) { showToast("error", "Shop saved, but expenses weren't all updated: " + updated.error); fetchData(); return; }
    }
    if (!res.ok) showToast("error", res.error); else { showToast("success", res.queued ? "Updated · will sync" : "Updated"); setEditingShop(null); fetchData(); }
  };
  const handleDeleteShop = async (id) => {
    const res = await writeThrough({ table: "cost_management_shops", op: "delete", match: { id } });
    if (!res.ok) showToast("error", res.error); else { showToast("success", res.queued ? "Deleted · will sync" : "Deleted"); fetchData(); }
  };
  const handleToggleFavorite = async (shop) => {
    await writeThrough({ table: "cost_management_shops", op: "update", row: { is_favorite: !shop.is_favorite }, match: { id: shop.id } });
    fetchData();
  };

  const showToast = (type, msg) => { setToast({ type, msg }); setTimeout(() => setToast(null), 3000); };

  const tabStyle = (active) => ({
    padding:"8px 14px",fontSize:11,fontWeight:active?600:400,cursor:"pointer",
    background:active?theme.inputBg:"transparent",color:active?theme.text:theme.textMuted,
    border:"none",borderBottom:active?`2px solid ${theme.primary}`:"2px solid transparent",
  });

  return (
    <div style={{maxWidth:680,margin:"0 auto"}}>
      {toast && (
        <div style={{position:"fixed",top:16,left:"50%",transform:"translateX(-50%)",zIndex:999,padding:"10px 20px",borderRadius:10,fontSize:12,fontWeight:500,background:toast.type==="success"?theme.success:theme.danger,color:"#fff"}}>
          {toast.type==="success"?"✅":"❌"} {toast.msg}
        </div>
      )}

      <div style={{display:"flex",alignItems:"center",gap:8,marginTop:10,flexWrap:"wrap"}}>
        <span style={{fontSize:11,fontWeight:600,color:theme.textMuted,textTransform:"uppercase",letterSpacing:0.5,marginRight:2}}>Theme</span>
        {THEME_KEYS.map(key => (
          <button key={key} onClick={() => changeTheme(key)} title={THEMES[key].name} style={{width:22,height:22,borderRadius:"50%",border:"none",cursor:"pointer",background:THEMES[key].primary,boxShadow:themeName===key?"0 0 0 2px #fff":`0 0 0 1px ${theme.cardBorder}`}}></button>
        ))}
      </div>
      <div style={{display:"flex",borderBottom:`1px solid ${theme.cardBorder}`,marginBottom:16,marginTop:8,overflowX:"auto",WebkitOverflowScrolling:"touch"}}>
        <button onClick={() => setActiveTab("categories")} style={tabStyle(activeTab==="categories")}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><Icon name="folder" size={14}/>Categories</span></button>
        <button onClick={() => setActiveTab("shops")} style={tabStyle(activeTab==="shops")}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><Icon name="store" size={14}/>Shops</span></button>
        <button onClick={() => setActiveTab("tags")} style={tabStyle(activeTab==="tags")}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><Icon name="tag" size={14}/>Tags</span></button>
        <button onClick={() => setActiveTab("rules")} style={tabStyle(activeTab==="rules")}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><Icon name="repeat" size={14}/>Rules</span></button>
        <button onClick={() => setActiveTab("farebook")} style={tabStyle(activeTab==="farebook")}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><Icon name="train" size={14}/>Fare book</span></button>
      </div>

      {activeTab === "rules" && <RecurringView />}

      {activeTab === "farebook" && <FareBookView />}

      {/* CATEGORIES TAB */}
      {activeTab === "categories" && (
        <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:14,padding:"16px"}}>
          {categories.map(cat => (
            <div key={cat.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 12px",background:theme.inputBg,borderRadius:8,marginBottom:8}}>
              <div style={{display:"flex",alignItems:"center",gap:10,minWidth:0,flex:1}}>
                <span style={{fontSize:20}}>{cat.icon}</span>
                <div style={{minWidth:0}}>
                  <div style={{color:theme.text,fontSize:13,fontWeight:500,display:"flex",alignItems:"center",gap:7}}>{cat.name}<span style={{width:9,height:9,borderRadius:3,background:cat.color,display:"inline-block",flexShrink:0}}/></div>
                  <div style={{color:theme.textDim,fontSize:10,whiteSpace:"nowrap"}}>{getCategoryUsage(cat.name)} expenses</div>
                </div>
                <div style={{width:0,height:0,display:"none"}}/>
              </div>
              <button onClick={() => setEditingCat({ ...cat, originalName: cat.name })} style={{background:"none",border:"none",cursor:"pointer",padding:"3px 5px",color:theme.textMuted,display:"inline-flex"}}><Icon name="pencil" size={15}/></button>
            </div>
          ))}
          {!showAddCat ? (
            <button onClick={() => setShowAddCat(true)} style={{width:"100%",padding:"10px",borderRadius:8,border:`2px dashed ${theme.success}50`,background:"transparent",color:theme.success,cursor:"pointer",fontSize:12}}>+ Add Category</button>
          ) : (
            <ItemForm item={newCat} setItem={setNewCat} onSave={handleAddCategory} onCancel={() => setShowAddCat(false)} emojis={EMOJI_OPTIONS} colors={COLOR_OPTIONS} saveLabel="Add" />
          )}
        </div>
      )}

      {/* SHOPS TAB */}
      {activeTab === "shops" && (
        <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:14,padding:"16px"}}>
          <p style={{fontSize:11,color:theme.textDim,marginTop:0,marginBottom:12}}>Manage shops for each category. Favorite shops appear first when adding expenses.</p>
          
          {/* Category Filter */}
          <div style={{marginBottom:12}}>
            <select value={selectedShopCategory} onChange={e => setSelectedShopCategory(e.target.value)}
              style={{...inputStyle,fontSize:12,cursor:"pointer"}}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
            </select>
          </div>

          {/* Shop List */}
          {filteredShops.length > 0 ? (
            <div style={{marginBottom:12}}>
              <div style={{fontSize:10.5,color:theme.textDim,marginBottom:8}}>{filteredShops.length} {filteredShops.length===1?"shop":"shops"}{selectedShopCategory?` in ${selectedShopCategory}`:""} · grouped by category, most-used first</div>
              {shopGroups.map(g => (<div key={g.cat}>
                <div style={{display:"flex",alignItems:"center",gap:7,margin:"14px 0 7px"}}>
                  <span style={{fontSize:10,letterSpacing:0.8,textTransform:"uppercase",color:theme.textMuted,fontWeight:700}}>{getCatIcon(g.cat)} {g.cat}</span>
                  <span style={{fontSize:10,color:theme.textDim}}>{g.list.length}</span>
                  <i style={{flex:1,height:1,background:theme.cardBorder}}></i>
                </div>
              {g.list.map(shop => (
                <div key={shop.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 12px",background:theme.inputBg,borderRadius:8,marginBottom:6}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <button onClick={() => handleToggleFavorite(shop)} style={{background:"none",border:"none",cursor:"pointer",fontSize:14}}>
                      {shop.is_favorite ? "⭐" : "☆"}
                    </button>
                    <div>
                      <div style={{color:theme.text,fontSize:13,fontWeight:500}}>{shop.name}</div>
                      <div style={{color:theme.textDim,fontSize:10,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{getCatIcon(shop.category)} {shop.category} • {getShopUsage(shop.name)} expenses</div>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:6}}>
                    <button onClick={() => setEditingShop({ ...shop, originalName: shop.name })} style={{background:"none",border:"none",cursor:"pointer",padding:"3px 5px",color:theme.textMuted,display:"inline-flex"}}><Icon name="pencil" size={15}/></button>
                    <button onClick={() => handleDeleteShop(shop.id)} style={{background:"none",border:"none",cursor:"pointer",padding:"3px 5px",color:theme.danger,display:"inline-flex"}}><Icon name="trash" size={15}/></button>
                  </div>
                </div>
              ))}</div>))}
            </div>
          ) : (
            <div style={{color:theme.textDim,textAlign:"center",padding:20,fontSize:12}}>
              {selectedShopCategory ? `No shops in ${selectedShopCategory}` : "No shops yet"}
            </div>
          )}

          {/* Add Shop */}
          {!showAddShop ? (
            <button onClick={() => { setShowAddShop(true); setNewShop({ name: "", category: selectedShopCategory || "", is_favorite: false }); }} 
              style={{width:"100%",padding:"10px",borderRadius:8,border:`2px dashed ${theme.primary}50`,background:"transparent",color:theme.primary,cursor:"pointer",fontSize:12}}>
              + Add Shop
            </button>
          ) : (
            <div style={{background:theme.inputBg,borderRadius:10,padding:12}}>
              <input type="text" value={newShop.name} onChange={e => setNewShop({...newShop, name: e.target.value})} 
                placeholder="Shop name" style={{...inputStyle,marginBottom:8,fontSize:12}}/>
              <select value={newShop.category} onChange={e => setNewShop({...newShop, category: e.target.value})}
                style={{...inputStyle,marginBottom:8,fontSize:12,cursor:"pointer"}}>
                <option value="">Select category...</option>
                {categories.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
              </select>
              <label style={{display:"flex",alignItems:"center",gap:8,marginBottom:10,fontSize:12,color:theme.textMuted,cursor:"pointer"}}>
                <input type="checkbox" checked={newShop.is_favorite} onChange={e => setNewShop({...newShop, is_favorite: e.target.checked})} />
                ⭐ Mark as favorite
              </label>
              <div style={{display:"flex",gap:6}}>
                <button onClick={() => setShowAddShop(false)} style={{flex:1,padding:"8px",borderRadius:6,border:`1px solid ${theme.cardBorder}`,background:"transparent",color:theme.textMuted,cursor:"pointer",fontSize:11}}>Cancel</button>
                <button onClick={handleAddShop} style={{flex:1,padding:"8px",borderRadius:6,border:"none",background:theme.primary,color:"#fff",cursor:"pointer",fontWeight:600,fontSize:11}}>Add</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAGS TAB */}
      {activeTab === "tags" && (
        <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:14,padding:"16px"}}>
          <p style={{fontSize:11,color:theme.textDim,marginTop:0,marginBottom:12}}>Tags help categorize what expenses are for (Food, Transport, Travel, etc.)</p>
          {tags.map(tag => (
            <div key={tag.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 12px",background:theme.inputBg,borderRadius:8,marginBottom:8}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <span style={{fontSize:18}}>{tag.icon}</span>
                <div>
                  <div style={{color:theme.text,fontSize:13,fontWeight:500,display:"flex",alignItems:"center",gap:7}}>{tag.name}<span style={{width:9,height:9,borderRadius:3,background:tag.color,display:"inline-block",flexShrink:0}}/></div>
                  <div style={{color:theme.textDim,fontSize:10,whiteSpace:"nowrap"}}>{getTagUsage(tag.name)} expenses</div>
                </div>
                <div style={{width:0,height:0,display:"none"}}/>
              </div>
              <div style={{display:"flex",gap:6}}>
                <button onClick={() => setEditingTag({ ...tag, originalName: tag.name })} style={{background:"none",border:"none",cursor:"pointer",padding:"3px 5px",color:theme.textMuted,display:"inline-flex"}}><Icon name="pencil" size={15}/></button>
                <button onClick={() => handleDeleteTag(tag.id)} style={{background:"none",border:"none",cursor:"pointer",padding:"3px 5px",color:theme.danger,display:"inline-flex"}}><Icon name="trash" size={15}/></button>
              </div>
            </div>
          ))}
          {!showAddTag ? (
            <button onClick={() => setShowAddTag(true)} style={{width:"100%",padding:"10px",borderRadius:8,border:`2px dashed ${theme.warning}50`,background:"transparent",color:theme.warning,cursor:"pointer",fontSize:12}}>+ Add Tag</button>
          ) : (
            <ItemForm item={newTag} setItem={setNewTag} onSave={handleAddTag} onCancel={() => setShowAddTag(false)} emojis={EMOJI_OPTIONS} colors={COLOR_OPTIONS} saveLabel="Add" />
          )}
        </div>
      )}

      {/* Edit Category Modal */}
      {editingCat && (
        <Modal onClose={() => setEditingCat(null)}>
          <h5 style={{color:"#fff",margin:"0 0 12px 0",fontSize:14}}>Edit Category</h5>
          <ItemForm item={editingCat} setItem={setEditingCat} onSave={handleUpdateCategory} onCancel={() => setEditingCat(null)} emojis={EMOJI_OPTIONS} colors={COLOR_OPTIONS} saveLabel="Save" />
        </Modal>
      )}

      {/* Edit Tag Modal */}
      {editingTag && (
        <Modal onClose={() => setEditingTag(null)}>
          <h5 style={{color:"#fff",margin:"0 0 12px 0",fontSize:14}}>Edit Tag</h5>
          <ItemForm item={editingTag} setItem={setEditingTag} onSave={handleUpdateTag} onCancel={() => setEditingTag(null)} emojis={EMOJI_OPTIONS} colors={COLOR_OPTIONS} saveLabel="Save" />
        </Modal>
      )}

      {/* Edit Shop Modal */}
      {editingShop && (
        <Modal onClose={() => setEditingShop(null)}>
          <h5 style={{color:"#fff",margin:"0 0 12px 0",fontSize:14}}>Edit Shop</h5>
          <div style={{background:theme.inputBg,borderRadius:10,padding:12}}>
            <input type="text" value={editingShop.name} onChange={e => setEditingShop({...editingShop, name: e.target.value})} 
              placeholder="Shop name" style={{...inputStyle,marginBottom:8,fontSize:12}}/>
            <select value={editingShop.category} onChange={e => setEditingShop({...editingShop, category: e.target.value})}
              style={{...inputStyle,marginBottom:8,fontSize:12,cursor:"pointer"}}>
              {categories.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
            </select>
            <label style={{display:"flex",alignItems:"center",gap:8,marginBottom:10,fontSize:12,color:theme.textMuted,cursor:"pointer"}}>
              <input type="checkbox" checked={editingShop.is_favorite} onChange={e => setEditingShop({...editingShop, is_favorite: e.target.checked})} />
              ⭐ Favorite
            </label>
            <div style={{display:"flex",gap:6}}>
              <button onClick={() => setEditingShop(null)} style={{flex:1,padding:"8px",borderRadius:6,border:`1px solid ${theme.cardBorder}`,background:"transparent",color:theme.textMuted,cursor:"pointer",fontSize:11}}>Cancel</button>
              <button onClick={handleUpdateShop} style={{flex:1,padding:"8px",borderRadius:6,border:"none",background:theme.primary,color:"#fff",cursor:"pointer",fontWeight:600,fontSize:11}}>Save</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Every overlay sits above the fixed bottom bar (z 200) and each one opened
// later stacks above the ones already up, so a dialog raised from a sheet, or a
// sheet that opens on a timer while another is showing, is never hidden
// behind — and never silently takes the focus — of what the user is looking at.
let MODAL_DEPTH = 0;
function Modal({ children, onClose, sheet }) {
  const { theme } = useTheme();
  const [z] = useState(() => 300 + MODAL_DEPTH * 2);
  useEffect(() => { MODAL_DEPTH += 1; return () => { MODAL_DEPTH = Math.max(0, MODAL_DEPTH - 1); }; }, []);
  // v59 · the overlay covers only the visible part of the screen, so a sheet
  // sits on top of the keyboard instead of under it; the field being typed in
  // is scrolled into the sheet's view once the keyboard has settled.
  const vv = useVisualViewport();
  const kbUp = useKeyboardUp();
  const boxRef = useRef(null);
  const reveal = () => {
    const box = boxRef.current, el = document.activeElement;
    if (!box || !isTextEntry(el) || !box.contains(el)) return;
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
    const below = r.bottom - (b.bottom - 16), above = (b.top + 16) - r.top;
    if (below > 0) box.scrollTop += below; else if (above > 0) box.scrollTop -= above;
  };
  useEffect(() => { const t1 = setTimeout(reveal, 250), t2 = setTimeout(reveal, 600); return () => { clearTimeout(t1); clearTimeout(t2); }; }, [kbUp, vv.height, vv.top]);
  // Sheets hug the bottom edge on phones; on a wide screen they sit centred like a dialog.
  // The bottom padding keeps the last button above the phone's own navigation buttons or gesture bar.
  const bottom = sheet && vv.width < 640;
  const maxH = bottom ? (kbUp ? vv.height : Math.round(vv.height * 0.8)) : Math.max(0, vv.height - 40);
  return (
    <div onClick={sheet ? onClose : undefined} style={{position:"fixed",top:vv.top,left:0,right:0,height:vv.height,background:"rgba(0,0,0,0.8)",display:"flex",alignItems:bottom?"flex-end":"center",justifyContent:"center",zIndex:z,padding:bottom?0:20}}>
      <div ref={boxRef} className={sheet ? "cm-sheet-in" : undefined} onClick={sheet ? (e) => e.stopPropagation() : undefined} onFocus={() => setTimeout(reveal, 250)} style={{background:"#1a1a2e",borderRadius:bottom?"18px 18px 0 0":16,padding:bottom?"16px 16px calc(16px + env(safe-area-inset-bottom))":16,width:"100%",maxWidth:sheet?460:360,maxHeight:maxH,overflowY:"auto"}}>
        {children}
      </div>
    </div>
  );
}

function ItemForm({ item, setItem, onSave, onCancel, emojis, colors, saveLabel }) {
  const { theme, inputStyle } = useTheme();
  return (
    <div style={{background:theme.inputBg,borderRadius:10,padding:12}}>
      <input type="text" value={item.name} onChange={e => setItem({...item, name: e.target.value})} placeholder="Name" style={{...inputStyle,marginBottom:8,fontSize:12}}/>
      <div style={{display:"flex",flexWrap:"wrap",gap:3,marginBottom:8}}>
        {emojis.map(emoji => (
          <button key={emoji} onClick={() => setItem({...item, icon: emoji})} style={{width:28,height:28,borderRadius:6,border:item.icon===emoji?`2px solid ${theme.primary}`:`1px solid ${theme.cardBorder}`,background:item.icon===emoji?theme.primaryGlow:"transparent",cursor:"pointer",fontSize:14}}>{emoji}</button>
        ))}
      </div>
      <div style={{display:"flex",flexWrap:"wrap",gap:3,marginBottom:10}}>
        {colors.map(color => (
          <button key={color} onClick={() => setItem({...item, color})} style={{width:24,height:24,borderRadius:6,border:item.color===color?`2px solid #fff`:"none",background:color,cursor:"pointer"}}/>
        ))}
      </div>
      <div style={{display:"flex",gap:6}}>
        <button onClick={onCancel} style={{flex:1,padding:"8px",borderRadius:6,border:`1px solid ${theme.cardBorder}`,background:"transparent",color:theme.textMuted,cursor:"pointer",fontSize:11}}>Cancel</button>
        <button onClick={onSave} style={{flex:1,padding:"8px",borderRadius:6,border:"none",background:theme.success,color:"#fff",cursor:"pointer",fontWeight:600,fontSize:11}}>{saveLabel}</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
//  SHARED EXPENSE MUTATIONS HOOK (edit + delete)
//  Single source of truth for editing/deleting an expense. Owns its own
//  edit/delete modals + toast and pulls everything it needs from context,
//  so any view (History, Calendar day panel) can reuse it by dropping
//  {modals} into its render. onChange() fires after a successful write.
// ═══════════════════════════════════════════
function useExpenseMutations({ onChange }) {
  const { theme, inputStyle, supabase, categories, tags, getCatIcon } = useTheme();
  const [editingTx, setEditingTx] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deletingTx, setDeletingTx] = useState(null);
  const [toast, setToast] = useState(null);

  const [editingBusy, setEditingBusy] = useState(false);
  const editingBusyRef = useRef(false);
  const openEdit = (tx, addReturn = false) => {
    const record = expenseRecord(tx), has = hasReturnJourney(record);
    const outward = Number(record.amount) - (has ? Number(record.return_amount) : 0);
    setEditForm({ ...record, amount: outward, has_return: has || addReturn,
      return_date: record.return_date || (record.date > ymdToday() ? record.date : ymdToday()),
      return_amount: has ? record.return_amount : outward,
      tagsArray: (record.tags || "").split(",").filter(Boolean) });
    setEditingTx(record);
  };
  const addReturnJourney = (tx) => { if (canAddReturnJourney(tx)) openEdit(tx, true); };
  const requestDelete = (tx) => setDeletingTx(expenseRecord(tx));

  // Canonical INSERT path for one-off entries (Fare Calc, Shop Capture) —
  // funnels every new-feature insert through this hook so there is exactly
  // one write path outside the recurring engine's dueAdd.
  const insertExpense = async (record, opts = {}) => {
    const res = await writeThrough({ table: "cost_management_expenses", op: "insert", row: record });
    if (!res.ok) { if (!opts.quiet) { setToast({ type: "error", msg: res.error }); setTimeout(() => setToast(null), 3000); } return { ok: false, error: res.error }; }
    if (!opts.quiet) { setToast({ type: "success", msg: res.queued ? "Saved · will sync" : "Added" }); setTimeout(() => setToast(null), 3000); onChange(); }
    return { ok: true, queued: !!res.queued };
  };
  const notify = (type, msg) => { setToast({ type, msg }); setTimeout(() => setToast(null), 3000); };

  const editError = editForm.has_return || hasReturnJourney(editingTx || {}) ? journeyFormError(editForm) : "";
  const handleUpdate = async () => {
    if (editingBusyRef.current) return;
    const validation = editError;
    if (validation) { notify("error", validation); return; }
    editingBusyRef.current = true; setEditingBusy(true);
    try {
    const res = await writeThrough({ table: "cost_management_expenses", op: "update", match: { id: editForm.id },
      row: { ...journeyFields(editForm), date: editForm.date, category: editForm.category, shop: editForm.shop, place_name: (editForm.place_name || "").trim() || null, place_id: editForm.place_id || null, notes: editForm.notes, expense_type: editForm.expense_type, tags: (editForm.tagsArray||[]).join(",") } });
    if (!res.ok) { setToast({ type: "error", msg: res.error }); }
    else { setToast({ type: "success", msg: res.queued ? "Updated · will sync" : "Updated" }); setEditingTx(null); onChange(); }
    setTimeout(() => setToast(null), 3000);
    } finally { editingBusyRef.current = false; setEditingBusy(false); }
  };

  const handleDelete = async () => {
    const res = await writeThrough({ table: "cost_management_expenses", op: "delete", match: { id: deletingTx.id } });
    if (!res.ok) { setToast({ type: "error", msg: res.error }); }
    else { setToast({ type: "success", msg: res.queued ? "Deleted · will sync" : "Deleted" }); setDeletingTx(null); onChange(); }
    setTimeout(() => setToast(null), 3000);
  };

  const modals = (
    <>
      {toast && (
        <div style={{position:"fixed",top:16,left:"50%",transform:"translateX(-50%)",zIndex:999,padding:"10px 20px",borderRadius:10,fontSize:12,fontWeight:500,background:toast.type==="success"?theme.success:theme.danger,color:"#fff"}}>
          {toast.type==="success"?"✅":"❌"} {toast.msg}
        </div>
      )}

      {/* Edit Modal */}
      {editingTx && (
        <Modal onClose={() => { if (!editingBusy) setEditingTx(null); }}>
          <fieldset disabled={editingBusy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <h4 style={{color:"#fff",fontSize:14,margin:"0 0 12px 0"}}>{editForm.has_return ? "Edit round trip" : "Edit Entry"}</h4>
          <div style={{fontSize:11,color:theme.textMuted,marginBottom:6}}>{editForm.has_return ? "Outward date and fare" : "Date and amount"}</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
            <input aria-label="Outward date" type="date" value={editForm.date} onChange={e => setEditForm({...editForm, date: e.target.value})} style={{...inputStyle,fontSize:11,colorScheme:"dark"}}/>
            <input aria-label="Outward fare" type="number" value={editForm.amount} onChange={e => setEditForm({...editForm, amount: e.target.value})} style={{...inputStyle,fontSize:11}}/>
          </div>
          <select value={editForm.category} onChange={e => setEditForm({...editForm, category: e.target.value})} style={{...inputStyle,marginBottom:8,fontSize:11,cursor:"pointer"}}>
            {categories.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
          </select>
          <input type="text" value={editForm.shop} onChange={e => setEditForm({...editForm, shop: e.target.value, place_name: null, place_id: null})} style={{...inputStyle,marginBottom:8,fontSize:11}}/>
          {(canAddReturnJourney({ ...editForm, return_date: null, return_amount: null }) || editForm.has_return) && (
            <div style={{background:theme.inputBg,border:`1px solid ${theme.cardBorder}`,borderRadius:10,padding:12,marginBottom:10}}>
              <label style={{display:"flex",gap:8,alignItems:"center",color:theme.text,fontSize:13,fontWeight:600}}>
                <input type="checkbox" checked={!!editForm.has_return} onChange={e => setEditForm({...editForm,has_return:e.target.checked})}/> Include return journey
              </label>
              {editForm.has_return && <>
                <div style={{fontSize:12,color:theme.textMuted,margin:"8px 0"}}>{reverseJourney(editForm.shop)}</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  <label style={{fontSize:11,color:theme.textMuted}}>Return date<input aria-label="Return date" type="date" min={editForm.date} value={editForm.return_date} onChange={e => setEditForm({...editForm,return_date:e.target.value})} style={{...inputStyle,colorScheme:"dark"}}/></label>
                  <label style={{fontSize:11,color:theme.textMuted}}>Return fare<input aria-label="Return fare" type="number" min="1" step="1" value={editForm.return_amount} onChange={e => setEditForm({...editForm,return_amount:e.target.value})} style={inputStyle}/></label>
                </div>
                <div style={{fontSize:12,color:theme.text,marginTop:8}}>Trip total · {fmt(Number(editForm.amount) + Number(editForm.return_amount))}</div>
                <div style={{fontSize:11,color:theme.textMuted,marginTop:4}}>One saved entry. Each fare counts on its own travel date.</div>
              </>}
              {!editForm.has_return && hasReturnJourney(editingTx) && <div style={{color:theme.warning,fontSize:11,marginTop:8}}>Saving removes the return fare and keeps the outward journey.</div>}
            </div>
          )}
          <label style={{fontSize:11,color:theme.textMuted}}>Place / branch (optional)</label>
          <input aria-label="Place / branch" value={editForm.place_name || ""} onChange={e => setEditForm({...editForm, place_name: e.target.value, place_id: null})} placeholder="e.g. Ageo Station East Exit" style={{...inputStyle,marginBottom:8,fontSize:11}}/>
          <select value={editForm.expense_type||"normal"} onChange={e => setEditForm({...editForm, expense_type: e.target.value})} style={{...inputStyle,marginBottom:8,fontSize:11,cursor:"pointer"}}>
            <option value="normal">Normal</option>
            <option value="fixed">📌 Fixed</option>
            <option value="outlier">⚡ Outlier</option>
          </select>
          <div style={{marginBottom:8}}>
            <label style={{fontSize:10,color:theme.textMuted,marginBottom:4,display:"block"}}>TAGS</label>
            <TagSelector selectedTags={editForm.tagsArray||[]} onChange={t => setEditForm({...editForm, tagsArray: t})} />
          </div>
          <input type="text" value={editForm.notes||""} onChange={e => setEditForm({...editForm, notes: e.target.value})} placeholder="Notes" style={{...inputStyle,marginBottom:10,fontSize:11}}/>
          <div style={{display:"flex",gap:6}}>
            <button onClick={() => setEditingTx(null)} style={{flex:1,padding:"8px",borderRadius:6,border:`1px solid ${theme.cardBorder}`,background:"transparent",color:theme.textMuted,cursor:"pointer",fontSize:11}}>Cancel</button>
            <button onClick={handleUpdate} disabled={editingBusy || !!editError} style={{flex:1,padding:"8px",borderRadius:6,border:"none",background:theme.primary,color:"#fff",cursor:"pointer",fontWeight:600,fontSize:11}}>{editingBusy ? "Saving…" : "Save"}</button>
          </div>
          {editError && <div role="alert" style={{fontSize:11,color:theme.warning,marginTop:8}}>{editError}</div>}
          </fieldset>
        </Modal>
      )}

      {/* Delete Modal */}
      {deletingTx && (
        <Modal onClose={() => setDeletingTx(null)}>
          <h4 style={{color:theme.danger,fontSize:14,margin:"0 0 8px 0"}}>{hasReturnJourney(deletingTx) ? "Delete the entire round trip?" : "Delete?"}</h4>
          {hasReturnJourney(deletingTx) && <p style={{fontSize:12,color:theme.textMuted}}>Both the outward fare on {deletingTx.date} and return fare on {deletingTx.return_date} will be removed. To remove only the return, edit the journey and uncheck Include return journey.</p>}
          <div style={{background:theme.inputBg,borderRadius:6,padding:10,marginBottom:10}}>
            <div style={{display:"flex",justifyContent:"space-between"}}>
              <span style={{color:theme.text,fontSize:12}}>{getCatIcon(deletingTx.category)} {deletingTx.shop}</span>
              <span style={{color:"#fff",fontWeight:600,fontSize:12}}>{fmt(deletingTx.amount)}</span>
            </div>
          </div>
          <div style={{display:"flex",gap:6}}>
            <button onClick={() => setDeletingTx(null)} style={{flex:1,padding:"8px",borderRadius:6,border:`1px solid ${theme.cardBorder}`,background:"transparent",color:theme.textMuted,cursor:"pointer",fontSize:11}}>Cancel</button>
            <button onClick={handleDelete} style={{flex:1,padding:"8px",borderRadius:6,border:"none",background:theme.danger,color:"#fff",cursor:"pointer",fontWeight:600,fontSize:11}}>Delete</button>
          </div>
        </Modal>
      )}
    </>
  );

  return { openEdit, addReturnJourney, requestDelete, insertExpense, notify, modals };
}

// ═══════════════════════════════════════════
//  SMART ENTRY — Phase A: Fare Calc · Phase B: Quick Recurring · Phase C: Shop Capture
// ═══════════════════════════════════════════
// JR East revised fares systemwide on 2026-03-14: any cache row looked up
// before this epoch is stale regardless of the 90-day freshness rule.
const FARE_REVISION_EPOCH = "2026-03-14";
const FARE_CACHE_DAYS = 90;

// ═══ JR EAST FARE ENGINE ═══════════════════════════════════════════
// A fare is DERIVED here, never guessed: published band table + published
// station kilometrage. Two inputs, one arithmetic step, both citable.
//
// A表 · ordinary fares, 幹線, effective 2026-03-14 (JR East fare-revision
// pamphlet p.17). The 2026 revision ABOLISHED the cheaper 電車特定区間 and
// 山手線内 bands and merged them into 幹線 — which is precisely why one
// table can now price every JR East line around Tokyo. [upTo_km, IC, ticket]
const JR_BANDS = [
  [3,155,160],[6,199,200],[10,209,210],[15,253,260],[20,341,350],[25,440,440],
  [30,528,530],[35,616,620],[40,715,720],[45,803,810],[50,902,910],[60,1034,1040],
  [70,1221,1230],[80,1408,1410],[90,1595,1600],[100,1782,1790],[120,2090,2090],
  [140,2420,2420],[160,2750,2750],[180,3190,3190],[200,3520,3520],
];
// JR rounds fare kilometres UP to the whole kilometre before reading the
// table (1キロ未満は切り上げ). 44.0 km stays 44 and prices at ¥803; 45.1 km
// becomes 46 and jumps a band — so the rounding is not cosmetic.
function jrBandFare(km) {
  const k = Math.ceil(Number((km).toFixed(2)));
  for (const [upTo, ic, tk] of JR_BANDS) if (k <= upTo) return { fare_ic: ic, fare_ticket: tk, km: k };
  return null; // past the seeded table — refuse rather than extrapolate
}

// 営業キロ from each line's origin. Add lines here as you verify them; an
// unseeded station simply falls through to "type it once".
const JR_LINES = [
  { id: "musashino", name: "Musashino Line", source: "JR timetable 営業キロ · Fuchuhommachi 0.0 – Nishi-Funabashi 71.8", stations: [
    ["Fuchuhommachi",0.0],["Kita-Fuchu",1.7],["Nishi-Kokubunji",3.9],["Shin-Kodaira",7.4],
    ["Shin-Akitsu",13.0],["Higashi-Tokorozawa",15.7],["Niiza",19.7],["Kita-Asaka",22.8],
    ["Nishi-Urawa",27.8],["Musashi-Urawa",29.8],["Minami-Urawa",31.7],["Higashi-Urawa",35.4],
    ["Higashi-Kawaguchi",39.2],["Minami-Koshigaya",43.5],["Koshigaya-Laketown",46.3],["Yoshikawa",48.2],
    ["Yoshikawaminami",49.8],["Shin-Misato",51.3],["Misato",53.4],["Minami-Nagareyama",55.4],
    ["Shin-Matsudo",57.5],["Shin-Yahashira",61.6],["Higashi-Matsudo",64.0],["Ichikawa-Ono",65.9],
    ["Funabashi-Hoten",68.9],["Nishi-Funabashi",71.8],
  ] },
  // Phase 15a — the lines that make a SECOND route possible. Each is a
  // service as you ride it, positioned by published 営業キロ, so a change of
  // line in the graph is a change of train on the platform.
  { id: "keihin_tohoku", name: "Keihin-Tohoku Line", source: "営業キロ 東京起点 (東北本線) · ja.wikipedia 京浜東北線 駅一覧", stations: [
    ["Tokyo",0.0],["Kanda",1.3],["Akihabara",2.0],["Okachimachi",3.0],["Ueno",3.6],["Uguisudani",4.7],
    ["Nippori",5.8],["Nishi-Nippori",6.3],["Tabata",7.1],["Kami-Nakazato",8.8],["Oji",9.9],["Higashi-Jujo",11.4],
    ["Akabane",13.2],["Kawaguchi",15.8],["Nishi-Kawaguchi",17.8],["Warabi",19.7],["Minami-Urawa",22.5],["Urawa",24.2],
    ["Kita-Urawa",26.0],["Yono",27.6],["Saitama-Shintoshin",28.7],["Omiya",30.3],
  ] },
  // JR Saikyo Line, Omiya → Osaki (through-running beyond Osaki onto Rinkai
  // is not included). Cumulative 営業キロ along the Saikyo service, including
  // the Akabane and Yamanote freight segments. Fares remain CALCULATED, not
  // officially verified; user-confirmed fare-book entries take precedence.
  { id: "saikyo", name: "Saikyo Line", source: "JR Saikyo Line · Omiya–Osaki (via Akabane) · cumulative 営業キロ", stations: [
    ["Omiya",0.0],["Kita-Yono",1.8],["Yono-Hommachi",2.9],["Minami-Yono",4.5],
    ["Naka-Urawa",6.2],["Musashi-Urawa",7.5],["Kita-Toda",9.9],["Toda",11.3],
    ["Toda-Koen",12.6],["Ukima-Funado",14.9],["Kita-Akabane",16.5],["Akabane",18.0],
    ["Jujo",20.0],["Itabashi",21.7],["Ikebukuro",23.5],["Shinjuku",28.3],
    ["Shibuya",31.7],["Ebisu",33.3],["Osaki",36.9],
  ] },
  { id: "sobu_local", name: "Chuo-Sobu Line (local)", source: "営業キロ 千葉起点 (総武本線 + 錦糸町–御茶ノ水 支線) · ja.wikipedia 中央・総武緩行線 駅一覧", stations: [
    ["Chiba",0.0],["Nishi-Chiba",1.4],["Inage",3.3],["Shin-Kemigawa",6.0],["Makuhari",7.6],["Makuhari-Hongo",9.6],
    ["Tsudanuma",12.5],["Higashi-Funabashi",14.2],["Funabashi",16.0],["Nishi-Funabashi",18.6],["Shimosanakayama",20.2],
    ["Motoyawata",21.8],["Ichikawa",23.8],["Koiwa",26.4],["Shin-Koiwa",29.2],["Hirai",31.0],["Kameido",32.9],
    ["Kinshicho",34.4],["Ryogoku",35.8],["Asakusabashi",36.7],["Akihabara",37.8],["Ochanomizu",38.7],
  ] },
  // Only the stretch the local does NOT run. East of Kinshicho the rapid
  // shares the local's kilometres; modelling it there too would flood the
  // candidate list with rapid/local permutations of one identical route.
  { id: "sobu_rapid", name: "Sobu Rapid Line", source: "営業キロ 東京起点 · ja.wikipedia 総武本線 (東京–錦糸町 4.8 km)", stations: [
    ["Tokyo",0.0],["Kinshicho",4.8],
  ] },
];

// Non-JR lines are deliberately excluded from JR_ADJ / jrCompute.
// Tobu fares have their own tariff: station suggestions are supported,
// but the JR distance-based engine must NEVER price a Tobu-only journey.
const TOBU_TOJO_STATIONS = [
  "Ikebukuro", "Kita-Ikebukuro", "Shimo-Itabashi", "Oyama", "Naka-Itabashi",
  "Tokiwadai", "Kami-Itabashi", "Tobu-Nerima", "Shimo-Akatsuka", "Narimasu",
  "Wakoshi", "Asaka", "Asakadai", "Shiki", "Yanasegawa",
  "Mizuhodai", "Tsuruse", "Fujimino", "Kami-Fukuoka", "Shingashi",
  "Kawagoe", "Kawagoe-shi", "Kasumigaseki", "Tsurugashima", "Wakaba",
  "Sakado", "Kita-Sakado", "Takasaka", "Higashi-Matsuyama", "Shinrin-koen",
  "Tsukinowa", "Musashi-Ranzan", "Ogawamachi", "Tobu-Takezawa", "Obusuma",
  "Hachigata", "Tamayodo", "Yorii",
];
// JR Kawagoe Line: Omiya – Kawagoe – Komagawa. This is deliberately a
// station catalogue until its complete official 営業キロ and tariff exceptions
// have been checked. Do NOT feed unknown kilometrage into the JR fare graph.
const KAWAGOE_LINE_STATIONS = [
  "Omiya", "Nisshin", "Nishi-Omiya", "Sashiogi", "Minami-Furuya",
  "Kawagoe", "Nishi-Kawagoe", "Matoba", "Kasahata", "Musashi-Takahagi",
  "Komagawa",
];
const UNPRICED_JR_LINES = [
  { id: "kawagoe", name: "JR Kawagoe Line", operator: "JR East", stations: KAWAGOE_LINE_STATIONS.map((name) => [name]) },
];
const OTHER_RAIL_LINES = [
  { id: "tobu_tojo", name: "Tobu Tojo Line", operator: "Tobu Railway", stations: TOBU_TOJO_STATIONS.map((name) => [name]) },
];
const STATION_LINES = [...JR_LINES, ...UNPRICED_JR_LINES, ...OTHER_RAIL_LINES];

// 特定区間 · the 12 corridors that SURVIVED the 2026 revision keep a fare
// below the band table, so they must be checked BEFORE the arithmetic or
// the engine would overcharge. Figures are the post-revision published ones
// (pamphlet pp.33-34). [IC, ticket]
const JR_SPECIAL = [
  ["Tokyo","Nishi-Funabashi",341,350],["Shin-Nihombashi","Nishi-Funabashi",341,350],
  ["Shimbashi","Zushi",902,910],["Hamamatsucho","Zushi",902,910],["Tamachi","Zushi",902,910],
  ["Shimbashi","Kamakura",902,910],["Shinagawa","Zushi",803,810],["Yokohama","Zushi",440,440],
  ["Shinagawa","Yokohama",341,350],["Shinagawa","Higashi-Kanagawa",341,350],
  ["Shibuya","Yokohama",440,440],["Shibuya","Kichijoji",281,290],
  ["Yokohama","Shibuya",440,440],["Yokohama","Ebisu",440,440],["Yokohama","Meguro",440,440],
  ["Yokohama","Nishi-Oi",341,350],["Higashi-Kanagawa","Shibuya",440,440],["Higashi-Kanagawa","Ebisu",440,440],
  ["Shinjuku","Hachioji",616,620],["Shinjuku","Takao",715,720],["Shinjuku","Haijima",528,530],
];

// Station identity is spelling-tolerant: "Musashi Urawa", "Musashi-Urawa"
// and "musashiurawa" are one station. Without this the engine would miss on
// a hyphen the user did not happen to type.
const stnKey = (s) => String(s || "").toLowerCase().replace(/[\s\-–—·'’.]/g, "");

const JR_INDEX = (() => { const m = new Map(); JR_LINES.forEach((L) => L.stations.forEach(([n]) => { const k = stnKey(n); if (!m.has(k)) m.set(k, n); })); return m; })();
// Distinguish Tobu-only stations from shared station names (e.g. Ikebukuro).
// Shared names must continue to receive normal JR estimates when a JR route exists.
const NON_JR_STATION_KEYS = new Set(
  OTHER_RAIL_LINES
    .flatMap((L) => L.stations.map(([name]) => stnKey(name)))
    .filter((key) => !JR_INDEX.has(key))
);
// JR Kawagoe stations without verified route edges must be entered manually.
// Shared Omiya can still use the existing JR calculator normally.
const UNPRICED_JR_STATION_KEYS = new Set(
  UNPRICED_JR_LINES
    .flatMap((L) => L.stations.map(([name]) => stnKey(name)))
    .filter((key) => !JR_INDEX.has(key))
);
// One edge per adjacent station pair, carrying every line that runs it.
const JR_ADJ = (() => {
  const adj = new Map();
  const link = (a, b, km, line) => { const l = adj.get(a) || []; let e = l.find((x) => x.to === b); if (!e) { e = { to: b, km, lines: [] }; l.push(e); } else e.km = Math.min(e.km, km); if (!e.lines.includes(line)) e.lines.push(line); adj.set(a, l); };
  JR_LINES.forEach((L) => { for (let i = 1; i < L.stations.length; i++) { const [a, ka] = L.stations[i - 1], [b, kb] = L.stations[i]; const w = Math.abs(kb - ka); link(stnKey(a), stnKey(b), w, L.id); link(stnKey(b), stnKey(a), w, L.id); } });
  return adj;
})();
const JR_SPECIAL_MAP = (() => { const m = new Map(); JR_SPECIAL.forEach(([a, b, ic, tk]) => { const k = [stnKey(a), stnKey(b)].sort().join("|"); m.set(k, { fare_ic: ic, fare_ticket: tk }); }); return m; })();
const jrLineName = (id) => (JR_LINES.find((L) => L.id === id) || {}).name || id;
const jrEdge = (a, b) => (JR_ADJ.get(a) || []).find((e) => e.to === b);
const jrKm = (nodes) => { let k = 0; for (let i = 1; i < nodes.length; i++) k += jrEdge(nodes[i - 1], nodes[i]).km; return Math.round(k * 10) / 10; };

// ── Phase 15a · route candidates (engine only) ──
const JR_ROUTE_K = 5;          // candidates returned
const JR_YEN_RAW = 12;         // raw paths explored before pruning
const JR_ROUTE_SLACK = 1.25;   // drop anything longer than 1.25 × shortest
const JR_MAX_TRANSFERS = 2;

// Dijkstra by fare kilometres, with Yen's node/edge bans. Returns station keys.
function jrShortest(s, t, banN, banE) {
  const dist = new Map([[s, 0]]), prev = new Map(), done = new Set();
  for (;;) {
    let cur = null, best = Infinity;
    dist.forEach((d, k) => { if (!done.has(k) && d < best) { best = d; cur = k; } });
    if (cur === null) return null;
    if (cur === t) break;
    done.add(cur);
    (JR_ADJ.get(cur) || []).forEach((e) => {
      if (banN.has(e.to) || banE.has(cur + ">" + e.to)) return;
      const nd = best + e.km;
      if (nd < (dist.has(e.to) ? dist.get(e.to) : Infinity)) { dist.set(e.to, nd); prev.set(e.to, cur); }
    });
  }
  const nodes = [t];
  while (nodes[0] !== s) nodes.unshift(prev.get(nodes[0]));
  return nodes;
}

// Fewest changes of train along a fixed station sequence: DP over the lines
// each edge carries. Ties stay on the line already being ridden.
function jrAssignLines(nodes) {
  const rows = [];
  for (let i = 1; i < nodes.length; i++) {
    const row = new Map(), back = rows[rows.length - 1];
    jrEdge(nodes[i - 1], nodes[i]).lines.forEach((l) => {
      if (!back) { row.set(l, { c: 0, p: null }); return; }
      let best = null;
      back.forEach((v, pl) => { const c = v.c + (pl === l ? 0 : 1); if (!best || c < best.c) best = { c, p: pl }; });
      row.set(l, best);
    });
    rows.push(row);
  }
  let line = null, min = Infinity;
  rows[rows.length - 1].forEach((v, l) => { if (v.c < min) { min = v.c; line = l; } });
  const per = [];
  for (let i = rows.length - 1; i >= 0; i--) { per.unshift(line); line = rows[i].get(line).p; }
  return { per, transfers: min };
}

// Yen's k-shortest loopless paths, pruned and ranked cheapest first.
// shortestKm is kept separately: inside the Tokyo suburban zone the gate
// charges the SHORTEST route whatever you rode, so the fare comes from it.
const JR_ROUTE_MEMO = new Map();
function jrRouteSet(from, to) {
  const s = stnKey(from), t = stnKey(to);
  if (!s || !t || s === t || !JR_ADJ.has(s) || !JR_ADJ.has(t)) return null;
  const memo = s + "|" + t;
  if (JR_ROUTE_MEMO.has(memo)) return JR_ROUTE_MEMO.get(memo);
  const first = jrShortest(s, t, new Set(), new Set());
  if (!first) { JR_ROUTE_MEMO.set(memo, null); return null; }
  const A = [first], B = [], seen = new Set([first.join(">")]);
  while (A.length < JR_YEN_RAW) {
    const last = A[A.length - 1];
    for (let i = 0; i < last.length - 1; i++) {
      const root = last.slice(0, i + 1), rk = root.join(">");
      const banE = new Set();
      A.forEach((p) => { if (p.length > i + 1 && p.slice(0, i + 1).join(">") === rk) banE.add(p[i] + ">" + p[i + 1]); });
      const spur = jrShortest(last[i], t, new Set(root.slice(0, -1)), banE);
      if (!spur) continue;
      const nodes = root.slice(0, -1).concat(spur), key = nodes.join(">");
      if (!seen.has(key)) { seen.add(key); B.push(nodes); }
    }
    if (!B.length) break;
    B.sort((x, y) => jrKm(x) - jrKm(y));
    A.push(B.shift());
  }
  const shortestKm = jrKm(A[0]);
  const sp = JR_SPECIAL_MAP.get([s, t].sort().join("|")); // 特定区間 fare is per pair, not per route
  const built = A.map((nodes) => {
    const km = jrKm(nodes), { per, transfers } = jrAssignLines(nodes);
    const lines = per.filter((l, i) => l !== per[i - 1]);
    const changes = [];
    for (let i = 1; i < per.length; i++) if (per[i] !== per[i - 1]) changes.push(JR_INDEX.get(nodes[i]));
    const f = sp || jrBandFare(km);
    return { path: nodes.map((k) => JR_INDEX.get(k)), key: nodes.join(">"), km, transfers, lines, changes, fare_ic: f ? f.fare_ic : null, fare_ticket: f ? f.fare_ticket : null, special: !!sp };
  });
  let kept = built.filter((c) => c.km <= shortestKm * JR_ROUTE_SLACK + 0.05 && c.transfers <= JR_MAX_TRANSFERS);
  if (!kept.length) kept = [built.slice().sort((x, y) => x.transfers - y.transfers || x.km - y.km)[0]];
  const dd = new Map(); // same distance + same lines + same changes count = the same journey
  kept.forEach((c) => { const k = c.km.toFixed(1) + "|" + c.transfers + "|" + [...c.lines].sort().join(","); if (!dd.has(k)) dd.set(k, c); });
  const candidates = [...dd.values()]
    .sort((x, y) => (x.fare_ic ?? 1e9) - (y.fare_ic ?? 1e9) || x.transfers - y.transfers || x.km - y.km)
    .slice(0, JR_ROUTE_K);
  const out = { shortestKm, candidates };
  JR_ROUTE_MEMO.set(memo, out);
  return out;
}
function jrRoutes(from, to) { const r = jrRouteSet(from, to); return r ? r.candidates : []; }

// The route you would actually ride (top-ranked candidate). Its changes are
// what "Suggest transfers" offers, and they are always priceable.
function jrRoute(from, to) {
  const c = jrRoutes(from, to)[0];
  return c ? { km: c.km, path: c.path, changes: c.changes, lines: c.lines } : null;
}

// The engine's answer for a pair, or null if it cannot honestly produce one.
function jrCompute(from, to) {
  const sp = JR_SPECIAL_MAP.get([stnKey(from), stnKey(to)].sort().join("|"));
  if (sp) return { ...sp, source: "special", note: "特定区間 · published special-section fare", routes: jrRoutes(from, to) };
  const set = jrRouteSet(from, to);
  if (!set || !set.candidates.length) return null;
  const f = jrBandFare(set.shortestKm);
  if (!f) return null;
  const top = set.candidates[0];
  return { ...f, distance_km: set.shortestKm, source: "calc", route_summary: top.lines.map(jrLineName).join(" · "), changes: top.changes, routes: set.candidates };
}

const SEED_STATIONS = [...new Set([
  "Shimosanakayama","Funabashi","Motoyawata","Gotanda","Okubo",
  ...STATION_LINES.flatMap((L) => L.stations.map(([n]) => n)),
  ...JR_SPECIAL.flatMap(([a, b]) => [a, b]),
])].sort();

const overridden = (v) => { const n = parseInt(v, 10); return Number.isInteger(n) && n > 0; };
const fareTone = (r, theme) => (r.source === "book" ? (r.verified ? theme.success : theme.warning) : r.source === "cache" ? theme.warning : r.source === "calc" || r.source === "special" ? theme.primary : theme.success);
const fareSourceLabel = (r) => (
  r.source === "book" ? (r.verified ? "BOOK · VERIFIED" : "BOOK · UNVERIFIED") + (r.hit_count ? ` · ${r.hit_count}×` : "")
  : r.source === "special" ? "JR · SPECIAL SECTION"
  : r.source === "calc" ? `CALC · ${r.distance_km} km · JR 幹線`
  : r.source === "cache" ? "CACHED"
  : "MANUAL");

// ══ FARE BOOK — self-owned fare table, the ground truth for fares ══
// Fares are symmetric, so both stations are sorted into one canonical row:
// enter A→B once and B→A is answered too.
// Station names are canonicalised before sorting so "shinjuku" and
// "Shinjuku" resolve to ONE row rather than two competing ones.
//
// Case is only touched when the whole entry is a single case. Mixed-case
// input is trusted verbatim, because in the Tokyo area it is almost always
// deliberate: macron romanisation is the official JR/Metro style
// ("Ōtemachi", "Jūjō", "Shin-Ōkubo") and operator prefixes are initialisms
// ("JR Funabashi"). Blanket Title-Casing mangles both — a macron ends an
// ASCII letter run, so the next run would get an intrusive capital.
// Capitalisation is also boundary-aware (start, space, hyphen, dash,
// apostrophe, bracket, slash, interpunct) rather than run-aware.
const canonStation = (s) => {
  const t = String(s || "").trim().replace(/\s+/g, " ");
  if (!t) return "";
  const allLower = t === t.toLowerCase(), allUpper = t === t.toUpperCase();
  if (!allLower && !allUpper) return t; // mixed case → the user meant it
  return t.toLowerCase().replace(/(^|[\s\-–—'()\/·])(\S)/g, (m, sep, c) => sep + c.toUpperCase());
};
// Sorting uses UTF-16 code-unit order, which is what the DB check enforces
// (that constraint is declared `collate "C"` to match — the database's own
// en_US.UTF-8 collation disagrees on case and on '-', and would reject rows
// this function considers correctly sorted).
const farePair = (a, b) => { const x = canonStation(a), y = canonStation(b); return x <= y ? [x, y] : [y, x]; };

async function fareBookGet(supabase, from, to) {
  const [a, b] = farePair(from, to);
  if (!a || !b || a === b) return null;
  try {
    const { data, error } = await supabase.from("cost_management_fare_book").select("*").eq("pair_a", a).eq("pair_b", b).limit(1);
    if (!error && data && data.length) return data[0];
  } catch (e) {} // table missing / offline → treat as miss
  return null;
}

// Write-through. Three outcomes, and the rules matter for trust:
//  · same amount as the stored row → bump hit_count (you have now been
//    charged this twice, so it is very likely correct)
//  · different amount, row unverified → correct it silently
//  · different amount, row VERIFIED → leave it alone and report the clash,
//    so a typo can never quietly overwrite a fare you personally checked
async function fareBookSave(supabase, from, to, fare, opts = {}) {
  const [a, b] = farePair(from, to);
  const amount = parseInt(fare, 10);
  if (!a || !b) return { status: "error", reason: "Both stations are required" };
  if (a === b) return { status: "error", reason: "Stations are the same" };
  if (!Number.isInteger(amount) || amount <= 0) return { status: "error", reason: "Enter a fare above 0" };
  const { origin = "manual", ticket = null, operator = "", notes = "", verified = false } = opts;
  try {
    const row = await fareBookGet(supabase, from, to);
    if (row) {
      if (row.fare_ic === amount) {
        const { error } = await supabase.from("cost_management_fare_book").update({ hit_count: (row.hit_count || 0) + 1, verified: row.verified || verified }).eq("id", row.id);
        if (error) return { status: "error", reason: error.message };
        return { ...row, status: "confirmed" };
      }
      if (row.verified) return { ...row, status: "clash", attempted: amount };
      const { error } = await supabase.from("cost_management_fare_book").update({ fare_ic: amount, origin, hit_count: 0, verified }).eq("id", row.id);
      if (error) return { status: "error", reason: error.message };
      return { ...row, fare_ic: amount, status: "corrected" };
    }
    // supabase-js returns constraint violations in `error` rather than
    // throwing, so it must be read explicitly — swallowing it here is how a
    // rejected write becomes an undiagnosable silent no-op.
    const { data, error } = await supabase.from("cost_management_fare_book")
      .insert({ pair_a: a, pair_b: b, fare_ic: amount, fare_ticket: ticket, operator, origin, notes, verified, hit_count: 0 }).select();
    if (error) return { status: "error", reason: error.message };
    return data && data[0] ? { ...data[0], status: "created" } : { status: "error", reason: "Insert returned no row" };
  } catch (e) { return { status: "error", reason: e.message || "Fare book write failed" }; }
}

// Lookup order: fare book → 90-day cache → miss. No API, no network.
// The book comes first deliberately: it is free, offline, instant, and the
// one source you have verified yourself.
async function fareLookup(supabase, from, to) {
  const book = await fareBookGet(supabase, from, to);
  // An unverified book row is cross-checked against the engine rather than
  // trusted blindly — a stale import or an old typo should not sit in front
  // of a figure derived from published tables without saying so.
  if (book) { const chk = !book.verified ? jrCompute(from, to) : null;
  return { from_station: from, to_station: to, fare_ic: book.fare_ic, fare_ticket: book.fare_ticket, distance_km: null, route_summary: book.operator || "", looked_up_at: book.updated_at, source: "book", verified: book.verified, hit_count: book.hit_count || 0, book_id: book.id , calcHint: chk && chk.fare_ic !== book.fare_ic ? chk.fare_ic : null }; }
  const ageFloor = new Date(Date.now() - FARE_CACHE_DAYS * 86400000).toISOString();
  const revFloor = FARE_REVISION_EPOCH + "T00:00:00+09:00";
  const floor = ageFloor > revFloor ? ageFloor : revFloor; // ISO strings compare chronologically
  try {
    const { data: rows, error } = await supabase.from("cost_management_fare_lookup_cache").select("*")
      .eq("from_station", from).eq("to_station", to).gte("looked_up_at", floor)
      .order("looked_up_at", { ascending: false }).limit(1);
    if (!error && rows && rows.length) return { ...rows[0], source: "cache" };
  } catch (e) {} // table missing / offline → treat as cache miss
  // Then the engine: published band table × published kilometrage. This is
  // the step that removed "type every fare by hand" — it answers any pair
  // on a seeded line, including pairs you have never travelled.
  const calc = jrCompute(from, to);
  if (calc) return { from_station: from, to_station: to, distance_km: calc.distance_km ?? null, route_summary: calc.route_summary || calc.note || "", looked_up_at: new Date().toISOString(), fare_ic: calc.fare_ic, fare_ticket: calc.fare_ticket, source: calc.source, changes: calc.changes };
  // A miss is a NORMAL state, not a failure: the pair is on a line the
  // engine has no kilometrage for yet. `miss` distinguishes it from a real
  // fault so the UI can render it as an invitation to type, not an alarm.
  if (UNPRICED_JR_STATION_KEYS.has(stnKey(from)) || UNPRICED_JR_STATION_KEYS.has(stnKey(to))) {
    return { error: true, miss: true, reason: "JR Kawagoe Line fare requires confirmation; kilometrage not yet loaded" };
  }
  if (NON_JR_STATION_KEYS.has(stnKey(from)) || NON_JR_STATION_KEYS.has(stnKey(to))) {
    return { error: true, miss: true, reason: "Tobu Railway fare is not supported by the JR fare calculator" };
  }
  return { error: true, miss: true, reason: "Not on a seeded line yet" };
}

// Period due date for the QUICK path: unlike computeDueDate this never
// returns null for an active rule — before a monthly/weekly rule's day it
// returns the UPCOMING occurrence, so "Add now" stamps last_added_date with
// the same date the launch modal would use and bookkeeping cannot drift.
function computePeriodDue(rec, today) {
  const d = computeDueDate(rec, today);
  if (d) return d;
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (x) => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
  const y = today.getFullYear(), m = today.getMonth(), dom = today.getDate(), dow = today.getDay();
  if (rec.frequency === "monthly") { const dim = new Date(y, m + 1, 0).getDate(); return ymd(new Date(y, m, Math.min(rec.day_value, dim))); }
  if (rec.frequency === "weekly") return ymd(new Date(y, m, dom + ((rec.day_value - dow + 7) % 7)));
  return ymd(today); // daily · weekdays-on-weekend
}

// ── Category inference cascade (Phase C) — stop at first hit ──
// Places type → my category names. Explicit hand-written table; a mapped
// name that doesn't exist in MY categories falls through to the next step.
const PLACE_TYPE_CATEGORY_MAP = {
  restaurant: "Food", cafe: "Food", coffee_shop: "Food", bakery: "Food", meal_takeaway: "Food", meal_delivery: "Food", bar: "Food", food: "Food",
  convenience_store: "Groceries", supermarket: "Groceries", grocery_store: "Groceries", grocery_or_supermarket: "Groceries", liquor_store: "Groceries",
  pharmacy: "Health", drugstore: "Health", hospital: "Health", doctor: "Health", dentist: "Health", gym: "Health",
  train_station: "Transportation", subway_station: "Transportation", transit_station: "Transportation", bus_station: "Transportation", taxi_stand: "Transportation", parking: "Transportation", gas_station: "Transportation",
  clothing_store: "Shopping", shoe_store: "Shopping", department_store: "Shopping", shopping_mall: "Shopping", electronics_store: "Shopping", home_goods_store: "Shopping", furniture_store: "Shopping", book_store: "Shopping", hardware_store: "Shopping",
  movie_theater: "Entertainment", amusement_park: "Entertainment", museum: "Entertainment", tourist_attraction: "Entertainment",
  hair_care: "Personal Care", beauty_salon: "Personal Care", spa: "Personal Care", laundry: "Utilities",
};
// Character n-grams (NOT word tokens — Japanese has no spaces).
const charNgrams = (s, n = 2) => { s = (s || "").toLowerCase().replace(/\s+/g, ""); const g = new Set(); for (let i = 0; i <= s.length - n; i++) g.add(s.slice(i, i + n)); return g; };
function ngramSim(a, b) { const A = charNgrams(a), B = charNgrams(b); if (!A.size || !B.size) return 0; let inter = 0; A.forEach((g) => { if (B.has(g)) inter++; }); return (2 * inter) / (A.size + B.size); }
const CASCADE_LABELS = { 1: "matched from your history", 2: "inferred from place type", 3: "similar shop name", 4: "no match — pick a category" };
function inferCategory(name, expenses, placeTypes, validCats) {
  const clean = (name || "").trim();
  if (!clean) return { category: "", step: 4 };
  // 1 · exact shop-name match → most frequent category for that shop
  const hist = {};
  expenses.forEach((e) => { if (e.shop === clean) hist[e.category] = (hist[e.category] || 0) + 1; });
  const top = Object.entries(hist).sort((a, b) => b[1] - a[1])[0];
  if (top) return { category: top[0], step: 1 };
  // 2 · Places type map (only if the mapped name exists in my categories)
  for (const t of placeTypes || []) { const c = PLACE_TYPE_CATEGORY_MAP[t]; if (c && validCats.includes(c)) return { category: c, step: 2 }; }
  // 3 · fuzzy n-gram match against known shop names (chain branches)
  const shopCat = {};
  expenses.forEach((e) => { const s = (shopCat[e.shop] = shopCat[e.shop] || {}); s[e.category] = (s[e.category] || 0) + 1; });
  let best = null, bestSim = 0;
  Object.keys(shopCat).forEach((s) => { const sim = ngramSim(clean, s); if (sim > bestSim) { bestSim = sim; best = s; } });
  if (best && bestSim >= 0.5) { const c = Object.entries(shopCat[best]).sort((a, b) => b[1] - a[1])[0][0]; return { category: c, step: 3, matchedShop: best, sim: Math.round(bestSim * 100) / 100 }; }
  // 4 · fallback: leave empty, user picks
  return { category: "", step: 4 };
}

// ═══ PHASE B — Quick Recurring Entry panel (inside Fare Calc tab) ═══
function QuickRecurringPanel({ dueAdd }) {
  const { theme, inputStyle, recurring, getCatIcon, getCatColor } = useTheme();
  const [busyId, setBusyId] = useState(null);
  const [amtInputs, setAmtInputs] = useState({});
  const today = new Date();
  const active = recurring.filter((r) => r.is_active).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name));
  if (!active.length) return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: "22px 16px", marginTop: 14, textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "center", color: theme.textMuted, marginBottom: 8 }}><Icon name="repeat" size={22}/></div>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 4 }}>No recurring rules yet</div>
      <div style={{ fontSize: 11.5, color: theme.textDim }}>Create them in Settings → Rules, then log known recurring costs here in one tap.</div>
    </div>
  );
  const doAdd = async (rec, periodDue, amountOverride) => {
    if (busyId) return;
    setBusyId(rec.id);
    // SAME dueAdd path as the launch modal — inserts, stamps last_added_date, refetches
    await dueAdd(rec, periodDue, amountOverride);
    setBusyId(null);
  };
  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: 16, marginTop: 14 }}>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}><Icon name="repeat" size={15}/>Quick recurring entry</div>
      <div style={{ fontSize: 11, color: theme.textDim, marginBottom: 12 }}>Log a known recurring cost now, without waiting for its due prompt.</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {active.map((rec) => {
          const periodDue = computePeriodDue(rec, today);
          const alreadyAdded = rec.last_added_date != null && rec.last_added_date >= periodDue;
          const needsAmount = rec.amount == null;
          const rawAmt = amtInputs[rec.id];
          const amtNum = parseInt(rawAmt, 10);
          const amtValid = rawAmt != null && String(rawAmt).trim() !== "" && Number.isInteger(amtNum) && amtNum > 0;
          const busy = busyId === rec.id;
          const col = getCatColor(rec.category);
          return (
            <div key={rec.id} style={{ borderRadius: 11, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, padding: "10px 12px", opacity: alreadyAdded ? 0.55 : busy ? 0.6 : 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 28, height: 28, borderRadius: 8, background: `${col}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 }}>{getCatIcon(rec.category)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{rec.name}</div>
                  <div style={{ fontSize: 10, color: theme.textDim }}>{freqSummary(rec)} · due {periodDue}{rec.last_added_date ? ` · last added ${rec.last_added_date}` : ""}</div>
                </div>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{needsAmount ? "ask" : fmt(rec.amount)}</span>
                {alreadyAdded ? (
                  <span style={{ fontSize: 10.5, fontWeight: 600, color: theme.textDim, whiteSpace: "nowrap" }}>already added {rec.last_added_date}</span>
                ) : (
                  <button onClick={() => doAdd(rec, periodDue, needsAmount ? amtNum : undefined)} disabled={busy || (needsAmount && !amtValid)} style={{ border: "none", borderRadius: 8, padding: "7px 12px", fontSize: 11.5, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: `linear-gradient(135deg,${theme.primary},${theme.accent})`, cursor: busy || (needsAmount && !amtValid) ? "not-allowed" : "pointer", opacity: needsAmount && !amtValid ? 0.5 : 1, whiteSpace: "nowrap" }}>Add now</button>
                )}
              </div>
              {!alreadyAdded && needsAmount && (
                <input type="number" inputMode="numeric" value={rawAmt ?? ""} onChange={(e) => setAmtInputs((p) => ({ ...p, [rec.id]: e.target.value }))} placeholder={CUR.symbol + " Enter amount"} disabled={busy} style={{ ...inputStyle, fontSize: 13, fontWeight: 600, marginTop: 8 }}/>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══ SMART TAB — Fare · Capture · Recurring unified under one segmented control ═══
// Frequent transaction shortcuts are explicit, device-local selections.
function frequentTransactionOptions(expenses, currency) {
  const groups = new Map(), seen = new Set();
  for (const item of expenses) {
    const r = expenseRecord(item);
    if (r.id != null && seen.has(r.id)) continue;
    if (r.id != null) seen.add(r.id);
    if (regionOf(r) !== currency || !r.shop || !r.category) continue;
    const amount = Number(r.amount) - (hasReturnJourney(r) ? Number(r.return_amount) : 0);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const key = JSON.stringify([currency, r.category, r.shop, r.place_id || "", r.place_name || "", amount, r.expense_type || "normal", r.tags || ""]);
    const old = groups.get(key);
    if (old) { old.count++; if (String(r.date || "") > old.lastDate) old.lastDate = String(r.date || ""); }
    else groups.set(key, { key, count: 1, lastDate: String(r.date || ""), outwardOnly: hasReturnJourney(r),
      record: { region: currency, category: r.category, shop: r.shop, place_id: r.place_id || null, place_name: r.place_name || null,
        amount, expense_type: r.expense_type || "normal", tags: r.tags || "" } });
  }
  return [...groups.values()].sort((a,b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate) || a.key.localeCompare(b.key));
}
// Only explicit assignments or exact saved place labels establish an area.
function favouriteAreaFor(item, areas, pins, assignments) {
  const assigned = assignments[item.key];
  if (assigned !== undefined) return areas.find(a => a.id === assigned) || null;
  const place = String(item.record.place_name || "").trim().toLowerCase();
  if (!place) return null;
  const ids = new Set(areas.filter(a => String(a.name).trim().toLowerCase() === place).map(a => a.id));
  pins.filter(p => p.shop === item.record.shop && p.category === item.record.category && String(p.label || "").trim().toLowerCase() === place).forEach(p => { if (p.areaId) ids.add(p.areaId); });
  return ids.size === 1 ? areas.find(a => ids.has(a.id)) || null : null;
}
function favouriteAreaDistance(area, pins, position) {
  if (!area || !position) return Infinity;
  const valid = p => p.lat != null && p.lng != null && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && Math.abs(Number(p.lat)) <= 90 && Math.abs(Number(p.lng)) <= 180;
  const points = [area, ...pins.filter(p => p.areaId === area.id)].filter(valid);
  return points.length ? Math.min(...points.map(p => distanceMeters(position, {lat:Number(p.lat),lng:Number(p.lng)}))) : Infinity;
}
function filterFavouriteLocations(options, areas, pins, settings, filters, position) {
  return options.map(item => {
    const area = favouriteAreaFor(item, areas, pins, settings.assignments);
    return {...item, area, hub: area ? settings.hubs[area.id] || "" : "", distance: favouriteAreaDistance(area, pins, position)};
  }).filter(item => (!filters.hub || (filters.hub === "__none" ? !item.hub : item.hub === filters.hub))
    && (!filters.area || (filters.area === "__none" ? !item.area : item.area?.id === filters.area))
    && (!filters.nearby || item.distance <= filters.radius))
    .sort((a,b) => (position ? a.distance - b.distance : 0) || b.count - a.count || b.lastDate.localeCompare(a.lastDate));
}
const QUICK_TIME_WINDOWS = [
  ["any", "Anytime"], ["morning", "Morning · 05–11"], ["lunch", "Lunch · 11–15"], ["evening", "Evening · 17–23"]
];
function quickTimeMatch(windowName, hour) {
  if (windowName === "morning") return hour >= 5 && hour < 11;
  if (windowName === "lunch") return hour >= 11 && hour < 15;
  if (windowName === "evening") return hour >= 17 && hour < 23;
  return true;
}
function quickEntrySuggestions(options, selected, locations, areas, pins, position, areaId, now) {
  const list = filterFavouriteLocations(options.filter(x => selected.includes(x.key) && quickTimeMatch(locations.times?.[x.key], now.getHours())),
    areas, pins, locations, {hub:"",area:areaId,nearby:!!position && !areaId,radius:1000}, position);
  return list.sort((a,b) => Number(!!locations.times?.[b.key] && locations.times[b.key] !== "any") - Number(!!locations.times?.[a.key] && locations.times[a.key] !== "any")
    || (position ? a.distance - b.distance : 0) || b.count - a.count || b.lastDate.localeCompare(a.lastDate)).slice(0,5);
}
function FrequentTransactionsPanel({ allExpenses, userId, compact = false, onManageHubs }) {
  const { theme, inputStyle, currency, fetchData, setView, favouriteAreas = [], favouriteAreaStatus = "ready", stopPins = [] } = useTheme();
  const { insertExpense, modals } = useExpenseMutations({ onChange: fetchData });
  const storageKey = "cm_favourites_v1:" + userId + ":" + currency;
  const [selected, setSelected] = useState(() => { try { const v = JSON.parse(localStorage.getItem(storageKey)); return Array.isArray(v) ? v.filter(x => typeof x === "string") : []; } catch { return []; } });
  const [choosing, setChoosing] = useState(false), [query, setQuery] = useState("");
  const [form, setForm] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const saving = useRef(false);
  const [quickOpen, setQuickOpen] = useState(false), [clock, setClock] = useState(() => Date.now());
  const keyboardUp = useKeyboardUp();
  const [currentPos, setCurrentPos] = useState(null);
  // ⚡ also finds shops near you, the same search as Smart > Capture (one lookup per tap at most).
  const finder = useShopFinder(allExpenses);
  const [shopQuery, setShopQuery] = useState("");
  const [shopAdded, setShopAdded] = useState(false);
  const shopEntry = useCaptureEntry(allExpenses, finder.catalogue, () => { setShopAdded(true); setShopQuery(""); });
  useEffect(() => {
    if (!compact) return;
    const refresh = () => { setClock(Date.now()); setCurrentPos(window.cm?.pos || null); };
    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [compact]);
  const locationKey = storageKey + ":locations";
  const [locations, setLocations] = useState(() => {
    try { const v = JSON.parse(localStorage.getItem(locationKey)); return { assignments: v?.assignments && typeof v.assignments === "object" ? v.assignments : {}, hubs: v?.hubs && typeof v.hubs === "object" ? v.hubs : {}, times: v?.times && typeof v.times === "object" ? v.times : {} }; }
    catch { return {assignments:{},hubs:{},times:{}}; }
  });
  const [filters, setFilters] = useState({hub:"",area:"",nearby:false,radius:1000});
  const [position, setPosition] = useState(null), [locating, setLocating] = useState(false), [locationMessage, setLocationMessage] = useState("");
  const locationRequest = useRef(0);
  useEffect(() => () => { locationRequest.current++; }, []);
  const saveLocations = next => {
    try { localStorage.setItem(locationKey, JSON.stringify(next)); setLocations(next); setError(""); }
    catch { setError("Could not save location choices on this device."); }
  };
  const locate = () => {
    if (locating) return;
    if (!navigator.geolocation) { setLocationMessage("Location unavailable. Choose a hub or area manually."); return; }
    const request = ++locationRequest.current;
    setLocating(true); setPosition(null); setFilters(v => ({...v,nearby:false})); setLocationMessage("");
    navigator.geolocation.getCurrentPosition(p => {
      if (request !== locationRequest.current) return;
      setLocating(false);
      if (!Number.isFinite(p.coords.latitude) || !Number.isFinite(p.coords.longitude) || !Number.isFinite(p.coords.accuracy) || p.coords.accuracy > 500) { setLocationMessage("Location is too approximate. Try again outdoors or choose an area."); return; }
      setPosition({lat:p.coords.latitude,lng:p.coords.longitude,t:Date.now()});
      setFilters(v => ({...v,hub:"",area:"",nearby:true}));
      setLocationMessage("Nearby saved areas · refresh Near me after moving.");
    }, () => { if (request !== locationRequest.current) return; setLocating(false); setLocationMessage("Could not get your location. Choose a hub or area manually."); },
    {enableHighAccuracy:true,timeout:12000,maximumAge:60000});
  };
  const { hubs: savedHubs, ofArea: hubOf } = useHubs(), hubs = [...new Set(savedHubs.map(h => h.name))];
  const placed = {...locations, hubs: hubOf}; // the hub names typed here before are kept in storage but no longer read
  const options = useMemo(() => frequentTransactionOptions(allExpenses, currency), [allExpenses, currency]);
  const locatedOptions = filterFavouriteLocations(options, favouriteAreas, stopPins, placed, filters, position);
  const favourites = locatedOptions.filter(x => selected.includes(x.key));
  const matches = locatedOptions.filter(x => (x.record.shop + " " + (x.record.place_name || "") + " " + x.record.category + " " + x.record.amount).toLowerCase().includes(query.trim().toLowerCase()));
  const freshPosition = [position, currentPos].filter(p => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && clock - p.t < 120000 && clock - p.t >= -5000 && (p.acc == null || p.acc <= 500)).sort((a,b) => b.t - a.t)[0] || null;
  const quickItems = quickEntrySuggestions(options, selected, placed, favouriteAreas, stopPins, freshPosition, filters.area, new Date(clock));
  const quickReady = quickItems.length > 0 && (!!freshPosition || !!filters.area);
  const openQuick = () => {
    setClock(Date.now()); setCurrentPos(window.cm?.pos || null); setQuickOpen(true); setShopAdded(false); setShopQuery("");
    // Started by the tap only (never on render). Reuses the last answer within 2 minutes and 50 m.
    finder.locate("", false, { reuse: true });
  };
  const searchShops = (query, wider = false, kind = "") => { if (!finder.isBusy()) finder.locate(query, wider, { reuse: true, kind }); };
  const pickShop = c => { setQuickOpen(false); setShopAdded(false); shopEntry.startForm(c.name, c.place_types || [], c); };
  const manage = () => { try { localStorage.setItem("cm_smart_seg", "favourites"); } catch {} setView("smart"); };
  const toggle = key => {
    const next = selected.includes(key) ? selected.filter(x => x !== key) : [...selected, key];
    try { localStorage.setItem(storageKey, JSON.stringify(next)); setSelected(next); setError(""); }
    catch { setError("Could not save your selection on this device. Please try again."); }
  };
  const open = item => { setQuickOpen(false); setError(""); setForm({ ...item.record, date: ymdToday(), notes: "", outwardOnly: item.outwardOnly }); };
  const save = async () => {
    if (saving.current || !form) return;
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0 || !form.date) { setError("Enter a date and an amount greater than zero."); return; }
    saving.current = true; setBusy(true); setError("");
    try {
      const { outwardOnly, ...record } = form;
      const result = await insertExpense({ ...record, amount });
      if (result.ok) setForm(null); else setError(result.error || "Could not save. Please try again.");
    } catch { setError("Could not save. Please try again."); }
    finally { saving.current = false; setBusy(false); }
  };
  const button = { minHeight:44, padding:"10px 14px", borderRadius:10, border:`1px solid ${theme.cardBorder}`, background:theme.inputBg, color:theme.text, fontFamily:"inherit", cursor:"pointer" };
  const card = { padding:16, borderRadius:12, border:`1px solid ${theme.cardBorder}`, background:theme.cardBg };
  return <div style={{maxWidth:560,margin:"0 auto"}}>
    {compact ? (<>
      {!quickOpen && !form && !shopEntry.form && !keyboardUp && <button type="button" aria-label={quickReady ? "Quick add — suggestions ready" : "Quick add"} title="Quick add" aria-haspopup="dialog" onClick={openQuick}
        style={{position:"fixed",right:18,bottom:"calc(88px + env(safe-area-inset-bottom))",width:54,height:54,borderRadius:"45% 55% 49% 51%",border:`1px solid ${theme.primary}`,background:theme.cardBg,color:theme.primary,boxShadow:"0 4px 18px rgba(0,0,0,.35)",zIndex:210,cursor:"pointer",fontSize:26}}>
        <span aria-hidden="true">⚡</span>{quickReady && <span data-quick-ready="true" aria-hidden="true" style={{position:"absolute",top:3,right:3,width:10,height:10,borderRadius:"50%",background:theme.success,border:`2px solid ${theme.cardBg}`}}/>}
      </button>}
      {quickOpen && <Modal sheet onClose={() => setQuickOpen(false)}>
        <div role="dialog" aria-label="Quick add">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><h3 style={{color:theme.text,margin:0}}>Quick add</h3><button type="button" aria-label="Close quick add" style={button} onClick={() => setQuickOpen(false)}>×</button></div>
          {shopAdded && <p role="status" style={{fontSize:13,color:theme.success,margin:"8px 0 0"}}>Expense added.</p>}
          <h4 style={{color:theme.text,margin:"12px 0 4px",fontSize:14}}>Shops near you</h4>
          {finder.searching && !finder.search?.query && <p role="status" style={{fontSize:13,color:theme.textMuted,margin:"4px 0"}}>Finding shops…</p>}
          {finder.locErr && <p role="status" style={{fontSize:13,color:theme.warning,margin:"4px 0"}}>{finder.locErr}</p>}
          {shopFinderList({ theme, cands: finder.cands, disabled: finder.searching, onPick: pickShop, buttonStyle: {...button,fontSize:14,fontWeight:650}, more: finder.more, onMore: finder.showMore })}
          {shopKindChips({ theme, finder, onKind: (q, many) => { setShopQuery(""); searchShops(q, false, many); } })}
          <form onSubmit={e => { e.preventDefault(); if (shopQuery.trim()) searchShops(shopQuery.trim()); }} style={{display:"flex",gap:8,marginTop:10}}>
            <input type="search" aria-label="Quick add shop name" placeholder="Shop name, e.g. Daiso" maxLength={100} value={shopQuery} disabled={finder.searching}
              onChange={e => setShopQuery(e.target.value)} style={{...inputStyle,minWidth:0,flex:1,fontSize:16}}/>
            <button type="submit" style={button} disabled={finder.searching || !shopQuery.trim()}>{finder.searching && finder.search?.query ? "Searching…" : "Search nearby"}</button>
          </form>
          {finder.search?.query && !finder.search.wider && !finder.searching && !finder.capped && <button type="button" style={{...button,background:"transparent",border:0,color:theme.primary,padding:"8px 0"}} onClick={() => searchShops(finder.search.query, true, finder.search.kind)}>Search farther · 3 km</button>}
          <div aria-live="polite" style={{fontSize:11,color:theme.textMuted,marginTop:6}}>{shopFinderStatus(finder)}</div>
          <h4 style={{color:theme.text,margin:"16px 0 4px",fontSize:14}}>Favourites</h4>
          <p style={{fontSize:12,color:theme.textMuted}}>{filters.area ? "Selected area" : freshPosition ? "Near you · within 1 km of saved areas" : "Time matches · location not checked"} · local time {new Date(clock).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</p>
          <div style={{display:"flex",gap:8,marginBottom:12}}><button type="button" style={button} disabled={locating} onClick={locate}>{locating ? "Locating…" : "Near me"}</button><button type="button" style={button} onClick={manage}>Manage</button></div>
          <select aria-label="Quick add area" style={{...inputStyle,minHeight:44,marginBottom:12}} value={filters.area} onChange={e => setFilters({...filters,area:e.target.value})}><option value="">Use current location</option>{favouriteAreas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          {locationMessage && <p role="status" style={{fontSize:12,color:theme.textMuted}}>{locationMessage}</p>}
          <div style={{display:"grid",gap:8}}>
            {quickItems.map(item => <button type="button" key={item.key} onClick={() => open(item)} style={{...button,textAlign:"left",minHeight:66}}>
              <span style={{display:"flex",justifyContent:"space-between",gap:12}}><strong style={{overflowWrap:"anywhere"}}>{expenseShopLabel(item.record)}</strong><strong style={{whiteSpace:"nowrap"}}>{fmt(item.record.amount)}</strong></span>
              <span style={{display:"block",fontSize:12,color:theme.textMuted,marginTop:5}}>{item.area?.name || "Unassigned"} · {item.outwardOnly ? "Outward journey · " : ""}Review & add</span>
            </button>)}
          </div>
          {!quickItems.length && <p style={{color:theme.textMuted}}>No favourites match this time and area. Use Manage to choose favourites, areas and times.</p>}
          {favouriteAreaStatus !== "ready" && <p role="status" style={{color:theme.textMuted,fontSize:12}}>Saved areas are {favouriteAreaStatus === "error" ? "unavailable; reload online to retry" : "loading"}.</p>}
        </div>
      </Modal>}
    </>) : (<>    <div style={card}>
      <h3 style={{margin:"0 0 8px",color:theme.text}}>Favourite transactions</h3>
      <p style={{color:theme.textMuted,fontSize:13,lineHeight:1.5,margin:"0 0 12px"}}>Choose your usual transactions. Tap a favourite to review and save a new entry.</p>
      <button type="button" style={{...button,width:"100%",background:theme.primaryGlow}} onClick={() => setChoosing(v => !v)}>{choosing ? "Done choosing" : "Choose transactions"}</button>
      <div style={{fontSize:11,color:theme.textMuted,marginTop:8}}>{favourites.length} selected · saved on this device</div>
    </div>
    <div style={{...card,marginTop:12}}>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        <button type="button" style={button} disabled={locating} onClick={locate}>{locating ? "Locating…" : "Near me"}</button>
        <button type="button" style={button} onClick={() => { locationRequest.current++; setLocating(false); setPosition(null); setLocationMessage(""); setFilters({hub:"",area:"",nearby:false,radius:1000}); }}>All locations</button>
        {onManageHubs && <button type="button" style={button} onClick={onManageHubs}>Edit hubs</button>}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:12}}>
        <label style={{color:theme.text,fontSize:12}}>Hub<select aria-label="Favourite hub" value={filters.hub} onChange={e => setFilters({...filters,hub:e.target.value,area:"",nearby:false})} style={{...inputStyle,minHeight:44}}><option value="">All hubs</option>{hubs.map(h => <option key={h} value={h}>{h}</option>)}<option value="__none">No hub assigned</option></select></label>
        <label style={{color:theme.text,fontSize:12}}>Area<select aria-label="Favourite area" value={filters.area} onChange={e => setFilters({...filters,area:e.target.value,nearby:false})} style={{...inputStyle,minHeight:44}}><option value="">All areas</option><option value="__none">Unassigned</option>{favouriteAreas.filter(a => !filters.hub || (filters.hub === "__none" ? !hubOf[a.id] : hubOf[a.id] === filters.hub)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      </div>
      {filters.nearby && <label style={{display:"block",color:theme.text,fontSize:12,marginTop:10}}>Nearby radius<select aria-label="Nearby radius" value={filters.radius} onChange={e => setFilters({...filters,radius:Number(e.target.value)})} style={inputStyle}><option value={500}>500 m</option><option value={1000}>1 km</option><option value={3000}>3 km</option></select></label>}
      <p aria-live="polite" style={{color:theme.textMuted,fontSize:12}}>{locationMessage || "Choose a hub and area, or use Near me."}</p>
      {favouriteAreaStatus !== "ready" && <p role="status" style={{color:theme.textMuted,fontSize:12}}>{favouriteAreaStatus === "error" ? "Saved locations could not fully load. Reload online to retry; All locations still works." : "Loading saved locations…"}</p>}
    </div>
    {error && <p role="alert" style={{color:theme.danger}}>{error}</p>}
    {choosing ? <div style={{...card,marginTop:12}}>
      <label style={{color:theme.text,fontSize:13}}>Search your history<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Shop, place, category or amount" style={{...inputStyle,minHeight:44,margin:"8px 0 12px"}}/></label>
      <div style={{fontSize:12,color:theme.textMuted,marginBottom:10}}>Most frequent first · {matches.length} options</div>
      <div style={{maxHeight:"55vh",overflowY:"auto",display:"grid",gap:8}}>
        {matches.map(item => <div key={item.key}><label style={{...button,display:"flex",alignItems:"center",gap:12,minHeight:64}}>
          <input type="checkbox" checked={selected.includes(item.key)} onChange={() => toggle(item.key)} aria-label={`Favourite ${expenseShopLabel(item.record)} ${fmt(item.record.amount)}`} style={{width:22,height:22,flexShrink:0}}/>
          <span style={{minWidth:0,flex:1,overflowWrap:"anywhere"}}><strong>{expenseShopLabel(item.record)}</strong><span style={{display:"block",fontSize:12,color:theme.textMuted,marginTop:4}}>{item.record.category} · {item.count} entries · last {item.lastDate}</span></span>
          <strong style={{whiteSpace:"nowrap"}}>{fmt(item.record.amount)}</strong>
        </label>
          <div style={{padding:"4px 10px 12px"}}>
            <label style={{fontSize:12,color:theme.textMuted}}>Area for this transaction<select aria-label={`Area for ${expenseShopLabel(item.record)} ${fmt(item.record.amount)}`} value={item.area?.id || ""} onChange={e => saveLocations({...locations,assignments:{...locations.assignments,[item.key]:e.target.value}})} style={{...inputStyle,minHeight:44}}><option value="">Unassigned</option>{favouriteAreas.map(a => <option key={a.id} value={a.id}>{hubOf[a.id] ? hubOf[a.id] + " / " : ""}{a.name}</option>)}</select></label>
            <label style={{display:"block",fontSize:12,color:theme.textMuted,marginTop:8}}>Quick add time<select aria-label={`Time for ${expenseShopLabel(item.record)} ${fmt(item.record.amount)}`} value={locations.times?.[item.key] || "any"} onChange={e => saveLocations({...locations,times:{...locations.times,[item.key]:e.target.value}})} style={{...inputStyle,minHeight:44}}>{QUICK_TIME_WINDOWS.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          </div>
        </div>)}
        {!matches.length && <p style={{color:theme.textMuted}}>No transactions match these filters. Try All locations or a different search.</p>}
      </div>
    </div> : <div style={{display:"grid",gap:10,marginTop:12}}>
      {favourites.map(item => <button type="button" key={item.key} onClick={() => open(item)} style={{...button,...card,textAlign:"left",minHeight:84}}>
        <span style={{display:"flex",justifyContent:"space-between",gap:12}}><strong style={{overflowWrap:"anywhere"}}>{expenseShopLabel(item.record)}</strong><strong style={{whiteSpace:"nowrap",color:theme.primary}}>{fmt(item.record.amount)}</strong></span>
        <span style={{display:"block",fontSize:12,color:theme.textMuted,marginTop:8}}>{item.hub ? item.hub + " / " : ""}{item.area?.name || "Unassigned"}{Number.isFinite(item.distance) ? " · " + Math.round(item.distance) + " m to saved area" : ""}<br/>{item.record.category} · Review & add{item.outwardOnly ? " · outward journey" : ""}</span>
      </button>)}
      {!favourites.length && <p style={{color:theme.textMuted,textAlign:"center",padding:16}}>No favourites match this location. Try All locations, or choose transactions and assign their areas.</p>}
    </div>}
</>)}
    {compact && shopEntry.form && <Modal sheet onClose={() => { if (!shopEntry.saving) shopEntry.cancel(); }}>
      <div role="dialog" aria-label="Add expense at this shop">
        <fieldset disabled={shopEntry.saving} style={{border:0,padding:0,margin:0,minWidth:0}}>{captureEntryForm({ entry: shopEntry })}</fieldset>
      </div>
    </Modal>}
    {compact && shopEntry.modals}
    {form && <Modal sheet onClose={() => { if (!saving.current) setForm(null); }}>
      <h3 style={{color:theme.text,marginTop:0}}>Review new entry</h3>
      <p style={{color:theme.text}}>{expenseShopLabel(form)} · {form.category}</p>
      {form.outwardOnly && <p style={{color:theme.textMuted,fontSize:12}}>This shortcut adds the outward journey only. Add a return later from History.</p>}
      <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>
        <label style={{display:"block",color:theme.text}}>Date<input aria-label="Favourite entry date" type="date" value={form.date} onChange={e => setForm({...form,date:e.target.value})} style={{...inputStyle,margin:"6px 0 12px"}}/></label>
        <label style={{display:"block",color:theme.text}}>Amount<input aria-label="Favourite entry amount" type="number" inputMode="decimal" min="0.01" step="any" value={form.amount} onChange={e => setForm({...form,amount:e.target.value})} style={{...inputStyle,margin:"6px 0 12px"}}/></label>
        <label style={{display:"block",color:theme.text}}>Notes<input value={form.notes} onChange={e => setForm({...form,notes:e.target.value})} style={{...inputStyle,margin:"6px 0 12px"}}/></label>
        {error && <p role="alert" style={{color:theme.danger}}>{error}</p>}
        <div style={{display:"flex",gap:8}}><button type="button" style={{...button,flex:1}} onClick={() => setForm(null)}>Cancel</button><button type="button" style={{...button,flex:1,background:theme.primaryGlow}} onClick={save}>{busy ? "Saving…" : "Save entry"}</button></div>
      </fieldset>
    </Modal>}
    {modals}
  </div>;
}

function SmartEntryView({ allExpenses, dueAdd, userId, pendingSpots = 0, onPendingSpots }) {
  const { theme, currency } = useTheme();
  const [seg, setSeg] = useState(() => { try { return localStorage.getItem("cm_smart_seg") || "fare"; } catch (e) { return "fare"; } });
  const [find, setFind] = useState(null); // { key, n }: "Find shops here" was tapped in Places
  const pick = (s, place = null) => { setFind(place); setSeg(s); if (place) window.scrollTo(0, 0); try { localStorage.setItem("cm_smart_seg", s); } catch (e) {} };
  const segs = [["favourites", "star", "Favourites"], ["fare", "train", "Fare"], ["capture", "crosshair", "Capture"], ["recurring", "repeat", "Recurring"], ["places", "pin", "Places"], ["cycling", "bike", "Cycling"]];
  return (
    <div>
      <div style={{ maxWidth: 560, margin: "0 auto 14px", display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 4, padding: 4, background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 12, boxSizing: "border-box" }}>
        {segs.map(([id, icon, label]) => (
          <button type="button" key={id} aria-pressed={seg === id} onClick={() => pick(id)} style={{ minWidth: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px 4px", borderRadius: 9, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 700, background: seg === id ? theme.primaryGlow : "transparent", color: seg === id ? "#fff" : theme.textMuted }}>
            <Icon name={icon} size={14}/>{label}{id === "places" && pendingSpots > 0 && <span title={`${pendingSpots} learned ${pendingSpots === 1 ? "spot" : "spots"} to review`} style={{ background: "#f59e0b", color: "#1a1000", fontSize: 9.5, fontWeight: 800, borderRadius: 99, minWidth: 15, height: 15, padding: "0 4px", lineHeight: "15px", textAlign: "center", boxSizing: "border-box" }}>{pendingSpots}</span>}
          </button>
        ))}
      </div>
      {seg === "favourites" ? (
        <FrequentTransactionsPanel key={userId + ":" + currency} allExpenses={allExpenses} userId={userId} onManageHubs={() => pick("places")} />
      ) : seg === "fare" ? (
        <FareCalcView allExpenses={allExpenses} dueAdd={dueAdd} />
      ) : seg === "capture" ? (
        <ShopCaptureView key={userId + ":" + currency + (find ? ":" + find.n : "")} allExpenses={allExpenses} startNear={find ? find.key : ""} />
      ) : seg === "places" ? (
        <SmartPlacesView key={userId + ":" + currency} allExpenses={allExpenses} onPendingSpots={onPendingSpots} onFind={(key) => pick("capture", { key, n: Date.now() })} />
      ) : seg === "cycling" ? (
        <HelloCyclingView key={userId + ":" + currency} />
      ) : (
        <div className="cm-fade" style={{ maxWidth: 560, margin: "0 auto" }}><QuickRecurringPanel dueAdd={dueAdd} /></div>
      )}
    </div>
  );
}

// A bicycle rental is a normal expense, not a railway journey. Keep the
// service in the shop field so route details cannot pollute the fare book.
// Duration is a user-selected billing interval, not an inferred price or clock time.
const CYCLING_QUICK_MINUTES = Array.from({ length: 8 }, (_, i) => (i + 1) * 15);
const CYCLING_LONG_MINUTES = Array.from({ length: 88 }, (_, i) => 135 + i * 15);
function cyclingDurationLabel(value) {
  if ((typeof value !== "number" && (typeof value !== "string" || !/^\d+$/.test(value))) ||
      !Number.isInteger(Number(value)) || Number(value) < 15 || Number(value) > 1440 || Number(value) % 15 !== 0) return "";
  const minutes = Number(value), hours = Math.floor(minutes / 60), remainder = minutes % 60;
  return [hours ? hours + " hr" : "", remainder ? remainder + " min" : ""].filter(Boolean).join(" ");
}
function helloCyclingRecord({ date, amount, from = "", to = "", durationMinutes = "" }) {
  const duration = cyclingDurationLabel(durationMinutes);
  if (!/^\d+$/.test(String(amount)) || journeyFormError({ date, amount, has_return: false }) || (durationMinutes !== "" && !duration)) return null;
  const notes = [["From", from], ["To", to], ["Duration", duration]]
    .filter(([, value]) => value.trim()).map(([label, value]) => label + ": " + value.trim()).join(" · ");
  return { region: "JPY", date, category: "Transportation", shop: "HELLO CYCLING",
    amount: Number(amount), notes, expense_type: "normal", tags: "", return_date: null, return_amount: null };
}

function HelloCyclingView() {
  const { theme, inputStyle, labelStyle, currency, fetchData } = useTheme();
  const { insertExpense, modals } = useExpenseMutations({ onChange: fetchData });
  const [date, setDate] = useState(ymdToday);
  const [amount, setAmount] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [message, setMessage] = useState(null);
  const durationLabel = cyclingDurationLabel(durationMinutes);
  const record = helloCyclingRecord({ date, amount, from, to, durationMinutes });
  const ready = currency === "JPY" && !!record && !busy;
  const fieldStyle = { ...inputStyle, minHeight: 44, fontSize: 16, marginTop: 5 };
  const change = setter => e => { setter(e.target.value); setMessage(null); };
  const chooseDuration = minutes => { setDurationMinutes(minutes === "" ? "" : String(minutes)); setMessage(null); };
  const save = async e => {
    e.preventDefault();
    if (!ready || saving.current) return;
    saving.current = true; setBusy(true); setMessage(null);
    try {
      // A one-row batch uses the existing capacity- and storage-checked
      // offline queue rather than silently accepting a failed local write.
      const result = await insertExpense([record]);
      if (!result.ok) {
        setMessage({ error: true, text: result.error || "Could not save. Try again." });
        return;
      }
      setMessage({ error: false, text: yen(record.amount) + (result.queued ? " saved · will sync" : " saved") });
      setAmount(""); setDate(ymdToday()); setFrom(""); setTo(""); setDurationMinutes(""); setDetailsOpen(false);
    } catch (error) {
      setMessage({ error: true, text: "Could not confirm save. Check History before trying again." });
    } finally {
      saving.current = false; setBusy(false);
    }
  };
  return (
    <div className="cm-fade" style={{ maxWidth: 560, margin: "0 auto" }}>
      <div style={{ background: theme.cardBg, border: "1px solid " + theme.cardBorder, borderRadius: 12, padding: 16 }}>
        <h3 style={{ display: "flex", alignItems: "center", gap: 8, margin: "0 0 6px", color: theme.text, fontSize: 16 }}><Icon name="bike" size={20}/> HELLO CYCLING</h3>
        <p style={{ color: theme.textMuted, fontSize: 12, margin: "0 0 14px" }}>Transportation · Bicycle rental</p>
        {currency !== "JPY" ? <p role="status" style={{ color: theme.textMuted, fontSize: 13 }}>HELLO CYCLING expenses are recorded in Japanese yen. Switch the currency profile to JPY to add a rental.</p> :
        <form onSubmit={save} noValidate>
          <fieldset disabled={busy} style={{ border: 0, margin: 0, padding: 0, minWidth: 0, display: "grid", gap: 12 }}>
            <label style={labelStyle}>Expense date
              <input aria-label="Cycling expense date" type="date" value={date} onChange={change(setDate)} style={{ ...fieldStyle, colorScheme: "dark" }}/>
            </label>
            <div role="group" aria-label="Rental duration (optional)" style={{ display: "grid", gap: 8 }}>
              <div style={labelStyle}>Rental duration (optional)</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 6 }}>
                {CYCLING_QUICK_MINUTES.map(minutes => {
                  const active = durationMinutes === String(minutes);
                  return <button key={minutes} type="button" data-duration-minutes={minutes} aria-pressed={active} onClick={() => chooseDuration(minutes)}
                    style={{ minHeight: 44, padding: "6px 3px", border: "1px solid " + (active ? theme.primary : theme.cardBorder), borderRadius: 8, background: active ? theme.primary : theme.inputBg, color: active ? "#fff" : theme.text, fontSize: 12, fontWeight: active ? 700 : 500, fontFamily: "inherit", cursor: "pointer", minWidth: 0, overflowWrap: "anywhere" }}>
                    {cyclingDurationLabel(minutes)}
                  </button>;
                })}
              </div>
              <select aria-label="Cycling longer duration" value={Number(durationMinutes) > 120 ? durationMinutes : ""} onChange={e => chooseDuration(e.target.value)}
                style={{ ...fieldStyle, marginTop: 0, width: "100%", colorScheme: "dark" }}>
                <option value="">Longer duration (over 2 hr)</option>
                {CYCLING_LONG_MINUTES.map(minutes => <option key={minutes} value={String(minutes)}>{cyclingDurationLabel(minutes)}</option>)}
              </select>
              {durationLabel ? <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, color: theme.text, fontSize: 13 }}>
                <span role="status">Selected: <strong>{durationLabel}</strong></span>
                <button type="button" onClick={() => chooseDuration("")} style={{ minHeight: 36, padding: "4px 8px", border: 0, background: "transparent", color: theme.textMuted, fontSize: 12, fontFamily: "inherit", cursor: "pointer" }}>Clear duration</button>
              </div> : <div style={{ color: theme.textMuted, fontSize: 11 }}>Choose the rental duration in 15-minute increments, or leave it blank.</div>}
            </div>
            <label style={labelStyle}>Actual amount paid (¥)
              <input aria-label="Cycling amount paid" type="text" inputMode="numeric" autoComplete="off" value={amount} onChange={change(setAmount)} placeholder="Enter amount" style={fieldStyle}/>
            </label>
            {amount !== "" && !record && <div role="alert" style={{ fontSize: 12, color: theme.warning }}>Enter a valid date, positive whole-yen amount and valid optional duration.</div>}
            <button type="button" aria-expanded={detailsOpen} onClick={() => setDetailsOpen(v => !v)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, minHeight: 44, border: "1px solid " + theme.cardBorder, borderRadius: 10, padding: "10px 12px", background: theme.inputBg, color: theme.text, fontSize: 13, fontFamily: "inherit", cursor: "pointer" }}>
              <span>Travel details (optional){!detailsOpen && (from.trim() || to.trim()) ? " · entered" : ""}</span><Icon name={detailsOpen ? "chevronDown" : "chevronRight"} size={15}/>
            </button>
            {detailsOpen && <div style={{ display: "grid", gap: 8 }}>
              <label style={labelStyle}>From<input aria-label="Cycling from" value={from} maxLength={200} onChange={change(setFrom)} placeholder="Starting location" style={fieldStyle}/></label>
              <label style={labelStyle}>To<input aria-label="Cycling to" value={to} maxLength={200} onChange={change(setTo)} placeholder="Destination" style={fieldStyle}/></label>
              <div style={{ fontSize: 11, color: theme.textMuted }}>Locations and the selected rental duration are optional and saved in the expense notes.</div>
            </div>}
            <button type="submit" disabled={!ready} style={{ width: "100%", minHeight: 46, padding: 11, border: 0, borderRadius: 10, color: "#fff", fontSize: 14, fontWeight: 700, fontFamily: "inherit", background: "linear-gradient(135deg," + theme.primary + "," + theme.accent + ")", cursor: ready ? "pointer" : "not-allowed", opacity: ready ? 1 : 0.5 }}>{busy ? "Saving…" : "Add expense" + (record ? " · " + yen(record.amount) : "")}</button>
          </fieldset>
        </form>}
        {message && <p role={message.error ? "alert" : "status"} style={{ fontSize: 12, color: message.error ? theme.warning : theme.success, margin: "12px 0 0" }}>{message.text}</p>}
      </div>
      {modals}
    </div>
  );
}

// Station selection is separate from fare routing: these filters never alter the graph.
function stationPickerOptions(stations, lineId = "", query = "", recent = []) {
  const line = STATION_LINES.find(l => l.id === lineId);
  const pool = line ? line.stations.map(([name]) => name) : stations;
  const known = new Map();
  pool.forEach(name => { const key = stnKey(name); if (key && !known.has(key)) known.set(key, name); });
  const needle = stnKey(query.trim()), ranked = new Map(recent.map((name, i) => [stnKey(name), i]));
  return [...known.values()].filter(name => !needle || stnKey(name).includes(needle)).sort((a, b) => {
    if (needle) { const exact = Number(stnKey(b) === needle) - Number(stnKey(a) === needle); if (exact) return exact; }
    if (!line) { const rank = (ranked.get(stnKey(a)) ?? 1e6) - (ranked.get(stnKey(b)) ?? 1e6); if (rank) return rank; }
    return line ? 0 : a.localeCompare(b);
  });
}
function StationPicker({ title, value, stations, recent = [], initialLine = "", onChoose, onClose }) {
  const { theme, inputStyle } = useTheme();
  const [lineId, setLineId] = useState(() => {
    const line = STATION_LINES.find(l => l.id === initialLine);
    return line && (!value || line.stations.some(([name]) => stnKey(name) === stnKey(value))) ? initialLine : "";
  });
  const [query, setQuery] = useState("");
  const closeRef = useRef(null), dialogRef = useRef(null);
  useEffect(() => { const previous = document.activeElement; closeRef.current?.focus(); return () => { if (previous?.isConnected) previous.focus(); }; }, []);
  const line = STATION_LINES.find(l => l.id === lineId);
  const options = useMemo(() => stationPickerOptions(stations, lineId, query, recent), [stations, lineId, query, recent]);
  const exact = stations.some(name => stnKey(name) === stnKey(query.trim()));
  const choose = name => onChoose(name, lineId);
  const keyDown = e => {
    if (e.key === "Escape") { e.preventDefault(); onClose(); }
    if (e.key !== "Tab") return;
    const fields = [...(dialogRef.current?.querySelectorAll('button:not([disabled]), input, select') || [])];
    const first = fields[0], last = fields[fields.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  };
  return <Modal sheet onClose={onClose}>
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="station-picker-title" onKeyDown={keyDown}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:12}}>
        <h3 id="station-picker-title" style={{margin:0,fontSize:17,color:theme.text}}>Choose {title.toLowerCase()} station</h3>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close station picker" style={{minWidth:44,minHeight:44,borderRadius:10,border:`1px solid ${theme.cardBorder}`,background:theme.inputBg,color:theme.text,cursor:"pointer",fontSize:20}}>×</button>
      </div>
      <label style={{display:"block",fontSize:12,color:theme.textMuted,marginBottom:10}}>Railway line
        <select aria-label="Railway line" value={lineId} onChange={e => setLineId(e.target.value)} style={{...inputStyle,minHeight:46,marginTop:5}}>
          <option value="">All lines / other stations</option>
          {STATION_LINES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </label>
      <input type="search" aria-label="Search stations" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent?.isComposing && options.length === 1) { e.preventDefault(); choose(options[0]); } }} placeholder="Search station name…" autoComplete="off" autoCorrect="off" spellCheck={false} style={{...inputStyle,minHeight:46,fontSize:16,marginBottom:8}}/>
      {value && <div style={{fontSize:11,color:theme.textMuted,marginBottom:6}}>Current station · {value}</div>}
      <div aria-live="polite" style={{fontSize:11,color:theme.textMuted,marginBottom:8,lineHeight:1.5}}>
        {line ? `${options.length} matches · saved section ${line.stations[0][0]} – ${line.stations[line.stations.length - 1][0]}` : `${options.length} stations · recent stations first`}
      </div>
      <div style={{maxHeight:"min(38vh, 320px)",overflowY:"auto",overscrollBehavior:"contain",display:"flex",flexDirection:"column",gap:6}}>
        {options.map(name => {
          const selected = stnKey(name) === stnKey(value), used = recent.some(n => stnKey(n) === stnKey(name));
          const lines = STATION_LINES.filter(l => l.stations.some(([n]) => stnKey(n) === stnKey(name))).map(l => l.name);
          return <button type="button" key={stnKey(name)} aria-label={`Select ${name}`} aria-pressed={selected} onClick={() => choose(name)} style={{display:"flex",alignItems:"center",gap:10,minHeight:56,width:"100%",padding:"10px 12px",textAlign:"left",borderRadius:10,border:`1px solid ${selected ? theme.primary : theme.cardBorder}`,background:selected ? theme.primaryGlow : theme.inputBg,color:theme.text,cursor:"pointer",fontFamily:"inherit",flexShrink:0}}>
            <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:15,fontWeight:600,overflowWrap:"anywhere"}}>{name}</span><span style={{display:"block",fontSize:10.5,color:theme.textMuted,marginTop:3}}>{lines.join(" · ") || "Other station"}</span></span>
            <span style={{fontSize:11,color:selected ? theme.primary : theme.textMuted}}>{selected ? "Selected" : used ? "Recent" : ""}</span>
          </button>;
        })}
        {options.length === 0 && <div style={{padding:"18px 8px",color:theme.textMuted,fontSize:13}}>No stations match{line ? " on this saved line section" : " your search"}.</div>}
      </div>
      {line && <button type="button" onClick={() => setLineId("")} style={{width:"100%",minHeight:44,marginTop:8,border:0,background:"transparent",color:theme.primary,fontSize:12,fontWeight:600,cursor:"pointer"}}>Station missing? Show all lines</button>}
      {!line && query.trim() && !exact && <button type="button" onClick={() => choose(canonStation(query))} style={{width:"100%",minHeight:46,marginTop:10,borderRadius:10,border:`1px dashed ${theme.cardBorder}`,background:theme.inputBg,color:theme.text,fontSize:13,cursor:"pointer",overflowWrap:"anywhere"}}>Use “{query.trim()}” as typed</button>}
    </div>
  </Modal>;
}

// ═══ PHASE A — Transit fare: multi-leg journey builder ═══
// A trip is a sequence of stops (A → B → C …); each consecutive pair is a leg
// looked up separately, because transfers are priced per operator, not end-to-end.
function FareCalcView({ allExpenses, dueAdd }) {
  const { theme, inputStyle, labelStyle, supabase, fetchData, currency } = useTheme();
  const { insertExpense, modals } = useExpenseMutations({ onChange: fetchData });
  const [stops, setStops] = useState(["", ""]);
  const [stationPicker, setStationPicker] = useState(null);
  const [stationLine, setStationLine] = useState("");
  const recentStations = useMemo(() => {
    const seen = new Set(), names = [];
    [...allExpenses].filter(e => e.category === "Transportation" && e.shop !== "HELLO CYCLING").sort((a, b) => b.date.localeCompare(a.date)).forEach(e => {
      journeyStops(e.shop).forEach(name => { const key = stnKey(name); if (!seen.has(key)) { seen.add(key); names.push(name); } });
    });
    return names.slice(0, 8);
  }, [allExpenses]);
  const [legs, setLegs] = useState([]);
  const [routePick, setRoutePick] = useState({}); // legIndex → candidate index the user chose (15b)
  const [routeOpen, setRouteOpen] = useState({});
  const [manual, setManual] = useState({});
  const [paidFareInput, setPaidFareInput] = useState("");
  const [correcting, setCorrecting] = useState({}); // legIndex → showing the "charged something else" input
  const [busy, setBusy] = useState(false);
  const lookupVersion = useRef(0);
  const [purpose, setPurpose] = useState("");
  const [chosenDates, setDates] = useState(null);
  const dates = chosenDates || [ymdToday()];
  const [calendarMode, setCalendarMode] = useState(null);
  const [returnDates, setReturnDates] = useState({});
  const multiple = dates.length > 1;
  const selectDates = (days) => {
    setDates(days);
    setReturnDates(current => Object.fromEntries(days.filter(day => current[day]).map(day => [day, current[day]])));
  };
  const [card, setCard] = useState(null);
  const [round, setRound] = useState(false);
  const [returnFareInput, setReturnFareInput] = useState("");
  const [savingTrip, setSavingTrip] = useState(false);
  const savingTripRef = useRef(false);
  const [direct, setDirect] = useState(null); // book row for the two endpoints, if any
  const [useDirect, setUseDirect] = useState(false);
  const [bookMsg, setBookMsg] = useState(null); // fare-book write feedback after saving
  const [sugg, setSugg] = useState(null);      // route suggestion: {vias, summary, transfers} | {error}
  const [suggBusy, setSuggBusy] = useState(false);

  const stations = useMemo(() => {
    // Canonicalised on the way in, so autocomplete offers exactly the
    // spelling the fare book stores — otherwise the two render side by side
    // in slightly different forms.
    const s = new Set(SEED_STATIONS.map(canonStation));
    allExpenses.forEach((e) => { if (e.category === "Transportation" && e.shop && e.shop.includes("→")) e.shop.split("→").forEach((p) => { const x = canonStation(p); if (x) s.add(x); }); });
    return [...s].sort();
  }, [allExpenses]);
  const recentTrips = useMemo(() => {
    const seen = new Set(), out = [];
    for (const e of allExpenses) {
      if (e.category !== "Transportation" || !e.shop || !e.shop.includes("→")) continue;
      if (seen.has(e.shop)) continue;
      seen.add(e.shop); out.push(e);
      if (out.length === 4) break;
    }
    return out;
  }, [allExpenses]);

  const reset = () => { lookupVersion.current++; setBusy(false); setLegs([]); setPaidFareInput(""); setReturnFareInput(""); setManual({}); setSugg(null); setCorrecting({}); setDirect(null); setUseDirect(false); setBookMsg(null); setRoutePick({}); setRouteOpen({}); };
  const setStop = (i, v) => { setStops((s) => s.map((x, j) => (j === i ? v : x))); reset(); };
  const addStop = () => { setStops((s) => [...s, ""]); reset(); };
  const removeStop = (i) => { setStops((s) => (s.length <= 2 ? s : s.filter((_, j) => j !== i))); reset(); };
  const reverse = () => { setStops((s) => [...s].reverse()); reset(); };

  // Canonicalised once, here, at the source. Everything downstream — leg
  // headers, the saved route/notes strings, the journey card, the
  // direct-fare probe and the fare-book row — then uses one identical
  // spelling, so the same leg cannot render three ways across the journey
  // card, History and the fare-book audit list.
  const clean = stops.map(canonStation);
  const legPairs = clean.slice(0, -1).map((f, i) => [f, clean[i + 1]]).filter(([f, to]) => f && to);
  const canCalc = legPairs.length === stops.length - 1 && legPairs.every(([f, to]) => f !== to);
  // 15b · route candidates per leg (offline engine, memoised). The top one is
  // auto-selected; picking another changes the journey record, not the fare —
  // IC gates charge the shortest route whatever you ride (see 15d).
  const legRoutes = legPairs.map(([f, to]) => jrRoutes(f, to));
  const pickedRoute = (i) => { const rs = legRoutes[i] || []; return rs[routePick[i] || 0] || null; };
  const routeLabel = (c) => (c.changes.length ? `via ${c.changes.join(", ")}` : `direct · ${jrLineName(c.lines[0])}`);

  const endA = clean[0], endB = clean[clean.length - 1];
  const canSuggest = !!endA && !!endB && endA !== endB;
  const suggest = async () => {
    if (!canSuggest || suggBusy) return;
    setSuggBusy(true); setSugg(null);
    // Suggestions now come from YOUR fare book, read as a graph: any station
    // priced against both endpoints is a transfer you have already paid for.
    // Free, offline, and it can only propose hops it can actually price.
    try {
      const eng = jrRoute(endA, endB);
      if (eng) {
        setSuggBusy(false);
        const f = jrBandFare(eng.km);
        setSugg({ vias: eng.changes, summary: `${eng.km} km${f ? " · " + CUR.symbol + f.fare_ic.toLocaleString() : ""} · ${eng.lines.map((id) => (JR_LINES.find((L) => L.id === id) || {}).name).filter(Boolean).join(" → ")}` });
        return;
      }
      const straight = await fareBookGet(supabase, endA, endB);
      const neighbours = async (st) => {
        const { data } = await supabase.from("cost_management_fare_book").select("pair_a,pair_b").or(`pair_a.eq."${st}",pair_b.eq."${st}"`);
        return (data || []).map((r) => (r.pair_a === st ? r.pair_b : r.pair_a));
      };
      const [nA, nB] = await Promise.all([neighbours(endA), neighbours(endB)]);
      const setB = new Set(nB);
      const shared = [...new Set(nA.filter((x) => setB.has(x) && x !== endA && x !== endB))];
      setSuggBusy(false);
      if (shared.length) { setSugg({ vias: [shared[0]], summary: "both hops are already in your fare book", alts: shared.slice(1, 4) }); return; }
      if (straight) { setSugg({ vias: [], summary: `direct fare on record · ${fmt(straight.fare_ic)}` }); return; }
      setSugg({ note: "Nothing on record for these stations yet. Calculate the journey and type each fare once — every fare you enter is saved, so next time this route fills itself in." });
    } catch (e) { setSuggBusy(false); setSugg({ note: "Couldn't read the fare book — add your transfer stops manually." }); }
  };
  const applySugg = () => {
    if (!sugg || sugg.note) return;
    setStops([endA, ...sugg.vias, endB]);
    reset();
  };

  const calc = async () => {
    if (!canCalc || busy || paidFareInput !== "") return;
    const version = ++lookupVersion.current;
    setBusy(true); setLegs([]); setManual({}); setCard(null); setRoutePick({}); setRouteOpen({}); setDirect(null); setUseDirect(false);
    const out = [];
    for (const [f, to] of legPairs) out.push(await fareLookup(supabase, f, to)); // sequential: shared cache table
    const endpointFare = clean.length > 2 ? await fareBookGet(supabase, clean[0], clean[clean.length - 1]) : null;
    if (lookupVersion.current !== version) return;
    setLegs(out);
    setDirect(endpointFare);
    setBusy(false);
  };

  // A typed amount always wins over a looked-up one — you are the verifier.
  const amounts = legs.map((r, i) => {
    const typed = parseInt(manual[i], 10);
    if (Number.isInteger(typed) && typed > 0) return typed;
    return r && !r.error ? r.fare_ic : NaN;
  });
  const allPriced = legs.length > 0 && amounts.every((a) => Number.isInteger(a) && a > 0);
  const legSum = allPriced ? amounts.reduce((a, b) => a + b, 0) : null;
  // Japanese fares are not additive: one operator often charges less for
  // A→C than fare(A,B)+fare(B,C). If the book holds a direct endpoint fare
  // that differs from the sum, offer it instead of guessing.
  const hasPaidFare = paidFareInput !== "";
  const paidFare = /^\d+$/.test(paidFareInput) ? Number(paidFareInput) : null;
  const oneWay = hasPaidFare ? paidFare : useDirect && direct ? direct.fare_ic : legSum;
  const returnFare = returnFareInput === "" ? oneWay : Number(returnFareInput);
  const tripError = dates.map(date => journeyFormError({ date, amount: oneWay, category: "Transportation", shop: clean.join(" → "), has_return: round, return_date: returnDates[date] || date, return_amount: returnFare })).find(Boolean) || "";
  const total = tripError ? null : Number(oneWay) + (round ? Number(returnFare) : 0);
  const canSave = !calendarMode && dates.length > 0 && canCalc && !tripError && (hasPaidFare || (allPriced && !busy)) && !savingTrip;

  const save = async () => {
    if (!canSave || savingTripRef.current) return;
    savingTripRef.current = true; setSavingTrip(true);
    try {
    const route = clean.join(" → ");
    const legNotes = hasPaidFare ? "" : legs.map((r, i) => { const c = routePick[i] != null ? pickedRoute(i) : null; return `${legPairs[i][0]}→${legPairs[i][1]} ${fmt(amounts[i])}${r && !r.error ? "" : " (manual)"}${c ? ` [route: ${routeLabel(c)} · ${c.km} km · chosen]` : ""}`; }).join(" · ");
    const notes = [purpose.trim() && "Purpose: " + purpose.trim(), legNotes].filter(Boolean).join("\n");
    const records = dates.map(date => ({
      region: currency, date, category: "Transportation", shop: route, amount: total,
      return_date: round ? (returnDates[date] || date) : null, return_amount: round ? returnFare : null,
      notes, expense_type: "normal", tags: "",
    }));
    const res = await insertExpense(multiple ? records : records[0]);
    // Feed the fare book so the next occurrence of these legs autofills.
    if (res.ok && !hasPaidFare) {
      const clashes = [], failures = [];
      for (let i = 0; i < legPairs.length; i++) {
        // Saving a book fare you did NOT override is your confirmation that
        // the gate charged it — flip the row to verified. The leg badge
        // promises exactly this ("saving this journey confirms it"), and
        // without it no row could ever become verified from normal use.
        // Two ways a fare becomes verified: you accepted a book fare without
        // overriding it, or you typed what the gate charged. A hand-typed
        // figure is first-hand evidence — the strongest source in the
        // system — so it must not land in the book as unverified.
        const typedHere = Number.isInteger(parseInt(manual[i], 10)) && parseInt(manual[i], 10) > 0;
        const src = legs[i] && legs[i].source;
        const accepted = typedHere || (!overridden(manual[i]) && (src === "book" || src === "calc" || src === "special"));
        const w = await fareBookSave(supabase, legPairs[i][0], legPairs[i][1], amounts[i], { origin: src === "calc" || src === "special" ? "calculated" : "manual", verified: accepted });
        const leg = `${legPairs[i][0]}→${legPairs[i][1]}`;
        if (w && w.status === "clash") clashes.push(`${leg}: book says ${fmt(w.fare_ic)}, you entered ${fmt(w.attempted)}`);
        else if (!w || w.status === "error") failures.push(`${leg}: ${(w && w.reason) || "write failed"}`);
      }
      if (useDirect && direct) await fareBookSave(supabase, clean[0], clean[clean.length - 1], direct.fare_ic, { origin: "manual" });
      setBookMsg(failures.length ? { kind: "error", lines: failures } : clashes.length ? { kind: "clash", lines: clashes } : { kind: "ok" });
    }
    const out = hasPaidFare ? [{ route, amount: oneWay, source: "paid" }] : legs.map((r, i) => ({ from: legPairs[i][0], to: legPairs[i][1], amount: amounts[i], source: r && !r.error ? r.source : "manual", km: r && !r.error ? r.distance_km : null }));
    const back = round ? [{ route: reverseJourney(route), amount: returnFare, source: "confirmed" }] : [];
    if (res.ok) setCard({ route, purpose: purpose.trim(), legs: !hasPaidFare && useDirect ? [{from: clean[0], to: clean[clean.length - 1], amount: oneWay, source: "confirmed"}] : out, back, hasPaidFare, oneWay, total: total * dates.length, dates, round, returnDates, returnFare, queued: !!res.queued });
    } finally { savingTripRef.current = false; setSavingTrip(false); }
  };
  const startNew = () => { setCard(null); setDates(null); setCalendarMode(null); setPurpose(""); setStops(["", ""]); setRound(false); setReturnDates({}); setReturnFareInput(""); reset(); };

  if (card) return (
    <div className="cm-fade" style={{ maxWidth: 560, margin: "0 auto" }}>
      <div style={{ background: theme.cardBg, border: `1px solid ${theme.success}55`, borderRadius: 12, padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 }}>
          <span style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", display: "inline-flex", alignItems: "center", gap: 8 }}><Icon name="train" size={15}/>{card.dates.length > 1 ? `${card.dates.length} journeys saved` : "Journey saved"}</span>
          <span style={{ fontSize: 10.5, color: theme.textMuted }}>{card.dates.length === 1 ? card.dates[0] : ""}</span>
        </div>
        {card.purpose && <p>Purpose: {card.purpose}</p>}
        {[["Outbound", card.legs, theme.primary], ["Return", card.back || [], theme.accent]].map(([label, list, dot]) => list.length === 0 ? null : (
          <div key={label} style={{ marginBottom: 12 }}>
            {card.round && <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, color: theme.textDim, marginBottom: 2 }}>{label}</div>}
            {list.map((l, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "14px 1fr auto", gap: 10, alignItems: "center", padding: "9px 0", borderBottom: i < list.length - 1 ? `1px solid ${theme.cardBorder}` : "none" }}>
                <span style={{ display: "flex", justifyContent: "center" }}><span style={{ width: 8, height: 8, borderRadius: 8, background: dot, display: "block" }}/></span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.route || `${l.from} → ${l.to}`}</span>
                  <span style={{ display: "block", fontSize: 10.5, color: theme.textDim }}>{card.hasPaidFare ? "Fare paid" : <>Leg {i + 1}{l.km != null ? ` · ${l.km} km` : ""}{l.source === "manual" ? " · manual" : l.source === "cache" ? " · cached" : l.source === "confirmed" ? " · confirmed" : " · live"}</>}</span>
                </span>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{fmt(l.amount)}</span>
              </div>
            ))}
          </div>
        ))}
        <div style={{ background: theme.inputBg, borderRadius: 10, padding: "11px 13px" }}>
          {(card.round || card.dates.length > 1) && card.dates.map(day => (
            <div key={day} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: theme.text, marginBottom: 6 }}>
              <span>{day}{card.round && <> → {card.returnDates[day] || day}</>}</span>
              <span>{fmt(card.oneWay)}{card.round && <> + {fmt(card.returnFare)}</>}</span>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600, color: theme.textMuted }}>Total{card.dates.length === 1 && !card.hasPaidFare && <> · {card.legs.length + (card.back ? card.back.length : 0)} leg{card.legs.length + (card.back ? card.back.length : 0) === 1 ? "" : "s"}</>}</span>
            <span style={{ fontSize: 21, fontWeight: 700, color: "#fff" }}>{fmt(card.total)}</span>
          </div>
        </div>
        <div style={{ fontSize: 11.5, color: theme.success, fontWeight: 600, marginTop: 10 }}>✓ {card.dates.length === 1 ? "Added to expenses as one Transportation entry" : `Added ${card.dates.length} Transportation entries`}</div>
        {card.queued && <div role="status" style={{ fontSize: 12, color: theme.textMuted, marginTop: 5 }}>Saved on this device · pending sync</div>}
        {bookMsg && bookMsg.kind === "ok" && <div style={{ fontSize: 11, color: theme.textDim, marginTop: 4 }}>Fare book updated — these legs autofill next time.</div>}
        {bookMsg && bookMsg.kind === "error" && (
          <div style={{ marginTop: 8, borderRadius: 9, background: theme.danger + "14", border: `1px solid ${theme.danger}44`, padding: "9px 11px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: theme.danger, marginBottom: 3 }}>Fare book could not be updated</div>
            {bookMsg.lines.map((l, i) => <div key={i} style={{ fontSize: 10.5, color: theme.textDim }}>{l}</div>)}
            <div style={{ fontSize: 10.5, color: theme.textDim, marginTop: 3 }}>The expense itself saved fine. If this mentions a missing table, run migrations/006_fare_book.sql.</div>
          </div>
        )}
        {bookMsg && bookMsg.kind === "clash" && (
          <div style={{ marginTop: 8, borderRadius: 9, background: theme.warning + "14", border: `1px solid ${theme.warning}44`, padding: "9px 11px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: theme.warning, marginBottom: 3 }}>Fare book left unchanged for {bookMsg.lines.length} leg{bookMsg.lines.length === 1 ? "" : "s"}</div>
            {bookMsg.lines.map((l, i) => <div key={i} style={{ fontSize: 10.5, color: theme.textDim }}>{l}</div>)}
            <div style={{ fontSize: 10.5, color: theme.textDim, marginTop: 3 }}>Those rows are verified, so nothing was overwritten — correct them in Settings → Fare book if the fare really changed.</div>
          </div>
        )}
        <button onClick={startNew} style={{ width: "100%", marginTop: 12, padding: "11px", borderRadius: 10, border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.text, cursor: "pointer", fontFamily: "inherit", fontSize: 12.5, fontWeight: 700 }}>Plan another journey</button>
      </div>
      {modals}
    </div>
  );

  return (
    <div className="cm-fade" style={{ maxWidth: 560, margin: "0 auto" }}>

      <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
          <span style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", display: "inline-flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" }}><Icon name="train" size={15}/>Transit journey</span>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          <button onClick={() => setRound((r) => !r)} aria-pressed={round} title="Include a return journey with its own date and fare" style={{ border: `1px solid ${round ? theme.primary : theme.cardBorder}`, background: round ? theme.primaryGlow : theme.inputBg, color: round ? "#fff" : theme.textMuted, borderRadius: 9, padding: "5px 9px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "inherit", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}><Icon name="repeat" size={13}/>Round trip</button>
          <button onClick={reverse} title="Reverse the whole journey" style={{ border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.textMuted, borderRadius: 9, padding: "5px 9px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "inherit", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}><Icon name="swap" size={13}/>Reverse</button>
          </div>
        </div>
        <div style={{ fontSize: 11, color: theme.textDim, marginBottom: 12 }}>Choose your stations, then enter the fare you paid or calculate an estimate.</div>
        <fieldset disabled={savingTrip} style={{ border: 0, padding: 0, margin: "0 0 12px", minWidth: 0 }}>
          <legend style={{ ...labelStyle, display: "flex", alignItems: "center", gap: 5 }}><Icon name="calendar" size={14}/>{round ? "Outward travel dates" : "Travel dates"}</legend>
          <div style={{ display: "flex", gap: 6 }}>
            {[["single", "Single day"], ["multiple", "Multiple days"]].map(([mode, label]) => (
              <button type="button" key={mode} aria-expanded={calendarMode === mode}
                onClick={() => setCalendarMode(calendarMode === mode ? null : mode)}
                style={{ ...pillish((calendarMode || (multiple ? "multiple" : "single")) === mode, theme), flex: 1, minHeight: 44, fontSize: 13 }}>
                {label}
              </button>
            ))}
          </div>
          {calendarMode && <div style={{ marginTop: 6 }}>
            <AddCalSheet key={calendarMode} dates={dates} setDates={selectDates}
              today={dateOfIso(ymdToday())} yest={addDays(dateOfIso(ymdToday()), -1)} openingDate={dateOfIso(dates[0])}
              theme={theme} C={{ text: theme.text, muted: theme.textMuted, dim: theme.textDim, card: theme.cardBg, border: theme.cardBorder, input: theme.inputBg }}
              chip={on => pillish(on, theme)} single={calendarMode === "single"} uniqueDays={calendarMode === "multiple"}
              initialCounts={Object.fromEntries((chosenDates || []).map(day => [day, 1]))}
              confirmLabel={calendarMode === "single" ? "Done" : "Use these days"}
              onConfirm={counts => selectDates(Object.keys(counts).sort())} onClose={() => setCalendarMode(null)}/>
            {calendarMode === "multiple" && <button type="button" style={{ ...pillish(false, theme), marginTop: 4 }} onClick={() => setCalendarMode(null)}>Cancel selection</button>}
          </div>}
          <div aria-live="polite" style={{ color: theme.text, fontSize: 12, marginTop: 6 }}>{dates.join(" · ")}</div>
          {round && dates.map(day => (
            <label key={day} style={{ ...labelStyle, marginTop: 6 }}>{multiple ? `Return for ${day}` : "Return date"}
              <input aria-label={multiple ? `Return date for ${day}` : "Return date"} type="date" min={day} value={returnDates[day] || day}
                onChange={e => setReturnDates(current => ({ ...current, [day]: e.target.value }))} style={{...inputStyle,colorScheme:"dark"}}/>
            </label>
          ))}
        </fieldset>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
          {stops.map((s, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "42px minmax(0,1fr) auto", gap: 8, alignItems: "center" }}>
              <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: i === 0 ? theme.primary : i === stops.length - 1 ? theme.accent : theme.textMuted }}>{i === 0 ? "From" : i === stops.length - 1 ? "To" : "Via " + i}</span>
              <button type="button" aria-label={`Choose ${i === 0 ? "from" : i === stops.length - 1 ? "to" : "transfer"} station`} aria-haspopup="dialog" onClick={() => setStationPicker(i)} style={{...inputStyle,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,minHeight:58,textAlign:"left",cursor:"pointer",fontFamily:"inherit",padding:"10px 12px"}}>
                <span style={{minWidth:0}}><span style={{display:"block",fontSize:15,fontWeight:600,color:s ? theme.text : theme.textMuted,overflowWrap:"anywhere"}}>{s || "Choose station"}</span><span style={{display:"block",fontSize:10.5,color:theme.textMuted,marginTop:3}}>Choose line or search station</span></span>
                <span aria-hidden="true" style={{color:theme.primary,fontSize:18}}>⌄</span>
              </button>
              <button onClick={() => removeStop(i)} disabled={stops.length <= 2} title="Remove stop" style={{ border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.textMuted, width: 36, height: 41, borderRadius: 10, cursor: stops.length <= 2 ? "not-allowed" : "pointer", opacity: stops.length <= 2 ? 0.35 : 1, fontFamily: "inherit", fontSize: 16, lineHeight: 1 }}>×</button>
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
          <button onClick={addStop} style={{ padding: "9px", borderRadius: 10, border: `1px dashed ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 600, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Icon name="add" size={13}/>Add transfer stop</button>
          <button onClick={suggest} disabled={!canSuggest || suggBusy} title="Look up where you change trains between From and To" style={{ padding: "9px", borderRadius: 10, border: `1px dashed ${canSuggest ? theme.primary + "88" : theme.cardBorder}`, background: "transparent", color: canSuggest ? theme.primary : theme.textMuted, cursor: canSuggest && !suggBusy ? "pointer" : "not-allowed", opacity: canSuggest ? 1 : 0.5, fontFamily: "inherit", fontSize: 12, fontWeight: 600, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Icon name="zap" size={13}/>{suggBusy ? "Finding route…" : "Suggest transfers"}</button>
        </div>
        {sugg && (
          <div className="cm-slide-in" style={{ borderRadius: 10, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${sugg.note ? theme.cardBorder : theme.primary + "55"}`, padding: "11px 13px", marginBottom: 10 }}>
            {sugg.note ? (
              <div style={{ fontSize: 11.5, color: theme.textDim, lineHeight: 1.5 }}>{sugg.note}</div>
            ) : sugg.vias.length === 0 ? (
              <div style={{ fontSize: 12, color: "#fff", fontWeight: 600 }}>Direct — no transfer needed <span style={{ fontWeight: 400, color: theme.textDim, fontSize: 11 }}>{sugg.summary && `· ${sugg.summary}`}</span></div>
            ) : (
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: theme.textMuted, marginBottom: 6 }}>Suggested route · {sugg.vias.length} transfer{sugg.vias.length === 1 ? "" : "s"}</div>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 5, marginBottom: 4 }}>
                  {[endA, ...sugg.vias, endB].map((s, i, arr) => (
                    <React.Fragment key={i}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: i === 0 || i === arr.length - 1 ? "#fff" : theme.primary, background: i === 0 || i === arr.length - 1 ? "transparent" : theme.primary + "22", border: i === 0 || i === arr.length - 1 ? "none" : `1px solid ${theme.primary}44`, borderRadius: 7, padding: i === 0 || i === arr.length - 1 ? 0 : "2px 7px" }}>{s}</span>
                      {i < arr.length - 1 && <span style={{ color: theme.textDim, fontSize: 10 }}>→</span>}
                    </React.Fragment>
                  ))}
                </div>
                {sugg.summary && <div style={{ fontSize: 10.5, color: theme.textDim, marginBottom: 8 }}>{sugg.summary}</div>}
                <button onClick={applySugg} style={{ width: "100%", padding: "8px", borderRadius: 9, border: "none", background: theme.primaryGlow, color: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 700 }}>Use this route — fill {sugg.vias.length} via stop{sugg.vias.length === 1 ? "" : "s"}</button>
              </div>
            )}
          </div>
        )}
        <div style={{display:"grid", gap:8, marginBottom:10}}>
          <label style={labelStyle}>Purpose of travel (optional)
            <input aria-label="Purpose of travel" value={purpose} placeholder="e.g. Commute to work" onChange={e => setPurpose(e.target.value)} style={inputStyle}/>
          </label>
        </div>
        <label style={{ display: "block", marginBottom: 10 }}>
          <span style={{ display: "block", marginBottom: 5, color: theme.text, fontWeight: 600, fontSize: 13 }}>{round ? "Outward fare paid" : "Fare paid"} ({CUR.symbol})</span>
          <input type="text" inputMode="numeric" aria-label={round ? "Outward fare paid" : "Fare paid"} disabled={!canCalc || savingTrip} value={paidFareInput}
            placeholder={canCalc ? "Amount for the whole outward journey" : "Choose stations first"}
            onChange={e => setPaidFareInput(e.target.value.normalize("NFKC").trim())}
            style={{ ...inputStyle, minHeight: 44, fontSize: 16 }}/>
        </label>
        {!hasPaidFare && <button onClick={calc} disabled={!canCalc || busy} style={{ width: "100%", padding: "11px", borderRadius: 10, border: "none", cursor: canCalc && !busy ? "pointer" : "not-allowed", fontSize: 13, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: `linear-gradient(135deg,${theme.primary},${theme.accent})`, opacity: canCalc && !busy ? 1 : 0.5 }}>{busy ? "Looking up legs…" : `Calculate ${Math.max(stops.length - 1, 1)} leg${stops.length - 1 === 1 ? "" : "s"}`}</button>}

        {(hasPaidFare || legs.length > 0) && (
          <div className="cm-slide-in" style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            {!hasPaidFare && legs.map((r, i) => (
              <div key={i} style={{ borderRadius: 10, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${r && r.error && !r.miss ? theme.warning + "55" : theme.cardBorder}`, padding: "11px 13px" }}>
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}>{legPairs[i][0]} → {legPairs[i][1]}</span>
                  {r && !r.error ? (
                    <span style={{ fontSize: 10, fontWeight: 700, color: fareTone(r, theme), background: `${fareTone(r, theme)}18`, border: `1px solid ${fareTone(r, theme)}44`, borderRadius: 8, padding: "2px 7px" }}>{fareSourceLabel(r)}</span>
                  ) : (
                    <span style={{ fontSize: 10, fontWeight: 700, color: r && r.miss ? theme.textMuted : theme.warning }}>MANUAL</span>
                  )}
                </div>
                {r && !r.error ? (
                  <div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 18, fontWeight: 700, color: overridden(manual[i]) ? theme.textDim : "#fff", textDecoration: overridden(manual[i]) ? "line-through" : "none" }}>{fmt(r.fare_ic)}</span>
                      {overridden(manual[i]) && <span style={{ fontSize: 18, fontWeight: 700, color: "#fff" }}>{fmt(parseInt(manual[i], 10))}</span>}
                      <span style={{ fontSize: 10.5, color: theme.textMuted }}>{r.fare_ticket != null && `Ticket ${fmt(r.fare_ticket)} · `}{(pickedRoute(i) ? pickedRoute(i).km : r.distance_km) != null && `${pickedRoute(i) ? pickedRoute(i).km : r.distance_km} km`}</span>
                    </div>
                    {legRoutes[i] && legRoutes[i].length > 0 && (() => { const rs = legRoutes[i], cur = rs[routePick[i] || 0]; return (
                      <div style={{ marginTop: 6 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 10.5, color: theme.textDim }}>
                          <span>{cur.lines.map(jrLineName).join(" → ")}{cur.changes.length ? ` · change at ${cur.changes.join(", ")}` : ""}</span>
                          {routePick[i] != null && <span style={{ fontSize: 9.5, fontWeight: 700, color: theme.primary, letterSpacing: 0.4 }}>CHOSEN</span>}
                          {rs.length > 1 && <button onClick={() => setRouteOpen((o) => ({ ...o, [i]: !o[i] }))} style={{ border: "none", background: "transparent", color: theme.primary, cursor: "pointer", fontFamily: "inherit", fontSize: 11, fontWeight: 700, padding: 0 }}>{routeOpen[i] ? "Hide routes" : `${rs.length - 1} other route${rs.length - 1 === 1 ? "" : "s"}`}</button>}
                        </div>
                        {r.source === "calc" && cur.fare_ic != null && cur.fare_ic !== r.fare_ic && <div style={{ fontSize: 10.5, color: theme.textMuted, marginTop: 3, lineHeight: 1.45 }}>This route is {fmt(cur.fare_ic)} on paper — IC gates charge the shortest route ({r.distance_km} km), so the fare stays {fmt(r.fare_ic)}.</div>}
                        {routeOpen[i] && (
                          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6 }}>
                            {rs.map((c, j) => { const on = j === (routePick[i] || 0); return (
                              <button key={c.key} onClick={() => { setRoutePick((p) => ({ ...p, [i]: j })); setRouteOpen((o) => ({ ...o, [i]: false })); }} style={{ textAlign: "left", padding: "8px 10px", minHeight: 44, borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "inherit", background: on ? theme.primaryGlow : theme.cardBg, boxShadow: on ? "none" : `inset 0 0 0 1px ${theme.cardBorder}`, color: on ? "#fff" : theme.text, fontSize: 11.5 }}>
                                <div style={{ fontWeight: 600 }}>{routeLabel(c)}</div>
                                <div style={{ fontSize: 10.5, opacity: 0.8, marginTop: 1 }}>{c.km} km{c.fare_ic != null ? ` · ${fmt(c.fare_ic)}` : ""} · {c.transfers === 0 ? "no change" : `${c.transfers} change${c.transfers === 1 ? "" : "s"}`}</div>
                              </button>); })}
                          </div>
                        )}
                      </div>); })()}
                    {correcting[i] ? (
                      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                        <input type="number" inputMode="numeric" autoFocus value={manual[i] || ""} onChange={(e) => setManual((m) => ({ ...m, [i]: e.target.value }))} placeholder={CUR.symbol + " fare actually charged"} style={{ ...inputStyle, fontSize: 13, fontWeight: 600, flex: 1 }}/>
                        <button onClick={() => { setCorrecting((c) => ({ ...c, [i]: false })); setManual((m) => { const n = { ...m }; delete n[i]; return n; }); }} style={{ border: `1px solid ${theme.cardBorder}`, background: theme.cardBg, color: theme.textMuted, borderRadius: 9, padding: "0 12px", cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, fontWeight: 600 }}>Cancel</button>
                      </div>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                        {r.source === "book" && !r.verified && <span style={{ fontSize: 10.5, color: theme.textDim }}>Unverified — saving this journey confirms it</span>}
                        <button onClick={() => setCorrecting((c) => ({ ...c, [i]: true }))} style={{ border: "none", background: "transparent", color: theme.primary, cursor: "pointer", fontFamily: "inherit", fontSize: 11, fontWeight: 700, padding: 0 }}>Charged something else?</button>
                      </div>
                    )}
                  </div>
                ) : (
                  <React.Fragment>
                    <div style={{ fontSize: 10.5, color: theme.textDim, marginTop: 3, lineHeight: 1.45 }}>{(r && r.reason) || "New pair"} — type it once and this leg autofills next time</div>
                    <input type="number" inputMode="numeric" value={manual[i] || ""} onChange={(e) => setManual((m) => ({ ...m, [i]: e.target.value }))} placeholder={CUR.symbol + " IC fare"} style={{ ...inputStyle, fontSize: 13.5, fontWeight: 600, marginTop: 6 }}/>
                  </React.Fragment>
                )}
              </div>
            ))}
            {!hasPaidFare && direct && legSum != null && direct.fare_ic !== legSum && (
              <div style={{ borderRadius: 10, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.primary}55`, padding: "11px 13px" }}>
                <div style={{ fontSize: 11.5, color: "#fff", fontWeight: 600, marginBottom: 2 }}>Book has a direct fare for {clean[0]} → {clean[clean.length - 1]}: {fmt(direct.fare_ic)}</div>
                <div style={{ fontSize: 10.5, color: theme.textDim, marginBottom: 8 }}>{direct.fare_ic < legSum
                  ? `The legs add up to ${fmt(legSum)} — ${fmt(legSum - direct.fare_ic)} more. A through-fare on one operator is usually cheaper than the sum of hops.`
                  : `The legs add up to ${fmt(legSum)}, which is ${fmt(direct.fare_ic - legSum)} less than the direct fare. Worth a check: the direct row may be stale, or this route may cross operators.`}</div>
                <button onClick={() => setUseDirect((v) => !v)} style={{ width: "100%", padding: "8px", borderRadius: 9, border: "none", background: useDirect ? theme.primaryGlow : theme.cardBg, boxShadow: useDirect ? "none" : `inset 0 0 0 1px ${theme.cardBorder}`, color: useDirect ? "#fff" : theme.text, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 700 }}>{useDirect ? `Using direct fare · ${fmt(direct.fare_ic)}` : `Use direct fare instead (${fmt(direct.fare_ic)})`}</button>
              </div>
            )}
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "4px 2px" }}>
              <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600, color: theme.textMuted }}>{multiple ? "Fare per day" : "Journey total"}{round ? " · round trip" : ""}{!hasPaidFare && useDirect ? " · direct" : ""}</span>
              <span style={{ fontSize: 20, fontWeight: 700, color: total != null ? "#fff" : theme.textDim }}>{total != null ? fmt(total) : "—"}{round && total != null ? <span style={{ fontSize: 11, fontWeight: 600, color: theme.textMuted }}> ({fmt(oneWay)} + {fmt(returnFare)})</span> : null}</span>
            </div>
            <div>
              {round && <div style={{background:theme.inputBg,borderRadius:10,padding:12,marginBottom:10}}>
                <div style={{fontSize:12,fontWeight:600,color:theme.text,marginBottom:8}}>Return journey · {reverseJourney(clean.join(" → "))}</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>

                  <label style={labelStyle}>Return fare<input aria-label="Return fare" type="number" inputMode="numeric" min="1" step="1" value={returnFareInput} placeholder={oneWay == null ? "" : String(oneWay)} onChange={e => setReturnFareInput(e.target.value)} style={inputStyle}/></label>
                </div>
                <div style={{fontSize:11,color:theme.textMuted,marginTop:7}}>Leave the fare blank to use the outward fare. You can return on a later date.</div>
              </div>}
              {!round && <div style={{fontSize:11,color:theme.textMuted,marginBottom:8}}>Returning later? Save this journey now, then choose Add return journey in History.</div>}
              {tripError && <div role="alert" style={{fontSize:11,color:theme.warning,marginBottom:8}}>{tripError}</div>}
              <button onClick={save} disabled={!canSave} style={{ width: "100%", padding: "11px", borderRadius: 10, border: "none", cursor: canSave ? "pointer" : "not-allowed", fontSize: 13, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: `linear-gradient(135deg,${theme.primary},${theme.accent})`, opacity: canSave ? 1 : 0.5 }}>{savingTrip ? "Saving…" : multiple ? `Add ${dates.length} ${round ? "round trips" : "journeys"}` : `Add ${round ? "round trip" : "journey"} as expense`}{total != null ? ` · ${fmt(total * dates.length)}` : ""}</button>
            </div>
          </div>
        )}
      </div>

      {recentTrips.length > 0 && legs.length === 0 && !hasPaidFare && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 10.5, color: theme.textDim, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600, marginBottom: 6 }}>Recent journeys · tap to reload</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {recentTrips.map((e) => (
              <button key={e.id} onClick={() => { setStops(e.shop.split("→").map((p) => p.trim())); reset(); }} style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left", width: "100%", padding: "10px 12px", borderRadius: 10, border: `1px solid ${theme.cardBorder}`, background: theme.cardBg, cursor: "pointer", fontFamily: "inherit" }}>
                <Icon name="train" size={14} style={{ color: theme.textMuted, flexShrink: 0 }}/>
                <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.shop}</span>
                <span style={{ fontSize: 11.5, color: theme.textMuted, whiteSpace: "nowrap" }}>{fmt(e.amount)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {stationPicker != null && <StationPicker key={stationPicker} title={stationPicker === 0 ? "From" : stationPicker === stops.length - 1 ? "To" : "Transfer"} value={stops[stationPicker]} stations={stations} recent={recentStations} initialLine={stationLine} onClose={() => setStationPicker(null)} onChoose={(name, lineId) => { setStop(stationPicker, name); setStationLine(lineId); setStationPicker(null); }}/>}
      {modals}
    </div>
  );
}

// ═══ FARE BOOK — audit + maintenance surface (Settings → Fare book) ═══
// The point of this screen is verification: unverified rows sort to the top
// so the list is a shrinking to-do, not a wall of every fare you ever paid.
function FareBookView() {
  const { theme, inputStyle, supabase } = useTheme();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("unverified");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null); // row id being edited
  const [draft, setDraft] = useState({});
  const [adding, setAdding] = useState(false);
  const [newRow, setNewRow] = useState({ from: "", to: "", fare: "", ticket: "", operator: "", verified: true });
  const [tariff, setTariff] = useState(false);   // tariff-band reference panel
  const [bands, setBands] = useState(null);      // published operator bands
  const [importing, setImporting] = useState(false);
  const [csv, setCsv] = useState("");
  const [toast, setToast] = useState(null);
  const say = (msg, bad) => { setToast({ msg, bad }); setTimeout(() => setToast(null), 2600); };

  const load = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from("cost_management_fare_book").select("*").order("verified", { ascending: true }).order("pair_a", { ascending: true });
      if (error) throw error;
      setRows(data || []);
    } catch (e) { setRows(null); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);
  // Loaded lazily: the reference table is only useful when you open it.
  useEffect(() => {
    if (!tariff || bands) return;
    (async () => {
      try {
        const { data, error } = await supabase.from("cost_management_fare_bands").select("*").order("operator").order("km_from");
        setBands(error ? [] : (data || []));
      } catch (e) { setBands([]); }
    })();
  }, [tariff]);

  const shown = useMemo(() => {
    if (!rows) return [];
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "unverified" && r.verified) return false;
      if (filter === "verified" && !r.verified) return false;
      if (!needle) return true;
      return (r.pair_a + " " + r.pair_b + " " + (r.operator || "")).toLowerCase().includes(needle);
    });
  }, [rows, filter, q]);

  const counts = useMemo(() => ({ all: rows ? rows.length : 0, unverified: rows ? rows.filter((r) => !r.verified).length : 0, verified: rows ? rows.filter((r) => r.verified).length : 0 }), [rows]);

  const patch = async (row, fields) => {
    const { error } = await supabase.from("cost_management_fare_book").update(fields).eq("id", row.id);
    if (error) say(error.message, true); else { setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, ...fields } : r))); }
  };
  const remove = async (row) => {
    if (!window.confirm(`Delete ${row.pair_a} ↔ ${row.pair_b} from the fare book?`)) return;
    const { error } = await supabase.from("cost_management_fare_book").delete().eq("id", row.id);
    if (error) say(error.message, true); else { setRows((rs) => rs.filter((r) => r.id !== row.id)); say("Deleted"); }
  };
  const saveEdit = async (row) => {
    const fare = parseInt(draft.fare_ic, 10);
    if (!Number.isInteger(fare) || fare <= 0) { say("Enter a fare", true); return; }
    const tk = parseInt(draft.fare_ticket, 10);
    await patch(row, { fare_ic: fare, fare_ticket: Number.isInteger(tk) && tk > 0 ? tk : null, operator: draft.operator || "", notes: draft.notes || "", verified: !!draft.verified });
    setEditing(null); say("Saved");
  };
  const addRow = async () => {
    const tk = parseInt(newRow.ticket, 10);
    const w = await fareBookSave(supabase, newRow.from, newRow.to, newRow.fare, { origin: "manual", ticket: Number.isInteger(tk) && tk > 0 ? tk : null, operator: newRow.operator, verified: newRow.verified });
    if (!w || w.status === "error") { say((w && w.reason) || "Fare book write failed", true); return; }
    // fareBookSave only writes the IC fare on an existing row; carry the ticket fare too.
    if (w.status !== "created" && Number.isInteger(tk) && tk > 0 && w.id) await supabase.from("cost_management_fare_book").update({ fare_ticket: tk }).eq("id", w.id);
    setNewRow({ from: "", to: "", fare: "", ticket: "", operator: "", verified: true }); setAdding(false); load();
    say(w.status === "clash" ? "That pair is already verified at a different fare" : "Added");
  };

  // CSV: "From,To,Fare[,Operator]" per line — paste straight from a sheet.
  const runImport = async () => {
    const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let ok = 0, bad = 0, firstErr = "";
    for (const line of lines) {
      const p = line.split(",").map((s) => s.trim());
      if (p.length < 3 || /^from$/i.test(p[0])) { if (!/^from$/i.test(p[0])) bad++; continue; }
      const w = await fareBookSave(supabase, p[0], p[1], p[2], { origin: "imported", operator: p[3] || "", verified: false });
      if (w && w.status !== "error") ok++; else { bad++; if (!firstErr) firstErr = (w && w.reason) || "write failed"; }
    }
    setCsv(""); setImporting(false); load();
    say(`Imported ${ok} row${ok === 1 ? "" : "s"}${bad ? ` · ${bad} skipped (${firstErr})` : ""}`, bad > 0 && ok === 0);
  };
  const exportCsv = () => {
    const body = ["From,To,Fare,Operator,Verified,Ticket", ...(rows || []).map((r) => [r.pair_a, r.pair_b, r.fare_ic, r.operator || "", r.verified ? "yes" : "no", r.fare_ticket ?? ""].join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "fare-book.csv"; a.click(); URL.revokeObjectURL(url);
  };

  const chip = (id, label, n) => (
    <button key={id} onClick={() => setFilter(id)} style={{ padding: "5px 11px", borderRadius: 8, border: `1px solid ${filter === id ? theme.primary : theme.cardBorder}`, background: filter === id ? theme.primaryGlow : "transparent", color: filter === id ? "#fff" : theme.textMuted, cursor: "pointer", fontFamily: "inherit", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>{label} {n}</button>
  );

  if (rows === null) return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.warning}44`, borderRadius: 14, padding: "20px 16px" }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 6 }}>Fare book table not found</div>
      <div style={{ fontSize: 11.5, color: theme.textDim }}>Run <code style={{ background: theme.inputBg, padding: "1px 5px", borderRadius: 4 }}>migrations/006_fare_book.sql</code> in the Supabase SQL editor, then reload.</div>
    </div>
  );

  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 16 }}>
      {toast && <div style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 999, padding: "10px 20px", borderRadius: 10, fontSize: 12, fontWeight: 600, background: toast.bad ? theme.danger : theme.success, color: "#fff" }}>{toast.msg}</div>}
      <p style={{ fontSize: 11, color: theme.textDim, marginTop: 0, marginBottom: 10 }}>Your own fare table — the first place the journey builder looks. Fares are symmetric, so each row answers both directions. Unverified rows are listed first; confirm one by travelling the leg again, or edit it here.</p>
      <div style={{ borderRadius: 9, background: theme.warning + "12", border: `1px solid ${theme.warning}33`, padding: "8px 11px", marginBottom: 12 }}>
        <div style={{ fontSize: 10.5, color: theme.textMuted, lineHeight: 1.55 }}><strong style={{ color: theme.warning }}>JR fares are computed, not guessed</strong> — the engine reads the published 幹線 band table effective 14 Mar 2026 (the revision that abolished the cheaper “electric-specific section” and “within the Yamanote loop” categories) against station kilometrage, and checks the surviving 特定区間 corridors first. A row in this book always beats the engine, so correcting one here makes the correction permanent. Metro and Toei fares were unaffected by the revision.</div>
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {chip("unverified", "To verify", counts.unverified)}
        {chip("verified", "Verified", counts.verified)}
        {chip("all", "All", counts.all)}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a station…" style={{ ...inputStyle, marginBottom: 10 }}/>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginBottom: 12 }}>
        <button onClick={() => { setAdding((v) => !v); setImporting(false); }} style={{ padding: "8px", borderRadius: 9, border: `1px solid ${theme.cardBorder}`, background: adding ? theme.primaryGlow : theme.inputBg, color: adding ? "#fff" : theme.text, cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, fontWeight: 600 }}>Add fare</button>
        <button onClick={() => { setImporting((v) => !v); setAdding(false); }} style={{ padding: "8px", borderRadius: 9, border: `1px solid ${theme.cardBorder}`, background: importing ? theme.primaryGlow : theme.inputBg, color: importing ? "#fff" : theme.text, cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, fontWeight: 600 }}>Import CSV</button>
        <button onClick={exportCsv} style={{ padding: "8px", borderRadius: 9, border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.text, cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, fontWeight: 600 }}>Export</button>
      </div>

      <button onClick={() => setTariff((v) => !v)} style={{ width: "100%", padding: "8px", borderRadius: 9, border: `1px solid ${theme.cardBorder}`, background: tariff ? theme.primaryGlow : "transparent", color: tariff ? "#fff" : theme.textMuted, cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, fontWeight: 600, marginBottom: 12, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Icon name="train" size={13}/>{tariff ? "Hide" : "Show"} published fare bands</button>

      {tariff && (
        <div className="cm-slide-in" style={{ borderRadius: 10, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, padding: 12, marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: theme.textDim, marginBottom: 10 }}>Operator distance bands, from published tariffs. Look up your leg's distance, read the fare, then verify it at the gate. Metro/Toei only — JR East prices by trunk-line distance with no fixed short table.</div>
          {bands === null ? (
            <div style={{ fontSize: 11.5, color: theme.textDim, padding: "8px 0" }}>Loading…</div>
          ) : bands.length === 0 ? (
            <div style={{ fontSize: 11.5, color: theme.textDim }}>No bands stored. Run <code style={{ background: theme.cardBg, padding: "1px 5px", borderRadius: 4 }}>migrations/007_tokyo_fare_seed.sql</code> to load them.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[...new Set(bands.map((b) => b.operator))].map((op) => (
                <div key={op}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: theme.primary, marginBottom: 5 }}>{op}</div>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    {bands.filter((b) => b.operator === op).map((b) => {
                      // Read from an explicit column, never parsed out of
                      // the note prose: "Top published denomination" is a
                      // published fare that no sensible /^published/ test
                      // would match. The fallback only covers a table made
                      // by an older copy of 007 that predates the column.
                      const quoted = b.quoted != null ? b.quoted : !/structure|confirm at gate/i.test(b.source_note || "");
                      return (
                      <div key={b.id} style={{ display: "grid", gridTemplateColumns: "8px 1fr auto auto", gap: 9, alignItems: "baseline", padding: "6px 0", borderBottom: `1px solid ${theme.cardBorder}` }}>
                        <span title={quoted ? "Published tariff" : "Structural — not a published quote"} style={{ width: 7, height: 7, borderRadius: 7, background: quoted ? theme.success : theme.warning, display: "block", transform: "translateY(-1px)" }}/>
                        <span style={{ minWidth: 0 }}>
                          <span style={{ display: "block", fontSize: 11.5, color: theme.textMuted }}>{b.km_to == null ? `${b.km_from} km +` : `${b.km_from}–${b.km_to} km`}</span>
                          {b.source_note && <span style={{ display: "block", fontSize: 10, color: quoted ? theme.textDim : theme.warning }}>{b.source_note}</span>}
                        </span>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{yen(b.fare_ic)}</span>
                        <span style={{ fontSize: 10.5, color: theme.textDim, whiteSpace: "nowrap" }}>{b.fare_ticket != null ? `ticket ${yen(b.fare_ticket)}` : ""}</span>
                      </div>
                    );})}
                  </div>
                </div>
              ))}
              <div style={{ fontSize: 10, color: theme.textDim, lineHeight: 1.5 }}>Always shown in yen — these are Japanese operator tariffs, not amounts in your selected currency. IC fares are charged to the single yen and sit just under the paper price, which rounds up to the nearest ¥10. An amber dot marks a band that is structural rather than individually quoted.</div>
            </div>
          )}
        </div>
      )}

      {adding && (
        <div className="cm-slide-in" style={{ borderRadius: 10, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, padding: 12, marginBottom: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <input list="cm-stations" value={newRow.from} onChange={(e) => setNewRow({ ...newRow, from: e.target.value })} placeholder="From station" style={inputStyle}/>
            <input list="cm-stations" value={newRow.to} onChange={(e) => setNewRow({ ...newRow, to: e.target.value })} placeholder="To station" style={inputStyle}/>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <input type="number" inputMode="numeric" value={newRow.fare} onChange={(e) => setNewRow({ ...newRow, fare: e.target.value })} placeholder={CUR.symbol + " IC fare"} style={inputStyle}/>
            <input type="number" inputMode="numeric" value={newRow.ticket} onChange={(e) => setNewRow({ ...newRow, ticket: e.target.value })} placeholder={CUR.symbol + " ticket fare"} style={inputStyle}/>
          </div>
          <input value={newRow.operator} onChange={(e) => setNewRow({ ...newRow, operator: e.target.value })} placeholder="Operator (optional)" style={inputStyle}/>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: theme.textMuted, cursor: "pointer" }}>
            <input type="checkbox" checked={newRow.verified} onChange={(e) => setNewRow({ ...newRow, verified: e.target.checked })}/>I have checked this fare myself
          </label>
          <button onClick={addRow} style={{ padding: "10px", borderRadius: 9, border: "none", background: `linear-gradient(135deg,${theme.primary},${theme.accent})`, color: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: 12.5, fontWeight: 700 }}>Add to fare book</button>
        </div>
      )}

      {importing && (
        <div className="cm-slide-in" style={{ borderRadius: 10, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, padding: 12, marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: theme.textDim, marginBottom: 6 }}>One row per line: <code>From,To,Fare,Operator</code>. Imported rows land unverified.</div>
          <textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={6} placeholder={"Nishi-Funabashi,Shinjuku,482,JR East\nMotoyawata,Otemachi,314,Toei"} style={{ ...inputStyle, height: "auto", fontFamily: "ui-monospace,monospace", fontSize: 11.5, resize: "vertical", marginBottom: 8 }}/>
          <button onClick={runImport} disabled={!csv.trim()} style={{ width: "100%", padding: "10px", borderRadius: 9, border: "none", background: `linear-gradient(135deg,${theme.primary},${theme.accent})`, color: "#fff", cursor: csv.trim() ? "pointer" : "not-allowed", opacity: csv.trim() ? 1 : 0.5, fontFamily: "inherit", fontSize: 12.5, fontWeight: 700 }}>Import</button>
        </div>
      )}

      {loading ? (
        <div style={{ fontSize: 12, color: theme.textDim, padding: "18px 0", textAlign: "center" }}>Loading…</div>
      ) : shown.length === 0 ? (
        <div style={{ padding: "22px 12px", textAlign: "center" }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "#fff", marginBottom: 4 }}>{counts.all === 0 ? "Fare book is empty" : filter === "unverified" ? "Nothing left to verify" : "No matches"}</div>
          <div style={{ fontSize: 11, color: theme.textDim }}>{counts.all === 0 ? "It fills itself as you log journeys — every fare you type is remembered." : filter === "unverified" ? "Every fare in the book has been checked." : "Try a different search."}</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {shown.map((r) => editing === r.id ? (
            <div key={r.id} style={{ borderRadius: 10, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.primary}55`, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: "#fff" }}>{r.pair_a} ↔ {r.pair_b}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input type="number" inputMode="numeric" value={draft.fare_ic} onChange={(e) => setDraft({ ...draft, fare_ic: e.target.value })} placeholder={CUR.symbol + " IC fare"} style={inputStyle}/>
                <input type="number" inputMode="numeric" value={draft.fare_ticket} onChange={(e) => setDraft({ ...draft, fare_ticket: e.target.value })} placeholder={CUR.symbol + " ticket fare"} style={inputStyle}/>
              </div>
              <input value={draft.operator} onChange={(e) => setDraft({ ...draft, operator: e.target.value })} placeholder="Operator" style={inputStyle}/>
              <input value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Notes (optional)" style={inputStyle}/>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: theme.textMuted, cursor: "pointer" }}>
                <input type="checkbox" checked={!!draft.verified} onChange={(e) => setDraft({ ...draft, verified: e.target.checked })}/>Verified — I have checked this fare
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 6 }}>
                <button onClick={() => saveEdit(r)} style={{ padding: "9px", borderRadius: 9, border: "none", background: theme.primaryGlow, color: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 700 }}>Save</button>
                <button onClick={() => setEditing(null)} style={{ padding: "9px", borderRadius: 9, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 600 }}>Cancel</button>
                <button onClick={() => remove(r)} style={{ padding: "9px 12px", borderRadius: 9, border: `1px solid ${theme.danger}55`, background: "transparent", color: theme.danger, cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 600 }}>Delete</button>
              </div>
            </div>
          ) : (
            <div key={r.id} style={{ display: "grid", gridTemplateColumns: "8px 1fr auto auto", gap: 10, alignItems: "center", borderRadius: 10, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, padding: "10px 12px" }}>
              <span title={r.verified ? "Verified" : "Not verified yet"} style={{ width: 8, height: 8, borderRadius: 8, background: r.verified ? theme.success : theme.warning, display: "block" }}/>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.pair_a} ↔ {r.pair_b}</span>
                <span style={{ display: "block", fontSize: 10.5, color: theme.textDim }}>{r.operator ? r.operator + " · " : ""}{r.origin}{r.hit_count ? ` · confirmed ${r.hit_count}×` : ""} · {String(r.updated_at).slice(0, 10)}</span>
              </span>
              <span style={{ textAlign: "right", whiteSpace: "nowrap" }}><span style={{ display: "block", fontSize: 13.5, fontWeight: 700, color: "#fff" }}>{fmt(r.fare_ic)}</span>{r.fare_ticket != null && <span style={{ display: "block", fontSize: 10, color: theme.textDim }}>ticket {fmt(r.fare_ticket)}</span>}</span>
              <span style={{ display: "flex", gap: 4 }}>
                {!r.verified && <button onClick={() => patch(r, { verified: true })} title="Mark verified" style={{ border: `1px solid ${theme.success}55`, background: "transparent", color: theme.success, borderRadius: 8, padding: "4px 9px", cursor: "pointer", fontFamily: "inherit", fontSize: 11, fontWeight: 700 }}>✓</button>}
                <button onClick={() => { setEditing(r.id); setDraft({ fare_ic: String(r.fare_ic), fare_ticket: r.fare_ticket != null ? String(r.fare_ticket) : "", operator: r.operator || "", notes: r.notes || "", verified: r.verified }); }} title="Edit" style={{ border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, borderRadius: 8, padding: "4px 9px", cursor: "pointer", fontFamily: "inherit", fontSize: 11, fontWeight: 600 }}>Edit</button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══ PHASE C — Location-based Shop Capture + category inference ═══
function ShopCaptureView({ allExpenses, startNear = "" }) {
  const { theme, inputStyle } = useTheme();
  const finder = useShopFinder(allExpenses);
  const [manualName, setManualName] = useState("");
  const places = useSearchPlaces(), [nearKey, setNearKey] = useState(startNear); // "" = where you are now
  const near = places.find(p => p.key === nearKey) || null;
  const entry = useCaptureEntry(allExpenses, finder.catalogue, () => { finder.clear(); setManualName(""); });
  const { form, saving, saved } = entry;
  const locate = (query = "", wider = false, kind = "") => {
    if (finder.isBusy()) return;
    entry.reset();
    if (near) finder.locate(...nearSearch(near, query, wider, kind));
    else finder.locate(query, wider, kind ? { reuse: true, kind } : {});
  };
  const started = useRef(false); // "Find shops here" searches once, by itself
  useEffect(() => { if (startNear && near && !started.current) { started.current = true; locate(); } }, [near]);
  const { cands, locErr, search, searching, capped } = finder;
  const general = search?.all || !search?.query;
  const buttonStyle = { minHeight: 44, padding: "10px 14px", borderRadius: 10, border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.text, fontFamily: "inherit", fontSize: 14, fontWeight: 650, cursor: "pointer" };
  const linkStyle = { ...buttonStyle, background: "transparent", color: theme.primary, border: 0, marginRight: 8, padding: "8px 0" };
  return (
    <div className="cm-fade" style={{ maxWidth: 560, margin: "0 auto" }}>
      <fieldset disabled={saving} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: 16 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}><Icon name="crosshair" size={15}/>Capture this shop</div>
        {!form && <label style={{ display: "block", fontSize: 13, color: theme.textMuted, margin: "8px 0 10px" }}>Search near
          <select aria-label="Search near" value={near ? near.key : ""} disabled={searching} onChange={e => { started.current = true; setNearKey(e.target.value); finder.clear(); entry.reset(); }} style={{ ...inputStyle, minHeight: 44, fontSize: 16, marginTop: 4, width: "100%", cursor: "pointer" }}>
            <option value="">My location now</option>
            {places.map(p => <option key={p.key} value={p.key}>{p.name}{p.kind === "hub" ? " (hub)" : ""}</option>)}
          </select>
        </label>}
        <button type="button" onClick={() => { setManualName(""); locate(); }} disabled={searching || !!form} style={{ ...buttonStyle, width: "100%", background: theme.primary, color: "#fff", border: 0 }}>{searching && general ? "Finding shops…" : near ? `Find shops near ${near.name}` : "📍 Find shops near me"}</button>
        {!form && <>
          {shopKindChips({ theme, finder, near: near?.name, onKind: (q, many) => { setManualName(""); locate(q, false, many); } })}
          <form onSubmit={e => { e.preventDefault(); if (manualName.trim()) locate(manualName.trim()); }} style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <input type="search" aria-label="Shop name" placeholder="Shop name, e.g. Daiso" maxLength={100} value={manualName} disabled={searching}
              onChange={e => { setManualName(e.target.value); finder.clear(); entry.reset(); }}
              style={{ ...inputStyle, minWidth: 0, flex: 1, fontSize: 16 }}/>
            <button type="submit" style={buttonStyle} disabled={searching || !manualName.trim()}>{searching && !general ? "Searching…" : "Search nearby"}</button>
          </form>
          <div style={{ marginTop: 8, fontSize: 12, color: theme.textMuted }} aria-live="polite">{near ? nearStatus(near, finder) : shopFinderStatus(finder)}</div>
          {locErr && <p role="status" style={{ fontSize: 13, color: theme.warning }}>{locErr}</p>}
          {shopFinderList({ theme, cands, disabled: searching, onPick: c => entry.startForm(c.name, c.place_types || [], c), buttonStyle, more: finder.more, onMore: finder.showMore })}
          {search?.query && !search.wider && !searching && !capped && <button type="button" style={linkStyle} onClick={() => locate(search.all ? "" : search.query, true, search.all ? "" : search.kind)}>Search farther · 3 km</button>}
          {manualName.trim() && <button type="button" style={linkStyle} disabled={searching} onClick={() => { finder.setLocErr(""); entry.startForm(manualName.trim(), []); }}>Use typed name manually</button>}
        </>}
        {saved && !form && <div role="status" style={{ fontSize: 13, color: theme.success, marginTop: 10 }}>Expense added.</div>}
      </div>
      {form && <div className="cm-slide-in" style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: 16, marginTop: 14 }}>{captureEntryForm({ entry })}</div>}
      </fieldset>
      {entry.modals}
    </div>
  );
}

// ── Find shops near me, shared by Smart > Capture and the ⚡ Quick add sheet ──
// Your saved shop and branch pins come first (free); then at most ONE lookup through the hub
// (hubPlacesNearby → akatsuki-places-nearby, which counts against the monthly limit even when
// it fails). Quick add passes { reuse: true }: a second tap within 2 minutes and 50 m of the
// same search shows the same results again instead of asking Google twice.
const SHOP_FINDER_REUSE_MS = 120000, SHOP_FINDER_REUSE_M = 50;
// For when you don't know the name: one tap looks for this kind of shop near you and lists the names.
const SHOP_KINDS = [["Café", "cafe", "cafés"], ["Restaurant", "restaurant", "restaurants"], ["Bakery", "bakery", "bakeries"], ["Convenience", "convenience store", "convenience stores"],
  ["Supermarket", "supermarket", "supermarkets"], ["Pharmacy", "drugstore", "pharmacies"], ["Clothes", "clothing store", "clothes shops"]];
const SHOP_LIST_FIRST = 5, SHOP_LIST_MAX = 20; // the hub sends at most 20; "Show more" is free
const shopFinderRecent = {}; // one per search: { pos, at, query, wider, cands, candSource, capped, err, hubCalls }
function shopFinderReusable(last, pos, query, wider, now = Date.now()) {
  return !!(last && pos && last.query === query && last.wider === wider && now - last.at >= 0 && now - last.at < SHOP_FINDER_REUSE_MS
    && distanceMeters(last.pos, pos) <= SHOP_FINDER_REUSE_M);
}
// The position Cost already keeps (window.cm.pos, from the one existing watch), when it is fresh
// and precise enough. Saves a GPS fix on the ⚡ tap; null means "ask once".
function freshKeptPosition(now = Date.now()) {
  const p = window.cm && window.cm.pos;
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng) || !Number.isFinite(p.t)) return null;
  if (now - p.t < -5000 || now - p.t > 60000 || (p.acc != null && p.acc > 150)) return null;
  return { lat: p.lat, lng: p.lng };
}
function shopFinderStatus(f) {
  const base = f.capped ? "Monthly lookup limit reached" : f.candSource === "reused" ? "Same search as a moment ago · free"
    : f.candSource === "cache" ? "Remembered search · free" : f.candSource === "google" ? "Google · 1 lookup" : "Saved pins and remembered searches are free.";
  return base + (f.hubCalls != null ? ` · ${f.hubCalls} lookups this month` : "");
}
// The line under a hub or area search: where, and what it costs you.
function nearStatus(near, f) {
  const cost = f.capped ? "monthly lookup limit reached" : f.candSource === "reused" ? "same search as a moment ago, free" : f.candSource === "cache" ? "remembered search, free"
    : !f.searching && !f.locErr && f.cands && f.cands.length && !f.candSource ? "your saved shops, free" : "1 search from your monthly limit";
  const reach = f.search?.wider ? 3000 : 750, far = near.reach > reach && (near.reach > 3000 || f.search) ? ` · covers ${near.reach > 3000 || f.search?.wider ? "3 km" : "750 m"} from its middle, not all of it` : "";
  return `Near ${near.name} · ${cost}${far}`;
}
function useShopFinder(allExpenses) {
  const { shops = [], stopPins = [], branchPins = [], currency = "JPY" } = useTheme();
  const [hubCalls, setHubCalls] = useState(null); // this month's count, as the hub reports it
  const [capped, setCapped] = useState(false);
  const [candSource, setCandSource] = useState(null);
  const [search, setSearch] = useState(null);
  const [locState, setLocState] = useState("idle");
  const [cands, setCands] = useState(null);
  const [locErr, setLocErr] = useState("");
  const [more, setMore] = useState(false);
  const lookupBusy = useRef(false);
  const catalogue = useMemo(() => captureCatalogue(allExpenses, shops), [allExpenses, shops]);
  const clear = () => { setMore(false); setSearch(null); setCands(null); setLocErr(""); setCandSource(null); setCapped(false); };
  const show = (m) => { setCands(m.cands); setCandSource(m.candSource); setCapped(!!m.capped); setLocErr(m.err || ""); if (m.hubCalls != null) setHubCalls(m.hubCalls); };
  const locate = async (query = "", wider = false, { reuse = false, kind = "", all = false, near = null } = {}) => {
    if (lookupBusy.current) return;
    lookupBusy.current = true;
    setLocState("locating"); setLocErr(""); setCands(null);
    setCandSource(null); setCapped(false); setMore(false); setSearch({ query, wider, kind, all });
    const asked = kind ? "kind:" + query : query; // a kind lists everything found; a typed name must match
    try {
      const kept = near ? { lat: near.lat, lng: near.lng } : reuse ? freshKeptPosition() : null; // a chosen hub or area needs no GPS
      const fix = kept ? null : await new Promise((resolve, reject) => {
        if (!navigator.geolocation) { reject(new Error("Location is unavailable. You can enter the shop manually.")); return; }
        navigator.geolocation.getCurrentPosition(resolve, () => reject(new Error("Couldn’t get your location. Allow location access or enter the shop manually.")),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
      });
      const pos = kept || { lat: fix.coords.latitude, lng: fix.coords.longitude };
      const radius = query ? (wider ? 3000 : 750) : 300;
      if (!captureCoordinates(pos)) throw new Error("Could not get a valid location. You can enter the shop manually.");
      const matches = getPlaceMatches(), slot = [asked, wider, JSON.stringify([matches.same, matches.diff])].join("|"), recent = shopFinderRecent[slot];
      if (reuse && shopFinderReusable(recent, pos, asked, wider)) { show({ ...recent, candSource: recent.capped ? null : "reused" }); return; }
      const pins = capturePinCandidates([...stopPins, ...branchPins]).filter(p => !kind || all || captureQueryMatches(p.name, query));
      const places = buildPlaces(allExpenses, getBranches(), shops, matches);
      const joined = rows => joinNearbyRows(rows, places, c => { const p = capturePlace(c, allExpenses, catalogue); return { region: currency, shop: p.shop, branch: p.place_name, place_id: p.place_id || "" }; });
      const local = rankCaptureShops(pins, catalogue, query, pos, radius, null, joined);
      setCands(local);
      if (local.length === 5 || navigator.onLine === false) {
        if (!local.length) setLocErr("Offline. No matching saved shops nearby. You can enter the shop manually.");
        return;
      }
      const remember = (m) => { if (reuse) shopFinderRecent[slot] = { pos, at: Date.now(), query: asked, wider, ...m }; show(m); };
      const { res } = await hubPlacesNearby({ ...pos, mode: "cost_shops", query, wider });
      const calls = res?.calls != null ? res.calls : null;
      if (calls != null) setHubCalls(calls);
      if (res?.status === "capped") { remember({ cands: local, candSource: null, capped: true, hubCalls: calls, err: "Monthly lookup limit reached. Choose a saved shop or enter the name manually." }); return; }
      if (!Array.isArray(res?.candidates)) throw new Error(res?.reason || "Shop search is unavailable. You can enter the name manually.");
      const found = res.candidates.filter(c => c && typeof c === "object").map(c => ({ ...c, place_types: Array.isArray(c.types) ? c.types : [], source: "google" }));
      const results = rankCaptureShops([...found, ...pins], catalogue, kind ? "" : query, pos, radius, SHOP_LIST_MAX, joined);
      remember({ cands: results, candSource: res.cached ? "cache" : "google", capped: false, hubCalls: calls,
        err: results.length ? "" : kind ? `No ${kind} found within ${wider ? "3 km" : "750 m"}. Try another kind, or type a name.` : (query ? `No shops matching “${query}” within ${wider ? "3 km" : "750 m"}.` : "No shops found within 300 m. Try a shop name.") });
    } catch (e) {
      setLocErr(e.blocked ? "Shop search is offline. You can enter the name manually." : (e.message || "Couldn’t search nearby shops."));
    } finally {
      lookupBusy.current = false; setLocState("idle");
    }
  };
  return { catalogue, cands, locErr, setLocErr, search, capped, candSource, hubCalls, searching: locState === "locating",
    isBusy: () => lookupBusy.current, locate, clear, more, showMore: () => setMore(true) };
}
// Plain render helpers (no hooks of their own), so both screens can call them inline.
function shopKindChips({ theme, finder, onKind, near = "" }) {
  return <div role="group" aria-label="Kind of shop" style={{ marginTop: 10 }}>
    <div style={{ fontSize: 13, color: theme.textMuted, marginBottom: 6 }}>Don't know the name? Pick a kind to see what's near {near || "you"}.</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{SHOP_KINDS.map(([label, query, many]) => {
      const on = !!finder.search?.kind && finder.search.query === query;
      return <button type="button" key={label} aria-pressed={on} disabled={finder.searching} onClick={() => onKind(query, many)}
        style={{ minHeight: 44, padding: "8px 13px", borderRadius: 22, border: `1px solid ${on ? theme.primary : theme.cardBorder}`, background: on ? theme.primary + "33" : theme.inputBg, color: theme.text, fontFamily: "inherit", fontSize: 13.5, cursor: "pointer" }}>{on && finder.searching ? "Searching…" : label}</button>;
    })}</div>
  </div>;
}
function shopFinderList({ theme, cands, disabled, onPick, buttonStyle, more, onMore }) {
  if (!cands?.length) return null;
  return <div className="cm-slide-in" style={{ display: "grid", gap: 6 }}>
    {[true, false].map(known => {
      const group = cands.filter(c => c.known === known);
      if (!group.length) return null;
      return <div key={String(known)} style={{ display: "grid", gap: 6 }}>
        <strong style={{ fontSize: 13, color: theme.textMuted, marginTop: 10 }}>{known ? "Your shops nearby" : "Other nearby shops"}</strong>
        {(known || more || !onMore ? group : group.slice(0, SHOP_LIST_FIRST)).map(c => <button type="button" key={c.place_id || c.name + (c.pin_key || c.address)} disabled={disabled} onClick={() => onPick(c)}
          style={{ ...buttonStyle, display: "flex", alignItems: "center", gap: 10, textAlign: "left", width: "100%" }}>
          <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{c.name}{(c.place_name || c.address) && <span style={{ display: "block", fontSize: 13, fontWeight: 400, color: theme.textMuted }}>{c.place_name || c.address}</span>}{c.known && <span style={{ display: "block", fontSize: 11, fontWeight: 500, color: theme.textMuted }}>{c.priority >= 2 ? "Saved location" : "Familiar shop"}</span>}</span>
          {c.distance_m != null && <span style={{ fontSize: 12, color: theme.textMuted, whiteSpace: "nowrap" }}>{c.distance_m} m</span>}
        </button>)}
        {!known && !more && onMore && group.length > SHOP_LIST_FIRST && <button type="button" onClick={onMore} style={{ ...buttonStyle, width: "100%", background: "transparent", color: theme.primary }}>Show {group.length - SHOP_LIST_FIRST} more</button>}
      </div>;
    })}
  </div>;
}
// The add form behind a picked shop: category guessed, branch kept, and the branch saved only
// because you picked a shop that has one (your pick is the yes).
function useCaptureEntry(allExpenses, catalogue, onSaved) {
  const { theme, inputStyle, labelStyle, categories, currency, fetchData } = useTheme();
  const { insertExpense, modals } = useExpenseMutations({ onChange: fetchData });
  const [form, setForm] = useState(null);
  const [infer, setInfer] = useState(null);
  const places = usePlaces(allExpenses);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const validCats = useMemo(() => categories.map((c) => c.name), [categories]);
  const startForm = (name, placeTypes, candidate = {}) => {
    const place = capturePlace({ ...candidate, name }, allExpenses, catalogue);
    const inf = inferCategory(place.shop, allExpenses, placeTypes, validCats);
    // instrument the cascade: which step produced this suggestion
    console.log(`[capture] cascade step ${inf.step} (${CASCADE_LABELS[inf.step]})`, { shop: name, ...inf });
    setInfer(inf); setSaved(false);
    // The outlet's own coordinates ride along so a confirmed pick can join the branch list.
    setForm({ ...place, category: inf.category, amount: "", date: ymdToday(), notes: "", lat: candidate.lat, lng: candidate.lng, address: candidate.address || "" });
  };
  const reset = () => { setSaved(false); setForm(null); };
  const cancel = () => { setForm(null); setInfer(null); };
  const confirm = async () => {
    if (savingRef.current || !form) return false;
    const amt = Number(form.amount);
    if (!Number.isInteger(amt) || amt <= 0 || amt > 2147483647 || !form.shop.trim() || !form.category || !form.date) return false;
    savingRef.current = true; setSaving(true);
    try {
      const res = await insertExpense({ region: currency, date: form.date, category: form.category,
        shop: form.shop.trim(), place_name: (form.place_name || "").trim() || null, place_id: form.place_id || null,
        amount: amt, notes: form.notes || "", expense_type: "normal", tags: "" });
      // A shop you picked with a branch and a location becomes a saved outlet (your pick is the yes).
      if (res.ok && (form.place_name || "").trim() && captureCoordinates(branchPos(form)))
        saveBranch({ region: currency, shop: form.shop.trim(), branch: form.place_name.trim(), place_id: form.place_id || null, lat: form.lat, lng: form.lng, source: "capture" });
      if (res.ok) rememberPlaceAddress(form.place_id, form.address);
      if (res.ok) { setSaved(true); setForm(null); setInfer(null); if (onSaved) onSaved(); }
      return !!res.ok;
    } finally { savingRef.current = false; setSaving(false); }
  };
  const amtNum = form ? Number(form.amount) : NaN;
  const canConfirm = !saving && form && Number.isInteger(amtNum) && amtNum > 0 && amtNum <= 2147483647 && form.shop.trim() && form.category && form.date;
  return { form, setForm, infer, saved, saving, canConfirm, startForm, reset, cancel, confirm, modals, places, region: currency, ui: { theme, inputStyle, labelStyle, categories } };
}
function captureEntryForm({ entry, onDone }) {
  const { theme, inputStyle, labelStyle, categories } = entry.ui;
  const { form, setForm, infer, saving, canConfirm } = entry;
  if (!form) return null;
  const stepBadge = infer && (
    <span style={{ fontSize: 10, fontWeight: 700, color: infer.step === 4 ? theme.warning : theme.success, background: `${infer.step === 4 ? theme.warning : theme.success}16`, border: `1px solid ${infer.step === 4 ? theme.warning : theme.success}44`, borderRadius: 8, padding: "2px 7px", whiteSpace: "nowrap" }}>
      step {infer.step} · {infer.step === 3 ? `like “${infer.matchedShop}”` : CASCADE_LABELS[infer.step]}
    </span>
  );
  return <>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 }}>
      <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>Confirm entry</span>
      {stepBadge}
    </div>
    <label style={labelStyle}>Shop</label>
    <input value={form.shop} onChange={(e) => setForm({ ...form, shop: e.target.value, place_name: "", place_id: null, lat: null, lng: null, address: "" })} style={{ ...inputStyle, marginBottom: 8 }}/>
    <label style={labelStyle}>Place / branch (optional)</label>
    <input aria-label="Place / branch" value={form.place_name || ""} onChange={(e) => setForm({ ...form, place_name: e.target.value, place_id: null })} placeholder="e.g. Ageo Station East Exit" style={{ ...inputStyle, marginBottom: 8 }}/>
    {entry.places && <PlaceHint places={entry.places} q={{ region: entry.region, shop: form.shop, branch: form.place_name, place_id: form.place_id, address: form.address, lat: form.lat, lng: form.lng }}
      onUse={(g) => setForm({ ...form, shop: g.shop, place_name: g.branch, place_id: form.place_id || g.pids[0] || null, category: form.category || g.category || "", ...(captureCoordinates(branchPos(form)) || !g.pos ? {} : g.pos) })} />}
    <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 10 }}>Confirm the place for this purchase. If it is missing, you can enter it here.</div>
    <div style={{ padding: 10, borderRadius: 8, background: theme.inputBg, color: theme.text, overflowWrap: "anywhere", marginBottom: 12 }}>📍 {expenseShopLabel(form)}</div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
      <div><label style={labelStyle}>Amount</label><input type="number" inputMode="numeric" autoFocus value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder={CUR.symbol} style={inputStyle}/></div>
      <div><label style={labelStyle}>Date</label><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={{ ...inputStyle, colorScheme: "dark" }}/></div>
    </div>
    <label style={labelStyle}>Category — suggested, always editable</label>
    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ ...inputStyle, marginBottom: 8, cursor: "pointer" }}>
      <option value="">— pick a category —</option>
      {categories.map((c) => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
    </select>
    <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes" style={{ ...inputStyle, marginBottom: 10 }}/>
    <div style={{ display: "flex", gap: 6 }}>
      <button onClick={() => { entry.cancel(); if (onDone) onDone(false); }} style={{ flex: 1, padding: "10px", borderRadius: 10, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>Cancel</button>
      <button onClick={async () => { const ok = await entry.confirm(); if (ok && onDone) onDone(true); }} disabled={!canConfirm} style={{ flex: 2, padding: "10px", borderRadius: 10, border: "none", background: `linear-gradient(135deg,${theme.primary},${theme.accent})`, color: "#fff", cursor: canConfirm ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 12.5, fontFamily: "inherit", opacity: canConfirm ? 1 : 0.5 }}>{saving ? "Saving…" : "Add expense"}</button>
    </div>
  </>;
}

// ═══════════════════════════════════════════
//  TRANSACTIONS VIEW
// ═══════════════════════════════════════════
function TransactionsView({ pageTx, txPage, setTxPage, txPages }) {
  const { theme, fetchData, getCatIcon, getTagIcon } = useTheme();
  const { openEdit, addReturnJourney, requestDelete, modals } = useExpenseMutations({ onChange: fetchData });

  return (
    <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:12,overflow:"hidden"}}>
      <div style={{overflowX:"auto",scrollbarWidth:"thin"}} className="tx-scroll">
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${theme.cardBorder}`}}>
              {["","Date","Shop","Cat","Tags","Amount",""].map((h,i) => (
                <th key={i} style={{padding:"10px 8px",textAlign:"left",color:theme.textMuted,fontWeight:600,fontSize:9,textTransform:"uppercase"}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageTx.map(tx => (
              <tr key={tx.id} style={{borderBottom:`1px solid ${theme.cardBorder}`}}>
                <td style={{padding:"8px 6px",width:20}}>{EXPENSE_TYPES[tx.expense_type]?.icon}</td>
                <td style={{padding:"8px 6px",color:theme.textMuted,whiteSpace:"nowrap"}}>{tx._tripSummary ? tx._visibleLegs.map(l => <div key={l._leg}>{l._leg === "return" ? "Return" : "Outward"} · {l.date}<span style={{display:"block",fontSize:10}}>{fmtIn(l.amount, regionOf(l))}</span></div>) : tx.date}</td>
                <td style={{padding:"8px 6px",color:theme.text,fontWeight:500,minWidth:140,maxWidth:260,whiteSpace:"normal",overflowWrap:"anywhere"}} title={expenseShopLabel(tx)}>{expenseShopLabel(tx)}{tx._tripSummary && tx._visibleLegs.length === 1 && <div style={{fontSize:10,color:theme.textMuted}}>Only the {tx._visibleLegs[0]._leg} fare matches this filter</div>}{tx._pending && <span title="Saved on this device · waiting to sync" style={{color:theme.warning,fontWeight:700}}> ·</span>}</td>
                <td style={{padding:"8px 6px"}}><span style={{fontSize:14,cursor:"default"}} title={tx.category}>{getCatIcon(tx.category)}</span></td>
                <td style={{padding:"8px 6px"}}>
                  {(tx.tags||"").split(",").filter(Boolean).slice(0,2).map(t => (
                    <span key={t} title={t} style={{fontSize:12,marginRight:3,cursor:"default"}}>{getTagIcon(t)}</span>
                  ))}
                </td>
                <td style={{padding:"8px 6px",color:"#fff",fontWeight:600}}>{fmtIn(tx.amount, regionOf(tx))}</td>
                <td style={{padding:"8px 6px"}}>
                  {canAddReturnJourney(tx) && <button onClick={() => addReturnJourney(tx)} style={{background:theme.primaryGlow,border:`1px solid ${theme.cardBorder}`,borderRadius:7,color:theme.text,padding:"6px 8px",fontSize:11,cursor:"pointer",whiteSpace:"nowrap"}}>Add return journey</button>}
                  <button title="Edit" onClick={() => openEdit(tx)} style={{background:"none",border:"none",cursor:"pointer",opacity:0.85,padding:"3px 5px",color:theme.textMuted,display:"inline-flex"}}><Icon name="pencil" size={15}/></button>
                  <button title="Delete" onClick={() => requestDelete(tx)} style={{background:"none",border:"none",cursor:"pointer",opacity:0.85,padding:"3px 5px",color:theme.danger,display:"inline-flex"}}><Icon name="trash" size={15}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{display:"flex",justifyContent:"center",gap:8,padding:"12px"}}>
        <button onClick={() => setTxPage(p => Math.max(0,p-1))} disabled={txPage===0} style={{padding:"5px 12px",borderRadius:6,border:"none",cursor:txPage===0?"default":"pointer",background:txPage===0?theme.cardBg:theme.inputBg,color:theme.textMuted,fontSize:11}}>←</button>
        <span style={{fontSize:11,color:theme.textDim,alignSelf:"center"}}>Page {txPage+1} of {txPages||1}</span>
        <button onClick={() => setTxPage(p => Math.min(txPages-1,p+1))} disabled={txPage>=txPages-1} style={{padding:"5px 12px",borderRadius:6,border:"none",cursor:txPage>=txPages-1?"default":"pointer",background:txPage>=txPages-1?theme.cardBg:theme.inputBg,color:theme.textMuted,fontSize:11}}>→</button>
      </div>

      {modals}
    </div>
  );
}

// ═══════════════════════════════════════════
//  OVERVIEW VIEW
// ═══════════════════════════════════════════
// ═══════════════════════════════════════════
//  SVG CHARTS (dependency-free — replaces Recharts, which fails to paint)
// ═══════════════════════════════════════════
const yenK = (v) => `${CUR.symbol}${Math.round(v / 1000)}k`;
function SvgAreaChart({ data, height = 220, color, gridColor, labelColor, labelStep = 1, peakColor, fmtY = yenK, fmtV = fmt, reveal = null }) {
  if (!data || data.length === 0) return <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", color: labelColor, fontSize: 12 }}>No data for this range</div>;
  const W = 540, H = height, padL = 42, padR = 10, padT = 14, padB = 22;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const max = Math.max(...data.map(d => d.total), 1) * 1.12;
  const n = data.length;
  const x = i => padL + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = v => padT + innerH * (1 - v / max);
  const pts = data.map((d, i) => [x(i), y(d.total)]);
  // reveal (float bucket index) draws the series only up to that point, with an interpolated head —
  // the scale and the x-axis stay fixed, so playback reads as the line growing into the frame.
  const k = reveal == null ? n - 1 : Math.max(0, Math.min(n - 1, Math.floor(reveal)));
  const fr = reveal == null ? 0 : Math.min(1, Math.max(0, reveal - k));
  const shown = pts.slice(0, k + 1);
  if (fr > 0 && k < n - 1) shown.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * fr, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * fr]);
  let line = `M ${shown[0][0]} ${shown[0][1]}`;
  for (let i = 1; i < shown.length; i++) { const mx = (shown[i-1][0] + shown[i][0]) / 2; line += ` C ${mx} ${shown[i-1][1]}, ${mx} ${shown[i][1]}, ${shown[i][0]} ${shown[i][1]}`; }
  const area = `${line} L ${shown[shown.length-1][0]} ${padT + innerH} L ${shown[0][0]} ${padT + innerH} Z`;
  const peakIdx = data.reduce((bi, d, i, a) => (d.total > a[bi].total ? i : bi), 0);
  const gridVals = [0, 0.5, 1].map(t => (max / 1.12) * t);
  const uid = useMemo(() => Math.random().toString(36).slice(2, 8), []);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}>
      <defs><linearGradient id={`ag-${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.3" /><stop offset="100%" stopColor={color} stopOpacity="0.02" /></linearGradient></defs>
      {gridVals.map((gv, i) => (
        <g key={i}>
          <line x1={padL} y1={y(gv)} x2={W - padR} y2={y(gv)} stroke={gridColor} strokeDasharray="3 3" strokeWidth="1" />
          <text x={padL - 6} y={y(gv) + 3} textAnchor="end" fontSize="9" fill={labelColor} fontFamily="inherit">{fmtY(gv)}</text>
        </g>
      ))}
      <path d={area} fill={`url(#ag-${uid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map(([cx, cy], i) => (reveal != null && i > k) ? null : (
        <circle key={i} cx={cx} cy={cy} r={i === peakIdx ? 4 : (n > 40 ? 0 : 2.2)} fill={i === peakIdx ? (peakColor || color) : color} stroke="rgba(0,0,0,0.4)" strokeWidth="1">
          <title>{data[i].label}: {fmtV(data[i].total)}</title>
        </circle>
      ))}
      {reveal != null && <circle cx={shown[shown.length-1][0]} cy={shown[shown.length-1][1]} r="5" fill={peakColor || color} stroke="#fff" strokeWidth="1.5" />}
      {data.map((d, i) => (i % labelStep === 0 ? <text key={`l${i}`} x={x(i)} y={H - 6} textAnchor="middle" fontSize={n > 20 ? 7.5 : 9} fill={i === peakIdx ? (peakColor || color) : labelColor} fontWeight={i === peakIdx ? 700 : 400} fontFamily="inherit">{d.label}</text> : null))}
    </svg>
  );
}
function SvgBarChart({ data, height = 180, color, gridColor, labelColor, labelStep = 1, peakColor, fmtY = yenK, fmtV = fmt, reveal = null }) {
  if (!data || data.length === 0) return <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", color: labelColor, fontSize: 12 }}>No data for this range</div>;
  const W = 540, H = height, padL = 42, padR = 10, padT = 12, padB = 22;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const max = Math.max(...data.map(d => d.total), 1) * 1.1;
  const n = data.length, slot = innerW / n, bw = Math.min(24, slot * 0.62);
  const y = v => padT + innerH * (1 - v / max);
  const peakIdx = data.reduce((bi, d, i, a) => (d.total > a[bi].total ? i : bi), 0);
  const gridVals = [0, 0.5, 1].map(t => (max / 1.1) * t);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}>
      {gridVals.map((gv, i) => (
        <g key={i}>
          <line x1={padL} y1={y(gv)} x2={W - padR} y2={y(gv)} stroke={gridColor} strokeDasharray="3 3" strokeWidth="1" />
          <text x={padL - 6} y={y(gv) + 3} textAnchor="end" fontSize="9" fill={labelColor} fontFamily="inherit">{fmtY(gv)}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const bx = padL + slot * i + (slot - bw) / 2;
        const by = y(d.total);
        return (
          <g key={i}>
            <rect x={bx} y={by} width={bw} height={Math.max(0, padT + innerH - by)} rx="2" fill={i === peakIdx ? (peakColor || color) : color} opacity={reveal != null && i > reveal ? 0.07 : (i === peakIdx ? 1 : 0.85)}>
              <title>{d.label}: {fmtV(d.total)}</title>
            </rect>
            {i % labelStep === 0 && <text x={bx + bw / 2} y={H - 6} textAnchor="middle" fontSize={n > 20 ? 7 : 8.5} fill={labelColor} fontFamily="inherit">{d.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}
function SvgDonut({ data, getColor, height = 140 }) {
  const total = (data || []).reduce((s, d) => s + d.value, 0);
  if (!data || data.length === 0 || total <= 0) return <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, opacity: 0.5 }}>No data</div>;
  const size = height, th = 20, r = (size - th) / 2 - 2, c = size / 2, circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} style={{ display: "block" }}>
        {data.map((s, i) => {
          const frac = s.value / total, dash = Math.max(frac * circ - 1.5, 0.5);
          const el = (
            <circle key={i} cx={c} cy={c} r={r} fill="none" stroke={getColor(s.name)} strokeWidth={th}
              strokeDasharray={`${dash} ${circ - dash}`} strokeDashoffset={-acc * circ} transform={`rotate(-90 ${c} ${c})`}>
              <title>{s.name}: {fmt(s.value)} ({Math.round(frac * 100)}%)</title>
            </circle>
          );
          acc += frac;
          return el;
        })}
        <text x={c} y={c + 4} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" fontFamily="inherit">{`${CUR.symbol}${Math.round(total / 1000)}k`}</text>
      </svg>
    </div>
  );
}
// ═══════════════════════════════════════════
//  SPENDING PATTERNS (step 3) · a view only; your entries are never changed
// ═══════════════════════════════════════════
const patN = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const PAT_COL = { g: "#10b981", t: "#38bdf8", o: "#a78bfa", trip: "#f472b6" };
const PAT_GROUP_LABEL = { g: "Groceries (supermarket, convenience)", t: "Travel & transport", o: "Everything else" };
const patMonthLabel = (ym) => MONTHS_SHORT[Number(ym.slice(5, 7))] + (ym.slice(5, 7) === "01" ? " " + ym.slice(2, 4) : "");
const patDayLabel = (ymd) => `${Number(ymd.slice(8, 10))} ${MONTHS_SHORT[Number(ymd.slice(5, 7))]}`;
const patTripLabel = (t) => t.from === t.to ? patDayLabel(t.from) : t.from.slice(0, 7) === t.to.slice(0, 7) ? `${Number(t.from.slice(8, 10))}–${patDayLabel(t.to)}` : `${patDayLabel(t.from)} – ${patDayLabel(t.to)}`;
const PAT_SERIES = ["g", "t", "o"].map((k) => ({ k, name: PAT_GROUP_LABEL[k], color: PAT_COL[k] }));
function PatStack({ data, label, height = 140, series = PAT_SERIES }) {
  const W = 330, H = height, m = Math.max(1, ...data.map((d) => series.reduce((a, x) => a + d[x.k], 0))), bw = (W - 10) / Math.max(data.length, 1), every = Math.ceil(data.length / 8);
  return (
    <svg viewBox={`0 0 ${W} ${H + 16}`} width="100%" style={{ display: "block" }} role="img" aria-label="Spending per period">
      {data.map((d, i) => {
        let y = H; const x = 5 + i * bw + bw * 0.15, w = bw * 0.7;
        return <g key={d.key}>
          {series.map(({ k, name, color }) => { const h = (d[k] / m) * (H - 8); y -= h; return h > 0 ? <rect key={k} x={x} y={y} width={w} height={h} fill={color} rx="2"><title>{label(d)} · {name}: {fmt(Math.round(d[k]))}</title></rect> : null; })}
          {d.trip && <rect x={x} y={H + 1} width={w} height={3} fill={PAT_COL.trip} />}
          {i % every === 0 && <text x={x + w / 2} y={H + 14} textAnchor="middle" fontSize="10" fill="#888">{label(d)}</text>}
        </g>;
      })}
    </svg>
  );
}
function PatBars({ data, height = 90, color = "#60a5fa", hi }) {
  const W = 330, H = height, m = Math.max(1, ...data.map((d) => d.v)), bw = (W - 10) / Math.max(data.length, 1), every = Math.ceil(data.length / 8);
  return (
    <svg viewBox={`0 0 ${W} ${H + 16}`} width="100%" style={{ display: "block" }} role="img" aria-label="Spending chart">
      {data.map((d, i) => { const h = (d.v / m) * (H - 14), x = 5 + i * bw + bw * 0.18, w = bw * 0.64; return <g key={i}>
        <rect x={x} y={H - h} width={w} height={Math.max(h, d.v ? 1 : 0)} fill={hi && hi(d) ? "#f59e0b" : color} rx="2"><title>{d.label}: {fmt(Math.round(d.v))}</title></rect>
        {i % every === 0 && <text x={x + w / 2} y={H + 14} textAnchor="middle" fontSize="10" fill="#888">{d.label}</text>}
      </g>; })}
    </svg>
  );
}
// ── YOUR OWN GROUPS (step 4) · picker, Needs classification and the group editor, inside Patterns ──
const GRP_COLORS = ["#10b981", "#38bdf8", "#f59e0b", "#a78bfa", "#f472b6", "#facc15", "#fb7185", "#94a3b8"];
const GRP_WHY = { new: ["New shop", "#7dd3fc"], category: ["No category", "#fcd34d"], two: ["Two categories", "#f9a8d4"], gone: ["Group removed", "#fca5a5"] };
const grpWhyText = (n) => n.why === "new" ? "Not in your shop list yet." + (n.cats.length ? ` You saved it under ${n.cats.join(", ")}.` : "")
  : n.why === "category" ? "No category to go by." : n.why === "two" ? `Your shop list and this entry's category (${n.cats.join(", ")}) point to different groups.` : "The group it was in was removed.";
function GroupSelect({ groups, value, onChange, label, first, skip, style }) {
  return <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} style={style}>
    {first != null && <option value="">{first}</option>}
    {groupsFlat(groups).filter((g) => !skip || !skip.has(g.id)).map((g) => <option key={g.id} value={g.id}>{"› ".repeat(g.depth) + g.name}</option>)}
  </select>;
}
function GroupPicker({ st, setPick, save, S }) {
  const { theme } = useTheme();
  const [name, setName] = useState(null);
  const chip = (on) => ({ border: `1px solid ${on ? theme.primary : theme.cardBorder}`, background: on ? theme.primaryGlow : theme.inputBg, color: on ? "#fff" : theme.text, borderRadius: 999, padding: "7px 12px", fontSize: 12, margin: "0 6px 6px 0", cursor: "pointer", fontFamily: "inherit", minHeight: 34 });
  const same = (ids) => ids.length === st.pick.length && ids.every((i) => st.pick.includes(i));
  return (
    <div style={S.card} data-grp="picker">
      <div style={S.h2}>Look at spending by</div>
      <div style={S.sub}>Pick one group or several. Picked groups are added together, each entry counted once.</div>
      <div>
        <button style={chip(!st.pick.length)} aria-pressed={!st.pick.length} onClick={() => setPick([])}>Everything</button>
        {groupsFlat(st.groups).map((g) => { const on = st.pick.includes(g.id); return <button key={g.id} style={chip(on)} aria-pressed={on} onClick={() => setPick(on ? st.pick.filter((i) => i !== g.id) : [...st.pick, g.id])}>{"› ".repeat(g.depth) + g.name}</button>; })}
      </div>
      {st.views.length > 0 && <div style={{ ...S.head, marginTop: 8 }}>Saved views</div>}
      {st.views.map((v) => <span key={v.id} style={{ ...chip(same(v.ids)), display: "inline-flex", alignItems: "center", padding: "0 4px 0 0" }}>
        <button aria-pressed={same(v.ids)} onClick={() => setPick(v.ids)} style={{ background: "none", border: "none", color: "inherit", font: "inherit", cursor: "pointer", padding: "7px 4px 7px 12px" }}>★ {v.name}</button>
        <button aria-label={"Remove view " + v.name} onClick={() => save({ ...st, views: st.views.filter((x) => x.id !== v.id) }, `Removed the view "${v.name}".`)} style={{ background: "none", border: "none", color: theme.textMuted, cursor: "pointer", minWidth: 28, minHeight: 32 }}>✕</button>
      </span>)}
      {st.pick.length > 0 && !st.views.some((v) => same(v.ids)) && (name == null
        ? <div><button onClick={() => setName("")} style={S.link}>+ Save this as a view</button></div>
        : <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <input aria-label="Name for this view" placeholder="Name, e.g. Everyday groceries" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} style={{ ...S.input, flex: 1 }} />
            <button disabled={!name.trim()} style={{ ...S.btn(true), opacity: name.trim() ? 1 : 0.5 }} onClick={() => { save({ ...st, views: [...st.views, { id: "v" + Date.now().toString(36), name: name.trim(), ids: st.pick }] }, `Saved the view "${name.trim()}".`); setName(null); }}>Save</button>
            <button style={S.btn(false)} onClick={() => setName(null)}>Cancel</button>
          </div>)}
    </div>
  );
}
function NeedsClassification({ needs, st, save, S }) {
  const { theme } = useTheme();
  const [draft, setDraft] = useState({});
  const [later, setLater] = useState([]);
  const [open, setOpen] = useState(null);
  const [all, setAll] = useState(false);
  const nameOf = (id) => (st.groups.find((g) => g.id === id) || {}).name || "";
  const ready = needs.filter((n) => n.suggest);
  const list = [...needs.filter((n) => !later.includes(n.id)), ...needs.filter((n) => later.includes(n.id))], shown = all ? list : list.slice(0, 6);
  const small = { ...S.btn(false), minHeight: 36, padding: "6px 10px", fontSize: 12 };
  const acceptAll = () => { let next = st; ready.forEach((n) => { next = groupPut(next, "shops", [n.key], n.suggest); }); save(next, `Put ${patN(ready.length, "shop", "shops")} in the group you saved ${ready.length === 1 ? "it" : "them"} under.`); };
  return (
    <div style={S.card} data-grp="needs">
      <div style={S.h2}>Needs classification {needs.length > 0 && <span style={{ background: theme.warning, color: "#1a1000", borderRadius: 999, padding: "1px 7px", fontSize: 11, fontWeight: 800 }}>{needs.length}</span>}</div>
      <div style={S.sub}>{needs.length ? "These have no group yet. They still count in your totals. New ones appear here by themselves." : "Everything counted in this period is in a group."}</div>
      {ready.length > 1 && <div style={{ marginBottom: 8 }}>
        <button style={S.btn(true)} onClick={acceptAll}>Accept all {ready.length} suggestions</button>
        <div style={{ fontSize: 11, color: theme.textMuted, marginTop: 4 }}>Puts each shop in the group for the category you saved it under, as shown below.</div>
      </div>}
      {shown.map((n) => {
        const to = draft[n.id] != null ? draft[n.id] : n.suggest, one = open === n.id;
        return <div key={n.id} data-grp-need={n.shop || "(no shop)"} style={{ borderTop: `1px solid ${theme.cardBorder}`, padding: "10px 0", opacity: later.includes(n.id) ? 0.6 : 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", overflowWrap: "anywhere" }}>{n.shop || "No shop name"}{n.branches.length > 0 && <span style={{ fontWeight: 400, fontSize: 11.5, color: theme.textMuted }}> · {n.branches.slice(0, 2).join(", ")}{n.branches.length > 2 ? ` +${n.branches.length - 2}` : ""}</span>}</div>
              <div style={{ fontSize: 11.5, color: theme.textMuted }}>{patN(n.count, "entry", "entries")} · {fmt(Math.round(n.amount))}</div>
            </div>
            <span style={{ alignSelf: "flex-start", whiteSpace: "nowrap", fontSize: 10.5, fontWeight: 700, borderRadius: 6, padding: "2px 7px", color: GRP_WHY[n.why][1], background: GRP_WHY[n.why][1] + "22" }}>{GRP_WHY[n.why][0]}</span>
          </div>
          <div style={{ fontSize: 11.5, color: theme.textMuted, margin: "3px 0 7px" }}>{grpWhyText(n)}{n.suggest ? ` Suggested: ${nameOf(n.suggest)}.` : ""}</div>
          {n.shop && <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <GroupSelect groups={st.groups} value={to} label={"Group for " + n.shop} first="Put in group…" onChange={(v) => setDraft({ ...draft, [n.id]: v })} style={{ ...S.input, flex: "1 1 140px", minHeight: 36 }} />
            <button disabled={!to} style={{ ...small, ...(to ? { background: theme.primary, border: "none" } : { opacity: 0.5 }) }} onClick={() => save(groupPut(st, "shops", [n.key], to), `${n.shop} is in ${nameOf(to)}, now and for new entries.`)}>Always put it there</button>
          </div>}
          <div style={{ display: "flex", gap: 14 }}>
            <button style={S.link} aria-expanded={one || !n.shop} onClick={() => setOpen(one ? null : n.id)}>{one ? "Close" : "One entry at a time"}</button>
            {!later.includes(n.id) && list.length > 1 && <button style={S.link} onClick={() => setLater([...later, n.id])}>Later</button>}
          </div>
          {one && n.rows.map((r) => { const id = patEntryId(r); return <div key={id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", fontSize: 12, color: theme.text }}>
            <span style={{ flex: 1 }}>{patDayLabel(r.date)} · {fmt(Math.round(Number(r.amount)))}</span>
            <GroupSelect groups={st.groups} value="" label={`Group for ${n.shop || "the entry"} on ${r.date}`} first="Only this entry…" onChange={(v) => v && save(groupPut(st, "entries", [id], v), `That entry is in ${nameOf(v)}.`)} style={{ ...S.input, width: 160, minHeight: 34, fontSize: 12 }} />
          </div>; })}
        </div>;
      })}
      {list.length > 6 && <button style={S.link} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${list.length}`}</button>}
    </div>
  );
}
function YourGroups({ rows, classOf, st, save, catNames, S }) {
  const { theme } = useTheme();
  const [show, setShow] = useState(false);
  const [edit, setEdit] = useState(null); // group id
  const [name, setName] = useState("");
  const [add, setAdd] = useState("");
  const [sure, setSure] = useState(false);
  const [all, setAll] = useState(false);
  // What sits directly in each group, by shop and where that came from.
  const direct = useMemo(() => {
    const m = {}; rows.forEach((r) => { const c = classOf(r); if (!c.group) return; const g = m[c.group] || (m[c.group] = {}), k = grpShopKey(r) + "\u0000" + c.from;
      const x = g[k] || (g[k] = { id: k, key: grpShopKey(r), shop: grpShopName(r), from: c.from, amount: 0, count: 0, ids: new Set() }); x.amount += Number(r.amount) || 0; x.count += 1; x.ids.add(patEntryId(r)); });
    return m;
  }, [rows, classOf]);
  const sum = (id) => { let amount = 0, count = 0; groupsInside(st.groups, [id]).forEach((g) => Object.values(direct[g] || {}).forEach((x) => { amount += x.amount; count += x.count; })); return { amount, count }; };
  const cur = edit && st.groups.find((g) => g.id === edit), shops = cur ? Object.values(direct[cur.id] || {}).sort((a, b) => b.amount - a.amount) : [];
  const parentName = cur && cur.parent ? (st.groups.find((g) => g.id === cur.parent) || {}).name : "";
  const openGroup = (g) => { setEdit(g.id); setName(g.name); setAdd(""); setSure(false); setAll(false); };
  const src = { category: "by category", you: "you chose", entry: "single entries" };
  return (
    <div style={S.card} data-grp="groups">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div style={S.h2}>Your groups</div>
        <button style={{ ...S.btn(false), minHeight: 36, padding: "6px 12px" }} aria-expanded={show} onClick={() => setShow(!show)}>{show ? "Hide" : "Show and edit"}</button>
      </div>
      <div style={{ ...S.sub, margin: 0 }}>Started from your categories. Your groups and choices are never written onto your entries.</div>
      {show && <>
        <div style={{ marginTop: 8 }}>
          {groupsFlat(st.groups).map((g) => { const t = sum(g.id); return <button key={g.id} data-grp-row={g.name} onClick={() => openGroup(g)} style={{ width: "100%", display: "flex", gap: 8, alignItems: "center", background: "none", border: "none", borderTop: `1px solid ${theme.cardBorder}`, padding: `10px 0 10px ${Math.min(g.depth, 6) * 16}px`, color: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
            <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontSize: 13, fontWeight: g.depth ? 500 : 700 }}>{g.depth ? "› " : ""}{g.name}</span>
            <span style={{ fontSize: 11.5, color: theme.textMuted, whiteSpace: "nowrap" }}>{fmt(Math.round(t.amount))} · {t.count}</span><span style={{ color: theme.textMuted }}>›</span>
          </button>; })}
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          <input aria-label="New group name" placeholder="New group, e.g. Shopping" maxLength={40} value={edit ? "" : add} onChange={(e) => setAdd(e.target.value)} style={{ ...S.input, flex: 1 }} />
          <button disabled={!add.trim()} style={{ ...S.btn(true), opacity: add.trim() ? 1 : 0.5 }} onClick={() => { save(groupAdd(st, add), `Added ${add.trim()}. Tap a group to move it inside.`); setAdd(""); }}>Add</button>
        </div>
      </>}
      {cur && (
        <Modal sheet onClose={() => { setEdit(null); setAdd(""); }}>
          <div role="dialog" aria-label={"Edit group " + cur.name}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={S.h2}>{cur.name}</div><button style={S.btn(true)} onClick={() => { setEdit(null); setAdd(""); }}>Done</button>
            </div>
            <div style={S.head}>Name</div>
            <div style={{ display: "flex", gap: 6 }}>
              <input aria-label="Group name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} style={{ ...S.input, flex: 1 }} />
              <button disabled={!name.trim() || name.trim() === cur.name} style={{ ...S.btn(false), opacity: !name.trim() || name.trim() === cur.name ? 0.5 : 1 }} onClick={() => save(groupRename(st, cur.id, name), `Renamed to ${name.trim()}.`)}>Rename</button>
            </div>
            <div style={S.head}>Inside</div>
            <GroupSelect groups={st.groups} value={cur.parent} label="Move this group inside" first="Nothing (top level)" skip={groupsInside(st.groups, [cur.id])} onChange={(v) => save(groupMove(st, cur.id, v), `Moved ${cur.name}.`)} style={{ ...S.input, width: "100%" }} />
            <div style={S.head}>Add a group inside {cur.name}</div>
            <div style={{ display: "flex", gap: 6 }}>
              <input aria-label="New group inside" placeholder="Name" maxLength={40} value={add} onChange={(e) => setAdd(e.target.value)} style={{ ...S.input, flex: 1 }} />
              <button disabled={!add.trim()} style={{ ...S.btn(false), opacity: add.trim() ? 1 : 0.5 }} onClick={() => { save(groupAdd(st, add, cur.id), `Added ${add.trim()} inside ${cur.name}.`); setAdd(""); }}>Add</button>
            </div>
            <div style={S.head}>Shops and routes here in this period</div>
            {!shops.length && <div style={{ fontSize: 12, color: theme.textMuted }}>None directly in this group.</div>}
            {(all ? shops : shops.slice(0, 15)).map((x) => <div key={x.id} data-grp-shop={x.shop} style={{ borderTop: `1px solid ${theme.cardBorder}`, padding: "8px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12.5, color: theme.text }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{x.shop || "No shop name"} <span style={{ fontSize: 10.5, color: x.from === "category" ? theme.textMuted : theme.success }}>· {src[x.from]}</span></span><span style={{ whiteSpace: "nowrap" }}>{fmt(Math.round(x.amount))} · {x.count}</span></div>
              <div style={{ display: "flex", gap: 6, marginTop: 5 }}>
                {(x.shop || x.from === "entry") && <GroupSelect groups={st.groups} value="" label={"Move " + (x.shop || "these entries")} first="Move to…" skip={new Set([cur.id])} onChange={(v) => v && save(x.from === "entry" ? groupPut(st, "entries", [...x.ids], v) : groupPut(st, "shops", [x.key], v), `Moved ${x.shop || "them"}.`)} style={{ ...S.input, flex: 1, fontSize: 12 }} />}
                {x.from !== "category" && <button style={{ ...S.btn(false), minHeight: 34, padding: "5px 10px", fontSize: 12 }} onClick={() => save(x.from === "entry" ? groupPut(st, "entries", [...x.ids], "") : groupPut(st, "shops", [x.key], ""), `Forgot your choice for ${x.shop || "them"}.`)}>Forget my choice</button>}
              </div>
            </div>)}
            {shops.length > 15 && <button style={S.link} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${shops.length}`}</button>}
            <div style={{ borderTop: `1px solid ${theme.cardBorder}`, marginTop: 12, paddingTop: 12 }}>
              {sure ? <>
                <div style={{ fontSize: 12, color: theme.text, marginBottom: 8 }}>{parentName ? `Everything inside moves up to ${parentName}.` : "Shops in it go to Needs classification. Groups inside it move to the top level."} No entry is deleted.</div>
                <div style={{ display: "flex", gap: 6 }}><button style={{ ...S.btn(true), background: theme.danger }} onClick={() => { save(groupRemove(st, cur.id, catNames), `Removed the group ${cur.name}.`); setEdit(null); }}>Remove group</button><button style={S.btn(false)} onClick={() => setSure(false)}>Keep it</button></div>
              </> : <button style={{ ...S.link, color: theme.danger }} onClick={() => setSure(true)}>Remove this group…</button>}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
// ── ONE SHOP, ONE BRANCH (step 5) · review list and chains ──
const PLACE_TAG = { "Find near me": "#6ee7b7", Stop: "#f9a8d4", "Your entries": "#fcd34d", "Shop list": "#a5b4fc" };
const PLACE_EV = { ok: ["✓", "#6ee7b7"], mid: ["–", "#fcd34d"], no: ["✗", "#fca5a5"] };
function PlaceTags({ src }) {
  return <div>{src.map((t) => <span key={t} style={{ display: "inline-block", fontSize: 10, borderRadius: 999, padding: "2px 7px", margin: "3px 4px 0 0", color: PLACE_TAG[t], background: PLACE_TAG[t] + "22" }}>{t}</span>)}</div>;
}
function SameShopReview({ places, save, S }) {
  const { theme } = useTheme();
  const { review, apart } = useMemo(() => placePairs(places), [places]);
  const [keep, setKeep] = useState({});
  const [later, setLater] = useState([]);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState("");
  const m = places.matches, list = [...review.filter((p) => !later.includes(p.id)), ...review.filter((p) => later.includes(p.id))], shown = all ? list : list.slice(0, 4);
  const answers = [...m.same.map((x, i) => ({ k: "s" + i, i, kind: "same", a: x.a, b: x.b })), ...m.diff.map((x, i) => ({ k: "d" + i, i, kind: "diff", a: x[0], b: x[1] }))];
  const nameOf = (k) => { const l = places.leaves.get(k); return l ? placeLabel(l.shop, l.branch) : placeLabel(k.split("|")[1] || "", k.split("|")[2] || ""); };
  const small = { ...S.btn(false), minHeight: 38, padding: "7px 10px", fontSize: 12 };
  const side = (p, g, on) => (
    <button key={g.id} type="button" aria-pressed={on} aria-label={"Keep the name " + g.label} onClick={() => setKeep({ ...keep, [p.id]: g.id })} style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", textAlign: "left", fontFamily: "inherit", cursor: "pointer", background: theme.inputBg, border: "none", boxShadow: `inset 0 0 0 1px ${on ? theme.primary : "transparent"}`, borderRadius: 10, padding: 9, color: theme.text, fontSize: 12, minWidth: 0 }}>
      <b style={{ display: "block", color: "#fff", fontSize: 13, overflowWrap: "anywhere" }}>{g.label}</b>
      {g.count ? `${patN(g.count, "entry", "entries")} · ${fmt(Math.round(g.amount))}` : "No entries yet"}
      {!g.bare && <div style={{ fontSize: 11, color: theme.textMuted, overflowWrap: "anywhere" }}>{g.addr || "No address saved"}</div>}
      <PlaceTags src={g.src} />
      <div style={{ fontSize: 10.5, marginTop: 5, color: on ? "#93c5fd" : theme.textDim }}>{on ? "● Keep this name" : "○ Keep this name"}</div>
    </button>
  );
  return (
    <div style={S.card} data-place="review">
      <div style={S.h2}>Same shop under two names? {review.length > 0 && <span style={{ background: theme.warning, color: "#1a1000", borderRadius: 999, padding: "1px 7px", fontSize: 11, fontWeight: 800 }}>{review.length}</span>}</div>
      <div style={S.sub}>{review.length ? "Possible matches for you to check, from all your entries. Nothing is joined until you say so, and no entry or amount ever changes." : "Nothing to check right now. Possible matches appear here by themselves."}</div>
      {shown.map((p) => {
        const k = keep[p.id] || (p.a.main.branch || !p.b.main.branch ? p.a.id : p.b.id), kept = k === p.b.id ? p.b : p.a;
        return <div key={p.id} data-place-pair={p.a.label + " / " + p.b.label} style={{ borderTop: `1px solid ${theme.cardBorder}`, padding: "12px 0", opacity: later.includes(p.id) ? 0.6 : 1 }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8 }}>{side(p, p.a, kept === p.a)}{side(p, p.b, kept === p.b)}</div>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 8px", fontSize: 12, margin: "8px 0" }}>{p.ev.map(([e, t]) => <React.Fragment key={t}><span style={{ color: PLACE_EV[e][1] }}>{PLACE_EV[e][0]}</span><span style={{ color: theme.text }}>{t}</span></React.Fragment>)}</div>
          <div style={{ fontSize: 12, color: "#fff" }}>{p.verdict}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <button style={{ ...small, background: theme.primary, border: "none" }} onClick={() => save(placeSame(m, p.a.id, p.b.id, kept.id), `Kept as one: ${kept.label}. Old entries keep their names.`)}>Same shop, keep as one</button>
            <button style={small} onClick={() => save(placeDiff(m, p.a.id, p.b.id), "Kept as two different shops.")}>Different shops</button>
            {!later.includes(p.id) && list.length > 1 && <button style={S.link} onClick={() => setLater([...later, p.id])}>Later</button>}
          </div>
        </div>;
      })}
      {list.length > 4 && <button style={S.link} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${list.length}`}</button>}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
        {apart.length > 0 && <button style={S.link} aria-expanded={open === "apart"} onClick={() => setOpen(open === "apart" ? "" : "apart")}>Close together, kept apart ({apart.length})</button>}
        {answers.length > 0 && <button style={S.link} aria-expanded={open === "answers"} onClick={() => setOpen(open === "answers" ? "" : "answers")}>Your answers ({answers.length})</button>}
      </div>
      {open === "apart" && apart.slice(0, 30).map((p) => <div key={p.id} style={{ borderTop: `1px solid ${theme.cardBorder}`, padding: "8px 0", fontSize: 12, color: theme.text }}><b style={{ color: "#fff" }}>{p.a.label}</b> and <b style={{ color: "#fff" }}>{p.b.label}</b><div style={{ fontSize: 11, color: theme.textMuted }}>{p.d !== Infinity ? `${Math.round(p.d)} m apart, but ` : ""}different Google places. Nothing to do.</div></div>)}
      {open === "answers" && answers.map((x) => <div key={x.k} data-place-answer={x.kind} style={{ display: "flex", alignItems: "center", gap: 8, borderTop: `1px solid ${theme.cardBorder}`, padding: "8px 0", fontSize: 12, color: theme.text }}>
        <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{nameOf(x.a)} <b style={{ color: x.kind === "same" ? "#6ee7b7" : "#fca5a5" }}>{x.kind === "same" ? "is the same as" : "is not"}</b> {nameOf(x.b)}</span>
        <button style={small} onClick={() => save({ ...m, [x.kind]: m[x.kind].filter((_, i) => i !== x.i) }, "Took that answer back.")}>Take back</button>
      </div>)}
    </div>
  );
}
function ChainsAndBranches({ places, noGroup, S }) {
  const { theme } = useTheme();
  const chains = useMemo(() => placeChains(places), [places]);
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState("");
  const [all, setAll] = useState(false);
  const [find, setFind] = useState("");
  const lc = captureText(find), hits = lc ? chains.filter((c) => captureText(c.name).includes(lc) || c.places.some((g) => [g.label, ...g.also].some((n) => captureText(n).includes(lc)))) : chains, shown = all || lc ? hits.slice(0, 200) : hits.slice(0, 8);
  const fresh = useMemo(() => new Set(places.groups.filter(noGroup).map((g) => g.id)), [places, noGroup]);
  const isNew = <span style={{ fontSize: 10, fontWeight: 800, color: "#1a1000", background: "#7dd3fc", borderRadius: 5, padding: "1px 5px", marginLeft: 6 }}>No group yet</span>;
  return (
    <div style={S.card} data-place="chains">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}><div style={S.h2}>Chains and branches</div><button style={{ ...S.btn(false), minHeight: 36, padding: "6px 12px" }} aria-expanded={show} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></div>
      <div style={{ ...S.sub, marginBottom: show ? 10 : 0 }}>Every shop and branch from all your entries, and where each came from. An address shows only if one was saved.</div>
      {show && <>
        {chains.length > 8 && <input style={{ ...S.input, width: "100%", boxSizing: "border-box", marginBottom: 6 }} placeholder="Find a shop" aria-label="Find a shop or branch" value={find} onChange={(e) => setFind(e.target.value)} />}
        {shown.map((c) => { const on = open === c.key; return <div key={c.key} data-place-chain={c.name} style={{ borderTop: `1px solid ${theme.cardBorder}` }}>
          <button aria-expanded={on} onClick={() => setOpen(on ? "" : c.key)} style={{ width: "100%", display: "flex", gap: 10, alignItems: "center", background: "none", border: "none", padding: "10px 0", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
            <span style={{ flex: 1, minWidth: 0 }}><span style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", overflowWrap: "anywhere" }}>{c.name}</span>{c.places.some((g) => fresh.has(g.id)) && isNew}<span style={{ display: "block", fontSize: 11, color: theme.textMuted }}>{c.branches ? patN(c.branches, "branch", "branches") : "No branch saved"} · {patN(c.count, "entry", "entries")}</span></span>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{fmt(Math.round(c.amount))}</span><span style={{ color: theme.textMuted }}>{on ? "▴" : "▾"}</span>
          </button>
          {on && c.places.map((g) => <div key={g.id} data-place-branch={g.label} style={{ display: "flex", gap: 10, padding: "8px 0 8px 10px", borderTop: `1px solid ${theme.cardBorder}` }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", overflowWrap: "anywhere" }}>{g.bare ? "No branch saved" : g.branch || g.label}{fresh.has(g.id) && isNew}</div>
              {!g.bare && <div style={{ fontSize: 11, color: theme.textMuted, overflowWrap: "anywhere" }}>{g.addr || "No address saved"}{g.pos ? ` · ${g.pos.lat.toFixed(4)}, ${g.pos.lng.toFixed(4)}` : ""}</div>}
              {g.leaves.some((l) => l.apart) && <div style={{ fontSize: 11, color: theme.warning }}>This name was saved at spots far apart. It may be more than one branch.</div>}
              {g.also.length > 0 && <div style={{ fontSize: 11, color: theme.textMuted, overflowWrap: "anywhere" }}>Also saved as: {g.also.join(", ")}</div>}
              <PlaceTags src={g.src} />
              {fresh.has(g.id) && <div style={{ fontSize: 11, color: "#7dd3fc", marginTop: 3 }}>{g.count ? "Waiting in Needs classification" : "Goes to Needs classification with its first entry"}</div>}
            </div>
            <div style={{ textAlign: "right", fontSize: 13, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{fmt(Math.round(g.amount))}<div style={{ fontSize: 11, fontWeight: 400, color: theme.textMuted }}>{g.count}</div></div>
          </div>)}
        </div>; })}
        {!lc && chains.length > 8 && <button style={S.link} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${chains.length}`}</button>}
        {lc && !hits.length && <div style={{ fontSize: 12, color: theme.textMuted }}>No shop with that name.</div>}
      </>}
    </div>
  );
}
function PatternsView({ allExpenses }) {
  const { theme, getCatColor, categories, shops: shopList } = useTheme();
  const today = ymdToday();
  // Your own groups (step 4)
  const catNames = useMemo(() => (categories || []).map((c) => c.name).filter(Boolean), [categories]);
  const [savedGroups, setSavedGroups] = useState(getGroups);
  const st = useMemo(() => groupsWithCategories(savedGroups, catNames), [savedGroups, catNames]);
  const [undo, setUndo] = useState(null); // { prev, msg }
  const saveGroups = (next, msg) => { vibrate(10); const ok = setGroups(next); setSavedGroups(next); setUndo({ prev: st, msg: ok ? msg : msg + " This phone's storage is full, so it won't be remembered." }); };
  useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 8000); return () => clearTimeout(t); }, [undo]);
  const setPick = (ids) => { vibrate(10); const next = { ...st, pick: ids }; setGroups(next); setSavedGroups(next); };
  const places = usePlaces(allExpenses);
  // A name you joined to a shop goes in that shop's group, unless you chose a group for the name itself.
  const classOf = useMemo(() => {
    const f = groupClassifier(st, shopList || [], catNames), seen = new Map();
    const full = (r) => { const c = f(r); if (c.group || c.why !== "new") return c; const g = places.of(r); if (!g || captureText(g.chain) === captureText(r.shop)) return c; const k = f({ ...r, shop: g.chain }); return k.group || k.why !== "new" ? k : c; };
    return (r) => { let c = seen.get(r); if (!c) { c = full(r); seen.set(r, c); } return c; };
  }, [st, shopList, catNames, places]);
  const noGroup = useMemo(() => { const f = groupClassifier(st, shopList || [], catNames), done = new Map();
    allExpenses.forEach((r) => { const g = places.of(r); if (g && (r.date || "") >= ((done.get(g.id) || {}).date || "")) done.set(g.id, r); });
    return (g) => { const r = done.get(g.id); return !(r ? classOf(r) : f({ region: g.region, shop: g.chain, category: "" })).group && (!!r || !g.bare); }; }, [st, shopList, catNames, places, allExpenses, classOf]);
  const [by, setByRaw] = useState(getPatternBy); // chain | branch
  const setBy = (v) => { setByRaw(v); setPatternBy(v); setOpenShop(null); };
  const savePlaces = (next, msg) => { vibrate(10); const prev = places.matches, ok = setPlaceMatches(next); setUndo({ back: () => setPlaceMatches({ ...getPlaceMatches(), same: prev.same, diff: prev.diff }), msg: ok ? msg : "This phone's storage is full, so that wasn't saved." }); };
  const inside = useMemo(() => (st.pick.length ? groupsInside(st.groups, st.pick) : null), [st]);
  const [span, setSpanRaw] = useState(getPatternSpan);
  const setSpan = (s) => { setSpanRaw(s); setPatternSpan(s); };
  const [leave, setLeaveRaw] = useState(getPatternLeaveOut);
  const setLeave = (fn) => setLeaveRaw((cur) => { const next = typeof fn === "function" ? fn(cur) : fn; setPatternLeaveOut(next); return next; });
  const [trips, setTripsRaw] = useState(getTrips);
  // Changes from another device: show them, and drop an Undo that would take them back.
  useEffect(() => { const h = () => { setSavedGroups(getGroups()); setLeaveRaw(getPatternLeaveOut()); setTripsRaw(getTrips()); setUndo(null); }; window.addEventListener(VIEW_SYNCED_EVT, h); return () => window.removeEventListener(VIEW_SYNCED_EVT, h); }, []);
  const saveTrips = (list) => { setTrips(list); setTripsRaw(getTrips()); };
  const [full, setFull] = useState(false);
  const [per, setPer] = useState("month");
  const [sheet, setSheet] = useState(false);
  const [find, setFind] = useState("");
  const [openShop, setOpenShop] = useState(null);
  const [openCat, setOpenCat] = useState(null);
  const [allShops, setAllShops] = useState(false);
  const [tripForm, setTripForm] = useState(null);

  const from = useMemo(() => patternStart(allExpenses, span, today), [allExpenses, span, today]);
  const allRows = useMemo(() => allExpenses.filter((r) => r.date && r.date >= from && r.date <= today), [allExpenses, from, today]);
  const rows = useMemo(() => (inside ? allRows.filter((r) => inside.has(classOf(r).group)) : allRows), [allRows, inside, classOf]);
  const isLeft = (r) => !full && !!patternWhy(r, leave);
  const totals = useMemo(() => groupTotals(allRows, isLeft, classOf, inside), [allRows, leave, full, classOf, inside]);
  const needs = useMemo(() => groupNeeds(allRows.filter((r) => !isLeft(r)), classOf), [allRows, leave, full, classOf]);
  const parts = useMemo(() => (st.pick.length ? groupParts(st.groups, st.pick) : []), [st]);
  const partOf = (r) => { const g = classOf(r).group; return "s" + parts.findIndex((p) => p.inside.has(g)); };
  const split = useMemo(() => patternSplit(rows, leave, full), [rows, leave, full]);
  const counted = split.counted;
  const partSums = useMemo(() => parts.map((p, i) => { const a = counted.filter((r) => partOf(r) === "s" + i); return { ...p, k: "s" + i, color: GRP_COLORS[i % GRP_COLORS.length], amount: a.reduce((t, r) => t + (Number(r.amount) || 0), 0), count: a.length, shops: [...new Set(a.map(grpShopName).filter(Boolean))] }; }).filter((p, i) => p.count || (i < parts.length - 1 || parts.length === 1)), [parts, counted, classOf]);
  const pickName = st.pick.map((i) => (st.groups.find((g) => g.id === i) || {}).name).join(" + ");
  const tripWeeks = useMemo(() => new Set(trips.flatMap((t) => { const out = []; for (let d = patDate(t.from); patYmd(d) <= t.to; d.setDate(d.getDate() + 1)) out.push(patWeekOf(patYmd(d))); return out; })), [trips]);
  const buckets = useMemo(() => (parts.length ? patternBuckets(counted, per, from, today, partOf, parts.map((_, i) => "s" + i)) : patternBuckets(counted, per, from, today)).map((b) => ({ ...b, trip: per === "week" && tripWeeks.has(b.key) })), [counted, per, from, today, tripWeeks, parts, classOf]);
  const days = useMemo(() => patternDays(counted, from, today, trips), [counted, from, today, trips]);
  const shopRows = useMemo(() => placeRows(counted, places, by), [counted, places, by]);
  const shopsList = useMemo(() => patternShops(shopRows, from, today), [shopRows, from, today]);
  const cats = useMemo(() => {
    const m = {}; counted.forEach((r) => { const c = m[r.category] || (m[r.category] = { name: r.category, amount: 0, count: 0 }); c.amount += Number(r.amount) || 0; c.count += 1; });
    return Object.values(m).sort((a, b) => b.amount - a.amount);
  }, [counted]);
  const grocWeeks = useMemo(() => patternBuckets(inside ? counted : counted.filter((r) => patternGroup(r) === "g"), "week", from, today, () => "v", ["v"]).map((b) => ({ label: patDayLabel(b.key), v: b.v, key: b.key })), [counted, from, today, inside]);
  const tripCost = (t) => rows.filter((r) => r.date >= t.from && r.date <= t.to && !patternWhy(r, leave)).reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const tripDays = (t) => Math.round((patDate(t.to) - patDate(t.from)) / 86400000) + 1;

  const toggle = (kind, value) => { vibrate(10); setLeave((l) => ({ ...l, [kind]: (l[kind] || []).includes(value) ? l[kind].filter((x) => x !== value) : [...(l[kind] || []), value] })); };
  const leaveShop = (label) => { vibrate(10); const x = placeLeave(places, by, label), add = (a, b) => [...new Set([...(a || []), ...b])]; if (!x.shops.length && !x.places.length) x.shops = [label];
    setLeave((l) => ({ ...l, shops: add(l.shops, x.shops), ...(x.places.length || l.places ? { places: add(l.places, x.places) } : {}) })); };
  const chipLabel = (c) => c.kind === "places" ? (() => { const l = places.leaves.get(c.value); return l ? placeLabel(l.shop, l.branch) + (l.bare ? " · no branch" : "") : "One branch"; })() : c.kind === "types" ? (c.value === "fixed" ? "Fixed entries" : c.value === "outlier" ? "Outliers" : (EXPENSE_TYPES[c.value]?.label || c.value))
    : c.kind === "ids" ? (c.sample ? `${c.sample.shop || c.sample.category} · ${patDayLabel(c.sample.date)}` : "One entry (not in this period)") : c.value;
  const sumOf = (f) => { const a = allRows.filter(f); return { amount: a.reduce((s, r) => s + (Number(r.amount) || 0), 0), count: a.length }; };
  const spanName = span === "all" ? "All time" : span === "3" ? "Last 3 months" : `Last ${span} months`;

  const card = { background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 14, marginBottom: 12 };
  const h2 = { fontSize: 14.5, fontWeight: 700, color: "#fff", margin: "0 0 2px" };
  const sub = { fontSize: 11.5, color: theme.textMuted, margin: "0 0 10px" };
  const btn = (primary) => ({ border: primary ? "none" : `1px solid ${theme.cardBorder}`, background: primary ? theme.primary : theme.inputBg, color: "#fff", borderRadius: 10, padding: "9px 12px", fontSize: 12.5, fontWeight: 650, cursor: "pointer", minHeight: 40, fontFamily: "inherit" });
  const seg = (on) => ({ border: "none", background: on ? theme.primaryGlow : "transparent", color: on ? "#fff" : theme.textMuted, fontSize: 11.5, fontWeight: 700, padding: "6px 10px", borderRadius: 7, cursor: "pointer", fontFamily: "inherit" });
  const segBox = { display: "inline-flex", gap: 3, background: theme.inputBg, borderRadius: 9, padding: 3, flexWrap: "wrap" };
  const pill = { display: "inline-flex", alignItems: "center", gap: 6, border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, borderRadius: 999, padding: "5px 6px 5px 10px", fontSize: 12, margin: "0 6px 6px 0", color: theme.text };
  const row = { display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: `1px solid ${theme.cardBorder}` };
  const input = { background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.text, borderRadius: 8, padding: "8px 10px", fontSize: 13, fontFamily: "inherit", minWidth: 0 };
  const box = (c) => ({ background: theme.inputBg, borderRadius: 10, padding: 10, boxShadow: `inset 0 0 0 1px ${c}55` });
  const check = (kind, value, label, meta) => (
    <label key={kind + value} style={{ ...row, cursor: "pointer", fontSize: 13 }}>
      <input type="checkbox" checked={leave[kind].includes(value)} onChange={() => toggle(kind, value)} style={{ width: 20, height: 20 }} />
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", color: theme.text }}>{label}</span>
      <span style={{ fontSize: 11.5, color: theme.textMuted, whiteSpace: "nowrap" }}>{meta}</span>
    </label>
  );
  const metaOf = (f) => { const s = sumOf(f); return `${fmt(Math.round(s.amount))} · ${s.count}`; };
  const shownShops = allShops ? shopsList : shopsList.slice(0, 8);
  const findLc = find.trim().toLowerCase();
  const entryChoices = useMemo(() => {
    const seen = new Set(), list = [];
    [...allRows].sort((a, b) => b.amount - a.amount).forEach((r) => {
      const id = patEntryId(r); if (seen.has(id)) return;
      if (findLc && !(`${r.shop} ${r.category} ${r.date} ${r.amount} ${r.notes || ""}`.toLowerCase().includes(findLc))) return;
      seen.add(id); list.push(r);
    });
    return list.slice(0, findLc ? 30 : 8);
  }, [allRows, findLc]);
  const S = { card, h2, sub, btn, input, head: { fontSize: 12.5, color: theme.textMuted, fontWeight: 600, margin: "12px 0 6px" },
    link: { background: "none", border: "none", color: "#60a5fa", padding: "8px 0", cursor: "pointer", fontSize: 12.5, fontFamily: "inherit" } };
  const n3 = (t) => `${fmt(Math.round(t.amount))} · ${patN(t.count, "entry", "entries")}`;

  return (
    <div>
      <ViewSyncNote />
      <GroupPicker st={st} setPick={setPick} save={saveGroups} S={S} />
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ minWidth: 0 }}>
            <div style={h2}>{inside ? pickName : "What these patterns count"}</div>
            <div style={sub}>{spanName} · left-out spending is only hidden here, your entries stay as they are</div>
          </div>
          <div style={{ ...segBox, marginBottom: 8 }}>{[["3", "3 months"], ["6", "6"], ["12", "12"], ["all", "All"]].map(([k, l]) => <button key={k} style={seg(span === k)} onClick={() => setSpan(k)}>{l}</button>)}</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
          <div style={box(theme.success)} data-pat="counted">
            <div style={{ fontSize: 11, color: theme.textMuted }}>{inside ? "Counted" : "Counted, in a group"}</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#fff" }}>{fmt(Math.round(totals.shown.amount))}</div>
            <div style={{ fontSize: 11, color: theme.textMuted }}>{patN(totals.shown.count, "entry", "entries")}</div>
          </div>
          <div style={box(theme.warning)} data-pat="left-out">
            <div style={{ fontSize: 11, color: theme.textMuted }}>Left out by you</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: theme.warning }}>{fmt(Math.round(split.leftAmount))}</div>
            <div style={{ fontSize: 11, color: theme.textMuted }}>{patN(split.left.length, "entry", "entries")}</div>
          </div>
          <div style={box("#38bdf8")} data-pat="unsorted">
            <div style={{ fontSize: 11, color: theme.textMuted }}>Not classified yet</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#7dd3fc" }}>{fmt(Math.round(totals.unsorted.amount))}</div>
            <div style={{ fontSize: 11, color: theme.textMuted }}>{patN(totals.unsorted.count, "entry", "entries")}</div>
          </div>
        </div>
        <div data-pat="sum" style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 8 }}>
          {inside ? <>Other groups, not shown: {n3(totals.other)}. All four add up to {n3(totals.all)}. The charts below cover only your pick.</>
            : <>All three add up to {n3(totals.all)}. The charts below cover everything except what you left out: {n3({ amount: split.countedAmount, count: split.counted.length })}.</>}
        </div>
        {inside && <div style={{ marginTop: 8 }}>{partSums.map((p) => <div key={p.id} data-grp-part={p.name} style={{ ...row, alignItems: "flex-start" }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: p.color, marginTop: 4, flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{p.name}</div><div style={{ fontSize: 11, color: theme.textMuted, overflowWrap: "anywhere" }}>{p.shops.slice(0, 4).join(", ")}{p.shops.length > 4 ? ` +${p.shops.length - 4} more` : ""}</div></div>
          <div style={{ textAlign: "right", fontSize: 13, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{fmt(Math.round(p.amount))}<div style={{ fontSize: 11, fontWeight: 400, color: theme.textMuted }}>{p.count}</div></div>
        </div>)}</div>}
        <div style={{ fontSize: 12.5, color: theme.textMuted, fontWeight: 600, margin: "12px 0 6px" }}>Left out of patterns</div>
        <div>
          {full ? <span style={{ fontSize: 12, color: theme.textMuted }}>Showing everything. Nothing is left out right now.</span>
            : split.chips.length ? split.chips.map((c) => (
              <span key={c.kind + c.value} style={pill}>
                <span>{chipLabel(c)} · <b style={{ color: "#fff" }}>{fmt(Math.round(c.amount))}</b> · {c.count}</span>
                <button aria-label={"Count " + chipLabel(c) + " again"} onClick={() => toggle(c.kind, c.value)} style={{ background: "none", border: "none", color: theme.textMuted, fontWeight: 700, cursor: "pointer", fontSize: 14, padding: "0 6px", minHeight: 28 }}>✕</button>
              </span>
            )) : <span style={{ fontSize: 12, color: theme.textMuted }}>Nothing left out.</span>}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
          <button style={btn(false)} onClick={() => { setFind(""); setSheet(true); }}>Change what's left out</button>
          <button style={btn(true)} onClick={() => setFull((f) => !f)}>{full ? "Back to patterns" : "Show full total"}</button>
        </div>
        <div style={{ fontSize: 11, color: theme.textDim, marginTop: 8 }}>Remembered for next time. Weekend peaks are never left out automatically.</div>
      </div>

      <NeedsClassification needs={needs} st={st} save={saveGroups} S={S} />
      <YourGroups rows={allRows.filter((r) => !isLeft(r))} classOf={classOf} st={st} save={saveGroups} catNames={catNames} S={S} />
      <SameShopReview places={places} save={savePlaces} S={S} />
      <ChainsAndBranches places={places} noGroup={noGroup} S={S} />

      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
          <div><div style={h2}>{inside ? pickName : "Groceries, travel and everything else"}</div><div style={sub}>Per {per}, from counted spending</div></div>
          <div style={{ ...segBox, flexWrap: "nowrap", flexShrink: 0 }}><button style={seg(per === "month")} onClick={() => setPer("month")}>Month</button><button style={seg(per === "week")} onClick={() => setPer("week")}>Week</button></div>
        </div>
        <PatStack data={buckets} series={inside ? partSums : PAT_SERIES} label={(d) => per === "month" ? patMonthLabel(d.key) : patDayLabel(d.key)} />
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: 11.5, color: theme.textMuted, marginTop: 6 }}>
          {(inside ? partSums : PAT_SERIES).map((p) => <span key={p.k}><span style={{ display: "inline-block", width: 9, height: 9, borderRadius: 3, background: p.color, marginRight: 5 }} />{p.name}</span>)}
          {per === "week" && trips.length > 0 && <span><span style={{ display: "inline-block", width: 9, height: 3, background: PAT_COL.trip, marginRight: 5, verticalAlign: "middle" }} />Trip week</span>}
        </div>
      </div>

      <div style={card}>
        <div style={h2}>Weekdays and weekends</div>
        <div style={sub}>Average spent per day{trips.length ? " · trip days shown apart" : ""}</div>
        <div style={{ display: "grid", gridTemplateColumns: trips.length ? "1fr 1fr 1fr" : "1fr 1fr", gap: 8, marginBottom: 8 }}>
          <div style={box(theme.cardBorder)}><div style={{ fontSize: 11, color: theme.textMuted }}>Weekday</div><div style={{ fontSize: 17, fontWeight: 800, color: "#fff" }}>{fmt(days.weekday)}</div></div>
          <div style={box(theme.cardBorder)}><div style={{ fontSize: 11, color: theme.textMuted }}>Weekend</div><div style={{ fontSize: 17, fontWeight: 800, color: "#fff" }}>{fmt(days.weekend)}</div></div>
          {trips.length > 0 && <div style={box(PAT_COL.trip)}><div style={{ fontSize: 11, color: theme.textMuted }}>Trip day</div><div style={{ fontSize: 17, fontWeight: 800, color: PAT_COL.trip }}>{days.tripDays ? fmt(days.trip) : "—"}</div></div>}
        </div>
        <PatBars data={days.byDow.map((d) => ({ label: DOW_SHORT[d.dow], v: d.avg, we: d.dow === 0 || d.dow === 6 }))} hi={(d) => d.we} />
      </div>

      <div style={card}>
        <div style={h2}>Everyday spending by category</div>
        <div style={sub}>Counted spending · tap a category to see its shops</div>
        {cats.length === 0 && <div style={{ fontSize: 12, color: theme.textMuted }}>Nothing counted in this period.</div>}
        {cats.map((c, i) => {
          const open = openCat === c.name, cs = open ? shopsList.filter((s) => shopRows.some((r) => r.shop === s.shop && r.category === c.name)) : [];
          return <div key={c.name} style={i ? { borderTop: `1px solid ${theme.cardBorder}` } : null}>
            <button onClick={() => setOpenCat(open ? null : c.name)} style={{ width: "100%", background: "none", border: "none", color: theme.text, padding: "9px 0", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13 }}><span>{c.name}</span><b style={{ color: "#fff" }}>{fmt(Math.round(c.amount))}</b></div>
              <div style={{ height: 8, borderRadius: 5, background: theme.inputBg, overflow: "hidden", margin: "5px 0 3px" }}><i style={{ display: "block", height: "100%", width: `${Math.round((c.amount / cats[0].amount) * 100)}%`, background: getCatColor(c.name) }} /></div>
              <div style={{ fontSize: 11, color: theme.textMuted }}>{patN(c.count, "entry", "entries")} · {split.countedAmount ? Math.round((c.amount / split.countedAmount) * 100) : 0}%</div>
            </button>
            {open && <div style={{ padding: "0 0 8px 10px" }}>{cs.slice(0, 6).map((s) => <div key={s.shop} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: theme.textMuted, padding: "3px 0" }}><span>{s.shop}</span><span>{patN(s.visits, "visit", "visits")} · {fmt(s.amount)}</span></div>)}</div>}
          </div>;
        })}
      </div>

      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}><div style={h2}>Shops you go to most</div>
          <div style={{ ...segBox, flexWrap: "nowrap", flexShrink: 0 }} data-place="by"><button aria-pressed={by === "chain"} style={seg(by === "chain")} onClick={() => setBy("chain")}>Chain</button><button aria-pressed={by === "branch"} style={seg(by === "branch")} onClick={() => setBy("branch")}>Branch</button></div></div>
        <div style={sub}>How often you go, what a visit usually costs, and how it's changing · tap a shop for month by month</div>
        {shownShops.length === 0 && <div style={{ fontSize: 12, color: theme.textMuted }}>No shops in this period.</div>}
        {shownShops.map((s, i) => {
          const open = openShop === s.shop;
          return <div key={s.shop} style={i ? { borderTop: `1px solid ${theme.cardBorder}` } : null} data-pat-shop={s.shop}>
            <button onClick={() => setOpenShop(open ? null : s.shop)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, background: "none", border: "none", color: theme.text, padding: "9px 0", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, overflowWrap: "anywhere" }}>{s.shop}</div>
                <div style={{ fontSize: 11, color: theme.textMuted }}>{s.category} · {patN(s.perMonth, "visit", "visits")} a month · usually {fmt(s.usual)}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{fmt(s.amount)}</div>
                <div style={{ fontSize: 11, color: s.trend === "up" ? theme.warning : s.trend === "down" ? theme.success : theme.textMuted }}>{s.trend === "up" ? "▲ more lately" : s.trend === "down" ? "▼ less lately" : "steady"}</div>
              </div>
            </button>
            {open && <div style={{ paddingBottom: 10 }}>
              <PatBars data={s.series.map((m) => ({ label: patMonthLabel(m.month), v: m.amount }))} height={70} color={PAT_COL.g} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 4 }}>
                <span style={{ fontSize: 11, color: theme.textMuted }}>{patN(s.visits, "visit", "visits")} in {spanName.toLowerCase()}</span>
                <button style={{ ...btn(false), minHeight: 34, padding: "6px 10px", fontSize: 12 }} onClick={() => leaveShop(s.shop)}>{by === "branch" ? "Leave this branch out" : "Leave this shop out"}</button>
              </div>
            </div>}
          </div>;
        })}
        {shopsList.length > 8 && <button onClick={() => setAllShops((a) => !a)} style={{ background: "none", border: "none", color: "#60a5fa", padding: "6px 0", cursor: "pointer", fontSize: 12.5, fontFamily: "inherit" }}>{allShops ? "Show fewer" : `Show all ${shopsList.length} shops`}</button>}
      </div>

      <div style={card}>
        <div style={h2}>{inside ? pickName + ", week by week" : "Grocery spending, week by week"}</div>
        <div style={sub}>{inside ? "Counted spending in your pick" : "Supermarket and convenience stores, counted spending"}{trips.length ? " · trip weeks in orange" : ""}</div>
        <PatBars data={grocWeeks} color={PAT_COL.g} hi={(d) => tripWeeks.has(d.key)} />
      </div>

      <div style={card}>
        <div style={h2}>Trips</div>
        <div style={sub}>Days you mark as a trip are compared separately, so a trip doesn't look like a normal weekend.</div>
        {trips.map((t) => (
          <div key={t.id} style={{ ...row, borderTop: `1px solid ${theme.cardBorder}` }} data-pat-trip={t.name}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: PAT_COL.trip, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: theme.text }}>{t.name}, {patTripLabel(t)}</div>
              <div style={{ fontSize: 11, color: theme.textMuted }}>{fmt(Math.round(tripCost(t)))} over {tripDays(t)} {tripDays(t) === 1 ? "day" : "days"}</div>
            </div>
            <button aria-label={"Remove trip " + t.name} onClick={() => saveTrips(trips.filter((x) => x.id !== t.id))} style={{ background: "none", border: "none", color: theme.textMuted, cursor: "pointer", fontSize: 15, minWidth: 36, minHeight: 36 }}>✕</button>
          </div>
        ))}
        {tripForm ? (
          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            <input style={input} placeholder="Name, e.g. Kyoto" value={tripForm.name} maxLength={40} onChange={(e) => setTripForm({ ...tripForm, name: e.target.value })} aria-label="Trip name" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <label style={{ fontSize: 11, color: theme.textMuted }}>From<input type="date" style={{ ...input, width: "100%", boxSizing: "border-box", marginTop: 3 }} value={tripForm.from} onChange={(e) => setTripForm({ ...tripForm, from: e.target.value, to: tripForm.to && tripForm.to >= e.target.value ? tripForm.to : e.target.value })} /></label>
              <label style={{ fontSize: 11, color: theme.textMuted }}>To<input type="date" style={{ ...input, width: "100%", boxSizing: "border-box", marginTop: 3 }} value={tripForm.to} min={tripForm.from || undefined} onChange={(e) => setTripForm({ ...tripForm, to: e.target.value })} /></label>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button style={btn(true)} disabled={!tripForm.from || !tripForm.to} onClick={() => { saveTrips([...trips, { id: "t" + Date.now(), name: tripForm.name, from: tripForm.from, to: tripForm.to }]); setTripForm(null); }}>Save trip</button>
              <button style={btn(false)} onClick={() => setTripForm(null)}>Cancel</button>
            </div>
          </div>
        ) : <button style={{ ...btn(false), marginTop: 8 }} onClick={() => setTripForm({ name: "", from: today, to: today })}>+ Add a trip</button>}
      </div>

      {undo && <div role="status" data-grp="undo" style={{ position: "fixed", left: 12, right: 12, bottom: "calc(84px + env(safe-area-inset-bottom))", maxWidth: 520, margin: "0 auto", zIndex: 400, background: "#26263f", border: `1px solid ${theme.cardBorder}`, borderRadius: 12, padding: "8px 8px 8px 14px", display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#fff", boxShadow: "0 6px 20px rgba(0,0,0,.4)" }}>
        <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{undo.msg}</span>
        <button style={{ ...S.link, padding: "8px 10px", fontWeight: 700 }} onClick={() => { if (undo.back) { undo.back(); setUndo(null); return; } const back = { ...undo.prev, pick: st.pick }; setGroups(back); setSavedGroups(back); setUndo(null); }}>Undo</button>
        <button aria-label="Close message" style={{ ...S.link, color: theme.textMuted, padding: "8px 10px" }} onClick={() => setUndo(null)}>✕</button>
      </div>}
      {sheet && (
        <Modal sheet onClose={() => setSheet(false)}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={h2}>Leave out of patterns</div>
              <button style={btn(true)} onClick={() => setSheet(false)}>Done</button>
            </div>
            <div style={sub}>Only changes this view. Your entries are not changed. Amounts are for {spanName.toLowerCase()}.</div>
            <div style={{ fontSize: 12.5, color: theme.textMuted, fontWeight: 600, marginTop: 10 }}>By kind of entry</div>
            {check("types", "fixed", "Fixed (rent, bills)", metaOf((r) => (r.expense_type || "normal") === "fixed"))}
            {check("types", "outlier", "Outliers", metaOf((r) => r.expense_type === "outlier"))}
            <div style={{ fontSize: 12.5, color: theme.textMuted, fontWeight: 600, marginTop: 12 }}>By category</div>
            {[...new Set([...allRows.map((r) => r.category), ...leave.cats])].filter(Boolean).sort().map((c) => check("cats", c, c, metaOf((r) => r.category === c)))}
            <div style={{ fontSize: 12.5, color: theme.textMuted, fontWeight: 600, marginTop: 12 }}>By shop</div>
            {[...new Set([...allRows.map((r) => r.shop), ...leave.shops])].filter(Boolean).sort().map((s) => check("shops", s, s, metaOf((r) => r.shop === s)))}
            <div style={{ fontSize: 12.5, color: theme.textMuted, fontWeight: 600, marginTop: 12 }}>Single entries</div>
            <input style={{ ...input, width: "100%", boxSizing: "border-box", margin: "6px 0" }} placeholder="Find an entry: shop, date or amount" value={find} onChange={(e) => setFind(e.target.value)} aria-label="Find an entry" />
            {!findLc && <div style={{ fontSize: 11, color: theme.textDim }}>Largest entries in this period</div>}
            {entryChoices.map((r) => check("ids", patEntryId(r), `${r.shop || r.category} · ${r.date}`, fmt(Math.round(r._record ? Number(r._record.amount) : Number(r.amount)))))}
            {findLc && entryChoices.length === 0 && <div style={{ fontSize: 12, color: theme.textMuted, padding: "6px 0" }}>No entry matches.</div>}
          </div>
        </Modal>
      )}
    </div>
  );
}
// Overview: the usual totals, or spending patterns. The choice is remembered.
function OverviewTabs(props) {
  const { theme } = useTheme();
  const [tab, setTabRaw] = useState(getOverviewTab);
  const setTab = (t) => { setTabRaw(t); setOverviewTab(t); };
  const b = (on) => ({ border: "none", borderRadius: 9, padding: "9px 4px", fontSize: 12.5, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", color: on ? "#fff" : theme.textMuted, background: on ? theme.primaryGlow : "transparent" });
  return (
    <>
      <div role="tablist" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, padding: 4, background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 12, margin: "0 0 12px" }}>
        <button role="tab" aria-selected={tab === "totals"} style={b(tab === "totals")} onClick={() => setTab("totals")}>Totals</button>
        <button role="tab" aria-selected={tab === "patterns"} style={b(tab === "patterns")} onClick={() => setTab("patterns")}>Patterns</button>
      </div>
      {tab === "patterns" ? <PatternsView allExpenses={props.allExpenses} /> : <OverviewView {...props} />}
    </>
  );
}
function OverviewView({ filtered, totalSpend, monthlyAvg, dailyAvg, monthlyData, catData, topShops, allExpenses, scope = null, onShowAll = () => {} }) {
  const { theme, getCatIcon, getCatColor, categories, shops, tags } = useTheme();
  const places = usePlaces(allExpenses);
  // Names you joined as one branch are added together here. The entries keep the names they were saved with.
  const byBranch = useMemo(() => branchBreakdown(filtered.map((r) => { const g = places.of(r); return g ? { ...r, shop: g.chain, place_name: g.branch } : r; })), [filtered, places]);
  const [timeRange, setTimeRange] = useState("monthly"); // monthly | weekly | daily | timeline (by filing time)
  const [span, setSpanRaw] = useState(getStoredGraphSpan); // recent | long | all — how far back the chart looks; remembered
  const setSpan = (s) => { setSpanRaw(s); setStoredGraphSpan(s); };
  const [allCats, setAllCats] = useState(false);
  const [allShops, setAllShops] = useState(false);
  const isTimeline = timeRange === "timeline";
  const [playPos, setPlayPos] = useState(null); // null = whole chart; else a float bucket index
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [basis, setBasis] = useState("spent"); // timeline x-axis: "filed" = created_at, "spent" = expense date
  const bySpent = isTimeline && basis === "spent";
  const [filters, setFilters] = useState(getStoredGraphFilters);
  const [filterOpen, setFilterOpen] = useState(false); const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [filterToast, setFilterToast] = useState(null);

  useEffect(() => { setStoredGraphFilters(filters); }, [filters]);
  useEffect(() => {
    if (!filterToast) return;
    const t = setTimeout(() => setFilterToast(null), 2000);
    return () => clearTimeout(t);
  }, [filterToast]);

  const hasActiveFilters = filters.excludeOutliers || filters.excludeFixed ||
    filters.categories.length > 0 || filters.shops.length > 0 || filters.tags.length > 0 ||
    !!filters.dateFrom || !!filters.dateTo;

  const toggleField = (field) => { vibrate(10); setFilters(f => ({ ...f, [field]: !f[field] })); };
  const toggleInArray = (field, val) => { vibrate(10); setFilters(f => ({
    ...f, [field]: f[field].includes(val) ? f[field].filter(x => x !== val) : [...f[field], val],
  })); };
  const setDate = (field, val) => setFilters(f => ({ ...f, [field]: val }));
  const resetFilters = () => { vibrate(10); setFilters({ ...DEFAULT_GRAPH_FILTERS, categories: [], shops: [], tags: [] }); setFilterToast("Filters reset"); };

  const chipStyle = (active, color) => ({
    padding: "5px 10px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 11,
    display: "flex", alignItems: "center", gap: 4,
    background: active ? `${color}30` : theme.cardBg,
    color: active ? color : theme.textMuted,
    outline: active ? `2px solid ${color}` : `1px solid ${theme.cardBorder}`,
  });
  const filterLabelStyle = { fontSize: 10, color: theme.textMuted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, display: "block" };
  const dateInputStyle = { background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.text, padding: "6px 10px", borderRadius: 8, fontSize: 12, fontFamily: "inherit" };

  // Calculate data for different time ranges
  // Graph-filtered dataset (filters applied on top of the raw expenses).
  const graphFiltered = useMemo(() => applyGraphFilters(allExpenses, filters), [allExpenses, filters]);

  // One bucketing routine for all four modes. Spend modes bucket by expense date; the
  // Timeline mode buckets by the moment the entry was FILED (created_at), so it shows how
  // the database was populated — including backfilled months — not when the money was spent.
  const chartInfo = useMemo(() => {
    const fd = graphFiltered;
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const custom = !!(filters.dateFrom || filters.dateTo);
    const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
    const dayKey = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const mondayOf = (dt) => { const x = new Date(dt); const day = x.getDay(); x.setDate(x.getDate() - (day === 0 ? 6 : day - 1)); x.setHours(0, 0, 0, 0); return x; };
    const filedKey = (e) => { const t = e.created_at || e._ts; if (!t) return null; const d = new Date(t); return isNaN(d) ? null : dayKey(d); };
    const keyOf = isTimeline && !bySpent ? filedKey : (e) => e.date;
    const keys = fd.map(keyOf).filter(Boolean).sort();
    const noStamps = isTimeline && !bySpent && fd.length > 0 && keys.length === 0;
    if (!keys.length) return { data: [], gran: isTimeline ? "daily" : timeRange, from: dayKey(now), to: dayKey(now), noStamps, lagDays: null, dbTotal: 0 };
    const firstD = parse(keys[0]), lastD = parse(keys[keys.length - 1]);
    // Granularity: spend modes are fixed; the timeline picks one that fits the span.
    const gran = !isTimeline ? timeRange : span === "recent" ? "daily" : span === "long" ? "weekly" : ((lastD - firstD) / 86400000 > 548 ? "monthly" : "weekly");
    // Window: custom dates win; "all" is the data extent; otherwise a fixed look-back.
    let fromD, toD;
    if (custom) { fromD = filters.dateFrom ? parse(filters.dateFrom) : firstD; toD = filters.dateTo ? parse(filters.dateTo) : lastD; }
    else if (span === "all") { fromD = firstD; toD = lastD > now ? lastD : now; }
    else {
      toD = now; fromD = new Date(now);
      if (isTimeline) fromD.setDate(now.getDate() - (span === "recent" ? 59 : 364));
      else if (gran === "monthly") fromD.setMonth(now.getMonth() - (span === "recent" ? 11 : 23));
      else if (gran === "weekly") fromD.setDate(now.getDate() - (span === "recent" ? 11 : 25) * 7);
      else fromD.setDate(now.getDate() - (span === "recent" ? 59 : 179));
    }
    const buckets = [], idx = {};
    if (gran === "monthly") {
      let d = new Date(fromD.getFullYear(), fromD.getMonth(), 1); const end = new Date(toD.getFullYear(), toD.getMonth(), 1);
      while (d <= end) { const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; idx[k] = buckets.length; buckets.push({ key: k, label: `${MONTHS_SHORT[d.getMonth() + 1]} ${String(d.getFullYear()).slice(2)}`, start: new Date(d), total: 0, count: 0, items: [] }); d = new Date(d.getFullYear(), d.getMonth() + 1, 1); }
    } else if (gran === "weekly") {
      let d = mondayOf(fromD); const end = mondayOf(toD);
      while (d <= end) { const k = dayKey(d); idx[k] = buckets.length; buckets.push({ key: k, label: `${d.getMonth() + 1}/${d.getDate()}`, start: new Date(d), total: 0, count: 0, items: [] }); d = new Date(d); d.setDate(d.getDate() + 7); }
    } else {
      let d = new Date(fromD); d.setHours(0, 0, 0, 0); const end = new Date(toD); end.setHours(0, 0, 0, 0);
      while (d <= end) { const k = dayKey(d); idx[k] = buckets.length; buckets.push({ key: k, label: `${d.getMonth() + 1}/${d.getDate()}`, start: new Date(d), total: 0, count: 0, items: [] }); d = new Date(d); d.setDate(d.getDate() + 1); }
    }
    const bucketOf = (k) => gran === "daily" ? idx[k] : gran === "monthly" ? idx[k.slice(0, 7)] : idx[dayKey(mondayOf(parse(k)))];
    let before = 0, beforeSpend = 0, lagSum = 0, lagN = 0;
    const startKey = buckets.length ? dayKey(buckets[0].start) : null;
    fd.forEach((e) => {
      const k = keyOf(e); if (!k) return;
      if (isTimeline && startKey && k < startKey) { before += 1; beforeSpend += e.amount; return; }
      const i = bucketOf(k); if (i == null) return;
      buckets[i].total += e.amount; buckets[i].count += 1; if (isTimeline) buckets[i].items.push(e);
      if (isTimeline && !bySpent && e.date) { const lag = Math.round((parse(k) - parse(e.date)) / 86400000); if (isFinite(lag)) { lagSum += lag; lagN += 1; } }
    });
    if (isTimeline) {
      let cum = before, cs = beforeSpend;
      buckets.forEach((b) => {
        // Per-period value on the axis (so gaps show as dips to zero); running totals kept for the overlay.
        cum += b.count; cs += b.total; b.spend = b.total; b.cum = cum; b.cumSpend = cs; b.total = bySpent ? b.spend : b.count;
        b.items.sort((p, q) => bySpent ? String(q.date).localeCompare(String(p.date)) : String(q.created_at || "").localeCompare(String(p.created_at || "")));
      });
    }
    const fmtLocal = (dt) => dayKey(dt);
    // The days the buckets actually cover: a monthly window starts on the 1st, a weekly one on a Monday.
    let winTo = null;
    if (buckets.length) { const last = new Date(buckets[buckets.length - 1].start); if (gran === "monthly") last.setMonth(last.getMonth() + 1, 0); else if (gran === "weekly") last.setDate(last.getDate() + 6); winTo = dayKey(last); }
    return { data: buckets, gran, from: fmtLocal(fromD), to: fmtLocal(toD), winFrom: startKey, winTo, noStamps: false, lagDays: lagN ? Math.round(lagSum / lagN) : null, dbTotal: before + buckets.reduce((s, b) => s + b.count, 0) };
  }, [graphFiltered, timeRange, span, isTimeline, bySpent, filters.dateFrom, filters.dateTo]);
  const chartData = chartInfo.data;
  // Bars show the per-period figure; in Timeline mode that is entries filed, while the area shows the running total.
  const barData = useMemo(() => isTimeline ? chartData.map((b) => ({ ...b, total: b.count })) : chartData, [chartData, isTimeline]);
  const labelStep = Math.max(1, Math.ceil(chartData.length / 12));

  // Playback: the whole window plays in ~12 s at 1×, frame-driven so it stays smooth at any length.
  const nB = chartData.length;
  useEffect(() => { setPlaying(false); setPlayPos(null); }, [timeRange, span, basis, filters.dateFrom, filters.dateTo]);
  useEffect(() => {
    if (!playing || nB < 2) return;
    let raf, last = performance.now();
    const perSec = ((nB - 1) / 12) * speed;
    const step = (t) => {
      const dt = Math.min(0.1, (t - last) / 1000); last = t;
      setPlayPos((p) => Math.min(nB - 1, (p == null ? 0 : p) + dt * perSec));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, nB]);
  useEffect(() => { if (playing && playPos != null && playPos >= nB - 1) setPlaying(false); }, [playing, playPos, nB]);
  const playIdx = playPos == null ? -1 : Math.min(nB - 1, Math.floor(playPos));
  const playCur = playIdx >= 0 ? chartData[playIdx] : null;
  // The last few entries filed up to the playhead — the "being written" ticker.
  const playFeed = useMemo(() => {
    if (playIdx < 0) return [];
    const out = [];
    for (let i = playIdx; i >= 0 && out.length < 4; i--) for (const e of chartData[i].items || []) { if (out.length >= 4) break; out.push(e); }
    return out;
  }, [playIdx, chartData]);
  const startPlay = () => { if (playPos == null || playPos >= nB - 1) setPlayPos(0); setPlaying(true); };
  const bucketDate = (b) => {
    if (!b) return "";
    const d = b.start, ds = `${d.getDate()} ${MONTHS_SHORT[d.getMonth() + 1]} ${d.getFullYear()}`;
    return chartInfo.gran === "monthly" ? `${MONTHS_SHORT[d.getMonth() + 1]} ${d.getFullYear()}` : chartInfo.gran === "weekly" ? `Week of ${ds}` : ds;
  };

  // Date span the chart currently covers (for the exclusion summary).
  const windowRange = useMemo(() => ({ start: chartInfo.from, end: chartInfo.to }), [chartInfo.from, chartInfo.to]);
  // Spend modes: entries the look-back window leaves off the chart (the timeline already counts them).
  const outside = useMemo(() => (isTimeline || !chartData.length) ? null : outsideWindow(graphFiltered, chartInfo.winFrom, chartInfo.winTo), [graphFiltered, chartInfo.winFrom, chartInfo.winTo, isTimeline, chartData.length]);
  const customRange = !!(filters.dateFrom || filters.dateTo);

  // Summary of what the active filters removed from the current window.
  const exclusionSummary = useMemo(() => {
    if (!hasActiveFilters) return null;
    const windowRaw = allExpenses.filter(e => e.date >= windowRange.start && e.date <= windowRange.end);
    const kept = new Set(applyGraphFilters(windowRaw, filters).map(e => e.id));
    const excluded = windowRaw.filter(e => !kept.has(e.id));
    if (!excluded.length) return null;
    const sumOf = (rows) => rows.reduce((s, r) => s + r.amount, 0);
    const segs = [];
    const counted = new Set();
    if (filters.excludeOutliers) {
      const o = excluded.filter(e => e.expense_type === "outlier");
      o.forEach(e => counted.add(e.id));
      if (o.length) segs.push(`${o.length} outlier${o.length > 1 ? "s" : ""} (${fmt(sumOf(o))})`);
    }
    if (filters.excludeFixed) {
      const fx = excluded.filter(e => e.expense_type === "fixed");
      fx.forEach(e => counted.add(e.id));
      if (fx.length) segs.push(`${fx.length} fixed (${fmt(sumOf(fx))})`);
    }
    const narrowed = excluded.filter(e => !counted.has(e.id));
    if (narrowed.length) segs.push(`${narrowed.length} filtered out (${fmt(sumOf(narrowed))})`);
    return segs.length ? "Excluded: " + segs.join(", ") : null;
  }, [allExpenses, filters, windowRange, hasActiveFilters]);

  // Stats for the window: spend modes sum yen; the timeline counts entries filed.
  const rangeStats = useMemo(() => {
    const vals = isTimeline && !bySpent ? chartData.map(d => d.count) : chartData.map(d => d.total);
    const active = vals.filter(v => v > 0);
    const total = vals.reduce((s, v) => s + v, 0);
    const avg = active.length ? Math.round(total / active.length) : 0;
    const max = Math.max(...vals, 0);
    const mi = vals.indexOf(max);
    return { total, avg, max, maxPeriod: mi >= 0 && max > 0 ? chartData[mi] : null };
  }, [chartData, isTimeline]);

  const GRAN_WORD = { monthly: "month", weekly: "week", daily: "day" };
  const SPAN_LABELS = isTimeline ? ["60 days", "12 months", "All time"] : timeRange === "monthly" ? ["12 months", "24 months", "All time"] : timeRange === "weekly" ? ["12 weeks", "26 weeks", "All time"] : ["60 days", "180 days", "All time"];
  const spanText = (filters.dateFrom || filters.dateTo) ? "custom range" : SPAN_LABELS[["recent", "long", "all"].indexOf(span)].toLowerCase();
  const perWord = GRAN_WORD[chartInfo.gran];
  const rangeLabels = {
    title: isTimeline ? (bySpent ? `Entries per ${perWord} · ${spanText}` : `Entries filed per ${perWord} · ${spanText}`) : `${timeRange.charAt(0).toUpperCase() + timeRange.slice(1)} · ${spanText}`,
    avgLabel: isTimeline ? `Avg/${perWord}` : `Avg/${perWord.charAt(0).toUpperCase() + perWord.slice(1)}`,
  };
  const countFmt = (v) => `${Math.round(v)}`;

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (<div style={{background:"#1a1a2e",border:`1px solid ${theme.cardBorder}`,borderRadius:6,padding:"8px 12px",fontSize:11}}><div style={{fontWeight:600,color:"#fff"}}>{label}</div>{payload.map((p,i) => <div key={i} style={{color:theme.textMuted}}>{fmt(p.value)}</div>)}</div>);
  };

  return (
    <>
      {filterToast && (
        <div className="cm-toast" style={{position:"fixed",top:16,right:16,zIndex:999,padding:"10px 16px",borderRadius:10,fontSize:13,fontWeight:500,background:theme.primary,color:"#fff",boxShadow:"0 4px 16px rgba(0,0,0,0.3)"}}>
          ↺ {filterToast}
        </div>
      )}
      {scope && (
        <div className="cm-fade" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",marginBottom:12,padding:"10px 12px",borderRadius:10,background:theme.inputBg,border:`1px solid ${theme.cardBorder}`,borderLeft:`3px solid ${theme.warning}`}}>
          <div style={{fontSize:11.5,color:theme.textMuted,lineHeight:1.45}}>
            <span style={{color:"#fff",fontWeight:700}}>Showing {scope.label} only.</span> {scope.shown} of {scope.total} entries; {scope.hidden} more ({fmt(scope.hiddenSpend)}) are left out of the totals, categories and shops.
          </div>
          <button onClick={() => { vibrate(10); onShowAll(); }} style={{padding:"6px 12px",borderRadius:8,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:"inherit",background:theme.warning,color:"#fff",whiteSpace:"nowrap"}}>Show all expenses</button>
        </div>
      )}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(120px, 1fr))",gap:10,marginBottom:16}}>
        {[{l:"Total",v:fmt(totalSpend),c:theme.primary},{l:"Monthly",v:fmt(monthlyAvg),c:theme.success},{l:"Daily",v:fmt(dailyAvg),c:theme.warning},{l:"Count",v:filtered.length,c:"#ec4899"}].map((x,i) => (
          <div key={i} style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:10,padding:"14px 12px",borderLeft:`3px solid ${x.c}`}}>
            <div style={{fontSize:9,color:theme.textMuted,textTransform:"uppercase",marginBottom:4}}>{x.l}</div>
            <div style={{fontSize:16,fontWeight:700,color:"#fff"}}>{x.v}</div>
          </div>
        ))}
      </div>

      {/* Graph Filter Bar */}
      <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:12,marginBottom:14,overflow:"hidden"}}>
        <button onClick={() => setFilterOpen(o => !o)} style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 14px",background:"transparent",border:"none",cursor:"pointer"}}>
          <span style={{fontSize:12,fontWeight:600,color:theme.textMuted,display:"flex",alignItems:"center",gap:6}}>
            🔎 Graph Filters
            {hasActiveFilters && <span style={{fontSize:9,background:theme.primaryGlow,color:"#fff",padding:"2px 6px",borderRadius:6}}>active</span>}
          </span>
          <span style={{color:theme.textMuted,fontSize:11}}>{filterOpen ? "▲" : "▼"}</span>
        </button>
        {filterOpen && (
          <div style={{padding:"0 14px 14px",display:"flex",flexDirection:"column",gap:12}}>
            {/* Exclude toggles */}
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              <button className="cm-chip" onClick={() => toggleField("excludeOutliers")} style={chipStyle(filters.excludeOutliers, EXPENSE_TYPES.outlier.color)}>⚡ Exclude outliers</button>
              <button className="cm-chip" onClick={() => toggleField("excludeFixed")} style={chipStyle(filters.excludeFixed, EXPENSE_TYPES.fixed.color)}>📌 Exclude fixed</button>
            </div>
            {/* Categories */}
            <div>
              <label style={filterLabelStyle}>Categories</label>
              <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {categories.map(c => (
                  <button key={c.name} className="cm-chip" onClick={() => toggleInArray("categories", c.name)} style={chipStyle(filters.categories.includes(c.name), c.color)}>
                    <span>{c.icon}</span>{c.name}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={() => setMoreFiltersOpen(o => !o)} style={{alignSelf:"flex-start",background:"none",border:"none",cursor:"pointer",padding:0,fontSize:11,fontWeight:600,color:theme.textMuted,display:"flex",alignItems:"center",gap:5}}>
              {moreFiltersOpen ? "▾" : "▸"} More filters · shops & tags
              {(filters.shops.length > 0 || filters.tags.length > 0) && <span style={{fontSize:9,background:theme.primaryGlow,color:"#fff",padding:"2px 6px",borderRadius:6}}>{filters.shops.length + filters.tags.length}</span>}
            </button>
            {/* Shops */}
            {moreFiltersOpen && shops.length > 0 && (
              <div>
                <label style={filterLabelStyle}>Shops</label>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {shops.map(s => (
                    <button key={s.id} className="cm-chip" onClick={() => toggleInArray("shops", s.name)} style={chipStyle(filters.shops.includes(s.name), theme.primary)}>
                      {s.is_favorite ? "⭐ " : ""}{s.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Tags */}
            {moreFiltersOpen && tags.length > 0 && (
              <div>
                <label style={filterLabelStyle}>Tags</label>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {tags.map(t => (
                    <button key={t.name} className="cm-chip" onClick={() => toggleInArray("tags", t.name)} style={chipStyle(filters.tags.includes(t.name), t.color)}>
                      <span>{t.icon}</span>{t.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Custom date range */}
            <div>
              <label style={filterLabelStyle}>Custom date range</label>
              <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
                <input type="date" value={filters.dateFrom} onChange={e => setDate("dateFrom", e.target.value)} style={dateInputStyle}/>
                <span style={{color:theme.textDim,fontSize:11}}>to</span>
                <input type="date" value={filters.dateTo} onChange={e => setDate("dateTo", e.target.value)} style={dateInputStyle}/>
                {(filters.dateFrom || filters.dateTo) && (
                  <button onClick={() => setFilters(f => ({...f, dateFrom:"", dateTo:""}))} style={{background:"none",border:"none",color:theme.textMuted,cursor:"pointer",fontSize:11}}>clear</button>
                )}
              </div>
            </div>
            {/* Reset */}
            <div>
              <button onClick={resetFilters} disabled={!hasActiveFilters} style={{
                padding:"7px 14px",borderRadius:8,border:`1px solid ${theme.cardBorder}`,fontSize:11,fontWeight:500,
                cursor:hasActiveFilters?"pointer":"not-allowed",background:theme.inputBg,color:theme.textMuted,opacity:hasActiveFilters?1:0.5,
              }}>↺ Reset filters</button>
            </div>
          </div>
        )}
      </div>

      {/* Time Range Chart */}
      <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:12,padding:"16px 14px",marginBottom:14}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,flexWrap:"wrap",gap:8}}>
          <div>
            <h3 style={{fontSize:12,fontWeight:600,color:theme.textMuted,margin:0}}>{isTimeline ? "Filing Timeline" : "Spending Trend"}</h3>
            <div style={{fontSize:10.5,color:theme.textDim,marginTop:2}}>{isTimeline ? (bySpent ? "Spending per period across the whole record, played in order. Dips to zero are months with nothing recorded." : "How the database was filled in: entries filed per period, by the day each was entered.") : rangeLabels.title}</div>
          </div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
            <div style={{display:"flex",gap:3,padding:3,background:theme.inputBg,borderRadius:8,border:`1px solid ${theme.cardBorder}`}}>
              {[["monthly","Monthly"],["weekly","Weekly"],["daily","Daily"],["timeline","Timeline"]].map(([range, label]) => (
                <button key={range} onClick={() => { setTimeRange(range); if (range === "timeline") setSpan("all"); }} title={range === "timeline" ? "By the time each entry was filed" : undefined} style={{
                  padding:"5px 10px",borderRadius:6,border:"none",cursor:"pointer",fontSize:10.5,fontFamily:"inherit",fontWeight:timeRange===range?700:500,
                  background:timeRange===range?(range==="timeline"?theme.warning:theme.primary):"transparent",
                  color:timeRange===range?"#fff":theme.textMuted,
                }}>{label}</button>
              ))}
            </div>
            <div style={{display:"flex",gap:3,padding:3,background:theme.inputBg,borderRadius:8,border:`1px solid ${theme.cardBorder}`,opacity:(filters.dateFrom||filters.dateTo)?0.45:1}} title={(filters.dateFrom||filters.dateTo)?"A custom date range is set in Graph Filters; clear it to use these":undefined}>
              {["recent","long","all"].map((s, i) => (
                <button key={s} onClick={() => setSpan(s)} disabled={!!(filters.dateFrom||filters.dateTo)} style={{
                  padding:"5px 9px",borderRadius:6,border:"none",cursor:"pointer",fontSize:10.5,fontFamily:"inherit",fontWeight:span===s?700:500,
                  background:span===s?theme.inputBg:"transparent",boxShadow:span===s?`inset 0 0 0 1px ${theme.cardBorder}`:"none",
                  color:span===s?"#fff":theme.textMuted,whiteSpace:"nowrap",
                }}>{SPAN_LABELS[i]}</button>
              ))}
            </div>
          </div>
        </div>
        
        {/* Range Stats */}
        <div style={{display:"flex",gap:16,marginBottom:12,flexWrap:"wrap"}}>
          <div style={{fontSize:11,color:theme.textDim}}>
            <span style={{color:theme.textMuted}}>{isTimeline && !bySpent ? "Filed in window:" : "Period Total:"}</span> <span style={{color:"#fff",fontWeight:600}}>{isTimeline && !bySpent ? `${rangeStats.total} entries` : fmt(rangeStats.total)}</span>
          </div>
          <div style={{fontSize:11,color:theme.textDim}}>
            <span style={{color:theme.textMuted}}>{rangeLabels.avgLabel}:</span> <span style={{color:"#fff",fontWeight:600}}>{isTimeline && !bySpent ? rangeStats.avg : fmt(rangeStats.avg)}</span>
          </div>
          {rangeStats.maxPeriod && (
            <div style={{fontSize:11,color:theme.textDim}}>
              <span style={{color:theme.textMuted}}>{isTimeline ? "Busiest:" : "Peak:"}</span> <span style={{color:theme.warning,fontWeight:600}}>{rangeStats.maxPeriod.label} ({isTimeline && !bySpent ? `${rangeStats.max} entries` : fmt(rangeStats.max)})</span>
            </div>
          )}
          {isTimeline && chartInfo.dbTotal > 0 && (
            <div style={{fontSize:11,color:theme.textDim}}>
              <span style={{color:theme.textMuted}}>Database:</span> <span style={{color:"#fff",fontWeight:600}}>{chartInfo.dbTotal} entries</span>
            </div>
          )}
          {isTimeline && !bySpent && chartInfo.lagDays != null && (
            <div style={{fontSize:11,color:theme.textDim}} title="Average gap between the expense date and the day it was filed — how far back entries were typically backfilled">
              <span style={{color:theme.textMuted}}>Avg backfill:</span> <span style={{color:"#fff",fontWeight:600}}>{chartInfo.lagDays === 0 ? "same day" : `${chartInfo.lagDays} day${chartInfo.lagDays === 1 ? "" : "s"}`}</span>
            </div>
          )}
        </div>

        {outside && outside.count > 0 && (
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",marginBottom:10,fontSize:11,color:theme.textDim}}>
            <span>{outside.count} {outside.count === 1 ? "entry" : "entries"} ({fmt(outside.spend)}) {outside.after && !outside.before ? "fall after" : outside.before && !outside.after ? "are before" : "fall outside"} this {customRange ? "custom range" : "window"}.</span>
            {customRange
              ? <button onClick={() => setFilters(f => ({ ...f, dateFrom: "", dateTo: "" }))} style={{border:"none",background:"none",color:theme.primary,cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:"inherit",padding:0}}>Clear dates</button>
              : <button onClick={() => setSpan("all")} style={{border:"none",background:"none",color:theme.primary,cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:"inherit",padding:0}}>Show all time</button>}
          </div>
        )}
        {isTimeline && !chartInfo.noStamps && nB > 1 && (
          <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:10,padding:"9px 12px",borderRadius:10,background:theme.inputBg,border:`1px solid ${theme.cardBorder}`}}>
            <button onClick={playing ? () => setPlaying(false) : startPlay} title={playing ? "Pause" : "Play how the database was filled in"} style={{width:36,height:36,borderRadius:"50%",border:"none",cursor:"pointer",background:theme.warning,color:"#fff",fontSize:13,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontFamily:"inherit"}}>{playing ? "❚❚" : "▶"}</button>
            <input type="range" min="0" max={nB - 1} step="0.01" value={playPos == null ? nB - 1 : playPos} onChange={(e) => { setPlaying(false); setPlayPos(Number(e.target.value)); }} aria-label="Timeline position" style={{flex:1,minWidth:120,accentColor:theme.warning}}/>
            <div style={{display:"flex",gap:3,padding:2,background:theme.cardBg,borderRadius:7,border:`1px solid ${theme.cardBorder}`}} title="Which date puts an entry on the timeline">
              {[["filed","Filed"],["spent","Spent"]].map(([b, l]) => <button key={b} onClick={() => setBasis(b)} style={{padding:"4px 9px",borderRadius:5,border:"none",cursor:"pointer",fontSize:10.5,fontFamily:"inherit",fontWeight:basis===b?700:500,background:basis===b?theme.warning:"transparent",color:basis===b?"#fff":theme.textMuted}}>{l}</button>)}
            </div>
            <div style={{display:"flex",gap:3}}>
              {[1, 2, 4].map((s) => <button key={s} onClick={() => setSpeed(s)} style={{padding:"4px 8px",borderRadius:6,border:"none",cursor:"pointer",fontSize:10.5,fontFamily:"inherit",fontWeight:speed===s?700:500,background:speed===s?theme.cardBg:"transparent",color:speed===s?"#fff":theme.textMuted}}>{s}×</button>)}
            </div>
            {playPos != null && <button onClick={() => { setPlaying(false); setPlayPos(null); }} style={{border:"none",background:"none",color:theme.textMuted,cursor:"pointer",fontSize:11,fontWeight:600,fontFamily:"inherit",padding:0}}>Show all</button>}
          </div>
        )}
        {chartInfo.noStamps
          ? <div style={{height:220,display:"flex",alignItems:"center",justifyContent:"center",textAlign:"center",padding:"0 24px",color:theme.textDim,fontSize:12,lineHeight:1.5}}>These entries carry no filing timestamp, so the timeline can't be drawn for them.</div>
          : <div style={{position:"relative"}}>
            {isTimeline && playCur && (
              <div style={{position:"absolute",top:2,left:50,pointerEvents:"none",display:"flex",flexDirection:"column",gap:3,maxWidth:"62%",textShadow:"0 1px 2px rgba(0,0,0,.85), 0 0 10px rgba(0,0,0,.6)"}}>
                <div style={{fontSize:22,fontWeight:700,color:"#fff",lineHeight:1.1,fontVariantNumeric:"tabular-nums"}}>{bucketDate(playCur)}</div>
                <div style={{fontSize:12,fontWeight:700,color:theme.warning,fontVariantNumeric:"tabular-nums"}}>{bySpent ? `${fmt(playCur.spend || 0)} this ${perWord} · ${playCur.count} entries` : `${playCur.count} filed this ${perWord}`}</div>
                <div style={{fontSize:10.5,color:theme.textMuted,fontVariantNumeric:"tabular-nums"}}>so far: {playCur.cum} entries · {fmt(playCur.cumSpend || 0)}</div>
                {playFeed.map((e, i) => (
                  <div key={(e.id || "") + ":" + i} style={{fontSize:10.5,color:theme.textMuted,opacity:1 - i * 0.2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>+ {expenseShopLabel(e)} {fmt(e.amount)} <span style={{color:theme.textDim}}>{bySpent ? (e.created_at ? `· filed ${String(e.created_at).slice(0, 10)}` : "") : `· spent ${e.date}`}</span></div>
                ))}
              </div>
            )}
            <SvgAreaChart reveal={isTimeline ? playPos : null} data={chartData} height={220} color={isTimeline ? theme.warning : theme.primary} gridColor={theme.cardBorder} labelColor={theme.textDim} labelStep={labelStep} peakColor={isTimeline ? theme.primary : theme.warning} fmtY={isTimeline && !bySpent ? countFmt : undefined} fmtV={isTimeline && !bySpent ? (v) => `${Math.round(v)} filed` : undefined} />
          </div>}
      </div>

      {/* Bar Chart for same data */}
      <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:12,padding:"16px 14px",marginBottom:14}}>
        <h3 style={{fontSize:12,fontWeight:600,color:theme.textMuted,marginBottom:12,marginTop:0}}>
          {rangeLabels.title}{isTimeline ? "" : " · comparison"}
        </h3>
        <SvgBarChart reveal={isTimeline ? playPos : null} data={barData} height={180} color={isTimeline ? theme.warning : theme.primary} gridColor={theme.cardBorder} labelColor={theme.textDim} labelStep={Math.max(labelStep, chartData.length > 40 ? Math.ceil(chartData.length / 8) : 1)} peakColor={isTimeline ? theme.primary : theme.warning} fmtY={isTimeline ? countFmt : undefined} fmtV={isTimeline ? (v) => `${Math.round(v)} ${bySpent ? "entries" : "filed"}` : undefined} />
      </div>

      {/* Exclusion summary */}
      {exclusionSummary && (
        <div className="cm-fade" style={{fontSize:11,color:theme.textDim,marginTop:-4,marginBottom:14}}>{exclusionSummary}</div>
      )}

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(220px, 1fr))",gap:14}}>
        <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:12,padding:"16px 14px"}}>
          <h3 style={{fontSize:12,fontWeight:600,color:theme.textMuted,marginBottom:10,marginTop:0}}>Categories{catData.length ? ` · ${catData.length}` : ""}{scope ? ` · ${scope.label}` : ""}</h3>
          <SvgDonut data={catData} getColor={getCatColor} height={140} />
          {/* Every category gets a row with its amount and share, so small ones aren't lost as slivers. */}
          <div style={{display:"flex",flexDirection:"column",gap:5,marginTop:10}}>
            {(allCats ? catData : catData.slice(0, 6)).map((c) => {
              const tot = catData.reduce((s, x) => s + x.value, 0) || 1;
              return (
                <div key={c.name} style={{display:"flex",alignItems:"center",gap:6,fontSize:11,color:theme.textMuted}}>
                  <div style={{width:8,height:8,borderRadius:2,flexShrink:0,background:getCatColor(c.name)}}/>
                  <span style={{flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{getCatIcon(c.name)} {c.name}</span>
                  <span style={{color:"#fff",fontWeight:600,whiteSpace:"nowrap"}}>{fmt(c.value)}</span>
                  <span style={{width:34,textAlign:"right",color:theme.textDim,fontVariantNumeric:"tabular-nums"}}>{Math.round((c.value / tot) * 100) || "<1"}%</span>
                </div>
              );
            })}
          </div>
          {catData.length > 6 && <button onClick={() => setAllCats(v => !v)} style={{marginTop:8,border:"none",background:"none",color:theme.primary,cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:"inherit",padding:0}}>{allCats ? "Show fewer" : `Show all ${catData.length} categories`}</button>}
        </div>
        <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:12,padding:"16px 14px"}}>
          <h3 style={{fontSize:12,fontWeight:600,color:theme.textMuted,marginBottom:10,marginTop:0}}>{allShops ? `All shops · ${topShops.length}` : "Top Shops"}{scope ? ` · ${scope.label}` : ""}</h3>
          {(allShops ? topShops : topShops.slice(0, 6)).map((s,i) => {
            const pct = topShops[0]?.value ? (s.value/topShops[0].value)*100 : 0;
            return (
              <div key={i} style={{marginBottom:8}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                  <span style={{fontSize:11,color:theme.textMuted}}>{s.name}</span>
                  <span style={{fontSize:11,color:"#fff",fontWeight:600}}>{fmt(s.value)}</span>
                </div>
                <div style={{height:4,background:theme.inputBg,borderRadius:2}}><div style={{height:"100%",width:`${pct}%`,background:theme.primary,borderRadius:2}}/></div>
              </div>
            );
          })}
          {topShops.length > 6 && <button onClick={() => setAllShops(v => !v)} style={{marginTop:2,border:"none",background:"none",color:theme.primary,cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:"inherit",padding:0}}>{allShops ? "Show top 6" : `Show all ${topShops.length} shops`}</button>}
        </div>
      </div>
      {byBranch.length > 0 && (
        <div style={{background:theme.cardBg,border:`1px solid ${theme.cardBorder}`,borderRadius:12,padding:"16px 14px",marginTop:12}}>
          <h3 style={{fontSize:12,fontWeight:600,color:theme.textMuted,marginBottom:2,marginTop:0}}>Shops by branch</h3>
          <div style={{fontSize:10.5,color:theme.textDim,marginBottom:10}}>Spend per branch · avg is per entry</div>
          {byBranch.map((s) => {
            const top = Math.max(...s.branches.map((b) => b.total), 1);
            return (
              <div key={s.shop} style={{marginBottom:12}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:12,color:"#fff",fontWeight:700}}>{s.shop}</span><span style={{fontSize:12,color:"#fff",fontWeight:700}}>{fmt(s.total)}</span></div>
                {s.branches.map((b) => (
                  <div key={b.name} style={{marginBottom:6}}>
                    <div style={{display:"flex",justifyContent:"space-between",gap:8,marginBottom:2}}><span style={{fontSize:11,color:b.none?theme.textDim:theme.textMuted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{b.name}</span><span style={{fontSize:11,color:"#fff",fontWeight:600,whiteSpace:"nowrap"}}>{fmt(b.total)}</span></div>
                    <div style={{height:4,background:theme.inputBg,borderRadius:2}}><div style={{height:"100%",width:`${(b.total/top)*100}%`,background:b.none?theme.textDim:theme.primary,borderRadius:2}}/></div>
                    <div style={{fontSize:9.5,color:theme.textDim,marginTop:2}}>{b.visits} {b.visits === 1 ? "entry" : "entries"} · avg {fmt(Math.round(b.total / b.visits))}</div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

// ═══════════════════════════════════════════
//  RECURRING FORM (shared add / edit)
// ═══════════════════════════════════════════
function RecurringForm({ initial, saving, onSave, onCancel, onDelete }) {
  const { theme, inputStyle, categories, shops } = useTheme();
  const [form, setForm] = useState(initial);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const categoryShops = useMemo(() => {
    if (!form.category) return [];
    return shops.filter(s => s.category === form.category).sort(favSort);
  }, [shops, form.category]);

  const changeFreq = (freq) => setForm(f => ({
    ...f, frequency: freq,
    day_value: freq === "monthly"
      ? (f.day_value >= 1 && f.day_value <= 31 ? f.day_value : 1)
      : freq === "weekly"
      ? (f.day_value != null && f.day_value >= 0 && f.day_value <= 6 ? f.day_value : null)
      : null,
  }));

  const dayOk = form.frequency === "monthly"
    ? (Number(form.day_value) >= 1 && Number(form.day_value) <= 31)
    : form.frequency === "weekly"
    ? (form.day_value != null && form.day_value !== "")
    : true;
  // Amount is optional: blank → "ask me each time it's due". If provided, must be > 0.
  const amountStr = String(form.amount ?? "").trim();
  const amountOk = amountStr === "" || Number(amountStr) > 0;
  const valid = form.name.trim() && amountOk && form.category && form.shop.trim() && dayOk;

  const labelS = { fontSize: 11, color: theme.textMuted, marginBottom: 6, display: "block" };
  const segBtn = (on, color) => ({
    flex: 1, padding: "8px 6px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 11,
    background: on ? (color && color !== "transparent" ? `${color}30` : theme.primaryGlow) : theme.inputBg,
    color: on ? (color && color !== "transparent" ? color : "#fff") : theme.textMuted,
    outline: on ? `2px solid ${color && color !== "transparent" ? color : theme.primary}` : `1px solid ${theme.cardBorder}`,
  });

  return (
    <div style={{ maxHeight: "72vh", overflowY: "auto", paddingRight: 2 }}>
      {/* Name */}
      <div style={{ marginBottom: 12 }}>
        <label style={labelS}>NAME</label>
        <input type="text" value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Rent, Konbini" style={{ ...inputStyle, fontSize: 13 }} />
      </div>
      {/* Amount */}
      <div style={{ marginBottom: 12 }}>
        <label style={labelS}>AMOUNT</label>
        <input type="number" inputMode="numeric" value={form.amount ?? ""} onChange={e => set("amount", e.target.value)} placeholder={CUR.symbol} style={{ ...inputStyle, fontSize: 14, fontWeight: 600 }} />
        <div style={{ fontSize: 10.5, color: theme.textDim, marginTop: 5 }}>Leave blank to be asked each time it's due.</div>
      </div>
      {/* Category */}
      <div style={{ marginBottom: 12 }}>
        <label style={labelS}>CATEGORY</label>
        <select value={form.category} onChange={e => { set("category", e.target.value); set("shop", ""); }} style={{ ...inputStyle, fontSize: 13, cursor: "pointer" }}>
          <option value="">Select…</option>
          {categories.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
        </select>
      </div>
      {/* Shop */}
      <div style={{ marginBottom: 12 }}>
        <label style={labelS}>SHOP</label>
        {form.category ? (
          <>
            {categoryShops.length > 0 && (
              <select value={categoryShops.some(s => s.name === form.shop) ? form.shop : ""} onChange={e => e.target.value && set("shop", e.target.value)} style={{ ...inputStyle, fontSize: 13, cursor: "pointer", marginBottom: 6 }}>
                <option value="">Pick a shop…</option>
                {categoryShops.map(s => <option key={s.id} value={s.name}>{s.is_favorite ? "⭐ " : ""}{s.name}</option>)}
              </select>
            )}
            <input type="text" value={form.shop} onChange={e => set("shop", e.target.value)} placeholder="Or type a shop name" style={{ ...inputStyle, fontSize: 13 }} />
          </>
        ) : (
          <div style={{ fontSize: 11, color: theme.textDim }}>Choose a category first.</div>
        )}
      </div>
      {/* Frequency */}
      <div style={{ marginBottom: 12 }}>
        <label style={labelS}>FREQUENCY</label>
        <div style={{ display: "flex", gap: 6 }}>
          {FREQ_ORDER.map(f => (
            <button key={f} onClick={() => changeFreq(f)} style={segBtn(form.frequency === f)}>{FREQ_LABELS[f]}</button>
          ))}
        </div>
      </div>
      {/* Day value (conditional) */}
      {form.frequency === "weekly" && (
        <div style={{ marginBottom: 12 }}>
          <label style={labelS}>DAY OF WEEK</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {DOW_SHORT.map((d, i) => (
              <button key={d} onClick={() => set("day_value", i)} style={{
                padding: "6px 10px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 11,
                background: form.day_value === i ? theme.primaryGlow : theme.inputBg,
                color: form.day_value === i ? "#fff" : theme.textMuted,
                outline: form.day_value === i ? `2px solid ${theme.primary}` : `1px solid ${theme.cardBorder}`,
              }}>{d}</button>
            ))}
          </div>
        </div>
      )}
      {form.frequency === "monthly" && (
        <div style={{ marginBottom: 12 }}>
          <label style={labelS}>DAY OF MONTH (1–31)</label>
          <input type="number" inputMode="numeric" min="1" max="31" value={form.day_value ?? ""} onChange={e => set("day_value", e.target.value === "" ? "" : Number(e.target.value))} style={{ ...inputStyle, fontSize: 13 }} />
        </div>
      )}
      {/* Show after (optional time gate) */}
      <div style={{ marginBottom: 12 }}>
        <label style={labelS}>SHOW AFTER</label>
        <input type="time" value={form.show_after_time ?? ""} onChange={e => set("show_after_time", e.target.value)} style={{ ...inputStyle, fontSize: 13 }} />
        <div style={{ fontSize: 10.5, color: theme.textDim, marginTop: 5 }}>Optional — only surface this reminder after this local time. Leave blank to show anytime.</div>
      </div>
      {/* Expense type */}
      <div style={{ marginBottom: 12 }}>
        <label style={labelS}>TYPE</label>
        <div style={{ display: "flex", gap: 6 }}>
          {Object.entries(EXPENSE_TYPES).map(([key, cfg]) => (
            <button key={key} onClick={() => set("expense_type", key)} style={segBtn(form.expense_type === key, cfg.color)}>{cfg.icon} {cfg.label}</button>
          ))}
        </div>
      </div>
      {/* Tags */}
      <div style={{ marginBottom: 12 }}>
        <label style={labelS}>TAGS</label>
        <TagSelector selectedTags={form.tags} onChange={t => set("tags", t)} />
      </div>
      {/* Active */}
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, fontSize: 12, color: theme.textMuted, cursor: "pointer" }}>
        <input type="checkbox" checked={form.is_active} onChange={e => set("is_active", e.target.checked)} />
        Active
      </label>
      {/* Notes */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelS}>NOTES</label>
        <textarea value={form.notes} onChange={e => set("notes", e.target.value)} rows={2} placeholder="Optional" style={{ ...inputStyle, fontSize: 12, resize: "vertical", fontFamily: "inherit" }} />
      </div>

      <div style={{ display: "flex", gap: 6 }}>
        <button onClick={onCancel} style={{ flex: 1, padding: "10px", borderRadius: 8, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, cursor: "pointer", fontSize: 12 }}>Cancel</button>
        <button onClick={() => onSave(form)} disabled={!valid || saving} style={{
          flex: 2, padding: "10px", borderRadius: 8, border: "none", fontWeight: 600, fontSize: 12, color: "#fff",
          cursor: (!valid || saving) ? "not-allowed" : "pointer",
          background: (!valid || saving) ? theme.textDim : `linear-gradient(135deg,${theme.primary},${theme.accent})`,
          opacity: (!valid || saving) ? 0.5 : 1,
        }}>{saving ? "Saving…" : "Save"}</button>
      </div>
      {onDelete && (
        <button onClick={onDelete} style={{ width: "100%", marginTop: 10, padding: "9px", borderRadius: 8, border: `1px solid ${theme.danger}40`, background: "transparent", color: theme.danger, cursor: "pointer", fontSize: 12, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Icon name="trash" size={14}/>Delete this recurring entry</button>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
//  RECURRING VIEW (templates — CRUD only)
// ═══════════════════════════════════════════
function RecurringView() {
  const { theme, supabase, getCatIcon, getCatColor, currency, reminderScope } = useTheme();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  // The handler captures this view and its account epoch, not the next render's ref.
  const reminderEditor=useMemo(()=>reminderScope?.createEditor()||null,[reminderScope]);
  useEffect(()=>()=>{reminderEditor?.dispose();},[reminderEditor]);
  const openTaskReminder=async(item)=>{
    if(!reminderEditor){setToast('Reminder session unavailable. Reopen online.');return;}
    if(!reminderEditor.current())return;
    try{await reminderEditor.open(item);}
    catch(e){if(reminderEditor.current())setToast(e.message||String(e));}
  };
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);
  const [newId, setNewId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const dragItemRef = useRef(null);
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  const [dragEnabledId, setDragEnabledId] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const blankForm = { name: "", amount: "", category: "", shop: "", frequency: "monthly", day_value: 1, expense_type: "normal", tags: [], is_active: true, notes: "", show_after_time: "" };
  // Blank time → null ("surface anytime"); else normalize "HH:MM" → "HH:MM:SS"
  // to match the Postgres TIME round-trip (Supabase returns "09:00:00").
  const normTime = (t) => {
    const s = String(t ?? "").trim();
    return s === "" ? null : (s.length === 5 ? s + ":00" : s);
  };
  const buildRecord = (form) => ({
    name: form.name.trim(),
    category: form.category,
    shop: form.shop.trim(),
    // Blank amount → null ("ask at due time"); otherwise a fixed integer.
    amount: String(form.amount ?? "").trim() === "" ? null : parseInt(form.amount, 10),
    expense_type: form.expense_type,
    tags: (form.tags || []).join(","),
    frequency: form.frequency,
    day_value: (form.frequency === "weekly" || form.frequency === "monthly") ? Number(form.day_value) : null,
    notes: (form.notes || "").trim(),
    is_active: form.is_active,
    // Optional time gate: blank → null (no gate), else "HH:MM:SS".
    show_after_time: normTime(form.show_after_time),
  });

  const fetchList = useCallback(async () => {
    const { data, error } = await supabase.from("cost_management_recurring")
      .select("*").order("frequency").order("sort_order");
    if (!error && data) setItems(data.filter((r) => regionOf(r) === CUR.code));
    setLoading(false);
  }, []);
  useEffect(() => { fetchList(); }, [fetchList, currency]);

  const grouped = useMemo(() => {
    const g = { daily: [], weekdays: [], weekly: [], monthly: [] };
    items.forEach(r => { if (g[r.frequency]) g[r.frequency].push(r); });
    FREQ_ORDER.forEach(f => g[f].sort((a, b) => a.sort_order - b.sort_order));
    return g;
  }, [items]);

  const handleToggle = async (item) => {
    vibrate(10);
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, is_active: !i.is_active } : i));
    const { error } = await supabase.from("cost_management_recurring")
      .update({ is_active: !item.is_active }).eq("id", item.id);
    if (error) { showToast("Update failed"); fetchList(); }
  };

  const handleAdd = async (form) => {
    setSaving(true);
    const maxSort = grouped[form.frequency].reduce((m, i) => Math.max(m, i.sort_order ?? 0), -1);
    const rec = { ...buildRecord(form), sort_order: maxSort + 1, region: CUR.code };
    const { data, error } = await supabase.from("cost_management_recurring").insert(rec).select().single();
    setSaving(false);
    if (error) { showToast(error.message); return; }
    setShowAdd(false);
    setNewId(data?.id ?? null);
    showToast("Recurring entry added");
    vibrate(10);
    await fetchList();
    setTimeout(() => setNewId(null), 1000);
  };

  const openEdit = (item) => setEditing({
    id: item.id, name: item.name, amount: item.amount ?? "", category: item.category, shop: item.shop,
    frequency: item.frequency, day_value: item.day_value, expense_type: item.expense_type || "normal",
    tags: (item.tags || "").split(",").filter(Boolean), is_active: item.is_active, notes: item.notes || "",
    show_after_time: item.show_after_time ?? "",
    _origFreq: item.frequency,
  });

  const handleEdit = async (form) => {
    setSaving(true);
    const rec = buildRecord(form);
    // If the frequency group changed, re-append at the end of the new group.
    if (form.frequency !== form._origFreq) {
      const maxSort = grouped[form.frequency].reduce((m, i) => Math.max(m, i.sort_order ?? 0), -1);
      rec.sort_order = maxSort + 1;
    }
    const { error } = await supabase.from("cost_management_recurring").update(rec).eq("id", form.id);
    setSaving(false);
    if (error) { showToast(error.message); return; }
    setEditing(null);
    showToast("Updated");
    vibrate(10);
    await fetchList();
  };

  const handleDelete = async () => {
    const id = deleting.id;
    setDeleting(null);
    setRemovingId(id);
    vibrate(10);
    setTimeout(async () => {
      const { error } = await supabase.from("cost_management_recurring").delete().eq("id", id);
      if (error) { showToast(error.message); setRemovingId(null); return; }
      setItems(prev => prev.filter(i => i.id !== id));
      setRemovingId(null);
      showToast("Deleted");
    }, 300);
  };

  // ── Drag-to-reorder (within a frequency group) ──
  const clearDrag = () => { dragItemRef.current = null; setDragId(null); setOverId(null); setDragEnabledId(null); };
  const persistOrder = (rows) => Promise.all(rows.map(it =>
    supabase.from("cost_management_recurring").update({ sort_order: it.sort_order }).eq("id", it.id)
  ));
  const onRowDrop = (target) => {
    const dragged = dragItemRef.current;
    if (!dragged || dragged.id === target.id || dragged.frequency !== target.frequency) { clearDrag(); return; }
    const freq = dragged.frequency;
    const group = grouped[freq];
    const fromIdx = group.findIndex(i => i.id === dragged.id);
    const toIdx = group.findIndex(i => i.id === target.id);
    if (fromIdx < 0 || toIdx < 0) { clearDrag(); return; }
    const reordered = [...group];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    const renumbered = reordered.map((it, idx) => ({ ...it, sort_order: idx }));
    setItems(prev => [...prev.filter(i => i.frequency !== freq), ...renumbered]);
    vibrate(10);
    persistOrder(renumbered).catch(() => { showToast("Reorder failed"); fetchList(); });
    clearDrag();
  };

  const togglePill = (on) => ({
    padding: "4px 10px", borderRadius: 14, border: "none", cursor: "pointer", fontSize: 10, fontWeight: 600,
    background: on ? `${theme.success}25` : theme.inputBg,
    color: on ? theme.success : theme.textDim,
    outline: on ? `1px solid ${theme.success}` : `1px solid ${theme.cardBorder}`,
  });

  const RecurringRow = ({ item }) => (
    <div
      draggable={dragEnabledId === item.id}
      onDragStart={(e) => { dragItemRef.current = item; setDragId(item.id); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", String(item.id)); } catch (err) {} }}
      onDragOver={(e) => { if (dragItemRef.current && dragItemRef.current.frequency === item.frequency) { e.preventDefault(); setOverId(item.id); } }}
      onDragLeave={() => setOverId(o => (o === item.id ? null : o))}
      onDrop={(e) => { e.preventDefault(); onRowDrop(item); }}
      onDragEnd={clearDrag}
      className={[dragId === item.id ? "cm-dragging" : "", newId === item.id ? "cm-slide-in" : "", removingId === item.id ? "cm-fade-out" : ""].filter(Boolean).join(" ")}
      style={{
        display: "flex", alignItems: "center", gap: 10, padding: "12px 14px",
        background: theme.inputBg, borderRadius: 10, marginBottom: 8,
        opacity: item.is_active ? 1 : 0.5,
        borderTop: overId === item.id ? `2px solid ${theme.primary}` : "2px solid transparent",
        transition: "box-shadow 0.15s ease, transform 0.15s ease",
      }}>
      <div onClick={() => openEdit(item)} style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0, cursor: "pointer" }}>
        <span style={{ fontSize: 20 }}>{getCatIcon(item.category)}</span>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {EXPENSE_TYPES[item.expense_type]?.icon && <span style={{ fontSize: 11 }}>{EXPENSE_TYPES[item.expense_type].icon}</span>}
            <span style={{ fontSize: 14, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</span>
          </div>
          <div style={{ fontSize: 11, color: theme.textDim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {item.shop} · {freqSummary(item)}
          </div>
          <button onClick={(e)=>{e.stopPropagation();openTaskReminder(item);}} style={{marginTop:6,padding:'7px 10px',borderRadius:8,border:`1px solid ${theme.cardBorder}`,background:theme.cardBg,color:theme.text,fontSize:11,cursor:'pointer'}}>Akatsuki reminder · schedule / status</button>
        </div>
      </div>
      <span onClick={() => openEdit(item)} style={{ fontSize: 14, fontWeight: 700, color: "#fff", whiteSpace: "nowrap", cursor: "pointer" }}>{fmt(item.amount)}</span>
      <button onClick={(e) => { e.stopPropagation(); handleToggle(item); }} style={togglePill(item.is_active)}>{item.is_active ? "On" : "Off"}</button>
      <span
        onMouseDown={() => setDragEnabledId(item.id)}
        onMouseUp={() => setDragEnabledId(d => (d === item.id ? null : d))}
        onTouchStart={() => setDragEnabledId(item.id)}
        title="Drag to reorder"
        style={{ cursor: "grab", color: theme.textDim, fontSize: 16, padding: "0 2px", userSelect: "none", touchAction: "none" }}
      ><Icon name="grip" size={16}/></span>
    </div>
  );

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", paddingBottom: 80 }}>
      {toast && (
        <div className="cm-toast" style={{ position: "fixed", top: 16, right: 16, zIndex: 999, padding: "10px 16px", borderRadius: 10, fontSize: 13, fontWeight: 500, background: theme.primary, color: "#fff", boxShadow: "0 4px 16px rgba(0,0,0,0.3)" }}>
          {toast}
        </div>
      )}

      <div style={{ marginTop: 8, marginBottom: 12 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0, display: "flex", alignItems: "center", gap: 8 }}><Icon name="repeat" size={16}/>Recurring</h3>
        <p style={{ fontSize: 11, color: theme.textDim, margin: "4px 0 0" }}>Templates for expenses you log regularly.</p>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: 40, color: theme.textMuted }}>Loading…</div>
      ) : (
        FREQ_ORDER.map(freq => (
          <div key={freq} style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: theme.textMuted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>
              {FREQ_LABELS[freq]} <span style={{ color: theme.textDim }}>({grouped[freq].length})</span>
            </div>
            {grouped[freq].length === 0 ? (
              <div style={{ fontSize: 12, color: theme.textDim, fontStyle: "italic", padding: "10px 14px", background: theme.cardBg, border: `1px dashed ${theme.cardBorder}`, borderRadius: 10 }}>
                No {FREQ_LABELS[freq].toLowerCase()} recurring entries yet
              </div>
            ) : (
              grouped[freq].map(item => <RecurringRow key={item.id} item={item} />)
            )}
          </div>
        ))
      )}

      {/* Floating add button */}
      <button onClick={() => { vibrate(10); setShowAdd(true); }} title="Add recurring entry" style={{
        position: "fixed", right: 20, bottom: (typeof window !== "undefined" && window.innerWidth <= 720) ? 92 : 20, zIndex: 80, width: 54, height: 54, borderRadius: "50%",
        border: "none", cursor: "pointer", color: "#fff", lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center",
        background: `linear-gradient(135deg,${theme.primary},${theme.accent})`,
        boxShadow: `0 6px 20px ${theme.primaryGlow}`,
      }}><Icon name="add" size={26} sw={2.2}/></button>

      {/* Add modal */}
      {showAdd && (
        <Modal onClose={() => setShowAdd(false)}>
          <h4 style={{ color: "#fff", fontSize: 14, margin: "0 0 12px 0" }}>🔁 New Recurring Entry</h4>
          <RecurringForm initial={blankForm} saving={saving} onSave={handleAdd} onCancel={() => setShowAdd(false)} />
        </Modal>
      )}

      {/* Edit modal */}
      {editing && (
        <Modal onClose={() => setEditing(null)}>
          <h4 style={{ color: "#fff", fontSize: 14, margin: "0 0 12px 0", display: "flex", alignItems: "center", gap: 7 }}><Icon name="pencil" size={15}/>Edit Recurring Entry</h4>
          <RecurringForm
            initial={editing}
            saving={saving}
            onSave={handleEdit}
            onCancel={() => setEditing(null)}
            onDelete={() => setDeleting(editing)}
          />
        </Modal>
      )}

      {/* Delete confirm */}
      {deleting && (
        <Modal onClose={() => setDeleting(null)}>
          <h4 style={{ color: theme.danger, fontSize: 14, margin: "0 0 8px 0" }}>Delete this recurring entry?</h4>
          <div style={{ background: theme.inputBg, borderRadius: 6, padding: 10, marginBottom: 10, display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: theme.text, fontSize: 12 }}>{getCatIcon(deleting.category)} {deleting.name}</span>
            <span style={{ color: "#fff", fontWeight: 600, fontSize: 12 }}>{fmt(deleting.amount)}</span>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => setDeleting(null)} style={{ flex: 1, padding: "8px", borderRadius: 6, border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted, cursor: "pointer", fontSize: 11 }}>Cancel</button>
            <button onClick={handleDelete} style={{ flex: 1, padding: "8px", borderRadius: 6, border: "none", background: theme.danger, color: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 11 }}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
//  RECURRING DUE MODAL (app-launch suggestions)
// ═══════════════════════════════════════════
function RecurringDueModal({ items, onAdd, onSkip, onSnooze, onResolve, onClose }) {
  const { theme, getCatIcon, getCatColor, inputStyle } = useTheme();
  const [busyId, setBusyId] = useState(null);
  const [fadingId, setFadingId] = useState(null);
  // per-row inline amount entry for variable (null-amount) rules, keyed by rec.id
  const [amtInputs, setAmtInputs] = useState({});
  const setAmt = (id, v) => setAmtInputs((p) => ({ ...p, [id]: v }));
  const today = new Date();

  const finish = (id) => { setBusyId(null); onResolve(id); };
  // fade the row out (.cm-fade-out) before it leaves the list
  const fadeThenFinish = (id) => { setFadingId(id); setTimeout(() => { setFadingId(null); finish(id); }, 300); };
  const doAdd = async (rec, due, amountOverride) => {
    if (busyId) return; setBusyId(rec.id);
    const res = await onAdd(rec, due, amountOverride);
    if (!res || !res.ok) { setBusyId(null); return; }
    fadeThenFinish(rec.id);
  };
  const doSkip = async (rec, due) => {
    if (busyId) return; setBusyId(rec.id);
    const res = await onSkip(rec, due);
    if (!res || !res.ok) { setBusyId(null); return; }
    fadeThenFinish(rec.id);
  };
  const doSnooze = (rec) => { if (busyId) return; onSnooze(rec); finish(rec.id); };

  const closeBtn = { border: "none", background: theme.inputBg, color: theme.textMuted, width: 30, height: 30, borderRadius: 15, fontSize: 17, cursor: "pointer", boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, flexShrink: 0 };
  const addBtn = { flex: 1, padding: "8px 6px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: `linear-gradient(135deg,${theme.primary},${theme.accent})` };
  const skipBtn = { flex: 1, padding: "8px 6px", borderRadius: 9, cursor: "pointer", fontSize: 12, fontWeight: 600, color: theme.textMuted, background: "transparent", border: `1px solid ${theme.cardBorder}`, fontFamily: "inherit" };
  const snoozeBtn = { flex: 1, padding: "8px 6px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, color: theme.textDim, background: "transparent", fontFamily: "inherit" };

  return (
    <Modal sheet onClose={onClose}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", gap: 8 }}><Icon name="repeat" size={16}/>Recurring payments due</div>
          <div style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 3 }}>{items.length} entries waiting</div>
        </div>
        <button onClick={onClose} style={closeBtn}>×</button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((rec) => {
          const due = computeDueDate(rec, today);
          const busy = busyId === rec.id;
          const fading = fadingId === rec.id;
          const col = getCatColor(rec.category);
          // Variable-amount rule: prompt inline. Confirm stays blocked until a
          // valid integer > 0 is entered (expenses.amount is NOT NULL).
          const needsAmount = rec.amount == null;
          const rawAmt = amtInputs[rec.id];
          const amtNum = parseInt(rawAmt, 10);
          const amtValid = rawAmt != null && String(rawAmt).trim() !== "" && Number.isInteger(amtNum) && amtNum > 0;
          return (
            <div key={rec.id} className={fading ? "cm-fade-out" : undefined} style={{ borderRadius: 12, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, padding: "11px 12px", opacity: busy && !fading ? 0.6 : 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}>
                <span style={{ width: 30, height: 30, borderRadius: 9, background: `${col}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>{getCatIcon(rec.category)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {EXPENSE_TYPES[rec.expense_type]?.icon && <span style={{ fontSize: 11 }}>{EXPENSE_TYPES[rec.expense_type].icon}</span>}
                    <span style={{ fontSize: 13.5, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{rec.name}</span>
                  </div>
                  <div style={{ fontSize: 10.5, color: theme.textDim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{freqSummary(rec)} · {due ? dueDateLabel(due) : "—"}</div>
                </div>
                <span style={{ fontSize: 14, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{needsAmount ? "—" : fmt(rec.amount)}</span>
              </div>
              {needsAmount && (
                <input
                  type="number" inputMode="numeric" autoFocus={!isTyping()}
                  value={rawAmt ?? ""}
                  onChange={(e) => setAmt(rec.id, e.target.value)}
                  placeholder={CUR.symbol + " Enter amount"}
                  disabled={busy}
                  style={{ ...inputStyle, fontSize: 14, fontWeight: 600, marginBottom: 6 }}
                />
              )}
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => doAdd(rec, due, needsAmount ? amtNum : undefined)} disabled={busy || (needsAmount && !amtValid)} style={{ ...addBtn, opacity: (needsAmount && !amtValid) ? 0.5 : 1, cursor: (needsAmount && !amtValid) ? "not-allowed" : "pointer" }}>Add</button>
                <button onClick={() => doSkip(rec, due)} disabled={busy} style={skipBtn}>Skip</button>
                <button onClick={() => doSnooze(rec)} disabled={busy} style={snoozeBtn}>Snooze</button>
              </div>
            </div>
          );
        })}
      </div>

      <button onClick={onClose} style={{ width: "100%", marginTop: 14, padding: "11px", borderRadius: 11, border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.textMuted, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
        Close / Later
      </button>
    </Modal>
  );
}

// ═══════════════════════════════════════════
//  LOCATION DUE MODAL  (geofence triggers — piled up, entered one by one)
// ═══════════════════════════════════════════
function LocationDueModal({ items, onAdd, onSkip, onSnooze, onResolve, onClose }) {
  const { theme, getCatIcon, getCatColor, inputStyle } = useTheme();
  const [busyId, setBusyId] = useState(null);
  const [fadingId, setFadingId] = useState(null);
  const [amtInputs, setAmtInputs] = useState({});
  const setAmt = (id, v) => setAmtInputs((p) => ({ ...p, [id]: v }));

  const finish = (id) => { setBusyId(null); onResolve(id); };
  const fadeThenFinish = (id) => { setFadingId(id); setTimeout(() => { setFadingId(null); finish(id); }, 300); };
  const doAdd = async (t, amountOverride) => {
    if (busyId) return; setBusyId(t.id);
    const res = await onAdd(t, amountOverride);
    if (!res || !res.ok) { setBusyId(null); return; }
    fadeThenFinish(t.id);
  };
  const doSkip = async (t) => {
    if (busyId) return; setBusyId(t.id);
    const res = await onSkip(t);
    if (!res || !res.ok) { setBusyId(null); return; }
    fadeThenFinish(t.id);
  };
  const doSnooze = (t) => { if (busyId) return; onSnooze(t); finish(t.id); };

  const closeBtn = { border: "none", background: theme.inputBg, color: theme.textMuted, width: 30, height: 30, borderRadius: 15, fontSize: 17, cursor: "pointer", boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, flexShrink: 0 };
  const addBtn = { flex: 1, padding: "8px 6px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: `linear-gradient(135deg,${theme.primary},${theme.accent})` };
  const skipBtn = { flex: 1, padding: "8px 6px", borderRadius: 9, cursor: "pointer", fontSize: 12, fontWeight: 600, color: theme.textMuted, background: "transparent", border: `1px solid ${theme.cardBorder}`, fontFamily: "inherit" };
  const snoozeBtn = { flex: 1, padding: "8px 6px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, color: theme.textDim, background: "transparent", fontFamily: "inherit" };

  return (
    <Modal sheet onClose={onClose}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", gap: 8 }}><Icon name="pin" size={16}/>Nearby payments</div>
          <div style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 3 }}>{items.length} {items.length === 1 ? "trigger" : "triggers"} at this spot</div>
        </div>
        <button onClick={onClose} style={closeBtn}>×</button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((t) => {
          const busy = busyId === t.id;
          const fading = fadingId === t.id;
          const col = getCatColor(t.category);
          const needsAmount = t.amount == null;
          const rawAmt = amtInputs[t.id];
          const amtNum = parseInt(rawAmt, 10);
          const amtValid = rawAmt != null && String(rawAmt).trim() !== "" && Number.isInteger(amtNum) && amtNum > 0;
          const place = t._simulated ? "simulated here" : t._timeOnly ? "time window" : (t._distance != null ? `within ${t._distance}m` : "nearby");
          const win = (t.startTime && t.endTime) ? `${t.startTime}–${t.endTime}` : "any time";
          return (
            <div key={t.id} className={fading ? "cm-fade-out" : undefined} style={{ borderRadius: 12, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, padding: "11px 12px", opacity: busy && !fading ? 0.6 : 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}>
                <span style={{ width: 30, height: 30, borderRadius: 9, background: `${col}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>{getCatIcon(t.category)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</div>
                  <div style={{ fontSize: 10.5, color: theme.textDim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.shop} · {place} · {win}</div>
                </div>
                <span style={{ fontSize: 14, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{needsAmount ? "—" : fmt(t.amount)}</span>
              </div>
              {needsAmount && (
                <input type="number" inputMode="numeric" autoFocus={!isTyping()} value={rawAmt ?? ""} onChange={(e) => setAmt(t.id, e.target.value)} placeholder={CUR.symbol + " Enter amount"} disabled={busy} style={{ ...inputStyle, fontSize: 14, fontWeight: 600, marginBottom: 6 }} />
              )}
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => doAdd(t, needsAmount ? amtNum : undefined)} disabled={busy || (needsAmount && !amtValid)} style={{ ...addBtn, opacity: (needsAmount && !amtValid) ? 0.5 : 1, cursor: (needsAmount && !amtValid) ? "not-allowed" : "pointer" }}>Add</button>
                <button onClick={() => doSkip(t)} disabled={busy} style={skipBtn}>Skip</button>
                <button onClick={() => doSnooze(t)} disabled={busy} style={snoozeBtn}>Snooze</button>
              </div>
            </div>
          );
        })}
      </div>

      <button onClick={onClose} style={{ width: "100%", marginTop: 14, padding: "11px", borderRadius: 11, border: `1px solid ${theme.cardBorder}`, background: theme.inputBg, color: theme.textMuted, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
        Close / Later
      </button>
    </Modal>
  );
}

// ═══════════════════════════════════════════
//  LOCATION TRIGGERS SETTINGS  (manage geofence + time-window rules)
// ═══════════════════════════════════════════
//  REQUEST INBOX VIEW  (things to buy → Weekly Focus tasks)
function RequestInboxView() {
  const { theme, inputStyle, fetchData, categories, shops } = useTheme();
  const [list, setList] = useState(getRequests);
  const [hubMap, setHubMap] = useState(reqHub);
  const [waiting, setWaiting] = useState(hubWaitingIds);
  const [online, setOnline] = useState(navigator.onLine);
  const [form, setForm] = useState(null);
  const [buyId, setBuyId] = useState(null);
  const [buy, setBuy] = useState({});
  const [busy, setBusy] = useState(false);
  const [showClosed, setShowClosed] = useState(false);
  const [toast, setToast] = useState(null);
  const flash = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };
  useEffect(() => {
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const on = () => { setList((p) => { const n = getRequests(); return same(p, n) ? p : n; }); setHubMap((p) => { const n = reqHub(); return same(p, n) ? p : n; }); setWaiting((p) => { const n = hubWaitingIds(); return same([...p], [...n]) ? p : n; }); setOnline(navigator.onLine); };
    window.addEventListener(REQ_EVT, on); window.addEventListener("online", on); window.addEventListener("offline", on);
    const t = setInterval(on, 4000); // the hub's outbox has no event — re-read it
    traceRequests(); pollReplies();
    return () => { clearInterval(t); window.removeEventListener(REQ_EVT, on); window.removeEventListener("online", on); window.removeEventListener("offline", on); };
  }, []);

  const byNeed = (a, b) => (a.needed_by || "9999").localeCompare(b.needed_by || "9999") || String(a.created_at).localeCompare(String(b.created_at));
  const openReqs = list.filter((r) => r.status === "open").sort(byNeed);
  const closedReqs = list.filter((r) => r.status !== "open").sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  const lbl = { fontSize: 10, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: theme.textDim, display: "block", marginBottom: 4 };
  const miniBtn = (bg, fg) => ({ padding: "7px 13px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit", background: bg, color: fg });
  const field = { ...inputStyle, width: "100%", boxSizing: "border-box" };
  const qtyText = (r) => `${r.quantity}${r.unit ? " " + r.unit : ""}`;
  const sym = (r) => (r.currency && CURRENCIES[r.currency]) ? CURRENCIES[r.currency].symbol : CUR.symbol;
  const dayText = (iso) => { const d = new Date(iso + "T00:00:00"); return isNaN(d) ? iso : `${MONTHS_SHORT[d.getMonth() + 1]} ${d.getDate()}`; };
  // The price on a wishlist card is what it cost when it was written down (often a sale price),
  // not an agreed limit: show it with the day it was last set so an old figure reads as old.
  const priceAsOf = (r) => { const at = r.updated_at || r.created_at; return at ? ` (${dayText(ymdLocal(new Date(at)))})` : ""; };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const startNew = () => { setBuyId(null); setForm({ item: "", quantity: "1", unit: "", source: "own", needed_by: "", budget_cap: "", currency: CUR.code, preferred_shop: "", notes: "" }); };
  const startEdit = (r) => { setBuyId(null); setForm({ id: r.id, item: r.item, quantity: String(r.quantity ?? 1), unit: r.unit || "", source: r.source, needed_by: r.needed_by || "", budget_cap: r.budget_cap == null ? "" : String(r.budget_cap), currency: r.currency || CUR.code, preferred_shop: r.preferred_shop || "", notes: r.notes || "" }); };
  const save = () => {
    const f = form, item = f.item.trim(), quantity = Number(f.quantity);
    if (!item) { flash("Item required"); return; }
    if (!(quantity > 0)) { flash("Quantity must be above 0"); return; }
    if (!REQ_SOURCES[f.source]) { flash("Pick a source"); return; }
    const cap = f.budget_cap === "" ? null : Number(f.budget_cap);
    const fields = { item, quantity, unit: f.unit.trim() || null, source: f.source, needed_by: f.needed_by || null, budget_cap: cap, currency: cap == null ? null : f.currency, preferred_shop: f.preferred_shop.trim() || null, notes: f.notes.trim() || null };
    if (f.id) flash(updateRequest(f.id, fields) ? (online ? "Saved · Weekly Focus updated" : "Saved · WF updates when online") : "No changes");
    else { createRequest(fields); flash(online ? "Sent to Weekly Focus" : "Saved · sends when online"); }
    setForm(null);
  };
  const setStatus = (r, status, msg) => { flash(updateRequest(r.id, { status }) ? msg : "No change"); };
  const startBuy = (r) => { setForm(null); setBuyId(r.id); setBuy({ shop: r.preferred_shop || "", amount: "", date: ymdToday(), category: categories.some((c) => c.name === "Other") ? "Other" : (categories[0] ? categories[0].name : "Other") }); };
  const logBuy = async (r) => {
    const amount = Number(buy.amount);
    if (!(amount > 0)) { flash("Enter what you paid"); return; }
    if (!buy.shop.trim()) { flash("Shop required"); return; }
    setBusy(true);
    try {
      const note = [r.item + (r.quantity !== 1 || r.unit ? ` ×${qtyText(r)}` : ""), r.notes].filter(Boolean).join(" — ");
      const res = await insertExpenseWithId({ region: (r.currency && CURRENCIES[r.currency]) ? r.currency : CUR.code, date: buy.date || ymdToday(), category: buy.category || "Other", shop: buy.shop.trim(), amount, notes: note, expense_type: "normal", tags: "" });
      if (!res.ok) { flash("Couldn't log: " + res.error); return; }
      updateRequest(r.id, { status: "done", expense_id: res.id });
      setBuyId(null); if (fetchData) fetchData();
      flash(res.queued ? "Logged · syncs when online" : "Logged · closed in Weekly Focus");
    } finally { setBusy(false); }
  };

  const hubLine = (r) => {
    const m = hubMap[r.id] || {};
    if (m.err) return { t: "Hub refused: " + m.err, c: theme.danger };
    if (waiting.has(r.id)) return { t: "Waiting to send to Weekly Focus", c: theme.warning };
    if (!m.created) return { t: HUB ? "Not sent yet" : "Hub not loaded — sends on next launch", c: theme.textDim };
    if (m.reply) return { t: `Round trip ✓ · Weekly Focus says ${m.reply.status}`, c: theme.success };
    if (m.delivered) return { t: "Delivered · task in Weekly Focus", c: theme.success };
    return { t: "Sent · waiting for Weekly Focus to pick it up", c: theme.textMuted };
  };

  const reqForm = (
    <div style={{ background: theme.inputBg, borderRadius: 12, padding: "13px 14px", boxShadow: `inset 0 0 0 1px ${theme.primary}44`, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 72px 80px", gap: 8 }}>
        <div><label style={lbl}>Item</label><input autoFocus value={form ? form.item : ""} onChange={(e) => set("item", e.target.value)} placeholder="牛乳, batteries…" style={field} /></div>
        <div><label style={lbl}>Qty</label><input inputMode="decimal" value={form ? form.quantity : ""} onChange={(e) => set("quantity", e.target.value.replace(/[^0-9.]/g, ""))} style={{ ...field, textAlign: "right" }} /></div>
        <div><label style={lbl}>Unit</label><input value={form ? form.unit : ""} onChange={(e) => set("unit", e.target.value)} placeholder="pack" style={field} /></div>
      </div>
      <div>
        <label style={lbl}>Source</label>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {Object.entries(REQ_SOURCES).map(([k, v]) => <button key={k} onClick={() => set("source", k)} style={miniBtn(form && form.source === k ? theme.primary : theme.cardBg, form && form.source === k ? "#fff" : theme.text)}>{v}</button>)}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
        <div><label style={lbl}>Needed by</label><input type="date" value={form ? form.needed_by : ""} onChange={(e) => set("needed_by", e.target.value)} style={field} /></div>
        <div>
          <label style={lbl}>Wishlist price</label>
          <div style={{ display: "flex", gap: 6 }}>
            <input inputMode="decimal" value={form ? form.budget_cap : ""} onChange={(e) => set("budget_cap", e.target.value.replace(/[^0-9.]/g, ""))} placeholder="—" style={{ ...field, textAlign: "right" }} />
            <select value={form ? form.currency : CUR.code} onChange={(e) => set("currency", e.target.value)} style={{ ...inputStyle, width: 74 }}>{CURRENCY_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}</select>
          </div>
        </div>
        <div>
          <label style={lbl}>Preferred shop</label>
          <input list="req-inbox-shops" value={form ? form.preferred_shop : ""} onChange={(e) => set("preferred_shop", e.target.value)} placeholder="Any" style={field} />
        </div>
      </div>
      <div><label style={lbl}>Notes</label><input value={form ? form.notes : ""} onChange={(e) => set("notes", e.target.value)} placeholder="Brand, size, who asked…" style={field} /></div>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={save} style={{ ...miniBtn(theme.primary, "#fff"), flex: 1, padding: 10 }}>{form && form.id ? "Save changes" : "Send to Weekly Focus"}</button>
        <button onClick={() => setForm(null)} style={{ ...miniBtn(theme.cardBg, theme.text), padding: "10px 14px" }}>Cancel</button>
      </div>
    </div>
  );

  const reqCard = (r) => {
    const h = hubLine(r), closed = r.status !== "open";
    const meta = [r.needed_by && `by ${dayText(r.needed_by)}`, r.budget_cap != null && `wishlist price ${sym(r)}${Number(r.budget_cap).toLocaleString()}${priceAsOf(r)}`, r.preferred_shop].filter(Boolean).join(" · ");
    if (form && form.id === r.id) return <div key={r.id}>{reqForm}</div>;
    return (
      <div key={r.id} style={{ background: theme.inputBg, borderRadius: 12, padding: "12px 14px", opacity: closed ? 0.6 : 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: "#fff", minWidth: 0 }}>{r.item}<span style={{ color: theme.textMuted, fontWeight: 600 }}> ×{qtyText(r)}</span></span>
          <span style={{ background: `${theme.primary}22`, color: theme.primary, borderRadius: 6, padding: "2px 7px", fontSize: 10, fontWeight: 700 }}>{REQ_SOURCES[r.source] || r.source}</span>
        </div>
        {meta && <div style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 4 }}>{meta}</div>}
        {r.notes && <div style={{ fontSize: 11.5, color: theme.textDim, marginTop: 3 }}>{r.notes}</div>}
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: 11, color: h.c }}><span style={{ width: 6, height: 6, borderRadius: 3, background: h.c, flexShrink: 0 }} />{h.t}</div>
        {closed ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 9 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: r.status === "done" ? theme.success : theme.danger }}>{r.status === "done" ? `✓ Done${r.expense_id != null ? (isTmpExp(r.expense_id) ? " · expense waiting to sync" : ` · expense #${r.expense_id}`) : ""}${r.changed_by === "wf" ? " in Weekly Focus" : ""}` : "✕ Cancelled"}</span>
            <button onClick={() => setStatus(r, "open", "Reopened")} style={miniBtn(theme.cardBg, theme.text)}>Reopen</button>
          </div>
        ) : buyId === r.id ? (
          <div style={{ marginTop: 10, background: theme.cardBg, borderRadius: 10, padding: "11px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8 }}>
              <div><label style={lbl}>Bought at</label><input list="req-inbox-shops" value={buy.shop} onChange={(e) => setBuy((b) => ({ ...b, shop: e.target.value }))} style={field} /></div>
              <div><label style={lbl}>Paid {sym(r)}</label><input autoFocus inputMode="decimal" value={buy.amount} onChange={(e) => setBuy((b) => ({ ...b, amount: asciiDigits(e.target.value) }))} style={{ ...field, textAlign: "right" }} /></div>
              <div><label style={lbl}>Category</label><select value={buy.category} onChange={(e) => setBuy((b) => ({ ...b, category: e.target.value }))} style={field}>{categories.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</select></div>
              <div><label style={lbl}>Date</label><input type="date" value={buy.date} max={ymdToday()} onChange={(e) => setBuy((b) => ({ ...b, date: e.target.value }))} style={field} /></div>
            </div>
            {r.budget_cap != null && Number(buy.amount) > r.budget_cap && <div style={{ fontSize: 11, color: theme.warning }}>Above the {sym(r)}{Number(r.budget_cap).toLocaleString()} wishlist price{priceAsOf(r)} — logs anyway.</div>}
            <div style={{ display: "flex", gap: 8 }}>
              <button disabled={busy} onClick={() => logBuy(r)} style={{ ...miniBtn(theme.primary, "#fff"), flex: 1, padding: 10, opacity: busy ? 0.6 : 1 }}>{busy ? "Logging…" : "Log expense + close"}</button>
              <button onClick={() => setBuyId(null)} style={{ ...miniBtn(theme.inputBg, theme.text), padding: "10px 14px" }}>Back</button>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
            <button onClick={() => startBuy(r)} style={{ ...miniBtn(theme.primary, "#fff"), flex: "1 1 120px", padding: 9 }}>Bought — log it</button>
            <button onClick={() => setStatus(r, "done", "Marked done")} style={{ ...miniBtn(theme.cardBg, theme.text), padding: "9px 12px" }}>Done</button>
            <button onClick={() => startEdit(r)} style={{ ...miniBtn(theme.cardBg, theme.text), padding: "9px 12px" }}>Edit</button>
            <button onClick={() => setStatus(r, "cancelled", "Cancelled")} style={{ ...miniBtn(`${theme.danger}22`, theme.danger), padding: "9px 12px" }}>Cancel</button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 16 }}>
      {toast && <div style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 1000, padding: "9px 16px", borderRadius: 9, fontSize: 12, fontWeight: 600, background: theme.primary, color: "#fff" }}>{toast}</div>}
      <datalist id="req-inbox-shops">{shops.map((s) => <option key={s.id} value={s.name} />)}</datalist>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>Shopping requests → Weekly Focus</h3>
          <p style={{ fontSize: 11, color: theme.textDim, margin: "4px 0 0" }}>Each request becomes a task in Weekly Focus. Ticking it there closes it here; deleting the task cancels it.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={async () => { await syncRequests(); await traceRequests(); await sweepRequests(); await pollReplies(); flash("Refreshed"); }} style={miniBtn(theme.inputBg, theme.text)}>Refresh</button>
          <button onClick={startNew} style={miniBtn(theme.primary, "#fff")}>New request</button>
        </div>
      </div>
      <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
        {form && !form.id && reqForm}
        {openReqs.length === 0 && !form && <div style={{ textAlign: "center", padding: "22px 10px", color: theme.textDim, fontSize: 12 }}>Nothing to buy. New request sends it to Weekly Focus as a task.</div>}
        {openReqs.map(reqCard)}
      </div>
      {closedReqs.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <button onClick={() => setShowClosed((s) => !s)} style={{ ...lbl, background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit" }}>{showClosed ? "Hide" : "Show"} closed ({closedReqs.length})</button>
          {showClosed && <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>{closedReqs.slice(0, 12).map(reqCard)}</div>}
        </div>
      )}
    </div>
  );
}

//  PURCHASE LOGGING — shared by the Requests tab and the Add screen's "To log" strip.
//  One request → its expenses inserted → exactly one `logged` reply to the sender.
const LOGGED_KEY = "cm_req_logged"; // requests that already produced expenses here (last 500)
const loggedMark = () => readJSON(LOGGED_KEY, {});
const markLogged = (id, ids, shop, category) => { try { const m = loggedMark(); m[String(id)] = { ids, shop, category, at: new Date().toISOString() }; const k = Object.keys(m); k.slice(0, Math.max(0, k.length - 500)).forEach((x) => delete m[x]); localStorage.setItem(LOGGED_KEY, JSON.stringify(m)); } catch (e) {} };
const loggedHere = (req) => { const m = loggedMark()[String(req.id)]; return m ? (Array.isArray(m) ? { ids: m } : m) : null; }; // older marks were a bare id array
function usePurchaseLogger(reload) {
  const { supabase, fetchData, categories } = useTheme();
  const ensureCategory = async (name) => {
    if (categories.some((c) => c.name === name)) return true;
    const { error } = await supabase.from("cost_management_categories").insert({ name, icon: "🛒", color: "#10b981", sort_order: categories.length + 1 });
    return !(error && !/duplicate/i.test(error.message));
  };
  // Cost owns purchase_request.status. Reply to the sender by address (the row's src_addr, untouched).
  const reply = async (req, status, expenseIds, logged) => {
    if (!req.hub) { console.warn("[ak] reply failed — no hub row", { req: req.id, status }); return { ok: false, error: "no hub row" }; }
    try { const r = await costHub.purchaseResolved(req.hub, status, expenseIds, logged); console.info("[ak] reply ok", { req: req.id, seq: req.hub.seq, status, result: r }); return { ok: true }; }
    catch (e) { console.error("[ak] reply failed", { req: req.id, seq: req.hub.seq, status, error: e.message, code: e.code }); return { ok: false, error: "Couldn't reply to " + senderLabel(req.from) + ": " + e.message }; }
  };
  // amounts: { [itemIndex]: value }. Items priced 0 are skipped. Per-item category wins over the form's.
  const logRequest = async (req, { shop, category, date, amounts }) => {
    const region = (req.currency && CURRENCIES[req.currency]) ? req.currency : "JPY";
    const loggedShop = (shop || req.shop || "").trim();
    if (!loggedShop) return { ok: false, error: "Enter the shop" };
    const catOf = (it) => it.category || category || ""; // no category given → left empty, not "Other"
    for (const c of [...new Set((req.items || []).map(catOf).filter(Boolean))]) { if (!(await ensureCategory(c))) return { ok: false, error: `Couldn't create ${c} category` }; }
    const rows = (req.items || []).map((it, i) => ({
      region, date: date || ymdToday(), category: catOf(it), shop: loggedShop,
      amount: Number(amounts[i]) || 0,
      notes: [it.name, it.reason].filter(Boolean).join(" — "),
      expense_type: "normal", tags: "",
    })).filter((r) => r.amount > 0);
    if (!rows.length) return { ok: false, error: "Set at least one price above zero" };
    const ids = []; let insertError = null;
    for (const row of rows) { // one at a time: the reply carries the expense ids
      const res = await insertExpenseWithId(row);
      if (!res.ok) { insertError = "Insert failed: " + res.error; break; }
      ids.push(res.id);
    }
    if (!ids.length) return { ok: false, error: insertError };
    const loggedCat = rows[0].category || "";
    markLogged(req.id, ids, loggedShop, loggedCat);
    setShopOverride(req.id, null);
    const r = await sendLogged(req, ids, loggedShop, loggedCat);
    if (!r.ok) return { ok: false, error: r.error, inserted: ids.length };
    return { ok: true, count: ids.length, warn: insertError };
  };
  // Inserts that queued behind the outbox come back as tmp_ ids. Give the flush a few
  // seconds to map them, then reply regardless — the reply must never be skipped.
  const sendLogged = async (req, ids, shop, category) => {
    const real = () => ids.map((i) => isTempId(i) ? TEMP_IDS[i] : i).filter((i) => i != null && !isTempId(i));
    for (let w = 0; w < 20 && navigator.onLine && real().length < ids.length; w++) await new Promise((r) => setTimeout(r, 500));
    console.info("[ak] confirm logged", { req: req.id, seq: req.hub && req.hub.seq, shop, category, expense_ids: real(), queued: ids.length - real().length });
    return reply(req, "logged", real(), { shop, category: category || undefined });
  };
  // Expenses exist here but the logged reply never landed (offline, RPC error): resend it, never re-insert.
  const resendLogged = async (req) => {
    const m = loggedHere(req);
    if (!m) return { ok: false, error: "Nothing logged here for this request" };
    return sendLogged(req, m.ids || [], m.shop || req.shop || "", m.category || "");
  };
  // Refused once expenses exist here — even if the logged reply never reached the hub, the purchase happened.
  const rejectRequest = async (req) => {
    if (loggedHere(req)) { console.warn("[ak] reject refused — expenses already logged", { req: req.id, seq: req.hub && req.hub.seq }); return { ok: false, error: "Already logged as expenses — can't reject" }; }
    return reply(req, "rejected");
  };
  // Expenses already exist (logged from an online order): mark and reply, never insert.
  const closeWithExpenses = async (req, ids, shop, category) => { markLogged(req.id, ids, shop, category); setShopOverride(req.id, null); return sendLogged(req, ids, shop, category); };
  const finish = async () => { reload(); await fetchData(); };
  return { logRequest, rejectRequest, resendLogged, closeWithExpenses, finish };
}

//  TO LOG — open purchase requests on the Add screen, grouped by the shop they're planned for
//  (akatsuki_purchases.plan_shop, else the request's own shop). At the till: tap the shop group,
//  confirm amounts once → every item in it is logged with shop and category set, one reply per request.
const planShopOf = (r) => (r.shopOverride && r.shopOverride.shop) || (r.hub && r.hub.plan_shop) || r.shop || "";
function ToLogStrip({ requests, reload, onOpenRequests }) {
  const { theme, inputStyle, categories, shops } = useTheme();
  const { logRequest, finish } = usePurchaseLogger(reload);
  const [openKey, setOpenKey] = useState(null);
  const [f, setF] = useState({ shop: "", category: "", date: ymdToday(), amts: {} });
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const flash = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };
  const catForShop = (name) => { const sh = (shops || []).find((x) => x.name === name); return sh && sh.category ? sh.category : ""; };
  const stuck = useMemo(() => requests.filter(loggedHere), [requests]); // logged here, reply not yet on the hub
  const groups = useMemo(() => {
    const m = new Map();
    requests.filter((r) => !loggedHere(r)).forEach((r) => { const shop = planShopOf(r), k = shop || "\u0000"; if (!m.has(k)) m.set(k, { key: k, shop, reqs: [] }); m.get(k).reqs.push(r); });
    return [...m.values()].sort((a, b) => (a.shop ? 0 : 1) - (b.shop ? 0 : 1) || b.reqs.length - a.reqs.length);
  }, [requests]);
  useEffect(() => { if (openKey && !groups.some((g) => g.key === openKey)) setOpenKey(null); }, [groups, openKey]);
  if (!requests.length) return null;
  const itemsOf = (g) => g.reqs.reduce((s, r) => s + (r.items || []).length, 0);
  const plannedOf = (g) => g.reqs.reduce((s, r) => s + (r.items || []).reduce((x, it) => x + (Number(lineYen(it)) || 0), 0), 0);
  const totalItems = groups.reduce((s, g) => s + itemsOf(g), 0);
  const cur = (r) => (r.currency && CURRENCIES[r.currency]) ? CURRENCIES[r.currency].symbol : "¥";
  const open = (g) => {
    if (openKey === g.key) { setOpenKey(null); return; }
    const amts = {};
    g.reqs.forEach((r) => (r.items || []).forEach((it, i) => { amts[r.id + ":" + i] = lineYen(it) != null ? lineYen(it) : ""; }));
    const withCat = g.reqs.flatMap((r) => r.items || []).find((it) => it && it.category);
    const ovCat = (g.reqs.find((r) => r.shopOverride && r.shopOverride.category) || {}).shopOverride;
    setF({ shop: g.shop, category: (ovCat && ovCat.category) || (withCat && withCat.category) || catForShop(g.shop), date: ymdToday(), amts });
    setOpenKey(g.key);
  };
  const confirm = async (g) => {
    if (!f.shop.trim()) { flash("Enter the shop"); return; }
    setBusy(true);
    try {
      let n = 0, told = 0, err = null;
      for (const r of g.reqs) { // one logged reply per request
        const amounts = {}; (r.items || []).forEach((it, i) => { amounts[i] = f.amts[r.id + ":" + i]; });
        const res = await logRequest(r, { shop: f.shop, category: f.category, date: f.date, amounts });
        if (res.ok) { n += res.count; told++; } else { err = res.error; if (res.inserted) break; }
      }
      await finish();
      if (told) { setOpenKey(null); flash(`✓ ${n} expense${n === 1 ? "" : "s"} at ${f.shop.trim()} — ${told} request${told === 1 ? "" : "s"} told${err ? " · " + err : ""}`); }
      else flash(err || "Nothing logged");
    } finally { setBusy(false); }
  };
  const saveShop = (g) => {
    const s = f.shop.trim();
    if (!s) { flash("Enter the shop"); return; }
    g.reqs.forEach((r) => setShopOverride(r.id, s, f.category));
    setOpenKey(null); reload();
    flash(`Moved to ${s} — not logged`);
  };
  const openG = groups.find((g) => g.key === openKey);
  const lbl = { fontSize: 10, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: theme.textDim, display: "block", marginBottom: 4 };
  const btn = (bg, fg) => ({ border: "none", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit", background: bg, color: fg });
  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: "12px 14px", marginBottom: 14 }}>
      {toast && <div style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 1000, padding: "9px 16px", borderRadius: 9, fontSize: 12, fontWeight: 600, background: theme.primary, color: "#fff", maxWidth: "calc(100vw - 32px)" }}>{toast}</div>}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 14 }}>🛒</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#fff", flex: 1, minWidth: 0 }}>To log <span style={{ color: theme.textMuted, fontWeight: 600 }}>· {totalItems} item{totalItems === 1 ? "" : "s"}</span></span>
        <button onClick={onOpenRequests} style={{ ...btn("none", theme.primary), padding: "4px 2px", fontSize: 11.5 }}>Requests →</button>
      </div>
      {stuck.length > 0 && <div style={{ fontSize: 11, color: theme.warning, marginBottom: groups.length ? 8 : 0 }}>{stuck.length} request{stuck.length === 1 ? "" : "s"} logged here but the sender wasn't told — resend from Requests.</div>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {groups.map((g) => { const on = g.key === openKey, planned = plannedOf(g); return (
          <button key={g.key} onClick={() => open(g)} style={{ ...btn(on ? theme.primary : theme.inputBg, on ? "#fff" : theme.text), borderRadius: 12, padding: "9px 13px", minHeight: 44, textAlign: "left", display: "flex", flexDirection: "column", gap: 2, boxShadow: on ? "none" : `inset 0 0 0 1px ${theme.inputBorder}` }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>{g.shop || "Shop not set"}</span>
            <span style={{ fontSize: 11, opacity: on ? 0.9 : 0.75, fontWeight: 500 }}>{itemsOf(g)} item{itemsOf(g) === 1 ? "" : "s"}{planned > 0 ? ` · ${cur(g.reqs[0])}${planned.toLocaleString()} planned` : ""}{g.reqs.length > 1 ? ` · ${g.reqs.length} requests` : ""}</span>
          </button>); })}
      </div>
      {openG && (
        <div style={{ marginTop: 12, background: theme.inputBg, borderRadius: 10, padding: "11px 12px", boxShadow: `inset 0 0 0 1px ${theme.primary}44` }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 9 }}>
            <div style={{ flex: "1 1 160px" }}>
              <label style={lbl}>Bought at</label>
              <input list="tolog-shops" value={f.shop} onChange={(e) => { const v = e.target.value; setF((x) => ({ ...x, shop: v, category: catForShop(v) || x.category })); }} placeholder="Shop name…" style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }} />
              <datalist id="tolog-shops">{shops.map((s) => <option key={s.id} value={s.name} />)}</datalist>
            </div>
            <div style={{ flex: "1 1 140px" }}>
              <label style={lbl}>Category</label>
              <select value={f.category} onChange={(e) => setF((x) => ({ ...x, category: e.target.value }))} style={{ ...inputStyle, width: "100%", boxSizing: "border-box", cursor: "pointer" }}>
                <option value="">— none —</option>
                {categories.map((c) => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Date</label>
              <input type="date" value={f.date} max={ymdToday()} onChange={(e) => setF((x) => ({ ...x, date: e.target.value }))} style={{ ...inputStyle, boxSizing: "border-box" }} />
            </div>
          </div>
          {openG.reqs.map((r) => (
            <div key={r.id} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 10.5, color: theme.textDim, marginBottom: 4 }}><span style={{ background: `${theme.primary}22`, color: theme.primary, borderRadius: 6, padding: "1px 6px", fontSize: 10, fontWeight: 700, marginRight: 6 }}>{senderLabel(r.from)}</span>{(r.items || []).length} item{(r.items || []).length === 1 ? "" : "s"}</div>
              {(r.items || []).map((it, i) => { const k = r.id + ":" + i; return (
                <div key={k} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: "#fff", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.name}{it.category && it.category !== f.category ? <span style={{ color: theme.textDim, fontSize: 10.5 }}> · {it.category}</span> : null}</span>
                  <input inputMode="numeric" value={f.amts[k] ?? ""} onChange={(e) => { const v = e.target.value.replace(/[^0-9.]/g, ""); setF((x) => ({ ...x, amts: { ...x.amts, [k]: v } })); }} placeholder={cur(r)} style={{ ...inputStyle, width: 96, textAlign: "right", boxSizing: "border-box" }} />
                </div>); })}
            </div>
          ))}
          <div style={{ fontSize: 10.5, color: theme.textDim, margin: "2px 0 9px" }}>Items priced 0 are skipped. Real prices from the till beat the app's estimates.</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button disabled={busy} onClick={() => confirm(openG)} style={{ ...btn(theme.primary, "#fff"), flex: 1, padding: "10px", opacity: busy ? 0.6 : 1 }}>{busy ? "Adding…" : `Confirm — add ${itemsOf(openG)} expense${itemsOf(openG) === 1 ? "" : "s"}`}</button>
            <button disabled={busy} onClick={() => saveShop(openG)} title="Change the shop only — nothing is logged" style={{ ...btn(theme.cardBg, theme.text), padding: "10px 14px" }}>Save shop</button>
            <button onClick={() => setOpenKey(null)} style={{ ...btn(theme.cardBg, theme.text), padding: "10px 14px" }}>Back</button>
          </div>
        </div>
      )}
    </div>
  );
}

//  PURCHASE REQUESTS INBOX  (buy-requests from companion apps)
// ╔══ kept under the historical component name ══
// ═══════════════════════════════════════════
//  ONLINE ORDERS — purchase.detected from Akatsuki's `mail` app (Amazon order emails;
//  Yahoo!ショッピング asked in COST-ASK-yahoo-orders.md, source "yahoo_shopping").
//  Nothing becomes an expense until confirmed here: the emailed total is the checkout
//  total, and points, gift cards or split shipments can change what is charged.
// ═══════════════════════════════════════════
const ORDER_SOURCES = { amazon: "Amazon", yahoo_shopping: "Yahoo!ショッピング" };
// Marketplace orders name the store that sold it (payload.store) and how it was paid
// (payload.payment). Both are optional; Amazon sends neither.
const ORDER_PAYMENTS = { card: "card", konbini: "konbini", paypay: "PayPay", bank: "bank transfer", cod: "cash on delivery" };
const orderPaymentText = (p) => {
  if (!p || !p.payment) return "";
  const t = ORDER_PAYMENTS[p.payment] || String(p.payment);
  return p.payment === "konbini" && p.pay_by ? `${t}, pay by ${String(p.pay_by).slice(0, 10)}` : t;
};
const orderSourceName = (src) => ORDER_SOURCES[src] || (src ? src[0].toUpperCase() + src.slice(1) : "Online order");
// Open: never answered, or logged-then-cancelled and not yet acknowledged.
// A cancellation that arrives before any answer settles the row (see cost-adapter).
// "Logged, then cancelled" is read from the cancel row itself, not only from the 'flagged' reply:
// if writing that reply failed, the cancellation would otherwise vanish without a warning.
const orderFlagged = (r) => !!r.reply && (r.reply.status === "flagged" || (r.reply.status === "logged" && !!r.cancel));
const orderIsOpen = (r) => r.reply ? (orderFlagged(r) && !r.reply.seen) : !r.cancel;
// Hub timestamps (ordered_at, cancelled_at) are UTC ISO strings. The expense date is the
// calendar day where the order was placed — the shop's zone, not the device's and not the
// UTC date part (an order at 08:00 JST is still the previous day in UTC).
const ORDER_ZONES = { JPY: "Asia/Tokyo", INR: "Asia/Kolkata" };
const orderDay = (iso, currency) => {
  const d = iso ? new Date(iso) : null;
  if (!d || isNaN(d)) return null;
  try { return d.toLocaleDateString("sv-SE", { timeZone: ORDER_ZONES[currency] || "Asia/Tokyo" }); } catch (e) { return ymdLocal(d); }
};
const orderDate = (p) => (p && orderDay(p.ordered_at, p.currency || "JPY")) || ymdToday();
// Lines as sent by the hub: [{name, qty, price}], price = the JPY amount for the whole line.
// i is the line's position in payload.items (what the hub reply and order_lines refer to), so it is
// taken before nameless lines are dropped.
const orderItems = (p) => (Array.isArray(p && p.items) ? p.items : [])
  .map((it, i) => (it && it.name ? { i, name: String(it.name), qty: Number(it.qty) || 1, price: it.price == null ? null : Number(it.price) } : null))
  .filter(Boolean);
// Per-item logging is only trusted when the lines add up to the order total. One live order
// (249-5735958) carries lines from elsewhere in the email; those must not become expenses silently.
const orderItemsSum = (items) => items.reduce((s, it) => s + (Number(it.price) || 0), 0);
const orderItemsAddUp = (p, items) => items.length > 0 && items.every((it) => it.price != null) && Math.round(orderItemsSum(items)) === Math.round(Number(p.total));

// "Same product?" between an order line and a wishlist / purchase-request card. Names differ
// across Amazon's English and Japanese listings (Koucha Kaden vs Okacha Hanaden), so this
// compares distinctive words (CJK as bigrams) and ignores sizes, counts and filler. It only
// SUGGESTS: closing a card always needs the tick that the card shows.
const MATCH_STOP = new Set(("tea the and for with of in on a an to by set pcs pc pieces piece pack packs case cases bottle bottles pet " +
  "ml l fl oz gal g kg cm mm inch inches x type size new model compatible japanese japan from free shipping amazon " +
  "regular color colors includes included only").split(" "));
// Tokens per name are cached: the inbox re-matches every item against every open card on each
// render, and a name's tokens never change. Callers only read the returned Set.
const MATCH_TOKEN_CACHE = new Map();
const matchTokens = (s) => {
  const key = String(s || "");
  const hit = MATCH_TOKEN_CACHE.get(key);
  if (hit) return hit;
  if (MATCH_TOKEN_CACHE.size > 2000) MATCH_TOKEN_CACHE.clear();
  const out = matchTokensRaw(key);
  MATCH_TOKEN_CACHE.set(key, out);
  return out;
};
const matchTokensRaw = (s) => {
  const t = String(s || "").normalize("NFKC").toLowerCase();
  const out = new Set();
  (t.match(/[a-z]+|[぀-ヿ㐀-鿿]+/g) || []).forEach((w) => {
    if (/^[a-z]+$/.test(w)) { if (w.length > 1 && !MATCH_STOP.has(w)) out.add(w); return; }
    if (w.length === 1) { out.add(w); return; }                    // CJK runs → bigrams, so 紅茶花伝 meets 紅茶
    for (let i = 0; i < w.length - 1; i++) out.add(w.slice(i, i + 2));
  });
  return out;
};
const matchScore = (a, b) => {
  const A = matchTokens(a), B = matchTokens(b);
  const min = Math.min(A.size, B.size);
  if (!min) return 0;
  let shared = 0; A.forEach((w) => { if (B.has(w)) shared++; });
  return shared >= Math.min(2, min) ? shared / min : 0;
};
const isSameProduct = (a, b) => matchScore(a, b) >= 0.5;

// Expenses inserted but the follow-up (closing cards, the hub reply) failed: remember the ids
// so a retry finishes the job instead of inserting the purchase a second time.
const ORDER_LOGGED_KEY = "cm_order_logged";
const orderMark = (seq) => { const m = readJSON(ORDER_LOGGED_KEY, {})[seq]; return m == null ? null : (typeof m === "object" ? m : { ids: [m] }); };
const setOrderMark = (seq, v) => { try { const m = readJSON(ORDER_LOGGED_KEY, {}); if (v) m[seq] = v; else delete m[seq]; localStorage.setItem(ORDER_LOGGED_KEY, JSON.stringify(m)); } catch (e) {} };
// Every line of a resolved order, kept in Cost (migration 017): the hub purges item names 30 days
// after resolution, and a line someone else paid for must still explain itself months later.
// Until 017 runs, records wait on this device and are pushed on the next successful save.
const ORDER_LINES_T = "cost_management_order_lines", ORDER_LINES_PENDING = "cm_order_lines_pending", ORDER_LINES_EVT = "cm-order-lines-changed";
const LINE_STATUS = { logged: "logged", paid_by_other: "paid by someone else", skip: "skipped" };
const orderLineId = (p, i) => `${p.source || "amazon"}:${p.order_id}:${i}`;
async function saveOrderLines(recs) {
  const pending = readJSON(ORDER_LINES_PENDING, []);
  const byId = new Map([...pending, ...(recs || [])].map((r) => [r.id, r]));
  const all = [...byId.values()];
  if (!all.length) return { ok: true };
  const { error } = await supabase.from(ORDER_LINES_T).upsert(all.map((r) => ({ ...r, updated_at: new Date().toISOString() })), { onConflict: "id" });
  try { localStorage.setItem(ORDER_LINES_PENDING, JSON.stringify(error ? all.slice(-500) : [])); } catch (e) {}
  // Only a successful save is announced: the history view reloads on this event and retries
  // pending rows, so announcing a failure would loop for as long as the save keeps failing.
  if (!error) window.dispatchEvent(new Event(ORDER_LINES_EVT));
  if (error) console.warn("[orders] lines kept on this device:", error.message, missingTable(error.message) ? "— run migrations/017_order_lines.sql" : "");
  return { ok: !error, error: error && error.message };
}
// An expense that already looks like this purchase: same amount, a few days around the order.
// `byAmount` is expensesByAmount(expenses), built once per expense list rather than scanning
// every expense for every item on every keystroke.
const expensesByAmount = (expenses) => {
  const m = new Map();
  (expenses || []).forEach((e) => { const k = Number(e.amount); if (!m.has(k)) m.set(k, []); m.get(k).push(e); });
  return m;
};
const orderDupOf = (byAmount, amount, day) => {
  if (!(amount > 0) || !day) return null;
  const t = Date.parse(day);
  return (byAmount.get(Number(amount)) || []).find((e) => Math.abs(Date.parse(e.date) - t) <= 10 * 864e5) || null;
};

function OrdersInboxView({ orders, reload, expenses, purchaseReqs, reloadPurchases }) {
  const { theme, inputStyle, categories, supabase, fetchData } = useTheme();
  const { closeWithExpenses } = usePurchaseLogger(reloadPurchases || (() => {}));
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState("");
  const [skipping, setSkipping] = useState(null); // { seq, why, note } while Skip asks why
  const [ownReqs, setOwnReqs] = useState(getRequests);
  useEffect(() => { const h = () => setOwnReqs(getRequests()); window.addEventListener(REQ_EVT, h); return () => window.removeEventListener(REQ_EVT, h); }, []);
  const defCat = (categories.find((c) => /shopping/i.test(c.name)) || {}).name || "";
  const cur = (r) => r.payload.currency || "JPY";

  // Open cards that could be this purchase: your own wishlist requests and Sukkiri / WF purchase requests.
  const cards = useMemo(() => [
    ...ownReqs.filter((q) => q.status === "open").map((q) => ({ key: "own:" + q.id, kind: "own", req: q, name: q.item, label: REQ_SOURCES[q.source] || "Wishlist", cap: q.budget_cap, category: null })),
    ...(purchaseReqs || []).flatMap((q) => (q.items || []).filter((it) => it && it.name).map((it) => ({ key: "hub:" + q.id, kind: "hub", req: q, name: it.name, label: senderLabel(q.from), cap: lineYen(it), category: it.category || null }))),
  ], [ownReqs, purchaseReqs]);
  // Matches per item name, recomputed only when the open cards change (not on each keystroke).
  const matchCache = useMemo(() => new Map(), [cards]);
  const matchesFor = (name) => {
    if (!matchCache.has(name)) { const seen = new Set(); matchCache.set(name, cards.filter((c) => !seen.has(c.key) && isSameProduct(name, c.name) && seen.add(c.key))); }
    return matchCache.get(name);
  };
  const expByAmount = useMemo(() => expensesByAmount(expenses), [expenses]);

  const draftOf = (r) => {
    if (drafts[r.seq]) return drafts[r.seq];
    const items = orderItems(r.payload), split = items.length > 1 && orderItemsAddUp(r.payload, items);
    const lines = {}, close = {};
    items.forEach((it) => {
      const m = matchesFor(it.name);
      lines[it.i] = { on: true, price: it.price != null ? String(it.price) : "", category: (m.find((c) => c.category) || {}).category || defCat, why: "paid_by_other", note: "" };
      m.forEach((c) => { close[c.key] = true; });
    });
    return { mode: split ? "items" : "order", shop: orderSourceName(r.payload.source), category: defCat, amount: r.payload.total != null ? String(r.payload.total) : "", lines, close };
  };
  const setDraft = (r, patch) => setDrafts((d) => ({ ...d, [r.seq]: { ...draftOf(r), ...patch } }));
  const setLine = (r, i, patch) => { const dr = draftOf(r); setDraft(r, { lines: { ...dr.lines, [i]: { ...dr.lines[i], ...patch } } }); };

  const lineRecords = (r, rowFor) => {
    const p = r.payload, items = orderItems(p), base = { source: p.source || "amazon", order_id: String(p.order_id), ordered_on: orderDate(p), currency: cur(r) };
    const list = items.length ? items : [{ i: 0, name: `${orderSourceName(p.source)} order ${p.order_id}`, qty: 1, price: p.total == null ? null : Number(p.total) }];
    return list.map((it) => ({ id: orderLineId(p, it.i), ...base, line_index: it.i, name: it.name, qty: it.qty, price: it.price, note: null, expense_id: null, ...rowFor(it) }));
  };
  const resolve = async (r, status, opts) => {
    try { await costHub.orderResolved(r, status, opts); return true; }
    catch (e) { setMsg("Couldn't update Akatsuki: " + e.message); return false; }
  };

  const log = async (r) => {
    const p = r.payload, dr = draftOf(r), items = orderItems(p), day = orderDate(p), shop = dr.shop.trim(), oid = `${orderSourceName(p.source)} order ${p.order_id}${p.store ? ` (${p.store})` : ""}`;
    if (busy || !shop) return;
    if (!navigator.onLine) { setMsg("Needs internet — the order list lives in Akatsuki."); return; }
    // What becomes expenses: one row for the order, or one per ticked line at its own price.
    const rows = dr.mode === "items"
      ? items.filter((it) => dr.lines[it.i] && dr.lines[it.i].on).map((it) => ({ i: it.i, name: it.name, amount: Number(asciiDigits(dr.lines[it.i].price)), category: dr.lines[it.i].category || "Other",
          notes: `${it.name}${it.qty > 1 ? " ×" + it.qty : ""} · ${oid}` }))
      : [{ i: null, name: null, amount: Number(asciiDigits(dr.amount)), category: dr.category || "Other", notes: [oid, items.map((it) => it.name + (it.qty > 1 ? " ×" + it.qty : "")).join(", ")].filter(Boolean).join(" — ").slice(0, 500) }];
    if (!rows.length || rows.some((x) => !(x.amount > 0))) { setMsg(rows.length ? "Every ticked item needs a price above zero." : "Tick at least one item."); return; }
    setBusy(r.seq); setMsg("");
    try {
    let mark = orderMark(r.seq);
    // v61 stored a bare expense id for a whole-order log; give it the lines shape used since v64.
    if (mark && !Array.isArray(mark.lines)) mark = { ids: mark.ids, lines: [{ index: null, expense_id: mark.ids[0], amount: rows[0].amount, category: rows[0].category }] };
    if (!mark) {
      const recs = rows.map((x) => ({ region: cur(r), date: day, category: x.category, shop, amount: x.amount, notes: x.notes, expense_type: "normal", tags: "" }));
      const { data, error } = await supabase.from("cost_management_expenses").insert(recs).select("id");
      if (error || !data || data.length !== recs.length) { setMsg(error ? error.message : "Couldn't save the expenses."); return; }
      mark = { ids: data.map((d) => d.id), lines: rows.map((x, k) => ({ index: x.i, expense_id: data[k].id, amount: x.amount, category: x.category })) };
      setOrderMark(r.seq, mark);
    }
    // Close the ticked wishlist / purchase cards with the expense that paid for them — so the
    // purchase is counted once, at the real price. Whole-order mode closes them with the one expense.
    const itemAt = (idx) => items.find((it) => it.i === idx);
    const expFor = (name) => { const ln = mark.lines.find((l) => l.index != null && itemAt(l.index) && isSameProduct(itemAt(l.index).name, name)); return ln || mark.lines[0]; };
    const closed = [], problems = [];
    for (const c of cards.filter((c) => dr.close[c.key] && items.some((it) => (dr.mode === "order" || (dr.lines[it.i] && dr.lines[it.i].on)) && isSameProduct(it.name, c.name)))) {
      const ln = expFor(c.name);
      if (closed.some((x) => x.key === c.key)) continue;
      if (c.kind === "own") { updateRequest(c.req.id, { status: "done", expense_id: ln.expense_id }); closed.push({ key: c.key, app: "cost", id: c.req.id }); }
      else {
        const res = await closeWithExpenses(c.req, [ln.expense_id], shop, ln.category);
        if (res && res.ok) closed.push({ key: c.key, app: c.req.from, id: c.req.id }); else problems.push(`${c.label}: ${(res && res.error) || "not closed"}`);
      }
    }
    // Every line, logged or not, is kept in Cost — unticked ones with why (and who paid).
    const excluded = dr.mode === "items" ? items.filter((it) => !(dr.lines[it.i] && dr.lines[it.i].on)).map((it) => ({ index: it.i, reason: dr.lines[it.i].why || "paid_by_other", note: (dr.lines[it.i].note || "").trim() || undefined })) : [];
    await saveOrderLines(lineRecords(r, (it) => {
      const ln = mark.lines.find((l) => l.index === it.i) || (dr.mode === "order" ? mark.lines[0] : null), ex = excluded.find((x) => x.index === it.i);
      return { price: ln && dr.mode === "items" ? ln.amount : (items.length ? it.price : ln && ln.amount), status: ex ? ex.reason : "logged", note: ex ? ex.note || null : null, expense_id: ex ? null : (ln ? ln.expense_id : null) };
    }));
    const total = mark.lines.reduce((s, l) => s + l.amount, 0);
    const ok = await resolve(r, "logged", { expenseIds: mark.ids, extra: { mode: dr.mode, amount: total, category: mark.lines[0].category, lines: mark.lines, excluded, closed: closed.map(({ app, id }) => ({ app, id })) } });
    if (ok && !problems.length) setOrderMark(r.seq, null);
    if (problems.length) setMsg("Expenses saved, but " + problems.join("; ") + " — tap Log again to retry.");
    else if (!ok) setMsg((m) => m + " — the expenses are saved; tap Log again to retry.");
    await fetchData(); reload(); if (closed.some((c) => c.app !== "cost") && reloadPurchases) reloadPurchases();
    } catch (e) { console.error("[orders] log failed", e); setMsg("Something went wrong: " + (e && e.message || e) + " — tap Log again; nothing is saved twice."); }
    finally { setBusy(null); }
  };
  // Skip asks why: someone else paid (who, optional) or not mine. Every line is kept in Cost either way.
  const confirmSkip = async (r) => {
    if (busy || !skipping || skipping.seq !== r.seq) return;
    const why = skipping.why, note = (skipping.note || "").trim() || null;
    setBusy(r.seq); setMsg("");
    try {
      await saveOrderLines(lineRecords(r, () => ({ status: why, note: why === "paid_by_other" ? note : null })));
      const ok = await resolve(r, "dismissed", { extra: { reason: why, ...(why === "paid_by_other" && note ? { note } : {}) } });
      if (ok) setSkipping(null); reload();
    } catch (e) { setMsg("Couldn't skip: " + (e && e.message || e)); } finally { setBusy(null); }
  };
  const seenFlag = async (r) => { if (busy) return; setBusy(r.seq); try { await resolve(r, "flagged", { expenseIds: r.reply.expense_ids, extra: { ...r.reply, seen: true } }); reload(); } finally { setBusy(null); } };
  const past = orders.filter((r) => !r.reply && r.payload.backfill);
  const dismissPast = async () => {
    if (busy || !confirm(`Dismiss all ${past.length} past orders without logging them?`)) return;
    setBusy("all");
    try { for (const r of past) { await saveOrderLines(lineRecords(r, () => ({ status: "skip" }))); await resolve(r, "dismissed", { extra: { reason: "backfill" } }); } reload(); }
    catch (e) { setMsg("Stopped part-way: " + (e && e.message || e)); } finally { setBusy(null); }
  };

  const btn = { padding: "8px 11px", borderRadius: 9, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit", border: `1px solid ${theme.cardBorder}`, background: "transparent", color: theme.textMuted };
  const seg = (on) => ({ flex: 1, padding: "6px 8px", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 11.5, fontWeight: 700, background: on ? theme.primary : "transparent", color: on ? "#fff" : theme.textMuted });
  const small = { ...inputStyle, padding: "7px 8px", fontSize: 12.5 };
  const catSelect = (value, onChange, disabled, style) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} style={{ ...small, ...style }}>
      <option value="">Category…</option>
      {categories.map((c) => <option key={c.id || c.name} value={c.name}>{c.name}</option>)}
    </select>
  );
  const dupNote = (e) => e && <div style={{ fontSize: 10.5, color: theme.warning, marginTop: 2 }}>⚠ maybe already logged: {fmtIn(e.amount, e.region || "JPY")} · {e.shop || "—"} · {e.date}</div>;

  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>📦 Online orders to confirm</div>
        {past.length > 1 && <button onClick={dismissPast} disabled={!!busy} style={{ ...btn, padding: "4px 9px", fontSize: 11 }}>Dismiss {past.length} past</button>}
      </div>
      <div style={{ fontSize: 11.5, color: theme.textMuted, marginBottom: 10 }}>Read from your order emails. Log the order as one expense or item by item.</div>
      {msg && <div style={{ fontSize: 11.5, color: theme.danger, marginBottom: 8 }}>{msg}</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {orders.map((r) => {
          const p = r.payload || {}, b = busy === r.seq || busy === "all", items = orderItems(p), day = orderDate(p);
          const addsUp = orderItemsAddUp(p, items);
          const head = (
            <div style={{ marginBottom: 8, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: "#fff" }}>{orderSourceName(p.source)} · {day} · {fmtIn(p.total, cur(r))}{p.backfill ? <span style={{ fontSize: 10.5, color: theme.textDim, fontWeight: 500 }}> · past order</span> : null}</div>
              <div style={{ fontSize: 10.5, color: theme.textDim }}>Order {p.order_id}{p.store ? ` · ${p.store}` : ""}{items.length ? ` · ${items.length} item${items.length === 1 ? "" : "s"}` : ""}{orderPaymentText(p) ? ` · ${orderPaymentText(p)}` : ""}</div>
            </div>
          );
          if (orderFlagged(r)) return (
            <div key={r.seq} style={{ borderRadius: 12, background: theme.inputBg, boxShadow: "inset 0 0 0 1px rgba(239,68,68,0.45)", padding: "11px 12px", opacity: b ? 0.6 : 1 }}>
              {head}
              <div style={{ fontSize: 12, color: theme.warning, marginBottom: 8 }}>⚠ Logged as an expense, but this order was cancelled{r.cancel && r.cancel.payload && r.cancel.payload.refund_total != null ? ` (refund ${fmtIn(r.cancel.payload.refund_total, cur(r))})` : ""}. The expense is still there — delete or edit it in History if needed.</div>
              <button onClick={() => seenFlag(r)} disabled={b} style={btn}>OK, got it</button>
            </div>
          );
          const dr = draftOf(r), perItem = dr.mode === "items";
          const picked = perItem ? items.filter((it) => dr.lines[it.i] && dr.lines[it.i].on) : items;
          const sum = perItem ? picked.reduce((s, it) => s + (Number(asciiDigits(dr.lines[it.i].price)) || 0), 0) : Number(asciiDigits(dr.amount));
          const ready = !!dr.shop.trim() && sum > 0 && (!perItem || (picked.length > 0 && picked.every((it) => Number(asciiDigits(dr.lines[it.i].price)) > 0)));
          const willClose = new Set(); picked.forEach((it) => matchesFor(it.name).forEach((c) => { if (dr.close[c.key]) willClose.add(c.key); }));
          return (
            <div key={r.seq} style={{ borderRadius: 12, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, padding: "11px 12px", opacity: b ? 0.6 : 1, minWidth: 0 }}>
              {head}
              {items.length > 1 && (
                <div style={{ display: "flex", gap: 4, background: theme.cardBg, borderRadius: 10, padding: 3, marginBottom: 8 }}>
                  <button onClick={() => setDraft(r, { mode: "order" })} disabled={b} style={seg(!perItem)}>One expense</button>
                  <button onClick={() => setDraft(r, { mode: "items" })} disabled={b} style={seg(perItem)}>Per item</button>
                </div>
              )}
              {items.length > 0 && !addsUp && (
                <div style={{ fontSize: 11, color: theme.warning, marginBottom: 8 }}>⚠ The items add up to {fmtIn(orderItemsSum(items), cur(r))}, but the order total is {fmtIn(p.total, cur(r))} — some lines may belong to another order. Untick those before logging per item.</div>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 8 }}>
                {items.map((it, row) => {
                  const ln = dr.lines[it.i] || {}, m = matchesFor(it.name), off = perItem && !ln.on;
                  return (
                    <div key={it.i} style={{ borderTop: row ? `1px solid ${theme.cardBorder}` : "none", paddingTop: row ? 7 : 0, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 7, minWidth: 0 }}>
                        {perItem && <input type="checkbox" checked={!!ln.on} onChange={(e) => setLine(r, it.i, { on: e.target.checked })} disabled={b} style={{ marginTop: 2, flexShrink: 0, width: 16, height: 16 }} aria-label={"Log " + it.name} />}
                        <div style={{ flex: 1, minWidth: 0, opacity: off ? 0.5 : 1 }}>
                          <div style={{ fontSize: 12, color: theme.text || "#ddd", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.name}</div>
                          {!perItem && <div style={{ fontSize: 11, color: theme.textDim }}>{it.qty > 1 ? `×${it.qty} · ` : ""}{it.price != null ? fmtIn(it.price, cur(r)) : "price not in email"}</div>}
                        </div>
                      </div>
                      {perItem && !off && (
                        <div style={{ display: "flex", gap: 6, marginTop: 5, paddingLeft: 23 }}>
                          <input type="text" inputMode="numeric" value={ln.price} onChange={(e) => setLine(r, it.i, { price: e.target.value })} disabled={b} aria-label="Price" style={{ ...small, width: 92, flexShrink: 0, fontWeight: 600 }} />
                          {catSelect(ln.category, (v) => setLine(r, it.i, { category: v }), b, { flex: 1, minWidth: 0 })}
                        </div>
                      )}
                      {perItem && it.qty > 1 && !off && <div style={{ fontSize: 10.5, color: theme.textDim, paddingLeft: 23, marginTop: 2 }}>×{it.qty} — price is for the whole line</div>}
                      {off && (
                        <div style={{ display: "flex", gap: 6, marginTop: 5, paddingLeft: 23 }}>
                          <select value={ln.why || "paid_by_other"} onChange={(e) => setLine(r, it.i, { why: e.target.value })} disabled={b} aria-label="Why not logged" style={{ ...small, flex: "0 0 auto", maxWidth: "55%" }}>
                            <option value="paid_by_other">Someone else paid</option>
                            <option value="skip">Skip</option>
                          </select>
                          {(ln.why || "paid_by_other") === "paid_by_other" && <input value={ln.note || ""} onChange={(e) => setLine(r, it.i, { note: e.target.value })} disabled={b} placeholder="Who paid? (optional)" aria-label="Who paid" style={{ ...small, flex: 1, minWidth: 0 }} />}
                        </div>
                      )}
                      {m.map((c) => (
                        <label key={c.key} style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 5, paddingLeft: perItem ? 23 : 0, fontSize: 11, color: theme.primary, cursor: "pointer", minWidth: 0, opacity: off ? 0.5 : 1 }}>
                          <input type="checkbox" checked={!!dr.close[c.key]} onChange={(e) => setDraft(r, { close: { ...dr.close, [c.key]: e.target.checked } })} disabled={b || off} style={{ flexShrink: 0 }} />
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Close {c.label} card: {c.name}{c.cap != null ? ` (was ${fmtIn(c.cap, cur(r))})` : ""}</span>
                        </label>
                      ))}
                      {(!perItem || !off) && dupNote(orderDupOf(expByAmount, perItem ? Number(asciiDigits(ln.price)) : it.price, day))}
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                <input value={dr.shop} onChange={(e) => setDraft(r, { shop: e.target.value })} disabled={b} placeholder="Shop" aria-label="Shop" style={{ ...inputStyle, flex: 1, minWidth: 0, padding: "9px 10px", fontSize: 13 }} />
                {!perItem && <input type="text" inputMode="numeric" value={dr.amount} onChange={(e) => setDraft(r, { amount: e.target.value })} disabled={b} placeholder="Amount" aria-label="Amount" style={{ ...inputStyle, width: 110, flexShrink: 0, padding: "9px 10px", fontSize: 13, fontWeight: 600 }} />}
              </div>
              {!perItem && catSelect(dr.category, (v) => setDraft(r, { category: v }), b, { width: "100%", padding: "9px 10px", fontSize: 13, marginBottom: 6 })}
              {!perItem && dupNote(orderDupOf(expByAmount, Number(asciiDigits(dr.amount)), day))}
              {skipping && skipping.seq === r.seq ? (
                <div style={{ marginTop: 6, background: theme.cardBg, borderRadius: 10, padding: "10px 11px", display: "flex", flexDirection: "column", gap: 7 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}>Why skip this order?</div>
                  <div role="radiogroup" aria-label="Why skip" style={{ display: "flex", gap: 4, background: theme.inputBg, borderRadius: 10, padding: 3 }}>
                    <button role="radio" aria-checked={skipping.why === "paid_by_other"} onClick={() => setSkipping({ ...skipping, why: "paid_by_other" })} disabled={b} style={seg(skipping.why === "paid_by_other")}>Someone else paid</button>
                    <button role="radio" aria-checked={skipping.why === "skip"} onClick={() => setSkipping({ ...skipping, why: "skip" })} disabled={b} style={seg(skipping.why === "skip")}>Not mine / skip</button>
                  </div>
                  {skipping.why === "paid_by_other" && <input value={skipping.note} onChange={(e) => setSkipping({ ...skipping, note: e.target.value })} disabled={b} placeholder="Who paid? (optional)" aria-label="Who paid" style={{ ...small, width: "100%" }} />}
                  <div style={{ fontSize: 10.5, color: theme.textDim }}>No expense is made. The order stays in Past online orders{skipping.why === "paid_by_other" ? ", marked paid by someone else" : ""}.</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => confirmSkip(r)} disabled={b} style={{ flex: 1, padding: "8px 6px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: theme.primary }}>Skip order</button>
                    <button onClick={() => setSkipping(null)} disabled={b} style={btn}>Back</button>
                  </div>
                </div>
              ) : (
              <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                <button onClick={() => log(r)} disabled={b || !ready} style={{ flex: 1, minWidth: 0, padding: "9px 6px", borderRadius: 9, border: "none", cursor: ready ? "pointer" : "not-allowed", opacity: ready ? 1 : 0.5, fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: `linear-gradient(135deg,${theme.primary},${theme.accent})` }}>
                  {perItem ? `Log ${picked.length} item${picked.length === 1 ? "" : "s"}` : "Log"}{ready ? " · " + fmtIn(sum, cur(r)) : ""}{willClose.size ? ` + close ${willClose.size}` : ""}
                </button>
                <button onClick={() => setSkipping({ seq: r.seq, why: "paid_by_other", note: "" })} disabled={b} style={btn}>Skip</button>
              </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Logged and skipped orders as Cost recorded them — readable after the hub has purged item names.
function OrderHistoryView() {
  const { theme, supabase } = useTheme();
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const load = useCallback(async () => {
    if (!navigator.onLine) return;
    if (readJSON(ORDER_LINES_PENDING, []).length) await saveOrderLines([]);
    const { data, error } = await supabase.from(ORDER_LINES_T).select("*").order("ordered_on", { ascending: false }).order("line_index").limit(500);
    if (!error) setRows(data || []);
  }, []);
  useEffect(() => { load(); window.addEventListener(ORDER_LINES_EVT, load); return () => window.removeEventListener(ORDER_LINES_EVT, load); }, []);
  const orders = useMemo(() => { const m = new Map(); rows.forEach((x) => { const k = x.source + ":" + x.order_id; if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return [...m.values()]; }, [rows]);
  if (!orders.length) return null;
  const chip = (st) => ({ fontSize: 10, fontWeight: 700, borderRadius: 6, padding: "1px 6px", flexShrink: 0, whiteSpace: "nowrap",
    background: st === "logged" ? "rgba(16,185,129,0.15)" : st === "paid_by_other" ? "rgba(59,130,246,0.15)" : "rgba(160,160,184,0.15)",
    color: st === "logged" ? "#10b981" : st === "paid_by_other" ? theme.primary : theme.textMuted });
  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 14 }}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 8, background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", color: "#fff" }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>🧾 Past online orders · {orders.length}</span>
        <span style={{ fontSize: 12, color: theme.textMuted }}>{open ? "Hide" : "Show"}</span>
      </button>
      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
          {orders.map((ls) => {
            const o = ls[0], own = ls.filter((x) => x.status === "logged").reduce((s, x) => s + (Number(x.price) || 0), 0);
            return (
              <div key={o.source + o.order_id} style={{ borderRadius: 12, background: theme.inputBg, padding: "10px 12px", minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "#fff" }}>{orderSourceName(o.source)} · {o.ordered_on} · {fmtIn(own, o.currency)} logged</div>
                <div style={{ fontSize: 10.5, color: theme.textDim, marginBottom: 6 }}>Order {o.order_id}</div>
                {ls.map((x) => (
                  <div key={x.id} style={{ padding: "3px 0", minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 6, minWidth: 0 }}>
                      <span style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: x.status === "logged" ? (theme.text || "#ddd") : theme.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.name}{Number(x.qty) > 1 ? ` ×${Number(x.qty)}` : ""}</span>
                      <span style={{ fontSize: 11.5, color: theme.textMuted, flexShrink: 0 }}>{x.price != null ? fmtIn(x.price, x.currency) : ""}</span>
                      <span style={chip(x.status)}>{LINE_STATUS[x.status] || x.status}</span>
                    </div>
                    {x.note && <div style={{ fontSize: 10.5, color: theme.textDim, paddingLeft: 10 }}>↳ {x.note}</div>}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SukkiriRequestsView({ requests, reload }) {
  const { theme, inputStyle, categories, shops } = useTheme();
  const { logRequest, rejectRequest, resendLogged, finish } = usePurchaseLogger(reload);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);
  // approve confirm step: pick shop/date, adjust prices before inserting
  const [confirmId, setConfirmId] = useState(null);
  const [rejectId, setRejectId] = useState(null); // Reject asks once before replying
  const [confShop, setConfShop] = useState("");
  const [confDate, setConfDate] = useState(ymdToday());
  const [confAmts, setConfAmts] = useState({});
  const [confCat, setConfCat] = useState("");
  const [confLoc, setConfLoc] = useState("");
  const catForShop = (name) => { const sh = (shops || []).find((x) => x.name === name); return sh && sh.category ? sh.category : ""; };
  // Nearest saved pin (area spot / location trigger) whose radius contains you → shop + category.
  const fillFromLocation = (reqId, force) => {
    const apply = (pos) => {
      const pin = matchPin(pos, (window.cm.pins || []).filter((p) => p.shop));
      if (!pin) { setConfLoc("No saved shop at this spot — type it (add a spot in Smart → Places to auto-fill next time)."); return; }
      setConfShop((cur) => (force || !cur) ? pin.shop : cur);
      setConfCat((cur) => (force || !cur) ? (pin.category || catForShop(pin.shop)) : cur);
      setConfLoc("📍 " + pin.shop + " — from your location");
    };
    const p = window.cm.pos;
    if (p && Date.now() - p.t < 120000) { apply(p); return; }
    if (!("geolocation" in navigator)) { setConfLoc("Location isn't available here."); return; }
    setConfLoc("Locating…");
    navigator.geolocation.getCurrentPosition(
      (g) => apply({ lat: g.coords.latitude, lng: g.coords.longitude }),
      (err) => setConfLoc(err.code === 1 ? "Location permission denied." : "Couldn't get your location."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  };
  const flash = (m) => { setToast(m); setTimeout(() => setToast(null), 2400); };
  useEffect(() => { reload(); const t = setInterval(() => { if (document.visibilityState === "visible") reload(); }, 30000); return () => clearInterval(t); }, []);

  const [hiddenDone, setHiddenDone] = useState(() => new Set(readJSON("cm_req_hidden", []).map(String)));
  const hideDone = (ids) => setHiddenDone((h) => { const n = new Set(h); ids.forEach((i) => n.add(String(i))); try { localStorage.setItem("cm_req_hidden", JSON.stringify([...n].slice(-500))); } catch (e) {} return n; });
  const pending = requests.filter(reqIsOpen);
  const handled = requests.filter((r) => !reqIsOpen(r) && !hiddenDone.has(String(r.id))).sort((a, b) => (Date.parse(a.resolvedAt) || 0) - (Date.parse(b.resolvedAt) || 0));

  const startApprove = (req) => {
    setConfirmId(req.id);
    const reqShop = req.shop || "";
    setConfShop(reqShop);
    setConfCat((req.shopOverride && req.shopOverride.category) || ((req.items || []).find((it) => it && it.category) || {}).category || catForShop(reqShop));
    setConfDate(ymdToday());
    setConfLoc("");
    if (!reqShop) fillFromLocation(req.id, false);
    const amts = {};
    (req.items || []).forEach((it, i) => { amts[i] = lineYen(it) != null ? lineYen(it) : ""; });
    setConfAmts(amts);
  };
  const approve = async (req) => {
    setBusyId(req.id);
    try {
      const res = await logRequest(req, { shop: confShop, category: confCat, date: confDate, amounts: confAmts });
      if (!res.ok) { flash(res.error); if (res.inserted) { setConfirmId(null); await finish(); } return; }
      setConfirmId(null);
      await finish();
      flash(`Approved — ${res.count} expense${res.count === 1 ? "" : "s"} added${res.warn ? " · " + res.warn : ""}`);
    } finally { setBusyId(null); }
  };
  const reject = async (req) => {
    setRejectId(null);
    const res = await rejectRequest(req);
    if (!res.ok) { flash(res.error); return; }
    reload(); flash("Request rejected");
  };
  const saveShopOnly = (req) => {
    const s = confShop.trim();
    if (!s) { flash("Enter the shop"); return; }
    setShopOverride(req.id, s, confCat);
    setConfirmId(null); reload();
    flash(`Shop saved: ${s} — not logged`);
  };
  const resend = async (req) => {
    setBusyId(req.id);
    try { const res = await resendLogged(req); if (!res.ok) { flash(res.error); return; } await finish(); flash(`${senderLabel(req.from)} told — logged`); }
    finally { setBusyId(null); }
  };

  const reqDate = (r) => { try { const d = new Date(r.requestedAt); return `${MONTHS_SHORT[d.getMonth() + 1]} ${d.getDate()}, ${d.getFullYear()}`; } catch (e) { return ""; } };
  const total = (r) => r.totalYen ? r.totalYen : (r.items || []).reduce((s, it) => s + (Number(lineYen(it)) || 0), 0);
  const curSym = (r) => (r.currency && CURRENCIES[r.currency]) ? CURRENCIES[r.currency].symbol : "¥";
  const miniBtn = (bg, fg) => ({ padding: "7px 13px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit", background: bg, color: fg });

  const card = (req, done) => (
    <div key={req.id} style={{ background: theme.inputBg, borderRadius: 12, padding: "13px 14px", marginBottom: 10, opacity: done ? 0.55 : 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: theme.textMuted }}><span style={{ background: `${theme.primary}22`, color: theme.primary, borderRadius: 6, padding: "2px 7px", fontSize: 10, fontWeight: 700, marginRight: 7 }}>{senderLabel(req.from)}</span>{req.shop && <span style={{ marginRight: 7 }}>{req.shop}</span>}{reqDate(req)}</span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{curSym(req)}{Number(total(req)).toLocaleString()}</span>
          {done && <button onClick={() => { hideDone([req.id]); flash("Removed from list"); }} title="Remove from this list" aria-label="Remove from this list" style={{ background: "none", border: "none", color: theme.textMuted, cursor: "pointer", fontSize: 17, lineHeight: 1, padding: "0 2px", fontFamily: "inherit" }}>×</button>}
        </span>
      </div>
      <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
        {(req.items || []).map((it, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12.5 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: "#fff", fontWeight: 600 }}>{it.name}{it.link ? <> · <a href={it.link} target="_blank" rel="noreferrer" style={{ color: theme.primary, fontSize: 11 }}>link</a></> : null}</div>
              {it.reason && <div style={{ color: theme.textDim, fontSize: 11, marginTop: 1 }}>{it.reason}</div>}
            </div>
            <span style={{ color: theme.textMuted, whiteSpace: "nowrap", fontWeight: 600 }}>{lineYen(it) != null ? curSym(req) + Number(lineYen(it)).toLocaleString() : "—"}</span>
          </div>
        ))}
      </div>
      {done ? (
        <div style={{ marginTop: 9, fontSize: 11, fontWeight: 700, color: req.status === "rejected" ? theme.danger : (theme.success || "#10b981") }}>{req.status === "rejected" ? "✕ Rejected" : "✓ Approved — logged as expenses"}</div>
      ) : confirmId === req.id ? (
        <div style={{ marginTop: 11, background: theme.cardBg, borderRadius: 10, padding: "11px 12px", boxShadow: `inset 0 0 0 1px ${theme.primary}44` }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 9 }}>
            <div style={{ flex: "1 1 160px" }}>
              <label style={{ fontSize: 10, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: theme.textDim, display: "block", marginBottom: 4 }}>Bought at</label>
              <input list={`req-shops-${req.id}`} value={confShop} onChange={(e) => { const v = e.target.value; setConfShop(v); const c = catForShop(v); if (c) setConfCat(c); }} placeholder="Shop name…" style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }} />
              <datalist id={`req-shops-${req.id}`}>{shops.map((s) => <option key={s.id} value={s.name} />)}{req.shop && <option value={req.shop} />}</datalist>
            </div>
            <div style={{ flex: "1 1 140px" }}>
              <label style={{ fontSize: 10, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: theme.textDim, display: "block", marginBottom: 4 }}>Category</label>
              <select value={confCat} onChange={(e) => setConfCat(e.target.value)} style={{ ...inputStyle, width: "100%", boxSizing: "border-box", cursor: "pointer" }}>
                <option value="">— none —</option>
                {categories.map((c) => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 10, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: theme.textDim, display: "block", marginBottom: 4 }}>Date</label>
              <input type="date" value={confDate} max={ymdToday()} onChange={(e) => setConfDate(e.target.value)} style={{ ...inputStyle, boxSizing: "border-box" }} />
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "-2px 0 9px", fontSize: 11, color: theme.textDim }}>
            <span style={{ flex: 1, minWidth: 0 }}>{confLoc}</span>
            <button onClick={() => fillFromLocation(req.id, true)} style={{ background: "none", border: "none", color: theme.primary, fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", padding: 0 }}>📍 Use my location</button>
          </div>
          {(req.items || []).map((it, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: "#fff", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.name}</span>
              <input autoFocus={i === 0} inputMode="numeric" value={confAmts[i] ?? ""} onChange={(e) => setConfAmts((a) => ({ ...a, [i]: asciiDigits(e.target.value) }))} placeholder={curSym(req)} style={{ ...inputStyle, width: 96, textAlign: "right", boxSizing: "border-box" }} />
            </div>
          ))}
          <div style={{ fontSize: 10.5, color: theme.textDim, margin: "2px 0 9px" }}>Items priced 0 are skipped. Real prices from the till beat the app's estimates. Save shop changes the shop only — nothing is logged.</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button disabled={busyId === req.id} onClick={() => approve(req)} style={{ ...miniBtn(theme.primary, "#fff"), flex: 1, padding: "10px", opacity: busyId === req.id ? 0.6 : 1 }}>{busyId === req.id ? "Adding…" : "Confirm — add expenses"}</button>
            <button disabled={busyId === req.id} onClick={() => saveShopOnly(req)} title="Change the shop only — nothing is logged, the request stays open" style={{ ...miniBtn(theme.inputBg, theme.text), padding: "10px 14px" }}>Save shop</button>
            <button onClick={() => setConfirmId(null)} style={{ ...miniBtn(theme.inputBg, theme.text), padding: "10px 14px" }}>Back</button>
          </div>
        </div>
      ) : rejectId === req.id ? (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 11, flexWrap: "wrap" }}>
          <span style={{ flex: "1 1 140px", fontSize: 12, fontWeight: 600, color: "#fff" }}>Reject this request?</span>
          <button onClick={() => reject(req)} style={{ ...miniBtn(theme.danger, "#fff"), padding: "10px 16px" }}>Reject</button>
          <button onClick={() => setRejectId(null)} style={{ ...miniBtn(theme.inputBg, theme.text), padding: "10px 16px" }}>Keep</button>
        </div>
      ) : loggedHere(req) ? (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 11, flexWrap: "wrap" }}>
          <span style={{ flex: "1 1 160px", fontSize: 11.5, color: theme.warning }}>Logged here{loggedHere(req).shop ? ` at ${loggedHere(req).shop}` : ""} — {senderLabel(req.from)} wasn't told yet.</span>
          <button disabled={busyId === req.id} onClick={() => resend(req)} style={{ ...miniBtn(theme.primary, "#fff"), padding: "10px 16px", opacity: busyId === req.id ? 0.6 : 1 }}>{busyId === req.id ? "Sending…" : "Resend reply"}</button>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 8, marginTop: 11 }}>
          <button onClick={() => { setRejectId(null); startApprove(req); }} style={{ ...miniBtn(theme.primary, "#fff"), flex: 1, padding: "10px" }}>Approve…</button>
          <button onClick={() => setRejectId(req.id)} style={{ ...miniBtn(`${theme.danger}22`, theme.danger), padding: "10px 16px" }}>Reject</button>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 16 }}>
      {toast && <div style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 1000, padding: "9px 16px", borderRadius: 9, fontSize: 12, fontWeight: 600, background: theme.primary, color: "#fff" }}>{toast}</div>}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>🛒 Purchase Requests</h3>
          <p style={{ fontSize: 11, color: theme.textDim, margin: "4px 0 0" }}>Buy-requests from companion apps (Sukkiri, Weekly Focus). Approving logs each item as an expense and tells the sender.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => { reload(); flash("Refreshed"); }} style={miniBtn(theme.inputBg, theme.text)}>Refresh</button>
        </div>
      </div>
      <div style={{ marginTop: 14 }}>
        {pending.length === 0 && <div style={{ textAlign: "center", padding: "26px 10px", color: theme.textDim, fontSize: 12 }}>No pending requests — they appear here when a companion app sends one.</div>}
        {pending.map((r) => card(r, false))}
      </div>
      {handled.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: theme.textDim }}>Handled</span>
            {handled.length > 1 && <button onClick={() => { hideDone(handled.map((r) => r.id)); flash(`Cleared ${handled.length}`); }} style={{ background: "none", border: "none", color: theme.primary, fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", padding: 0 }}>Clear all</button>}
          </div>
          {handled.slice(-6).reverse().map((r) => card(r, true))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
//  SENT TO WEEKLY FOCUS  (R010 — WF's replies to requests Cost published)
//  One row per request Cost sent to wf: Cost's own records plus every
//  akatsuki_requests row from_app='cost', to_app='wf' (so hub-only rows show
//  too). Latest reply (highest reply_seq) wins; no reply = Waiting.
// ═══════════════════════════════════════════
const WF_CHIP = { open: "Waiting", done: "Done", cancelled: "Cancelled" };
const WF_HIDDEN_KEY = "cm_wf_hidden"; // cancelled rows the user removed from this list (hub rows are kept as history)
async function fetchSentToWF() {
  const { data, error } = await supabase.from("akatsuki_requests").select("seq,kind,src_addr,payload,reply,reply_seq,delivered_at").eq("from_app", "cost").eq("to_app", "wf").order("seq");
  if (error) throw new Error(error.message);
  const by = new Map();
  for (const x of data || []) {
    const k = addrKey(x.src_addr); if (!k) continue;
    const g = by.get(k) || { id: k, seq: Number(x.seq), payload: {}, reply: null, replySeq: 0 };
    if (x.payload) g.payload = x.payload; // ordered by seq: newest snapshot wins
    const rs = Number(x.reply_seq) || 0;
    if (x.reply && rs > g.replySeq) { g.reply = x.reply; g.replySeq = rs; }
    by.set(k, g);
  }
  return [...by.values()];
}
function SentToWFView() {
  const { theme, inputStyle, supabase: sb, fetchData, categories, shops } = useTheme();
  const [hubRows, setHubRows] = useState(null);
  const [list, setList] = useState(getRequests);
  const [hubMap, setHubMap] = useState(reqHub);
  const [showOld, setShowOld] = useState(false);
  const [hidden, setHidden] = useState(() => new Set(readJSON(WF_HIDDEN_KEY, []).map(String)));
  const hide = (ids) => setHidden((h) => { const n = new Set(h); ids.forEach((i) => n.add(String(i))); try { localStorage.setItem(WF_HIDDEN_KEY, JSON.stringify([...n])); } catch (e) {} return n; });
  const [logId, setLogId] = useState(null);
  const [lg, setLg] = useState({});
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const flash = (m) => { setToast(m); setTimeout(() => setToast(null), 2400); };
  const load = async () => { if (!navigator.onLine) return; try { setHubRows(await fetchSentToWF()); } catch (e) { console.warn("[akatsuki] sent-to-wf list failed", e.message); } };
  useEffect(() => {
    const on = () => { setList(getRequests()); setHubMap(reqHub()); };
    window.addEventListener(REQ_EVT, on);
    load(); pollReplies();
    const t = setInterval(() => { if (document.visibilityState === "visible") pollReplies(); }, 30000); // while this view is open
    return () => { clearInterval(t); window.removeEventListener(REQ_EVT, on); };
  }, []);
  const refresh = async () => { await syncRequests(); await traceRequests(); await pollReplies(); await load(); flash("Refreshed"); };

  const m = new Map();
  (hubRows || []).forEach((g) => m.set(g.id, { id: g.id, seq: g.seq, p: g.payload || {}, reply: g.reply, replySeq: g.replySeq, local: null }));
  list.forEach((r) => { const k = String(r.id), e = m.get(k) || { id: k, seq: (hubMap[k] || {}).seq ?? null, reply: null, replySeq: 0 }; m.set(k, { ...e, p: r, local: r }); });
  const rows = [...m.values()].map((e) => {
    const h = hubMap[e.id] || {}, hs = Number(h.replySeq) || 0;
    const reply = h.reply && (hs >= e.replySeq || !e.reply) ? h.reply : e.reply;
    const st = reply && WF_CHIP[reply.status] ? reply.status : "open";
    const logged = (e.local && e.local.expense_id != null) || h.expenseId != null;
    return { ...e, reply, st, at: reply && reply.at, logged };
  });
  const ord = (e) => (e.seq != null ? Number(e.seq) : 1e15 + (Date.parse(e.p.created_at) || 0)); // unsent (queued) on top
  rows.sort((a, b) => ord(b) - ord(a));
  for (let i = rows.length - 1; i >= 0; i--) if (rows[i].st === "cancelled" && hidden.has(rows[i].id)) rows.splice(i, 1); // reopened in WF → shows again
  const cancelledIds = rows.filter((e) => e.st === "cancelled").map((e) => e.id);
  const isOld = (e) => e.st === "cancelled" && Date.now() - (Date.parse(e.at) || 0) > 7 * 864e5;
  const recent = rows.filter((e) => !isOld(e)), old = rows.filter(isOld);

  const lbl = { fontSize: 10, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: theme.textDim, display: "block", marginBottom: 4 };
  const miniBtn = (bg, fg) => ({ padding: "7px 13px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit", background: bg, color: fg });
  const field = { ...inputStyle, width: "100%", boxSizing: "border-box" };
  const pad = (n) => String(n).padStart(2, "0");
  const dayText = (v) => { const d = new Date(String(v).length === 10 ? v + "T00:00:00" : v); return isNaN(d) ? String(v) : `${MONTHS_SHORT[d.getMonth() + 1]} ${d.getDate()}`; };
  const atText = (v) => { const d = new Date(v); return isNaN(d) ? "" : `${dayText(v)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const qtyText = (p) => `${p.quantity ?? 1}${p.unit ? " " + p.unit : ""}`;
  const sym = (p) => (p.currency && CURRENCIES[p.currency]) ? CURRENCIES[p.currency].symbol : CUR.symbol;
  const chipColor = { open: theme.warning, done: theme.success, cancelled: theme.danger };
  const catFor = (p) => p.category || (categories.some((c) => c.name === "Other") ? "Other" : (categories[0] ? categories[0].name : "Other"));

  const startLog = (e) => { setLogId(e.id); setLg({ shop: e.p.preferred_shop || "", date: ymdToday(), category: catFor(e.p), amount: e.p.budget_cap != null ? String(e.p.budget_cap) : "" }); };
  const logExpense = async (e) => {
    const amount = Number(lg.amount), p = e.p;
    if (!(amount > 0)) { flash("Enter what you paid"); return; }
    if (!lg.shop.trim()) { flash("Shop required"); return; }
    setBusy(true);
    try {
      const cat = lg.category || "Other";
      if (!categories.some((c) => c.name === cat)) { // same as Purchase Requests' approve
        const { error } = await sb.from("cost_management_categories").insert({ name: cat, icon: "🛒", color: "#10b981", sort_order: categories.length + 1 });
        if (error && !/duplicate/i.test(error.message)) { flash(`Couldn't create ${cat} category`); return; }
      }
      const notes = [`${p.item || "Request"} ×${qtyText(p)}`, p.notes].filter(Boolean).join(" — ");
      const res = await insertExpenseWithId({ region: (p.currency && CURRENCIES[p.currency]) ? p.currency : CUR.code, date: lg.date || ymdToday(), category: cat, shop: lg.shop.trim(), amount, notes, expense_type: "normal", tags: "" });
      if (!res.ok) { flash("Couldn't log: " + res.error); return; }
      if (e.local) updateRequest(e.local.id, { status: "done", expense_id: res.id });
      markReqHub(e.id, { expenseId: res.id });
      setLogId(null); if (fetchData) await fetchData();
      flash(res.queued ? "Logged · syncs when online" : "Expense logged");
    } finally { setBusy(false); }
  };

  const row = (e) => {
    const p = e.p, c = chipColor[e.st];
    const meta = [p.needed_by && `by ${dayText(p.needed_by)}`, p.preferred_shop].filter(Boolean).join(" · ");
    return (
      <div key={e.id} style={{ background: theme.inputBg, borderRadius: 12, padding: "12px 14px", opacity: e.st === "cancelled" ? 0.6 : 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: "#fff", minWidth: 0 }}>{p.item || "Untitled request"}<span style={{ color: theme.textMuted, fontWeight: 600 }}> ×{qtyText(p)}</span></span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            {e.at && <span style={{ fontSize: 10.5, color: theme.textDim }}>{atText(e.at)}</span>}
            <span style={{ background: `${c}22`, color: c, borderRadius: 6, padding: "2px 7px", fontSize: 10, fontWeight: 700 }}>{WF_CHIP[e.st]}</span>
            {e.st === "cancelled" && <button onClick={() => { hide([e.id]); flash("Removed from list"); }} title="Remove from this list" aria-label="Remove from this list" style={{ background: "none", border: "none", color: theme.textMuted, cursor: "pointer", fontSize: 16, lineHeight: 1, padding: "0 2px", fontFamily: "inherit" }}>×</button>}
          </span>
        </div>
        {meta && <div style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 4 }}>{meta}</div>}
        {e.st === "done" && (e.logged ? (
          <div style={{ marginTop: 9, fontSize: 11, fontWeight: 700, color: theme.success }}>✓ Logged as an expense</div>
        ) : logId === e.id ? (
          <div style={{ marginTop: 11, background: theme.cardBg, borderRadius: 10, padding: "11px 12px", boxShadow: `inset 0 0 0 1px ${theme.primary}44`, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8 }}>
              <div><label style={lbl}>Bought at</label><input list="wf-sent-shops" value={lg.shop} onChange={(ev) => setLg((x) => ({ ...x, shop: ev.target.value }))} placeholder="Shop name…" style={field} /></div>
              <div><label style={lbl}>Paid {sym(p)}</label><input autoFocus inputMode="decimal" value={lg.amount} onChange={(ev) => setLg((x) => ({ ...x, amount: asciiDigits(ev.target.value) }))} style={{ ...field, textAlign: "right" }} /></div>
              <div><label style={lbl}>Category</label><select value={lg.category} onChange={(ev) => setLg((x) => ({ ...x, category: ev.target.value }))} style={field}>{[...new Set([...categories.map((c) => c.name), catFor(p)])].map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
              <div><label style={lbl}>Date</label><input type="date" value={lg.date} max={ymdToday()} onChange={(ev) => setLg((x) => ({ ...x, date: ev.target.value }))} style={field} /></div>
            </div>
            <div style={{ fontSize: 10.5, color: theme.textDim }}>{p.budget_cap != null ? `Pre-filled with the ${sym(p)}${Number(p.budget_cap).toLocaleString()} wishlist price — change it to what you paid.` : "Enter what you paid."} Notes: {p.item} ×{qtyText(p)}</div>
            {p.budget_cap != null && Number(lg.amount) > Number(p.budget_cap) && <div style={{ fontSize: 11, color: theme.warning }}>Above the wishlist price — logs anyway.</div>}
            <div style={{ display: "flex", gap: 8 }}>
              <button disabled={busy} onClick={() => logExpense(e)} style={{ ...miniBtn(theme.primary, "#fff"), flex: 1, padding: 10, opacity: busy ? 0.6 : 1 }}>{busy ? "Adding…" : "Confirm — add expense"}</button>
              <button onClick={() => setLogId(null)} style={{ ...miniBtn(theme.inputBg, theme.text), padding: "10px 14px" }}>Back</button>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", marginTop: 10 }}>
            <button onClick={() => startLog(e)} style={{ ...miniBtn(theme.primary, "#fff"), flex: 1, padding: 9 }}>Log expense</button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 16 }}>
      {toast && <div style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 1000, padding: "9px 16px", borderRadius: 9, fontSize: 12, fontWeight: 600, background: theme.primary, color: "#fff" }}>{toast}</div>}
      <datalist id="wf-sent-shops">{shops.map((x) => <option key={x.id} value={x.name} />)}</datalist>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>Sent to Weekly Focus</h3>
          <p style={{ fontSize: 11, color: theme.textDim, margin: "4px 0 0" }}>Requests Cost sent to Weekly Focus and its latest reply. Ticking the task there shows Done here; deleting it shows Cancelled.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {cancelledIds.length > 1 && <button onClick={() => { hide(cancelledIds); flash(`Removed ${cancelledIds.length} cancelled`); }} style={miniBtn(theme.inputBg, theme.text)}>Clear cancelled</button>}
          <button onClick={refresh} style={miniBtn(theme.inputBg, theme.text)}>Refresh</button>
        </div>
      </div>
      <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
        {rows.length === 0 && <div style={{ textAlign: "center", padding: "22px 10px", color: theme.textDim, fontSize: 12 }}>{hubRows === null && navigator.onLine ? "Loading…" : "Nothing sent to Weekly Focus yet."}</div>}
        {recent.map(row)}
      </div>
      {old.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <button onClick={() => setShowOld((v) => !v)} style={{ ...lbl, background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit" }}>{showOld ? "Hide" : "Show"} cancelled over 7 days ({old.length})</button>
          {showOld && <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>{old.map(row)}</div>}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
function LocationTriggersView() {
  const { theme, inputStyle, categories, shops, getCatIcon, getCatColor, locTriggers, reloadTriggers, checkLocation, locStatus, supabase } = useTheme();
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [coordRaw, setCoordRaw] = useState("");
  const [toast, setToast] = useState(null);
  const flash = (m) => { setToast(m); setTimeout(() => setToast(null), 2200); };

  const newId = () => "lt_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const blank = () => ({ id: newId(), name: "", category: categories[0]?.name || "", shop: "", amount: "", cond: "both", freq: "daily", monthDay: new Date().getDate(), radius: 150, dwellMinutes: 2, startTime: "08:00", endTime: "10:00", lat: null, lng: null, expense_type: "normal", tags: "", is_active: true });
  const startNew = () => { setEditing(blank()); setCoordRaw(""); setShowForm(true); };
  const startEdit = (t) => { setEditing({ ...t, amount: t.amount == null ? "" : String(t.amount), cond: t.cond || (t.lat != null && t.startTime ? "both" : t.lat != null ? "location" : "time"), dwellMinutes: t.dwellMinutes != null ? t.dwellMinutes : 0, freq: t.freq || "daily", monthDay: t.monthDay || new Date().getDate() }); setCoordRaw(t.lat != null ? `${t.lat}, ${t.lng}` : ""); setShowForm(true); };
  const cancel = () => { setShowForm(false); setEditing(null); };
  const set = (k, v) => setEditing((e) => ({ ...e, [k]: v }));

  const captureGPS = () => {
    if (!("geolocation" in navigator)) { flash("Location not available here"); return; }
    setCapturing(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setEditing((e) => ({ ...e, lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) })); setCoordRaw(`${+p.coords.latitude.toFixed(6)}, ${+p.coords.longitude.toFixed(6)}`); setCapturing(false); flash("Pinned your location"); },
      (err) => { setCapturing(false); flash(err.code === 1 ? "Permission denied — use sample spot" : "Couldn't locate — use sample spot"); },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };
  const useSample = () => { setEditing((e) => ({ ...e, lat: 35.6762, lng: 139.6503 })); setCoordRaw("35.6762, 139.6503"); flash("Sample spot pinned (Tokyo)"); };

  const save = () => {
    const e = editing;
    if (!e.name.trim()) { flash("Name required"); return; }
    if (!e.category || !e.shop.trim()) { flash("Category + shop required"); return; }
    const wantTime = e.cond === "time" || e.cond === "both";
    const wantLoc = e.cond === "location" || e.cond === "both";
    if (wantTime && (!e.startTime || !e.endTime)) { flash("Set a time window"); return; }
    if (wantLoc && (e.lat == null || e.lng == null)) { flash("Pin a location first"); return; }
    const rec = { ...e, region: e.region || CUR.code, name: e.name.trim(), shop: e.shop.trim(), amount: e.amount === "" ? null : Number(e.amount), radius: Number(e.radius) || 150, dwellMinutes: Math.max(0, Number(e.dwellMinutes) || 0), startTime: wantTime ? e.startTime : null, endTime: wantTime ? e.endTime : null, lat: wantLoc ? e.lat : null, lng: wantLoc ? e.lng : null };
    const list = getStoredTriggers();
    const i = list.findIndex((x) => x.id === rec.id);
    if (i >= 0) list[i] = rec; else list.push(rec);
    setStoredTriggers(list); upsertTriggerDB(supabase, rec); reloadTriggers(); cancel(); flash("Saved");
  };
  const remove = (id) => { setStoredTriggers(getStoredTriggers().filter((x) => x.id !== id)); deleteTriggerDB(supabase, id); reloadTriggers(); };
  const toggle = (t) => { const next = getStoredTriggers().map((x) => x.id === t.id ? { ...x, is_active: !x.is_active } : x); setStoredTriggers(next); const u = next.find((x) => x.id === t.id); if (u) upsertTriggerDB(supabase, u); reloadTriggers(); };

  const formShops = editing ? shops.filter((s) => s.category === editing.category) : [];
  const card = { background: theme.inputBg, borderRadius: 10, padding: "11px 12px", marginBottom: 8 };
  const lbl = { fontSize: 10, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: theme.textDim, display: "block", marginBottom: 5 };
  const miniBtn = (bg, fg) => ({ padding: "7px 11px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit", background: bg, color: fg });

  return (
    <div style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}`, borderRadius: 14, padding: 16 }}>
      {toast && <div style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 1000, padding: "9px 16px", borderRadius: 9, fontSize: 12, fontWeight: 600, background: theme.primary, color: "#fff" }}>{toast}</div>}

      <p style={{ fontSize: 11.5, color: theme.textDim, margin: "0 0 12px", lineHeight: 1.5 }}>
        Fire a payment prompt by time of day, by staying at a place, or both. For a place you must stay inside the radius for the set minutes — not just pass by. Matches pile up; enter them one by one.
      </p>

      <div style={{ display: "flex", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
        <button onClick={() => checkLocation()} style={{ ...miniBtn(theme.primary, "#fff"), display: "inline-flex", alignItems: "center", gap: 6 }}><Icon name="pin" size={14}/>Check in now</button>
        <button onClick={startNew} style={miniBtn(theme.inputBg, theme.text)}>+ New trigger</button>
      </div>
      {locStatus && <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 10 }}>{locStatus}</div>}

      {showForm && editing && (
        <div style={{ ...card, padding: 14, marginTop: 6, marginBottom: 14, boxShadow: `inset 0 0 0 1px ${theme.primary}55` }}>
          <label style={lbl}>Name</label>
          <input value={editing.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Morning konbini run" style={{ ...inputStyle, marginBottom: 10 }} />
          <label style={lbl}>Repeat on</label>
          <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
            {[["daily", "Daily"], ["weekdays", "Weekdays"], ["weekend", "Weekend"], ["monthly", "Day of month"]].map(([val, lt]) => (
              <button key={val} onClick={() => set("freq", val)} style={{ flex: "1 1 auto", minWidth: 72, padding: "8px 6px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 11.5, fontWeight: 600, fontFamily: "inherit", background: (editing.freq || "daily") === val ? theme.primary : theme.inputBg, color: (editing.freq || "daily") === val ? "#fff" : theme.textMuted }}>{lt}</button>
            ))}
          </div>
          {editing.freq === "monthly" && (
            <div style={{ marginBottom: 10 }}>
              <label style={lbl}>Day of month (1–31)</label>
              <input type="number" min="1" max="31" value={editing.monthDay || 1} onChange={(e) => set("monthDay", Math.max(1, Math.min(31, Number(e.target.value) || 1)))} style={{ ...inputStyle, width: 120 }} />
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <div style={{ flex: 1 }}>
              <label style={lbl}>Category</label>
              <select value={editing.category} onChange={(e) => { set("category", e.target.value); set("shop", ""); }} style={{ ...inputStyle, cursor: "pointer" }}>
                {categories.map((c) => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={lbl}>Amount (optional)</label>
              <input type="number" inputMode="numeric" value={editing.amount} onChange={(e) => set("amount", e.target.value)} placeholder="ask each time" style={inputStyle} />
            </div>
          </div>
          <label style={lbl}>Shop</label>
          {formShops.length > 0 && (
            <select value={formShops.some((s) => s.name === editing.shop) ? editing.shop : ""} onChange={(e) => e.target.value && set("shop", e.target.value)} style={{ ...inputStyle, cursor: "pointer", marginBottom: 6 }}>
              <option value="">Pick a shop…</option>
              {formShops.map((s) => <option key={s.id} value={s.name}>{s.is_favorite ? "⭐ " : ""}{s.name}</option>)}
            </select>
          )}
          <input value={editing.shop} onChange={(e) => set("shop", e.target.value)} placeholder="Or type a shop name" style={{ ...inputStyle, marginBottom: 10 }} />
          <label style={lbl}>Trigger when</label>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {[["time", "Time of day"], ["location", "At a place"], ["both", "Both"]].map(([val, lt]) => (
              <button key={val} onClick={() => set("cond", val)} style={{ flex: 1, padding: "8px 6px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 11.5, fontWeight: 600, fontFamily: "inherit", background: editing.cond === val ? theme.primary : theme.inputBg, color: editing.cond === val ? "#fff" : theme.textMuted }}>{lt}</button>
            ))}
          </div>
          {(editing.cond === "time" || editing.cond === "both") && (
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <div style={{ flex: 1 }}>
                <label style={lbl}>From</label>
                <input type="time" value={editing.startTime || ""} onChange={(e) => set("startTime", e.target.value)} style={{ ...inputStyle, cursor: "pointer" }} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={lbl}>To</label>
                <input type="time" value={editing.endTime || ""} onChange={(e) => set("endTime", e.target.value)} style={{ ...inputStyle, cursor: "pointer" }} />
              </div>
            </div>
          )}
          {(editing.cond === "location" || editing.cond === "both") && (
            <>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <div style={{ flex: 1 }}>
                  <label style={lbl}>Radius m</label>
                  <input type="number" value={editing.radius} onChange={(e) => set("radius", e.target.value)} style={inputStyle} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={lbl}>Stay for (min)</label>
                  <input type="number" value={editing.dwellMinutes} onChange={(e) => set("dwellMinutes", e.target.value)} style={inputStyle} />
                </div>
              </div>
              <label style={lbl}>Location</label>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
                <button onClick={captureGPS} disabled={capturing} style={{ ...miniBtn(theme.primary, "#fff"), display: "inline-flex", alignItems: "center", gap: 6 }}>{capturing ? "Locating…" : <><Icon name="pin" size={14}/>Use my location</>}</button>
                <button onClick={useSample} style={miniBtn(theme.inputBg, theme.text)}>Use sample spot</button>
                <input value={coordRaw} onChange={(e) => { const v = e.target.value; setCoordRaw(v); const m = v.split(/[ ,]+/).map((s) => parseFloat(s.trim())).filter((n) => !isNaN(n)); if (m.length === 2 && Math.abs(m[0]) <= 90 && Math.abs(m[1]) <= 180) { set("lat", m[0]); set("lng", m[1]); } else if (v.trim() === "") { set("lat", null); set("lng", null); } }} placeholder="or paste from a map: 35.6762, 139.6503" style={{ ...inputStyle, flex: 1, minWidth: 160, fontSize: 12, color: editing.lat != null ? theme.success : theme.text }} />
              </div>
            </>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={save} style={{ ...miniBtn(theme.primary, "#fff"), flex: 1, padding: "10px" }}>Save trigger</button>
            <button onClick={cancel} style={{ ...miniBtn("transparent", theme.textMuted), flex: 1, padding: "10px", boxShadow: `inset 0 0 0 1px ${theme.cardBorder}` }}>Cancel</button>
          </div>
        </div>
      )}

      {locTriggers.length === 0 && !showForm && (
        <div style={{ textAlign: "center", padding: "26px 10px", color: theme.textDim, fontSize: 12 }}>No location triggers yet — tap "+ New trigger".</div>
      )}

      {locTriggers.map((t) => {
        const col = getCatColor(t.category);
        const hasTime = !!(t.startTime && t.endTime), hasLoc = t.lat != null;
        const bits = []; bits.push(t.freq === "monthly" ? `Day ${t.monthDay || 1}` : ({ weekdays: "Weekdays", weekend: "Weekend" }[t.freq] || "Daily"));
        if (hasTime) bits.push(`${t.startTime}–${t.endTime}`);
        if (hasLoc) bits.push(`${t.radius || 150}m` + (Number(t.dwellMinutes) > 0 ? ` · stay ${t.dwellMinutes}m` : ""));
        return (
          <div key={t.id} style={{ ...card, display: "flex", alignItems: "center", gap: 8, opacity: t.is_active ? 1 : 0.5 }}>
            <span style={{ width: 30, height: 30, borderRadius: 9, background: `${col}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>{getCatIcon(t.category)}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name || "Untitled"}</div>
              <div style={{ fontSize: 10.5, color: theme.textDim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.shop}{bits.length ? " · " + bits.join(" · ") : ""}{t.amount != null ? ` · ${fmt(t.amount)}` : ""}</div>
            </div>
            <button onClick={() => checkLocation({ simTriggerId: t.id })} title="Simulate being here" style={miniBtn(`${theme.primary}22`, theme.primary)}>Test</button>
            <button onClick={() => toggle(t)} style={{ ...miniBtn(t.is_active ? `${theme.success}22` : theme.inputBg, t.is_active ? theme.success : theme.textDim), minWidth: 42 }}>{t.is_active ? "On" : "Off"}</button>
            <button onClick={() => startEdit(t)} style={{ background: "none", border: "none", cursor: "pointer", padding: "3px 5px", color: theme.textMuted, display: "inline-flex" }}><Icon name="pencil" size={15}/></button>
            <button onClick={() => remove(t.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: "3px 5px", color: theme.danger, opacity: 0.85, display: "inline-flex" }}><Icon name="trash" size={15}/></button>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════
//  OUTSTANDING INBOX  (missed obligations waiting to be logged or dismissed)
// ═══════════════════════════════════════════
function OutstandingView({ pending, recurring, refresh }) {
  const { theme, supabase, getCatIcon, getCatColor, inputStyle } = useTheme();
  const [busyId, setBusyId] = useState(null);
  const [amtInputs, setAmtInputs] = useState({});
  const setAmt = (id, v) => setAmtInputs((p) => ({ ...p, [id]: v }));
  const ruleOf = (rid) => recurring.find((r) => r.id === rid) || {};

  const doLog = async (p, amount) => {
    if (busyId) return; setBusyId(p.id);
    const r = ruleOf(p.rule_id);
    const amt = amount != null ? amount : (p.amount != null ? p.amount : r.amount);
    if (amt == null || !(Number(amt) > 0)) { setBusyId(null); return; }
    const ins = await writeThrough({ table: "cost_management_expenses", op: "insert", row: { region: regionOf(r), date: p.due_date, category: r.category, shop: r.shop, amount: Number(amt), notes: r.notes || "", expense_type: r.expense_type || "normal", tags: r.tags || "" } });
    if (ins.ok) await writeThrough({ table: "cost_management_pending", op: "update", row: { status: "logged", amount: Number(amt), resolved_at: new Date().toISOString() }, match: { id: p.id } });
    await refresh(); setBusyId(null); vibrate(10);
  };
  const doDismiss = async (p) => {
    if (busyId) return; setBusyId(p.id);
    await supabase.from("cost_management_pending").update({ status: "dismissed", resolved_at: new Date().toISOString() }).eq("id", p.id);
    await refresh(); setBusyId(null);
  };

  const sorted = [...pending].sort((a, b) => (a.due_date < b.due_date ? 1 : -1));
  const total = sorted.reduce((s, p) => s + (p.amount != null ? p.amount : (ruleOf(p.rule_id).amount || 0)), 0);

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", paddingBottom: 40 }}>
      <div style={{ marginTop: 8, marginBottom: 14 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: "#fff", margin: 0, display: "flex", alignItems: "center", gap: 8 }}><Icon name="inbox" size={17}/>Outstanding</h3>
        <p style={{ fontSize: 11.5, color: theme.textDim, margin: "4px 0 0" }}>Expected entries you have not logged yet. Log or dismiss each whenever you are ready — they wait here until you do.</p>
      </div>
      {sorted.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: theme.textDim }}>
          <div style={{ display: "inline-flex", marginBottom: 10, opacity: 0.5 }}><Icon name="check" size={34}/></div>
          <div style={{ fontSize: 13 }}>All caught up — nothing outstanding.</div>
        </div>
      ) : (
        <>
          <div style={{ fontSize: 11.5, color: theme.textMuted, marginBottom: 10 }}>{sorted.length} waiting · {fmt(total)} est.</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {sorted.map((p) => {
              const r = ruleOf(p.rule_id);
              const col = getCatColor(r.category);
              const busy = busyId === p.id;
              const known = p.amount != null ? p.amount : r.amount;
              const needsAmount = known == null;
              const raw = amtInputs[p.id];
              const amtNum = parseInt(raw, 10);
              const amtValid = raw != null && String(raw).trim() !== "" && Number.isInteger(amtNum) && amtNum > 0;
              return (
                <div key={p.id} style={{ borderRadius: 12, background: theme.inputBg, boxShadow: `inset 0 0 0 1px ${theme.cardBorder}`, padding: "11px 12px", opacity: busy ? 0.6 : 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}>
                    <span style={{ width: 30, height: 30, borderRadius: 9, background: `${col}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>{getCatIcon(r.category)}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name || "Rule"}</div>
                      <div style={{ fontSize: 10.5, color: theme.textDim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.shop} · {dueDateLabel(p.due_date)}</div>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{needsAmount ? "—" : fmt(known)}</span>
                  </div>
                  {needsAmount && (
                    <input type="number" inputMode="numeric" value={raw ?? ""} onChange={(e) => setAmt(p.id, e.target.value)} placeholder={CUR.symbol + " Enter amount"} disabled={busy} style={{ ...inputStyle, fontSize: 14, fontWeight: 600, marginBottom: 6 }} />
                  )}
                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => doLog(p, needsAmount ? amtNum : undefined)} disabled={busy || (needsAmount && !amtValid)} style={{ flex: 1, padding: "8px 6px", borderRadius: 9, border: "none", cursor: (needsAmount && !amtValid) ? "not-allowed" : "pointer", fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: "inherit", background: `linear-gradient(135deg,${theme.primary},${theme.accent})`, opacity: (needsAmount && !amtValid) ? 0.5 : 1 }}>Log it</button>
                    <button onClick={() => doDismiss(p)} disabled={busy} style={{ flex: 1, padding: "8px 6px", borderRadius: 9, cursor: "pointer", fontSize: 12, fontWeight: 600, color: theme.textMuted, background: "transparent", border: `1px solid ${theme.cardBorder}`, fontFamily: "inherit" }}>Dismiss</button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
//  AUTH GATE — splash → login → app
// ═══════════════════════════════════════════
// Every table is RLS-scoped to auth.uid() (migrations/008), so the app
// cannot read anything until a session exists. This gate is therefore not
// decoration: without it the app would render an empty ledger.
function AuthSplash() {
  return (
    <div style={{minHeight:"100dvh",background:"linear-gradient(145deg,#0d0d1a 0%,#1a1a2e 50%,#16213e 100%)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16,fontFamily:"'Noto Sans JP', system-ui, sans-serif"}}>
      <style>{`@keyframes cmPulse{0%,100%{opacity:.55;transform:scale(.97)}50%{opacity:1;transform:scale(1)}}`}</style>
      <img src="icons/icon-192.png" alt="" width="64" height="64" style={{borderRadius:18,animation:"cmPulse 1.6s ease-in-out infinite"}}/>
      <div style={{textAlign:"center"}}>
        <div style={{fontSize:10,letterSpacing:2.5,textTransform:"uppercase",color:"#888",fontWeight:700}}>家計簿</div>
        <div style={{fontSize:15,fontWeight:700,color:"#fff",marginTop:2}}>Cost Management</div>
      </div>
    </div>
  );
}

function LoginScreen({ note, quiet = "" }) {
  const T = { cardBg:"rgba(255,255,255,0.04)", cardBorder:"rgba(255,255,255,0.06)", inputBg:"rgba(255,255,255,0.06)", inputBorder:"rgba(255,255,255,0.12)", primary:"#2563eb", primaryGlow:"rgba(37,99,235,0.3)", accent:"#7c3aed", textMuted:"#888", textDim:"#666", danger:"#ef4444" };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [focus, setFocus] = useState(null);
  const [status, setStatus] = useState(note ? "error" : "idle"); // idle | loading | error | sent
  const [msg, setMsg] = useState(note || "");
  const canSubmit = email.trim() !== "" && password !== "" && status !== "loading";
  const clear = () => { if (status !== "loading") { setStatus("idle"); setMsg(""); } };

  const submit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setStatus("loading"); setMsg("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setStatus("error");
      // Supabase returns the same message for wrong password and unknown
      // address by design; surfacing it verbatim would leak which it was.
      setMsg(/confirm/i.test(error.message) ? "That address hasn't been confirmed yet — check your inbox." : "That didn't match — give it another try.");
    }
    // success: onAuthStateChange in the gate swaps this screen out
  };

  const google = async () => {
    setStatus("loading"); setMsg("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: authRedirect() } });
    if (error) { setStatus("error"); setMsg("Couldn't reach Google just now."); }
  };

  const reset = async () => {
    if (!email.trim()) { setStatus("error"); setMsg("Enter your email first, then tap reset."); return; }
    setStatus("loading"); setMsg("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: authRedirect() });
    if (error) { setStatus("error"); setMsg("Couldn't send that. Try again shortly."); }
    else { setStatus("sent"); setMsg("Reset link sent — check your inbox."); }
  };

  const field = (name) => ({ width:"100%",height:46,padding:"0 14px",borderRadius:11,border:"none",outline:"none",background:T.inputBg,color:"#fff",fontSize:16,fontWeight:600,fontFamily:"inherit",boxShadow: focus === name ? `inset 0 0 0 1.5px ${T.primary}, 0 0 0 3px ${T.primaryGlow}` : status === "error" ? `inset 0 0 0 1px ${T.danger}66` : `inset 0 0 0 1px ${T.inputBorder}`,transition:"box-shadow .15s" });
  const tag = { fontSize:11,fontWeight:600,color:T.textMuted,textTransform:"uppercase",letterSpacing:0.5,display:"block",marginBottom:6 };

  return (
    <div style={{minHeight:"100dvh",background:"linear-gradient(145deg,#0d0d1a 0%,#1a1a2e 50%,#16213e 100%)",display:"flex",flexDirection:"column"}}>
    <form onSubmit={submit} style={{flex:1,display:"flex",flexDirection:"column",padding:"24px 22px calc(24px + env(safe-area-inset-bottom))",maxWidth:420,width:"100%",margin:"0 auto",fontFamily:"'Noto Sans JP', system-ui, sans-serif"}}>
      <style>{`@keyframes cmSpin{to{transform:rotate(360deg)}}@keyframes cmSlideIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}`}</style>
      <div style={{flex:1.1,minHeight:20}}></div>
      <div style={{textAlign:"center"}}>
        <img src="icons/icon-192.png" alt="" width="58" height="58" style={{borderRadius:16,marginBottom:14}}/>
        <div style={{fontSize:10.5,letterSpacing:2.5,textTransform:"uppercase",color:T.textMuted,fontWeight:700}}>家計簿</div>
        <h1 style={{fontSize:22,fontWeight:700,color:"#fff",margin:"2px 0 4px"}}>Cost Management</h1>
        <div style={{fontSize:12,color:T.textDim,fontWeight:600}}>Your spending, in one place</div>
      </div>
      {quiet && <div role="status" style={{textAlign:"center",fontSize:12,color:T.textMuted,marginTop:14}}>{quiet}</div>}
      <div style={{flex:1,minHeight:28}}></div>
      <div style={{background:T.cardBg,boxShadow:`inset 0 0 0 1px ${T.cardBorder}`,borderRadius:16,padding:16,display:"flex",flexDirection:"column",gap:12}}>
        <div>
          <label style={tag} htmlFor="cm-email">Email</label>
          <input id="cm-email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck="false" value={email} onChange={(e) => { setEmail(e.target.value); clear(); }} onFocus={() => setFocus("email")} onBlur={() => setFocus(null)} disabled={status === "loading"} style={field("email")}/>
        </div>
        <div>
          <label style={tag} htmlFor="cm-pw">Password</label>
          <input id="cm-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); clear(); }} onFocus={() => setFocus("password")} onBlur={() => setFocus(null)} disabled={status === "loading"} style={field("password")}/>
        </div>
        {msg && (
          <div style={{display:"flex",alignItems:"center",gap:8,background: status === "sent" ? "rgba(37,99,235,0.12)" : `${T.danger}14`,boxShadow:`inset 0 0 0 1px ${status === "sent" ? T.primary + "55" : T.danger + "55"}`,borderRadius:11,padding:"10px 12px",fontSize:12.5,fontWeight:600,color: status === "sent" ? "#bfdbfe" : "#fca5a5",animation:"cmSlideIn .18s ease-out"}}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}} aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            {msg}
          </div>
        )}
      </div>
      <button type="submit" disabled={!canSubmit} style={{marginTop:14,width:"100%",height:46,borderRadius:11,border:"none",cursor: canSubmit ? "pointer" : "default",fontSize:14,fontWeight:700,fontFamily:"inherit",color:"#fff",background:`linear-gradient(135deg,${T.primary},${T.accent})`,boxShadow: canSubmit ? `0 4px 18px ${T.primaryGlow}` : "none",opacity: canSubmit || status === "loading" ? 1 : 0.45,display:"flex",alignItems:"center",justifyContent:"center",gap:8,transition:"opacity .15s, box-shadow .15s"}}>
        {status === "loading" ? (<><span style={{width:15,height:15,borderRadius:"50%",border:"2px solid rgba(255,255,255,0.35)",borderTopColor:"#fff",animation:"cmSpin .7s linear infinite",display:"inline-block"}}></span>Signing in…</>) : "Sign in"}
      </button>
      <div style={{display:"flex",alignItems:"center",gap:10,margin:"16px 0 12px"}}>
        <span style={{flex:1,height:1,background:T.cardBorder}}></span>
        <span style={{fontSize:10,letterSpacing:1.4,textTransform:"uppercase",color:T.textDim,fontWeight:700}}>or</span>
        <span style={{flex:1,height:1,background:T.cardBorder}}></span>
      </div>
      <button type="button" onClick={google} disabled={status === "loading"} style={{width:"100%",height:46,borderRadius:11,border:"none",cursor:"pointer",fontSize:13.5,fontWeight:700,fontFamily:"inherit",color:"#1f1f1f",background:"#fff",display:"flex",alignItems:"center",justifyContent:"center",gap:10,whiteSpace:"nowrap"}}>
        <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-2.8-.4-4H24v7.6h12c-.2 2-1.5 5-4.4 7l6.7 5.2c4-3.7 6.8-9.1 6.8-15.8z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-1.9 14.3-5.3l-6.7-5.2c-1.9 1.3-4.4 2.2-7.6 2.2-5.8 0-10.7-3.8-12.5-9.1l-7 5.4C8 41.3 15.4 46 24 46z"/><path fill="#FBBC05" d="M11.5 28.6c-.5-1.4-.7-2.9-.7-4.6s.3-3.2.7-4.6l-7-5.4C3.3 17 2.5 20.4 2.5 24s.8 7 2.5 10l6.5-5.4z"/><path fill="#EA4335" d="M24 10.2c4.1 0 6.9 1.8 8.5 3.3l6.2-6C34.9 4.1 29.9 2 24 2 15.4 2 8 6.7 4.9 14l7 5.4c1.8-5.3 6.7-9.2 12.1-9.2z"/></svg>
        Continue with Google
      </button>
      <button type="button" onClick={reset} style={{marginTop:12,background:"transparent",border:"none",color:T.textMuted,fontFamily:"inherit",fontSize:11.5,fontWeight:600,cursor:"pointer",padding:6}}>Forgot your password?</button>
      <div style={{textAlign:"center",fontSize:11.5,color:T.textDim,fontWeight:600,marginTop:2}}>You'll stay signed in for {SESSION_MAX_DAYS} days</div>
    </form>
    </div>
  );
}

function AuthGate() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [authNote, setAuthNote] = useState("");
  const [reminderScope, setReminderScope] = useState(null);
  const authControl=useRef(null);

  useEffect(() => {
    let alive=true, revision=0, logoutBusy=false, logoutBlocked=false, expiryTimer=null;
    // Optional helper: a missing or old offline asset must not block native Cost.
    let reminders=null;
    try{reminders=window.CostReminderSession?.create({createClient:createCostClient,url:SUPABASE_URL,key:SUPABASE_KEY})||null;}catch{}
    const commit=s=>{
      if(!alive)return;
      setReminderScope(reminders?.accept(s||null)||null);
      setSession(s||null);setReady(true);
    };
    const params=new URLSearchParams(window.location.search);
    const strayCode=params.get("code"),oauthErr=params.get("error_description")||params.get("error");
    const cleanUrl=()=>{if(strayCode||oauthErr)window.history.replaceState({}, "", authRedirect());};
    const tooOld=()=>{
      const t=Number(localStorage.getItem(SIGNED_IN_AT)||0);
      return t>0&&Date.now()-t>SESSION_MAX_DAYS*86400000;
    };
    const stopLocation=()=>{
      if(window.cm&&window.cm.hubLoc){window.cm.hubLoc.stop();window.cm.hubLoc=null;}
    };
    const signOutNow=async(note="")=>{
      if(!alive||logoutBusy)return;
      logoutBusy=true;logoutBlocked=true;++revision;clearTimeout(expiryTimer);
      // Retire synchronously before the Auth request; preserve all native
      // cached data and pending queues. An uncertain logout stays closed.
      commit(null);stopLocation();
      try{
        const result=await supabase.auth.signOut();
        if(result?.error)throw result.error;
        localStorage.removeItem(SIGNED_IN_AT);
        if(alive){logoutBlocked=false;setAuthNote(note);}
      }catch{
        if(alive)setAuthNote("Sign-out could not be confirmed. Reminders are closed. Reload to verify your session.");
      }finally{logoutBusy=false;}
    };
    authControl.current={signOut:signOutNow};
    const apply=s=>{
      if(!alive||logoutBlocked)return;
      if(s&&tooOld()){
        commit(null);
        const expected=revision;clearTimeout(expiryTimer);
        // Never await an Auth operation from inside the Auth callback.
        expiryTimer=setTimeout(()=>{if(alive&&revision===expected)void signOutNow();},0);
        return;
      }
      if(s&&!localStorage.getItem(SIGNED_IN_AT))localStorage.setItem(SIGNED_IN_AT,String(Date.now()));
      commit(s||null);
    };
    // Subscribe first. A later Auth event outranks an older initial session
    // or OAuth exchange response; same-owner refresh preserves the scope.
    const initialRevision=revision;
    const {data:sub}=supabase.auth.onAuthStateChange((event,s)=>{
      if(!alive)return;
      if(logoutBusy)return;
      if(logoutBlocked){
        if(event==="SIGNED_OUT"){logoutBlocked=false;++revision;localStorage.removeItem(SIGNED_IN_AT);commit(null);stopLocation();}
        return;
      }
      // An empty initial session with a stray PKCE code still needs the
      // original explicit exchange/recovery path below.
      if(event==="INITIAL_SESSION"&&!s&&strayCode)return;
      ++revision;clearTimeout(expiryTimer);
      if(event==="SIGNED_IN")localStorage.setItem(SIGNED_IN_AT,String(Date.now()));
      if(event==="SIGNED_OUT"){localStorage.removeItem(SIGNED_IN_AT);stopLocation();}
      if(s||oauthErr)cleanUrl();
      if(oauthErr&&!s)setAuthNote(String(oauthErr));
      apply(s);
    });
    const initialCurrent=()=>alive&&!logoutBlocked&&revision===initialRevision;
    (async()=>{
      try{
        const {data,error}=await supabase.auth.getSession();
        if(!initialCurrent())return;
        if(error)throw error;
        if(strayCode&&!data.session){
          const result=await supabase.auth.exchangeCodeForSession(strayCode);
          if(!alive)return;
          cleanUrl();
          if(!initialCurrent())return;
          if(!result.error){
            const {data:d2,error:e2}=await supabase.auth.getSession();
            if(!initialCurrent())return;
            if(!e2&&d2.session){localStorage.setItem(SIGNED_IN_AT,String(Date.now()));apply(d2.session);return;}
          }
          setAuthNote("That sign-in link could not be completed. Start the sign-in from this same address and try again.");
          commit(null);return;
        }
        cleanUrl();
        if(oauthErr)setAuthNote(String(oauthErr));
        apply(data.session||null);
      }catch{
        if(initialCurrent()){setAuthNote("Could not verify the sign-in session. Try again.");commit(null);}
      }
    })();
    return ()=>{
      alive=false;++revision;clearTimeout(expiryTimer);
      reminders?.dispose();authControl.current=null;
      sub?.subscription?.unsubscribe();
    };
  }, []);

  const signOut=()=>authControl.current?.signOut();
  // A "Shopped here?" link opened while signed out: a quiet note, nothing else.
  const [shopLinkNote,setShopLinkNote]=useState("");
  useEffect(()=>{
    let live=true;
    if(ready&&!session){
      const link=readShopPromptLink(window.location.search);
      if(link){stripShopPromptLink();resolveShopPrompt(link,{signedIn:false}).then((r)=>{if(live&&r&&r.note)setShopLinkNote(r.note);});}
    }
    return ()=>{live=false;};
  },[ready,session]);

  if (!ready) return <AuthSplash/>;
  if (!session) return <LoginScreen note={authNote} quiet={shopLinkNote}/>;
  return <App session={session} onSignOut={signOut} reminderScope={reminderScope}/>;
}

ReactDOM.createRoot(document.getElementById("root")).render(<AuthGate />);

