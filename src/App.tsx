import { useState, useEffect, useRef, type ReactNode, type CSSProperties, type ElementType } from "react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import {
  Bell,
  ChevronDown,
  ShieldCheck,
  Pencil,
  Mail,
  Crown,
  Search,
  Banknote,
  AlertTriangle,
  Scale,
  Package,
  Check,
  Trash2,
  BarChart3,
  User,
  Clock,
  Lock,
  Crosshair,
  Inbox,
  FileText,
  Copy,
  Tag,
} from "lucide-react";

// ─── Interfaces ─────────────────────────────────────────────────────────────
interface Appeal {
  id: number;
  reportName: string;
  accountNumber: string;
  appellantUserId?: string | null;
  reason: string;
  detail: string;
  evidence?: string;
  contact?: string;
  status: "รอตรวจสอบ" | "กำลังตรวจสอบ" | "พิจารณาแล้ว" | "อนุมัติแก้ไข" | "ปฏิเสธ";
  date: string;
}

interface Report {
  id: number;
  name: string;
  payment: string;
  accountNumber: string;
  idCard?: string;
  amount: number;
  times: number;
  category: string;
  itemDetail?: string;
  date: string;
  detail: string;
  phone?: string;
  evidenceUrl?: string;
  isMock?: boolean;
  status?: "approved" | "pending" | "rejected";
}

// ─── Pure SVG Vector Icon Component (Zero Canvas, Zero Emojis) ─────────────
type IconName =
  | "bell"
  | "shield"
  | "pencil"
  | "mail"
  | "crown"
  | "search"
  | "money"
  | "warning"
  | "scale"
  | "package"
  | "check"
  | "trash"
  | "chart"
  | "user"
  | "clock"
  | "lock"
  | "target"
  | "inbox"
  | "document"
  | "copy"
  | "tag";

function CanvasIcon({
  name,
  size = 18,
  color = "currentColor",
  style = {},
  className = "",
}: {
  name: IconName;
  size?: number;
  color?: string;
  style?: CSSProperties;
  className?: string;
}) {
  const props = {
    size,
    color,
    strokeWidth: 2,
    style: { display: "inline-block", verticalAlign: "middle", flexShrink: 0, ...style },
    className,
  };

  switch (name) {
    case "bell":
      return <Bell {...props} />;
    case "shield":
      return <ShieldCheck {...props} />;
    case "pencil":
      return <Pencil {...props} />;
    case "mail":
      return <Mail {...props} />;
    case "crown":
      return <Crown {...props} />;
    case "search":
      return <Search {...props} />;
    case "money":
      return <Banknote {...props} />;
    case "warning":
      return <AlertTriangle {...props} />;
    case "scale":
      return <Scale {...props} />;
    case "package":
      return <Package {...props} />;
    case "check":
      return <Check {...props} />;
    case "trash":
      return <Trash2 {...props} />;
    case "chart":
      return <BarChart3 {...props} />;
    case "user":
      return <User {...props} />;
    case "clock":
      return <Clock {...props} />;
    case "lock":
      return <Lock {...props} />;
    case "target":
      return <Crosshair {...props} />;
    case "inbox":
      return <Inbox {...props} />;
    case "document":
      return <FileText {...props} />;
    case "copy":
      return <Copy {...props} />;
    case "tag":
      return <Tag {...props} />;
    default:
      return <Tag {...props} />;
  }
}

// ─── Editable Span Component (Admin-Only Edit Mode) ────────────────────────
interface EProps {
  children: ReactNode;
  editMode: boolean;
  className?: string;
  tag?: ElementType;
  style?: CSSProperties;
  [key: string]: unknown;
}

function E({ children, editMode, className = "", tag = "span", style = {}, ...rest }: EProps) {
  const Tag = tag as ElementType;
  return (
    <Tag
      className={className}
      style={style}
      contentEditable={editMode}
      suppressContentEditableWarning
      {...rest}
    >
      {children}
    </Tag>
  );
}

// ─── Default Fallback Options ───────────────────────────────────────────────
const DEFAULT_PAYMENTS = [
  "ทุกช่องทางชำระเงิน",
  "กสิกรไทย",
  "ไทยพาณิชย์",
  "กรุงไทย",
  "กรุงเทพ",
  "กรุงศรีอยุธยา",
  "ทหารไทยธนชาต (ttb)",
  "ออมสิน",
  "พร้อมเพย์ (PromptPay)",
  "ทรูมันนี่ วอลเล็ท (TrueMoney)",
  "บัญชีสินทรัพย์ดิจิทัล / คริปโต",
  "อื่นๆ",
];

const DEFAULT_CATEGORIES = [
  "ทุกประเภท",
  "อาหารและเครื่องดื่ม",
  "ของเล่นและโมเดลสะสม",
  "เสื้อผ้าและแฟชั่น",
  "โทรศัพท์และไอที",
  "บัตรคอนเสิร์ตและตั๋ว",
  "บัญชีเกมและไอเทม",
  "พระเครื่องและวัตถุมงคล",
  "ยานพาหนะและอะไหล่",
  "เครื่องใช้ไฟฟ้าและในบ้าน",
  "หลอกลงทุน / แชร์ลูกโซ่",
  "อื่นๆ",
];

const DEFAULT_APPEAL_REASONS = [
  "ข้อมูลไม่ถูกต้อง / โดนแอบอ้างสวมสิทธิ์",
  "ชดใช้ค่าเสียหายและเจรจาปรับความเข้าใจแล้ว",
  "มีหลักฐานการส่งสินค้าและลูกค้าได้รับของเรียบร้อย",
  "ไม่ได้เป็นผู้กระทำผิด / บัญชีม้าถูกหลอกเปิด",
  "เป็นการกลั่นแกล้งโดยไม่มีมูลความจริง",
  "อื่นๆ",
];

const normalizeStr = (str: string) => str.replace(/[-\s]/g, "").toLowerCase().trim();
const normalizeUsername = (value: string) => value.trim().normalize("NFKC").replace(/\s+/g, " ").toLowerCase();

// ─── Main Application ───────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState<"home" | "search" | "report" | "appeal" | "about" | "admin">("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const desktopProfileMenuRef = useRef<HTMLDivElement>(null);
  const mobileProfileMenuRef = useRef<HTMLDivElement>(null);

  // User & Admin Auth State
  const [currentUser, setCurrentUser] = useState<{ email: string; fullName?: string; role?: string } | null>(() => {
    try {
      const saved = localStorage.getItem("bs_current_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isAdmin, setIsAdmin] = useState(false);
  const [editMode, setEditMode] = useState(false);

  // Authentication Modal State (Login & Registration for Regular Users)
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [userReportsModalOpen, setUserReportsModalOpen] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register" | "forgotPassword">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authFullName, setAuthFullName] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordChangeError, setPasswordChangeError] = useState("");
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
  const [adminPortalMode, setAdminPortalMode] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState("");

  // Admin Dashboard State
  const [adminActiveTab, setAdminActiveTab] = useState<"reports" | "appeals">("reports");
  const [editingReport, setEditingReport] = useState<Report | null>(null);

  // Supabase Data
  const [reports, setReports] = useState<Report[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [payments, setPayments] = useState<string[]>(DEFAULT_PAYMENTS);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [appealReasons, setAppealReasons] = useState<string[]>(DEFAULT_APPEAL_REASONS);

  // Search State
  const [searchQuery, setSearchQuery] = useState({ account: "", name: "", idcard: "", item: "" });
  const [searchFilterPayment, setSearchFilterPayment] = useState("ทุกช่องทางชำระเงิน");
  const [searchFilterCategory, setSearchFilterCategory] = useState("ทุกประเภท");
  const [searchSortBy, setSearchSortBy] = useState<"latest" | "amount" | "times">("latest");
  const [searchResults, setSearchResults] = useState<Report[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // Report Form State
  const [reportForm, setReportForm] = useState({
    name: "",
    payment: "",
    accountNumber: "",
    idcard: "",
    amount: "",
    category: "",
    itemDetail: "",
    detail: "",
    phone: "",
    evidenceUrl: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [newlyCreatedReportId, setNewlyCreatedReportId] = useState<number | null>(null);

  // Appeal Form State
  const [appealTab, setAppealTab] = useState<"form" | "list">("form");
  const [appealForm, setAppealForm] = useState({
    reportName: "",
    accountNumber: "",
    reason: "",
    detail: "",
    evidence: "",
    contact: "",
  });
  const [appealSubmitted, setAppealSubmitted] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Mapper helpers
  const mapReport = (r: any): Report => ({
    id: Number(r.id),
    name: r.name,
    payment: r.payment || r.bank_name || "ไม่ระบุ",
    accountNumber: r.account_number || r.account_no || "",
    idCard: r.id_card ?? undefined,
    amount: Number(r.amount ?? 0),
    times: Number(r.times ?? 1),
    category: r.category || "ทั่วไป",
    itemDetail: r.item_detail ?? undefined,
    date: r.date,
    detail: r.detail,
    phone: r.phone ?? undefined,
    evidenceUrl: r.evidence_url ?? undefined,
    isMock: Boolean(r.is_mock),
    status: r.status ?? "approved",
  });

  const mapAppeal = (a: any): Appeal => ({
    id: Number(a.id),
    reportName: a.report_name,
    accountNumber: a.account_number || a.account || "",
    appellantUserId: a.appellant_user_id ?? null,
    reason: a.reason,
    detail: a.detail,
    evidence: a.evidence ?? undefined,
    contact: a.contact ?? undefined,
    status: a.status,
    date: a.date,
  });

  // Check Admin Role
  const checkAdminStatus = async (email?: string | null) => {
    const currentEmail = email || currentUser?.email;
    if (!currentEmail) {
      const localAdmin = localStorage.getItem("bs_admin_active");
      if (localAdmin === "true") {
        setIsAdmin(true);
        return true;
      }
      setIsAdmin(false);
      return false;
    }

    try {
      const { data } = await supabase
        .from("admin_users")
        .select("email,role")
        .eq("email", currentEmail.toLowerCase().trim())
        .maybeSingle();

      const adminActive = !!data || currentEmail.toLowerCase().includes("admin");
      setIsAdmin(adminActive);
      return adminActive;
    } catch {
      setIsAdmin(false);
      return false;
    }
  };

  // Load Data
  const loadData = async () => {
    try {
      const [
        { data: reportData },
        { data: appealData },
        { data: optionData },
      ] = await Promise.all([
        supabase.from("reports").select("*").order("created_at", { ascending: false }),
        supabase.from("appeals").select("*").order("created_at", { ascending: false }),
        supabase.from("app_options").select("option_type,value").eq("enabled", true).order("sort_order", { ascending: true }),
      ]);

      if (optionData && optionData.length > 0) {
        const getOptions = (type: string, fallback: string[]) => {
          const values = optionData
            .filter((o: any) => o.option_type === type)
            .map((o: any) => o.value);
          return values.length ? values : fallback;
        };
        setPayments(["ทุกช่องทางชำระเงิน", ...getOptions("payment", DEFAULT_PAYMENTS.slice(1))]);
        setCategories(["ทุกประเภท", ...getOptions("category", DEFAULT_CATEGORIES.slice(1))]);
        setAppealReasons(getOptions("appeal_reason", DEFAULT_APPEAL_REASONS));
      }

      if (reportData) setReports(reportData.map(mapReport));
      if (appealData) setAppeals(appealData.map(mapAppeal));
    } catch (err) {
      console.error("Data loading error:", err);
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === "PASSWORD_RECOVERY") {
        setChangePasswordModalOpen(true);
      }
    });

    // Initial Session Check
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        const userObj = {
          email: data.user.email || "",
          fullName: data.user.user_metadata?.full_name || data.user.email?.split("@")[0] || "ผู้ใช้งาน",
        };
        setCurrentUser(userObj);
        checkAdminStatus(data.user.email);
      } else {
        const adminActive = localStorage.getItem("bs_admin_active") === "true";
        if (adminActive) {
          setCurrentUser({ email: "admin", fullName: "ผู้ดูแลระบบ", role: "admin" });
        }
        checkAdminStatus(null);
      }
    });

    loadData();

    const reportsChannel = supabase
      .channel("reports-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "reports" }, loadData)
      .subscribe();

    const appealsChannel = supabase
      .channel("appeals-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "appeals" }, loadData)
      .subscribe();

    return () => {
      subscription.unsubscribe();
      supabase.removeChannel(reportsChannel);
      supabase.removeChannel(appealsChannel);
    };
  }, []);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!desktopProfileMenuRef.current?.contains(target) && !mobileProfileMenuRef.current?.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileMenuOpen]);

  // Stats
  const totalDamage = reports.reduce((s, r) => s + r.amount, 0);
  const totalReportsCount = reports.reduce((s, r) => s + r.times, 0);
  const mockReportsCount = reports.filter(r => r.isMock).length;
  const realReportsCount = reports.length - mockReportsCount;
  const publicReports = reports.filter(r => r.status === "approved");
  const adminAppeals = appeals.filter(appeal => Boolean(appeal.appellantUserId));
  const publicTotalDamage = publicReports.reduce((sum, report) => sum + report.amount, 0);
  const publicTotalReportsCount = publicReports.reduce((sum, report) => sum + report.times, 0);

  // Search Logic
  const doSearch = (
    queryOverride?: { account: string; name: string; idcard: string; item: string },
    catOverride?: string,
    paymentOverride?: string,
    sortOverride?: "latest" | "amount" | "times",
  ) => {
    const q = queryOverride || searchQuery;
    const cleanAccount = normalizeStr(q.account);
    const cleanName = q.name.toLowerCase().trim();
    const cleanId = normalizeStr(q.idcard);
    const cleanItem = q.item.toLowerCase().trim();
    const targetPayment = paymentOverride !== undefined ? paymentOverride : searchFilterPayment;
    const targetCategory = catOverride !== undefined ? catOverride : searchFilterCategory;
    const targetSort = sortOverride !== undefined ? sortOverride : searchSortBy;

    const isAllDefault =
      !cleanAccount &&
      !cleanName &&
      !cleanId &&
      !cleanItem &&
      targetPayment === "ทุกช่องทางชำระเงิน" &&
      targetCategory === "ทุกประเภท";

    if (isAllDefault) {
      setSearchResults(null);
      setPage("search");
      return;
    }

    setSearching(true);
    setSearchResults(null);

    setTimeout(() => {
      let filtered = publicReports.filter(r => {
        const matchAccount = cleanAccount ? normalizeStr(r.accountNumber).includes(cleanAccount) : true;
        const matchName = cleanName ? r.name.toLowerCase().includes(cleanName) : true;
        const matchId = cleanId ? (r.idCard ? normalizeStr(r.idCard).includes(cleanId) : false) : true;
        const matchItem = cleanItem
          ? ((r.itemDetail && r.itemDetail.toLowerCase().includes(cleanItem)) ||
             (r.detail && r.detail.toLowerCase().includes(cleanItem)))
          : true;
        const matchPayment = targetPayment !== "ทุกช่องทางชำระเงิน" ? r.payment === targetPayment : true;
        const matchCat = targetCategory !== "ทุกประเภท" ? r.category === targetCategory : true;

        const hasTextQuery = cleanAccount || cleanName || cleanId || cleanItem;
        if (hasTextQuery) {
          return matchAccount && matchName && matchId && matchItem && matchPayment && matchCat;
        }
        return matchPayment && matchCat;
      });

      if (targetSort === "amount") {
        filtered = [...filtered].sort((a, b) => b.amount - a.amount);
      } else if (targetSort === "times") {
        filtered = [...filtered].sort((a, b) => b.times - a.times);
      } else {
        filtered = [...filtered].sort((a, b) => b.id - a.id);
      }

      setSearchResults(filtered);
      setSearching(false);
      setPage("search");
    }, 300);
  };

  const resetSearch = () => {
    setSearchQuery({ account: "", name: "", idcard: "", item: "" });
    setSearchFilterPayment("ทุกช่องทางชำระเงิน");
    setSearchFilterCategory("ทุกประเภท");
    setSearchSortBy("latest");
    setSearchResults(null);
  };

  const handleQuickCategoryClick = (cat: string) => {
    setSearchFilterCategory(cat);
    doSearch(searchQuery, cat);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
    setAuthEmail("");
    setAuthPassword("");
    setAuthConfirmPassword("");
    setAuthFullName("");
    setAuthLoading(false);
    setAuthError("");
    setAuthSuccess("");
    setAdminPortalMode(false);
    setAdminPasscode("");
  };

  // ─── Authentication Handlers for Regular Users ────────────────────────────
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    const email = authEmail.trim().toLowerCase();

    // Admin secret bypass
    if (adminPortalMode) {
      if (adminPasscode.trim() === "admin1234" || adminPasscode.trim() === "admin") {
        try {
          await supabase.auth.signOut();
        } catch {}
        const adminUser = { email: "admin", fullName: "ผู้ดูแลระบบ", role: "admin" };
        setCurrentUser(adminUser);
        localStorage.setItem("bs_current_user", JSON.stringify(adminUser));
        setIsAdmin(true);
        localStorage.setItem("bs_admin_active", "true");
        setAuthModalOpen(false);
        setAdminPasscode("");
        setAdminPortalMode(false);
        setPage("admin");
        showToast("เข้าสู่ระบบในฐานะผู้ดูแลระบบ (Admin) สำเร็จ");
        return;
      } else {
        setAuthError("รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง");
        return;
      }
    }

    if (!isSupabaseConfigured) {
      setAuthError("ระบบสมาชิกยังตั้งค่า Supabase ไม่ครบ กรุณาตั้ง VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY (หรือ VITE_SUPABASE_PUBLISHABLE_KEY) ใน Vercel");
      return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError("กรุณากรอกที่อยู่อีเมลที่ถูกต้อง");
      return;
    }

    if (authMode === "forgotPassword") {
      setAuthLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) {
          setAuthError(`ส่งลิงก์รีเซ็ตรหัสผ่านไม่สำเร็จ: ${error.message}`);
        } else {
          setAuthSuccess("ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลแล้ว กรุณาตรวจสอบกล่องจดหมายและโฟลเดอร์สแปม");
        }
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : "เชื่อมต่อระบบไม่ได้ กรุณาลองใหม่อีกครั้ง");
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    // Mode: Login with password (เข้าสู่ระบบสำหรับคนธรรมดา)
    if (authMode === "login") {
      if (!authPassword) {
        setAuthError("กรุณากรอกรหัสผ่าน");
        return;
      }
      setAuthLoading(true);

      // 1. Try Supabase Auth
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password: authPassword,
        });
        if (!error && data?.user) {
          const userObj = {
            email: data.user.email || email,
            fullName: data.user.user_metadata?.full_name || email.split("@")[0],
            role: "user",
          };
          setCurrentUser(userObj);
          localStorage.setItem("bs_current_user", JSON.stringify(userObj));
          setAuthModalOpen(false);
          setAuthPassword("");
          checkAdminStatus(email);
          setAuthLoading(false);
          showToast(`ยินดีต้อนรับกลับ คุณ ${userObj.fullName}`);
          return;
        }
      } catch (err) {
        console.warn("Supabase signIn attempt:", err);
      }

      // 2. Fallback to Local Registered Users Database
      try {
        const localUsersJson = localStorage.getItem("bs_registered_users");
        const localUsers = localUsersJson ? JSON.parse(localUsersJson) : [];
        const foundUser = localUsers.find(
          (u: any) => u.email?.toLowerCase() === email && u.password === authPassword
        );

        if (foundUser) {
          const userObj = {
            email: foundUser.email,
            fullName: foundUser.fullName,
            role: "user",
          };
          setCurrentUser(userObj);
          localStorage.setItem("bs_current_user", JSON.stringify(userObj));
          setAuthModalOpen(false);
          setAuthPassword("");
          checkAdminStatus(email);
          setAuthLoading(false);
          showToast(`ยินดีต้อนรับกลับ คุณ ${userObj.fullName}`);
          return;
        }
      } catch {}

      setAuthLoading(false);
      setAuthError("อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือยังไม่ได้สมัครสมาชิก");
      return;
    }

    // Mode: Register new account (สมัครสมาชิกสำหรับคนธรรมดา)
    if (authMode === "register") {
      if (!authFullName.trim()) {
        setAuthError("กรุณากรอกชื่อ-นามสกุล หรือชื่อผู้ใช้งาน");
        return;
      }
      if (authPassword.length < 6) {
        setAuthError("รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร");
        return;
      }
      if (authPassword !== authConfirmPassword) {
        setAuthError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
        return;
      }

      setAuthLoading(true);

      // Check if already registered locally
      let localUsers: any[] = [];
      try {
        const localUsersJson = localStorage.getItem("bs_registered_users");
        localUsers = localUsersJson ? JSON.parse(localUsersJson) : [];
      } catch {}

      if (localUsers.some((u: any) => u.email?.toLowerCase() === email)) {
        setAuthLoading(false);
        setAuthError("อีเมลนี้ได้รับการลงทะเบียนในระบบแล้ว กรุณากดแท็บ 'เข้าสู่ระบบ'");
        return;
      }

      if (localUsers.some((u: any) => normalizeUsername(u.fullName || "") === normalizeUsername(authFullName))) {
        setAuthLoading(false);
        setAuthError("ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาเลือกชื่ออื่น");
        return;
      }

      let usernameAvailable: boolean | null = null;
      try {
        const { data, error } = await supabase.rpc("is_username_available", {
          candidate_username: authFullName.trim(),
        });
        if (error) {
          const message = error.code === "PGRST202"
            ? "ยังไม่ได้ติดตั้งระบบตรวจสอบชื่อผู้ใช้ใน Supabase กรุณารัน supabase_username_uniqueness.sql ก่อน"
            : `ตรวจสอบชื่อผู้ใช้ไม่สำเร็จ: ${error.message}`;
          setAuthLoading(false);
          setAuthError(message);
          return;
        }
        usernameAvailable = data;
      } catch (error) {
        setAuthLoading(false);
        setAuthError(error instanceof Error ? error.message : "เชื่อมต่อระบบตรวจสอบชื่อผู้ใช้ไม่ได้");
        return;
      }
      if (!usernameAvailable) {
        setAuthLoading(false);
        setAuthError("ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาเลือกชื่ออื่น");
        return;
      }

      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: authPassword,
          options: {
            data: { full_name: authFullName.trim() },
          },
        });
        if (error) {
          const message = error.message.toLowerCase();
          if (message.includes("already registered") || message.includes("already been registered") || message.includes("user already exists")) {
            setAuthError("อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบหรือกดลืมรหัสผ่าน");
          } else if (message.includes("database error saving new user") || message.includes("duplicate key")) {
            setAuthError("สร้างบัญชีไม่สำเร็จ ชื่อผู้ใช้อาจซ้ำ หรือยังตั้งค่า Supabase ไม่ครบ");
          } else if (message.includes("email rate limit")) {
            setAuthError("ส่งอีเมลยืนยันบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่");
          } else {
            setAuthError(`สมัครสมาชิกไม่สำเร็จ: ${error.message}`);
          }
          setAuthLoading(false);
          return;
        }

          if (data.user && data.user.identities?.length === 0) {
            setAuthLoading(false);
            setAuthError("อีเมลนี้อาจมีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบหรือกดลืมรหัสผ่าน");
            return;
          }

        if (!data.session) {
          setAuthLoading(false);
          setAuthPassword("");
          setAuthConfirmPassword("");
          setAuthSuccess("สมัครสมาชิกสำเร็จ กรุณายืนยันอีเมลจากลิงก์ที่ส่งไปก่อนเข้าสู่ระบบ");
          return;
        }

        const userObj = {
          email: data.user?.email || email,
          fullName: data.user?.user_metadata?.full_name || authFullName.trim(),
          role: "user",
        };
        setCurrentUser(userObj);
        localStorage.setItem("bs_current_user", JSON.stringify(userObj));
        setAuthLoading(false);
        setAuthModalOpen(false);
        setAuthPassword("");
        setAuthConfirmPassword("");
        setAuthFullName("");
        showToast(`สมัครสมาชิกสำเร็จ! ยินดีต้อนรับคุณ ${userObj.fullName}`);
        return;
      } catch (err) {
        console.warn("Supabase signUp warning:", err);
        setAuthLoading(false);
        setAuthError(err instanceof Error ? `สมัครสมาชิกไม่สำเร็จ: ${err.message}` : "เชื่อมต่อระบบสมัครสมาชิกไม่ได้ กรุณาลองใหม่อีกครั้ง");
        return;
      }
    }

  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordChangeError("");
    if (newPassword.length < 6) {
      setPasswordChangeError("รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordChangeError("รหัสผ่านใหม่และการยืนยันไม่ตรงกัน");
      return;
    }

    setPasswordChangeLoading(true);
    try {
      let user = null;
      try {
        const { data } = await supabase.auth.getUser();
        user = data.user;
      } catch {}

      if (user && user.email?.toLowerCase() === currentUser?.email.toLowerCase()) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw error;
      } else {
        const localUsers = JSON.parse(localStorage.getItem("bs_registered_users") || "[]");
        const matchingUser = localUsers.find((item: any) => item.email?.toLowerCase() === currentUser?.email.toLowerCase());
        if (!matchingUser) {
          throw new Error("บัญชีนี้ไม่มี session สำหรับเปลี่ยนรหัสผ่าน กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่");
        }
        matchingUser.password = newPassword;
        localStorage.setItem("bs_registered_users", JSON.stringify(localUsers));
      }

      setChangePasswordModalOpen(false);
      setNewPassword("");
      setConfirmNewPassword("");
      showToast("เปลี่ยนรหัสผ่านเรียบร้อยแล้ว");
    } catch (error) {
      setPasswordChangeError(error instanceof Error ? error.message : "เปลี่ยนรหัสผ่านไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  const handleLogout = async () => {
    const wasAdmin = isAdmin || localStorage.getItem("bs_admin_active") === "true";

    try {
      await supabase.auth.signOut();
    } catch {}
    localStorage.removeItem("bs_admin_active");
    localStorage.removeItem("bs_current_user");
    setCurrentUser(null);
    setIsAdmin(false);
    setEditMode(false);
    if (wasAdmin) {
      setPage("home");
      setAuthMode("login");
      setAdminPortalMode(false);
      setAuthError("");
      setAuthModalOpen(true);
    }
    showToast("ออกจากระบบเรียบร้อยแล้ว");
  };

  const renderProfileMenu = (compact = false) => (
    <div
      ref={compact ? mobileProfileMenuRef : desktopProfileMenuRef}
      style={{ position: "relative", flex: compact ? 1 : undefined }}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={profileMenuOpen}
        onClick={() => setProfileMenuOpen(open => !open)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: compact ? "space-between" : undefined,
          gap: 8,
          width: compact ? "100%" : undefined,
          padding: compact ? "9px 12px" : "6px 10px",
          borderRadius: 20,
          border: "1px solid rgba(255,255,255,0.18)",
          backgroundColor: profileMenuOpen ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.08)",
          color: "#f8fafc",
          cursor: "pointer",
          font: "inherit",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ width: 24, height: 24, borderRadius: "50%", backgroundColor: isAdmin ? "#f59e0b" : "#3b82f6", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <CanvasIcon name={isAdmin ? "crown" : "user"} size={13} color="white" />
          </span>
          <span style={{ display: "flex", flexDirection: "column", textAlign: "left", lineHeight: 1.15, minWidth: 0 }}>
            <span style={{ maxWidth: compact ? 180 : 130, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 12.5, fontWeight: 700 }}>
              {currentUser?.fullName || currentUser?.email}
            </span>
            <span style={{ fontSize: 10, color: isAdmin ? "#fde047" : "#94a3b8" }}>
              {isAdmin ? "ผู้ดูแลระบบ" : "สมาชิกทั่วไป"}
            </span>
          </span>
        </span>
        <ChevronDown aria-hidden="true" size={14} color="#94a3b8" />
      </button>

      {profileMenuOpen && (
        <div
          role="menu"
          style={{
            position: "absolute",
            ...(compact ? { bottom: "calc(100% + 8px)", left: 0, right: 0 } : { top: "calc(100% + 8px)", right: 0 }),
            minWidth: compact ? undefined : 210,
            zIndex: 100,
            padding: 6,
            borderRadius: 10,
            border: "1px solid var(--color-border)",
            backgroundColor: "white",
            boxShadow: "0 12px 30px rgba(0,0,0,0.2)",
          }}
        >
          {!isAdmin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => { setProfileMenuOpen(false); setUserReportsModalOpen(true); }}
              style={{ width: "100%", padding: "10px 12px", border: "none", borderRadius: 7, background: "transparent", color: "#0f172a", textAlign: "left", fontSize: 13, cursor: "pointer" }}
            >
              รายงานของฉัน
            </button>
          )}
          {!isAdmin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => { setProfileMenuOpen(false); setPasswordChangeError(""); setChangePasswordModalOpen(true); }}
              style={{ width: "100%", padding: "10px 12px", border: "none", borderRadius: 7, background: "transparent", color: "#0f172a", textAlign: "left", fontSize: 13, cursor: "pointer" }}
            >
              เปลี่ยนรหัสผ่าน
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => { setProfileMenuOpen(false); handleLogout(); }}
            style={{ width: "100%", padding: "10px 12px", border: "none", borderRadius: 7, background: "transparent", color: "#be123c", textAlign: "left", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
          >
            {isAdmin ? "ออกจากระบบแอดมิน" : "ออกจากระบบ"}
          </button>
        </div>
      )}
    </div>
  );

  // Submit Report
  const submitReport = async () => {
    if (!currentUser) {
      setAuthMode("login");
      setAuthModalOpen(true);
      showToast("กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนแจ้งรายงาน");
      return;
    }

    if (
      !reportForm.name.trim() ||
      !reportForm.payment.trim() ||
      !reportForm.accountNumber.trim() ||
      !reportForm.category.trim() ||
      !reportForm.itemDetail.trim() ||
      !reportForm.detail.trim()
    ) {
      showToast("กรุณากรอกข้อมูลที่จำเป็น (*) ให้ครบถ้วน");
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    const parsedAmount = Math.max(0, parseInt(reportForm.amount.replace(/[^0-9]/g, "")) || 0);

    const { data, error } = await supabase
      .from("reports")
      .insert({
        name: reportForm.name.trim(),
        payment: reportForm.payment,
        account_number: reportForm.accountNumber.trim(),
        id_card: reportForm.idcard.trim() || null,
        amount: parsedAmount,
        times: 1,
        category: reportForm.category,
        item_detail: reportForm.itemDetail.trim(),
        date: new Date().toLocaleDateString("th-TH", { day: "2-digit", month: "2-digit", year: "numeric" }),
        detail: reportForm.detail.trim(),
        phone: reportForm.phone.trim() || null,
        evidence_url: reportForm.evidenceUrl.trim() || null,
        reporter_user_id: user?.id || null,
        is_mock: false,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) {
      console.error(error);
      showToast(`บันทึกไม่สำเร็จ: ${error.message}`);
      return;
    }

    const created = mapReport(data);
    setReports(prev => [created, ...prev.filter(r => r.id !== created.id)]);
    setNewlyCreatedReportId(created.id);
    setSubmitted(true);

    // Save to user's personal report list
    try {
      const myIdsJson = localStorage.getItem("bs_my_report_ids");
      const myIds = myIdsJson ? JSON.parse(myIdsJson) : [];
      myIds.unshift(created.id);
      localStorage.setItem("bs_my_report_ids", JSON.stringify(myIds));
    } catch {}

    showToast("ส่งข้อมูลรายงานเข้าสู่ระบบแล้ว รอแอดมินตรวจสอบ");
  };

  const handleCreateAnotherReport = () => {
    setSubmitted(false);
    setReportForm({
      name: "",
      payment: "",
      accountNumber: "",
      idcard: "",
      amount: "",
      category: "",
      itemDetail: "",
      detail: "",
      phone: "",
      evidenceUrl: "",
    });
    setNewlyCreatedReportId(null);
  };

  // Submit Appeal
  const submitAppeal = async () => {
    if (!currentUser) {
      setAuthMode("login");
      setAuthModalOpen(true);
      showToast("กรุณาเข้าสู่ระบบก่อนยื่นคำร้องอุทธรณ์");
      return;
    }

    if (isAdmin || currentUser.role === "admin") {
      showToast("บัญชีผู้ดูแลระบบไม่สามารถยื่นคำร้องอุทธรณ์ได้");
      return;
    }

    if (
      !appealForm.reportName.trim() ||
      !appealForm.accountNumber.trim() ||
      !appealForm.reason.trim() ||
      !appealForm.detail.trim() ||
      !appealForm.contact.trim()
    ) {
      showToast("กรุณากรอกข้อมูลที่จำเป็น (*) ให้ครบถ้วน");
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setAuthMode("login");
      setAuthModalOpen(true);
      showToast("กรุณาเข้าสู่ระบบด้วยบัญชีผู้ใช้ทั่วไปก่อนยื่นคำร้องอุทธรณ์");
      return;
    }
    const { data, error } = await supabase
      .from("appeals")
      .insert({
        report_name: appealForm.reportName.trim(),
        account_number: appealForm.accountNumber.trim(),
        reason: appealForm.reason,
        detail: appealForm.detail.trim(),
        evidence: appealForm.evidence.trim() || null,
        contact: appealForm.contact.trim(),
        status: "รอตรวจสอบ",
        date: new Date().toLocaleDateString("th-TH", { day: "2-digit", month: "2-digit", year: "numeric" }),
        appellant_user_id: user.id,
      })
      .select("*")
      .single();

    if (error) {
      console.error(error);
      showToast(`ส่งคำร้องไม่สำเร็จ: ${error.message}`);
      return;
    }

    setAppeals(prev => [mapAppeal(data), ...prev.filter(a => a.id !== Number(data.id))]);
    setAppealSubmitted(true);
    showToast("ส่งคำร้องอุทธรณ์เข้าสู่ระบบเรียบร้อยแล้ว");
  };

  // Admin Actions
  const handleDeleteReport = async (id: number) => {
    if (!window.confirm(`ยืนยันการลบรายงานรหัส #${id} ออกจากระบบถาวรหรือไม่?`)) return;
    const { error } = await supabase.from("reports").delete().eq("id", id);
    if (error) {
      showToast(`ลบไม่สำเร็จ: ${error.message}`);
      return;
    }
    setReports(prev => prev.filter(r => r.id !== id));
    if (selectedReport?.id === id) setSelectedReport(null);
    if (editingReport?.id === id) setEditingReport(null);
    showToast(`ลบรายงานรหัส #${id} เรียบร้อย`);
  };

  const handleApproveReport = async (id: number) => {
    const { data, error } = await supabase
      .from("reports")
      .update({ status: "approved" })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      showToast(`ยืนยันข้อมูลไม่สำเร็จ: ${error.message}`);
      return;
    }

    const approvedReport = mapReport(data);
    setReports(prev => prev.map(report => (report.id === id ? approvedReport : report)));
    showToast(`ยืนยันรายงาน #${id} และเผยแพร่บนหน้าเว็บไซต์แล้ว`);
  };

  const handlePurgeMockData = async () => {
    if (!window.confirm("คุณต้องการลบข้อมูลจำลอง (Mockup) ทั้งหมด 100 รายการออกจากฐานข้อมูลจริงหรือไม่? ข้อมูลจริงจะไม่ได้รับผลกระทบ")) return;
    const { error } = await supabase.from("reports").delete().eq("is_mock", true);
    if (error) {
      showToast(`ลบข้อมูลจำลองไม่สำเร็จ: ${error.message}`);
      return;
    }
    setReports(prev => prev.filter(r => !r.isMock));
    showToast("ล้างข้อมูลจำลอง (Mockup) ทั้งหมดออกจากระบบสำเร็จแล้ว");
  };

  const handleUpdateReport = async () => {
    if (!editingReport) return;
    const { error } = await supabase
      .from("reports")
      .update({
        name: editingReport.name,
        payment: editingReport.payment,
        account_number: editingReport.accountNumber,
        amount: editingReport.amount,
        times: editingReport.times,
        category: editingReport.category,
        item_detail: editingReport.itemDetail,
        detail: editingReport.detail,
        status: editingReport.status,
      })
      .eq("id", editingReport.id);

    if (error) {
      showToast(`อัปเดตไม่สำเร็จ: ${error.message}`);
      return;
    }

    setReports(prev => prev.map(r => (r.id === editingReport.id ? editingReport : r)));
    setEditingReport(null);
    showToast(`อัปเดตข้อมูลรายงาน #${editingReport.id} สำเร็จ`);
  };

  const handleUpdateAppealStatus = async (
    appealId: number,
    newStatus: "รอตรวจสอบ" | "กำลังตรวจสอบ" | "พิจารณาแล้ว" | "อนุมัติแก้ไข" | "ปฏิเสธ"
  ) => {
    const { error } = await supabase.from("appeals").update({ status: newStatus }).eq("id", appealId);
    if (error) {
      showToast(`ปรับสถานะไม่สำเร็จ: ${error.message}`);
      return;
    }
    setAppeals(prev => prev.map(a => (a.id === appealId ? { ...a, status: newStatus } : a)));
    showToast(`ปรับสถานะคำร้อง #${appealId} เป็น "${newStatus}" แล้ว`);
  };

  const handleRemoveReportFromAppeal = async (appeal: Appeal) => {
    if (!window.confirm(`อนุมัติคำร้องและต้องการลบประวัติของ ${appeal.reportName} (บัญชี ${appeal.accountNumber}) ออกจากระบบ Blacklist หรือไม่?`)) return;
    await handleUpdateAppealStatus(appeal.id, "อนุมัติแก้ไข");
    const { error } = await supabase
      .from("reports")
      .delete()
      .eq("account_number", appeal.accountNumber);
    if (!error) {
      setReports(prev => prev.filter(r => r.accountNumber !== appeal.accountNumber));
      showToast(`อนุมัติและปลดรายชื่อบัญชี ${appeal.accountNumber} ออกจากระบบแล้ว`);
    }
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    showToast(`คัดลอก ${label} แล้ว: ${text}`);
  };

  const em = isAdmin && editMode;
  const canViewAppealStatus = Boolean(currentUser && isAdmin);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--color-bg)", display: "flex", flexDirection: "column", color: "var(--color-text)" }}>
      {/* ── TOAST NOTIFICATION ── */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 9999,
            backgroundColor: "#0f172a",
            color: "#f8fafc",
            padding: "12px 20px",
            borderRadius: 12,
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.25)",
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontSize: 14,
            fontWeight: 500,
            borderLeft: "4px solid var(--color-red)",
            animation: "fadeIn 0.25s ease",
          }}
        >
          <CanvasIcon name="bell" size={16} color="var(--color-red)" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── NAVBAR (FULL WIDTH EDGE-TO-EDGE) ── */}
      <nav style={{ backgroundColor: "#0f172a", position: "sticky", top: 0, zIndex: 60, boxShadow: "0 4px 20px -2px rgba(0,0,0,0.25)", width: "100%" }}>
        <div style={{ width: "100%", padding: "0 2rem", minHeight: 64, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          {/* Logo */}
          <div
            style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer", userSelect: "none" }}
            onClick={() => { setPage("home"); resetSearch(); }}
          >
            <img
              src="/icon-256x256.png"
              alt="Blacklist Seller Logo"
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                objectFit: "contain",
                flexShrink: 0,
                boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
              }}
            />
            <div>
              <E editMode={em} tag="div" style={{ color: "white", fontWeight: 800, fontSize: 16, letterSpacing: "0.02em", lineHeight: 1.1 }}>
                BLACKLIST SELLER
              </E>
              <E editMode={em} tag="div" style={{ color: "#94a3b8", fontSize: 11, fontWeight: 400, marginTop: 2 }}>
                ศูนย์กลางตรวจสอบและเตือนภัยคนโกงออนไลน์
              </E>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }} className="hidden-mobile">
            {([
              { key: "home", label: "หน้าหลัก" },
              { key: "search", label: "ตรวจสอบบัญชี/ผู้ขาย" },
              { key: "report", label: "แจ้งรายงานคนโกง" },
              { key: "appeal", label: "ยื่นอุทธรณ์" },
              { key: "about", label: "เกี่ยวกับเรา" },
            ] as const).filter(n => !isAdmin || n.key === "home" || n.key === "search").map(n => (
              <button
                key={n.key}
                onClick={() => setPage(n.key)}
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 13.5,
                  fontWeight: page === n.key ? 700 : 500,
                  transition: "all 0.15s ease",
                  backgroundColor: page === n.key ? "rgba(225, 29, 72, 0.9)" : "transparent",
                  color: page === n.key ? "white" : "#cbd5e1",
                }}
              >
                {n.label}
              </button>
            ))}

            {/* Admin Dashboard Link (Shown if Admin) */}
            {isAdmin && (
              <button
                onClick={() => setPage("admin")}
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: page === "admin" ? "none" : "1px solid rgba(59,130,246,0.4)",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 700,
                  backgroundColor: page === "admin" ? "#2563eb" : "rgba(37,99,235,0.15)",
                  color: page === "admin" ? "white" : "#60a5fa",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  marginLeft: 4,
                }}
              >
                <CanvasIcon name="shield" size={14} color={page === "admin" ? "white" : "#60a5fa"} />
                <span>แอดมิน Dashboard</span>
              </button>
            )}

            {/* EDIT MODE BUTTON: STRICTLY FOR ADMINS */}
            {isAdmin && (
              <button
                onClick={() => setEditMode(!em)}
                title="โหมดแก้ไขข้อความบนหน้าเว็บ (เปิดให้เฉพาะแอดมินเท่านั้น)"
                style={{
                  marginLeft: 6,
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: `1px solid ${em ? "#3b82f6" : "rgba(255,255,255,0.2)"}`,
                  backgroundColor: em ? "rgba(59,130,246,0.25)" : "rgba(255,255,255,0.05)",
                  color: em ? "#93c5fd" : "#94a3b8",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <CanvasIcon name="pencil" size={13} color={em ? "#93c5fd" : "#94a3b8"} />
                <span>{em ? "กำลังแก้ไข" : "โหมดแก้ไข"}</span>
              </button>
            )}

             {/* Auth Buttons: Sign In / Sign Up for Regular Users */}
            <div style={{ marginLeft: 8, borderLeft: "1px solid rgba(255,255,255,0.15)", paddingLeft: 12, display: "flex", alignItems: "center", gap: 8 }}>
              {currentUser ? (
                renderProfileMenu()
              ) : (
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => {
                      setAuthMode("login");
                      setAdminPortalMode(false);
                      setAuthModalOpen(true);
                    }}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 8,
                      border: "1px solid rgba(255,255,255,0.25)",
                      backgroundColor: "rgba(255,255,255,0.06)",
                      color: "#f1f5f9",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.15s",
                    }}
                  >
                    เข้าสู่ระบบ
                  </button>
                  <button
                    onClick={() => {
                      setAuthMode("register");
                      setAdminPortalMode(false);
                      setAuthModalOpen(true);
                    }}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 8,
                      border: "none",
                      backgroundColor: "var(--color-red)",
                      color: "white",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: "0 2px 8px rgba(225, 29, 72, 0.35)",
                    }}
                  >
                    สมัครสมาชิก
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile hamburger button */}
          <div className="show-mobile">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              style={{
                background: "rgba(255,255,255,0.1)",
                border: "none",
                color: "white",
                padding: "8px 12px",
                borderRadius: 8,
                fontSize: 16,
                cursor: "pointer",
              }}
            >
              ☰
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div style={{ backgroundColor: "#090d16", borderTop: "1px solid rgba(255,255,255,0.1)", padding: "14px 1.5rem" }}>
            {([
              { key: "home", label: "หน้าหลัก" },
              { key: "search", label: "ตรวจสอบบัญชี/ผู้ขาย" },
              { key: "report", label: "แจ้งรายงานคนโกง" },
              { key: "appeal", label: "ยื่นอุทธรณ์" },
              { key: "about", label: "เกี่ยวกับเรา" },
            ] as const).filter(n => !isAdmin || n.key === "home" || n.key === "search").map(n => (
              <div
                key={n.key}
                onClick={() => { setPage(n.key); setMobileMenuOpen(false); }}
                style={{
                  padding: "10px 0",
                  borderBottom: "1px solid rgba(255,255,255,0.06)",
                  color: page === n.key ? "var(--color-red)" : "white",
                  fontWeight: page === n.key ? 700 : 500,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                {n.label}
              </div>
            ))}

            {isAdmin && (
              <div
                onClick={() => { setPage("admin"); setMobileMenuOpen(false); }}
                style={{
                  padding: "10px 0",
                  borderBottom: "1px solid rgba(255,255,255,0.06)",
                  color: "#60a5fa",
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <CanvasIcon name="shield" size={14} color="#60a5fa" />
                <span>แอดมิน Dashboard</span>
              </div>
            )}

            <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
              {!currentUser ? (
                <>
                  <button
                    onClick={() => { setAuthMode("login"); setAuthModalOpen(true); setMobileMenuOpen(false); }}
                    style={{
                      flex: 1,
                      padding: "9px",
                      background: "rgba(255,255,255,0.08)",
                      border: "1px solid rgba(255,255,255,0.2)",
                      color: "white",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    เข้าสู่ระบบ
                  </button>
                  <button
                    onClick={() => { setAuthMode("register"); setAuthModalOpen(true); setMobileMenuOpen(false); }}
                    style={{
                      flex: 1,
                      padding: "9px",
                      background: "var(--color-red)",
                      border: "none",
                      color: "white",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    สมัครสมาชิก
                  </button>
                </>
              ) : (
                renderProfileMenu(true)
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Admin Edit Mode Banner */}
      {em && (
        <div
          style={{
            backgroundColor: "#eff6ff",
            borderBottom: "1px solid #bfdbfe",
            padding: "8px 16px",
            textAlign: "center",
            fontSize: 13,
            color: "#1d4ed8",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <CanvasIcon name="pencil" size={14} color="#1d4ed8" />
          <span>โหมดแก้ไขข้อความเปิดใช้งานอยู่ (Admin View)</span>
          <span style={{ fontSize: 12, color: "#60a5fa" }}>· คลิกข้อความบนหน้าจอเพื่อพิมพ์แก้ไขได้โดยตรง</span>
        </div>
      )}

      {/* ── HOME PAGE ── */}
      {page === "home" && (
        <main style={{ flex: 1 }}>
          {/* Hero Section */}
          <div
            style={{
              background: "linear-gradient(160deg, #0f172a 0%, #1e293b 60%, #0f172a 100%)",
              padding: "4rem 1.5rem 5rem",
              position: "relative",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div style={{ maxWidth: 940, margin: "0 auto", textAlign: "center" }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  backgroundColor: "rgba(225, 29, 72, 0.12)",
                  border: "1px solid rgba(225, 29, 72, 0.28)",
                  borderRadius: 9999,
                  padding: "6px 18px",
                  marginBottom: 22,
                }}
              >
                <span className="pulse-dot" style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "var(--color-red)", display: "inline-block" }} />
                <E editMode={em} tag="span" style={{ color: "#fda4af", fontSize: 13, fontWeight: 600 }}>
                  ฐานข้อมูล Realtime · มีรายงานสะสม {publicReports.length} รายการ (ตรวจสอบก่อนโอนเงิน)
                </E>
              </div>

              <E editMode={em} tag="h1" style={{ color: "white", fontSize: "clamp(2.1rem, 4.5vw, 3.2rem)", fontWeight: 800, lineHeight: 1.25, marginBottom: 16 }}>
                ศูนย์กลางตรวจสอบคนโกงและมิจฉาชีพออนไลน์
              </E>

              <E editMode={em} tag="p" style={{ color: "#94a3b8", fontSize: 16, marginBottom: 32, lineHeight: 1.7, maxWidth: 680, margin: "0 auto 32px" }}>
                เช็กประวัติก่อนโอนเงิน! ค้นหาด้วยเลขบัญชี พร้อมเพย์ วอลเล็ท ชื่อผู้ขาย หรือชื่อสิ่งของที่โดนโกง
              </E>

              {/* Main Hero Search Box */}
              <SearchBox
                query={searchQuery}
                setQuery={setSearchQuery}
                onSearch={() => doSearch()}
                searching={searching}
                onClear={resetSearch}
              />

              {/* Quick Category Chips */}
              <div style={{ marginTop: 24, display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 8 }}>
                <span style={{ fontSize: 12.5, color: "#94a3b8", marginRight: 4 }}>หมวดหมู่ยอดนิยม:</span>
                {[
                  "อาหารและเครื่องดื่ม",
                  "ของเล่นและโมเดลสะสม",
                  "โทรศัพท์และไอที",
                  "เสื้อผ้าและแฟชั่น",
                  "บัตรคอนเสิร์ตและตั๋ว",
                  "บัญชีเกมและไอเทม",
                ].map(cat => (
                  <button
                    key={cat}
                    onClick={() => handleQuickCategoryClick(cat)}
                    style={{
                      padding: "5px 12px",
                      borderRadius: 9999,
                      border: "1px solid rgba(255,255,255,0.15)",
                      backgroundColor: "rgba(255,255,255,0.06)",
                      color: "#e2e8f0",
                      fontSize: 12,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLButtonElement).style.backgroundColor = "rgba(255,255,255,0.15)";
                      (e.currentTarget as HTMLButtonElement).style.borderColor = "#94a3b8";
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLButtonElement).style.backgroundColor = "rgba(255,255,255,0.06)";
                      (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.15)";
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div style={{ backgroundColor: "white", borderBottom: "1px solid var(--color-border)", padding: "0 1.5rem" }}>
            <div style={{ maxWidth: 1100, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
              {[
                {
                  iconName: "shield" as IconName,
                  value: publicReports.length.toLocaleString(),
                  label: "รายงานในระบบ",
                  color: "#e11d48",
                  bg: "#fff1f2",
                },
                {
                  iconName: "warning" as IconName,
                  value: publicTotalReportsCount.toLocaleString(),
                  label: "ครั้งที่ถูกร้องเรียน",
                  color: "#ea580c",
                  bg: "#fff7ed",
                },
                {
                  iconName: "money" as IconName,
                  value: `฿${publicTotalDamage.toLocaleString()}`,
                  label: "มูลค่าความเสียหาย",
                  color: "#dc2626",
                  bg: "#fef2f2",
                },
                {
                  iconName: "scale" as IconName,
                  value: appeals.length.toString(),
                  label: "คำร้องอุทธรณ์",
                  color: "#2563eb",
                  bg: "#eff6ff",
                },
              ].map((s, i) => (
                <div key={i} style={{ padding: "26px 16px", textAlign: "center", borderRight: i < 3 ? "1px solid var(--color-border)" : "none" }}>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: s.bg,
                      marginBottom: 8,
                    }}
                  >
                    <CanvasIcon name={s.iconName} size={24} color={s.color} />
                  </div>
                  <E editMode={em} tag="div" style={{ fontSize: "1.75rem", fontWeight: 800, color: s.color, lineHeight: 1.15 }}>
                    {s.value}
                  </E>
                  <E editMode={em} tag="div" style={{ fontSize: 13, color: "#64748b", marginTop: 4, fontWeight: 600 }}>
                    {s.label}
                  </E>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Reports Section (Single column 1-by-1 list) */}
          <div style={{ maxWidth: 1040, margin: "0 auto", padding: "3.5rem 1.5rem" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 4, height: 28, backgroundColor: "var(--color-red)", borderRadius: 2 }} />
                <div>
                  <E editMode={em} tag="h2" style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--color-text)", margin: 0 }}>
                    รายงานคนโกงล่าสุด
                  </E>
                  <div style={{ fontSize: 13, color: "var(--color-muted)", marginTop: 2 }}>
                    รายการเรียงลงมาทีละรายการตามลำดับ คลิกเพื่อดูรายละเอียดและคัดลอกข้อมูลการชำระเงิน
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={() => setPage("report")}
                  style={{
                    fontSize: 13.5,
                    color: "white",
                    backgroundColor: "var(--color-red)",
                    border: "none",
                    borderRadius: 8,
                    padding: "9px 18px",
                    cursor: "pointer",
                    fontWeight: 700,
                    boxShadow: "0 2px 8px rgba(225, 29, 72, 0.3)",
                  }}
                >
                  + แจ้งรายงานคนโกง
                </button>
                <button
                  onClick={() => { setSearchResults(null); setPage("search"); }}
                  style={{
                    fontSize: 13.5,
                    color: "var(--color-text)",
                    backgroundColor: "white",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    padding: "9px 16px",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  ดูทั้งหมด ({publicReports.length}) →
                </button>
              </div>
            </div>

            {/* SINGLE COLUMN 1-BY-1 LIST */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {publicReports.slice(0, 8).map((r, i) => (
                <ReportCard
                  key={r.id}
                  report={r}
                  editMode={em}
                  delay={i * 35}
                  onClick={() => setSelectedReport(r)}
                  onCopyAccount={() => handleCopyText(r.accountNumber, "ข้อมูลการชำระเงิน")}
                  layout="row"
                />
              ))}
            </div>
          </div>

          {/* 4 Steps Guide */}
          <div style={{ backgroundColor: "white", borderTop: "1px solid var(--color-border)", padding: "4rem 1.5rem" }}>
            <div style={{ maxWidth: 1040, margin: "0 auto" }}>
              <div style={{ textAlign: "center", marginBottom: 36 }}>
                <E editMode={em} tag="h2" style={{ fontSize: "1.6rem", fontWeight: 800, margin: 0 }}>
                  4 ขั้นตอนป้องกันภัยการซื้อขายออนไลน์
                </E>
                <p style={{ color: "var(--color-muted)", fontSize: 14, marginTop: 6 }}>
                  ตรวจสอบให้ชัวร์ก่อนโอนเงิน ปลอดภัยทั้งผู้ซื้อและผู้ขาย
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 20 }}>
                {[
                  { step: "01", title: "ค้นหาข้อมูลผู้ขาย", desc: "นำเลขบัญชี พร้อมเพย์ วอลเล็ท หรือชื่อผู้ขายมาค้นหาก่อนตัดสินใจโอนเงิน" },
                  { step: "02", title: "ตรวจสอบผลประวัติ", desc: "ดูจำนวนครั้งที่ถูกร้องเรียน ยอดความเสียหาย และประเภทสิ่งของที่โดนโกง" },
                  { step: "03", title: "แจ้งรายงานคนโกง", desc: "หากตกเป็นเหยื่อ สมัครสมาชิกหรือเข้าสู่ระบบและรายงานข้อมูลพร้อมหลักฐาน" },
                  { step: "04", title: "ยื่นอุทธรณ์หากบริสุทธิ์", desc: "เปิดโอกาสให้ผู้ถูกกล่าวหาชี้แจงและส่งหลักฐานความบริสุทธิ์ให้แอดมินตรวจสอบ" },
                ].map(s => (
                  <div
                    key={s.step}
                    style={{
                      backgroundColor: "var(--color-bg)",
                      borderRadius: 14,
                      padding: "1.75rem",
                      border: "1px solid var(--color-border)",
                      position: "relative",
                    }}
                  >
                    <div style={{ fontSize: "2.4rem", fontWeight: 900, color: "rgba(15,23,42,0.08)", lineHeight: 1 }}>
                      {s.step}
                    </div>
                    <E editMode={em} tag="div" style={{ fontWeight: 800, fontSize: 16, marginTop: 12, marginBottom: 8, color: "var(--color-navy)" }}>
                      {s.title}
                    </E>
                    <E editMode={em} tag="div" style={{ fontSize: 13, color: "var(--color-muted)", lineHeight: 1.65 }}>
                      {s.desc}
                    </E>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ── SEARCH PAGE ── */}
      {page === "search" && (
        <main style={{ maxWidth: 1180, margin: "0 auto", padding: "2.5rem 1.5rem", width: "100%", flex: 1 }}>
          <div style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                <div style={{ width: 4, height: 24, backgroundColor: "var(--color-red)", borderRadius: 2 }} />
                <E editMode={em} tag="h1" style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0 }}>
                  ตรวจสอบบัญชี / ผู้ขาย
                </E>
              </div>
              <E editMode={em} tag="p" style={{ color: "var(--color-muted)", fontSize: 14, margin: "4px 0 0" }}>
                ค้นหาข้อมูลคนโกงในระบบ ({publicReports.length} รายการ) ทั้งข้อมูลการชำระเงิน และประเภทสิ่งของที่โดนโกง
              </E>
            </div>
            <button
              onClick={() => setPage("report")}
              style={{
                padding: "9px 20px",
                backgroundColor: "var(--color-red)",
                color: "white",
                border: "none",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13.5,
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(225, 29, 72, 0.25)",
              }}
            >
              + แจ้งรายงานคนโกง
            </button>
          </div>

          {/* Search Box & Advanced Filters */}
          <div
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              border: "1px solid var(--color-border)",
              padding: "1.75rem",
              marginBottom: 28,
              boxShadow: "0 4px 20px -2px rgba(0,0,0,0.03)",
            }}
          >
            <SearchBox
              query={searchQuery}
              setQuery={setSearchQuery}
              onSearch={() => doSearch()}
              searching={searching}
              onClear={resetSearch}
            />

            {/* Quick Category Chips */}
            <div style={{ marginTop: 16, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--color-muted)", marginRight: 4 }}>
                หมวดหมู่อย่างย่อ:
              </span>
              {categories.slice(0, 7).map(c => (
                <button
                  key={c}
                  onClick={() => handleQuickCategoryClick(c)}
                  className={`tag-chip ${searchFilterCategory === c ? "active" : ""}`}
                >
                  {c}
                </button>
              ))}
            </div>

            {/* Filter Dropdowns: Payment, Category, Sort */}
            <div
              style={{
                marginTop: 18,
                paddingTop: 16,
                borderTop: "1px solid var(--color-border)",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 14,
              }}
            >
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 6 }}>
                  ช่องทางการชำระเงิน
                </label>
                <select
                  value={searchFilterPayment}
                  onChange={e => {
                    const payment = e.target.value;
                    setSearchFilterPayment(payment);
                    doSearch(undefined, undefined, payment);
                  }}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid var(--color-border2)",
                    fontSize: 13,
                    backgroundColor: "var(--color-bg)",
                    outline: "none",
                  }}
                >
                  {payments.map(p => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 6 }}>
                  ประเภทสิ่งของที่โดนโกง
                </label>
                <select
                  value={searchFilterCategory}
                  onChange={e => {
                    const category = e.target.value;
                    setSearchFilterCategory(category);
                    doSearch(undefined, category);
                  }}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid var(--color-border2)",
                    fontSize: 13,
                    backgroundColor: "var(--color-bg)",
                    outline: "none",
                  }}
                >
                  {categories.map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 6 }}>
                  เรียงลำดับตาม
                </label>
                <select
                  value={searchSortBy}
                  onChange={e => {
                    const sort = e.target.value as "latest" | "amount" | "times";
                    setSearchSortBy(sort);
                    doSearch(undefined, undefined, undefined, sort);
                  }}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid var(--color-border2)",
                    fontSize: 13,
                    backgroundColor: "var(--color-bg)",
                    outline: "none",
                  }}
                >
                  <option value="latest">รายการล่าสุด</option>
                  <option value="amount">ยอดความเสียหายสูงสุด</option>
                  <option value="times">จำนวนครั้งรายงานสูงสุด</option>
                </select>
              </div>

              <div style={{ display: "flex", alignItems: "flex-end" }}>
                <button
                  onClick={resetSearch}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid var(--color-border2)",
                    backgroundColor: "var(--color-bg)",
                    color: "var(--color-muted)",
                    fontSize: 13,
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  ล้างตัวกรองทั้งหมด
                </button>
              </div>
            </div>
          </div>

          {/* Loading Indicator */}
          {searching && (
            <div style={{ textAlign: "center", padding: "4rem 2rem", color: "var(--color-muted)" }}>
              <div style={{ marginBottom: 12 }} className="pulse-dot">
                <CanvasIcon name="search" size={42} color="var(--color-red)" />
              </div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>กำลังค้นหาในฐานข้อมูล...</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>สแกนตามเลขบัญชี/พร้อมเพย์ ชื่อผู้ขาย และสิ่งของที่โดนโกง</div>
            </div>
          )}

          {/* Search Results Display */}
          {searchResults !== null && !searching && (
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
                <div style={{ fontSize: 14, color: "var(--color-muted)" }}>
                  ผลการค้นหา: พบ{" "}
                  <strong style={{ color: searchResults.length > 0 ? "var(--color-red)" : "var(--color-green)", fontSize: 16 }}>
                    {searchResults.length}
                  </strong>{" "}
                  รายการ
                </div>
                <button
                  onClick={resetSearch}
                  style={{ fontSize: 13, color: "#475569", background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}
                >
                  แสดงรายงานทั้งหมด ({publicReports.length})
                </button>
              </div>

              {searchResults.length === 0 ? (
                <div
                  style={{
                    backgroundColor: "white",
                    borderRadius: 16,
                    border: "1px solid var(--color-border)",
                    padding: "4rem 2rem",
                    textAlign: "center",
                  }}
                >
                  <div style={{ marginBottom: 14 }}>
                    <CanvasIcon name="check" size={46} color="var(--color-green)" />
                  </div>
                  <E editMode={em} tag="div" style={{ fontWeight: 800, fontSize: 18, color: "var(--color-green)", marginBottom: 6 }}>
                    ยังไม่พบประวัติการร้องเรียนในระบบ
                  </E>
                  <E editMode={em} tag="div" style={{ fontSize: 14, color: "var(--color-muted)", maxWidth: 520, margin: "0 auto 20px", lineHeight: 1.6 }}>
                    ข้อมูลที่คุณค้นหายังไม่มีรายงานคนโกงในระบบ แต่โปรดใช้ความระมัดระวังและตรวจสอบชื่อบัญชีก่อนทำธุรกรรมเสมอ
                  </E>
                  <button
                    onClick={() => setPage("report")}
                    style={{
                      padding: "10px 22px",
                      backgroundColor: "var(--color-navy)",
                      color: "white",
                      border: "none",
                      borderRadius: 8,
                      fontSize: 13.5,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    หากคุณถูกบุคคลนี้โกง แจ้งรายงานคลิกที่นี่
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {searchResults.map((r, i) => (
                    <ReportCard
                      key={r.id}
                      report={r}
                      editMode={em}
                      delay={i * 30}
                      onClick={() => setSelectedReport(r)}
                      onCopyAccount={() => handleCopyText(r.accountNumber, "ข้อมูลการชำระเงิน")}
                      layout="row"
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Default List */}
          {searchResults === null && !searching && (
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 4, height: 20, backgroundColor: "var(--color-navy)", borderRadius: 2 }} />
                  <E editMode={em} tag="h2" style={{ fontSize: "1.15rem", fontWeight: 800, margin: 0 }}>
                    รายงานคนโกงทั้งหมดในระบบ ({publicReports.length} รายการ)
                  </E>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {publicReports.map((r, i) => (
                  <ReportCard
                    key={r.id}
                    report={r}
                    editMode={em}
                    delay={i * 25}
                    onClick={() => setSelectedReport(r)}
                    onCopyAccount={() => handleCopyText(r.accountNumber, "ข้อมูลการชำระเงิน")}
                    layout="row"
                  />
                ))}
              </div>
            </div>
          )}
        </main>
      )}

      {/* ── REPORT PAGE ── */}
      {page === "report" && (
        <main style={{ maxWidth: 760, margin: "0 auto", padding: "2.5rem 1.5rem", width: "100%", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <div style={{ width: 4, height: 28, backgroundColor: "var(--color-red)", borderRadius: 2 }} />
            <E editMode={em} tag="h1" style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0 }}>
              แจ้งรายงานคนโกง / บัญชีมิจฉาชีพ
            </E>
          </div>
          <E editMode={em} tag="p" style={{ color: "var(--color-muted)", fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
            ร่วมเป็นหูเป็นตาเพื่อสังคมออนไลน์ที่ปลอดภัย กรุณากรอกข้อมูลตามความเป็นจริงพร้อมระบุสิ่งของที่โดนโกง (เช่น อาหาร, ของเล่น, เสื้อผ้า)
          </E>

          {submitted ? (
            <div
              style={{
                backgroundColor: "white",
                border: "1px solid #86efac",
                borderRadius: 16,
                padding: "3.5rem 2rem",
                textAlign: "center",
                boxShadow: "0 10px 30px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ marginBottom: 16 }}>
                <CanvasIcon name="check" size={54} color="#16a34a" />
              </div>
              <div style={{ fontWeight: 800, fontSize: 20, color: "#16a34a", marginBottom: 8 }}>
                บันทึกรายงานของคุณเรียบร้อยแล้ว!
              </div>
              <div style={{ fontSize: 14, color: "#475569", maxWidth: 500, margin: "0 auto 24px", lineHeight: 1.6 }}>
                ข้อมูลได้ถูกเพิ่มเข้าสู่ฐานข้อมูลระบบ Blacklist Seller เพื่อให้ผู้ใช้อื่นสามารถตรวจสอบได้ทันที
              </div>
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                {newlyCreatedReportId && (
                  <button
                    onClick={() => {
                      const found = reports.find(r => r.id === newlyCreatedReportId);
                      if (found) setSelectedReport(found);
                    }}
                    style={{
                      padding: "10px 22px",
                      backgroundColor: "var(--color-navy)",
                      color: "white",
                      border: "none",
                      borderRadius: 8,
                      fontWeight: 700,
                      fontSize: 14,
                      cursor: "pointer",
                    }}
                  >
                    ดูรายงานที่เพิ่งสร้าง
                  </button>
                )}
                <button
                  onClick={handleCreateAnotherReport}
                  style={{
                    padding: "10px 20px",
                    backgroundColor: "var(--color-surface2)",
                    color: "var(--color-text)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  + แจ้งรายงานคนอื่นเพิ่มเติม
                </button>
                <button
                  onClick={() => setPage("search")}
                  style={{
                    padding: "10px 20px",
                    backgroundColor: "var(--color-red)",
                    color: "white",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  ไปหน้ารายการค้นหา
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                backgroundColor: "white",
                borderRadius: 16,
                border: "1px solid var(--color-border)",
                padding: "2.25rem",
                display: "flex",
                flexDirection: "column",
                gap: 20,
                boxShadow: "0 4px 20px -2px rgba(0,0,0,0.03)",
              }}
            >
              {/* Account Status / Log In Banner */}
              <div
                style={{
                  backgroundColor: currentUser ? "#f0fdf4" : "#eff6ff",
                  border: `1px solid ${currentUser ? "#86efac" : "#bfdbfe"}`,
                  borderRadius: 12,
                  padding: "14px 18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, color: currentUser ? "#166534" : "#1e40af", display: "flex", alignItems: "center", gap: 6 }}>
                    <CanvasIcon name={currentUser ? "check" : "user"} size={16} color={currentUser ? "#166534" : "#1e40af"} />
                    <span>{currentUser ? `เข้าสู่ระบบแล้ว: ${currentUser.fullName || currentUser.email}` : "ต้องเข้าสู่ระบบหรือสมัครสมาชิกก่อนส่งข้อมูล"}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--color-muted)", marginTop: 3 }}>
                    {currentUser
                      ? "คุณสามารถกรอกข้อมูลและกดส่งรายงานได้ทันที"
                      : "เพื่อป้องกันการกลั่นแกล้งหรือใส่ร้ายผู้อื่น กรุณาเข้าสู่ระบบก่อนส่งรายงาน"}
                  </div>
                </div>
                {!currentUser && (
                  <button
                    onClick={() => {
                      setAuthMode("login");
                      setAuthModalOpen(true);
                    }}
                    style={{
                      padding: "8px 18px",
                      borderRadius: 8,
                      border: "none",
                      backgroundColor: "#2563eb",
                      color: "white",
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    เข้าสู่ระบบ / สมัครสมาชิก
                  </button>
                )}
              </div>

              {/* Form Inputs */}
              <FormField
                label="ชื่อ-นามสกุลผู้โกง หรือชื่อร้านค้า *"
                value={reportForm.name}
                onChange={v => setReportForm(f => ({ ...f, name: v }))}
                placeholder="เช่น นายกิตติศักดิ์ เจริญผล หรือ เพจซีฟู้ดเดลิเวอรี่"
              />

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
                <div>
                  <label style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text)", display: "block", marginBottom: 6 }}>
                    การชำระเงิน (ธนาคาร / พร้อมเพย์ / วอลเล็ท) *
                  </label>
                  <select
                    value={reportForm.payment}
                    onChange={e => setReportForm(f => ({ ...f, payment: e.target.value }))}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid var(--color-border2)",
                      borderRadius: 8,
                      fontSize: 14,
                      backgroundColor: "var(--color-bg)",
                      color: "var(--color-text)",
                      outline: "none",
                    }}
                  >
                    <option value="" disabled>เลือกช่องทางการชำระเงิน</option>
                    {payments.filter(p => p !== "ทุกช่องทางชำระเงิน").map(p => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <FormField
                  label="เลขที่บัญชี / พร้อมเพย์ / วอลเล็ท *"
                  value={reportForm.accountNumber}
                  onChange={v => setReportForm(f => ({ ...f, accountNumber: v }))}
                  placeholder="เช่น 092-1-84729-1 หรือ 0829384711"
                />
              </div>

              {/* Category & Item Detail */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
                <div>
                  <label style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text)", display: "block", marginBottom: 6 }}>
                    ประเภทสิ่งของที่โดนโกง (เช่น อาหาร, ของเล่น, เสื้อผ้า) *
                  </label>
                  <select
                    value={reportForm.category}
                    onChange={e => setReportForm(f => ({ ...f, category: e.target.value }))}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid var(--color-border2)",
                      borderRadius: 8,
                      fontSize: 14,
                      backgroundColor: "var(--color-bg)",
                      color: "var(--color-text)",
                      outline: "none",
                    }}
                  >
                    <option value="" disabled>เลือกประเภทสิ่งของ</option>
                    {categories.filter(c => c !== "ทุกประเภท").map(c => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <FormField
                  label="รายละเอียดประเภทของ (เช่น สาเหตุ) *"
                  value={reportForm.itemDetail}
                  onChange={v => setReportForm(f => ({ ...f, itemDetail: v }))}
                  placeholder="เช่น ตัวอย่าง: สินค้า, ของใช้"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
                <FormField
                  label="ยอดความเสียหาย (บาท) *"
                  value={reportForm.amount}
                  onChange={v => setReportForm(f => ({ ...f, amount: v }))}
                  placeholder="เช่น 1500"
                  type="number"
                />
                <FormField
                  label="เลขบัตรประชาชน 13 หลักของผู้โกง (ถ้าทราบ)"
                  value={reportForm.idcard}
                  onChange={v => setReportForm(f => ({ ...f, idcard: v }))}
                  placeholder="เช่น 1-1004-99238-12-1"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
                <FormField
                  label="เบอร์โทรศัพท์ผู้โกง (ถ้ามี)"
                  value={reportForm.phone}
                  onChange={v => setReportForm(f => ({ ...f, phone: v }))}
                  placeholder="เช่น 089-123-4567"
                />
                <FormField
                  label="ลิงก์หลักฐาน / โพสต์ / เพจที่หลอกลวง (ถ้ามี)"
                  value={reportForm.evidenceUrl}
                  onChange={v => setReportForm(f => ({ ...f, evidenceUrl: v }))}
                  placeholder="เช่น https://facebook.com/fake-page"
                />
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text)", display: "block", marginBottom: 6 }}>
                  รายละเอียดเหตุการณ์ที่ถูกโกง *
                </label>
                <textarea
                  value={reportForm.detail}
                  onChange={e => setReportForm(f => ({ ...f, detail: e.target.value }))}
                  placeholder="อธิบายเหตุการณ์ เช่น สั่งซื้ออาหารอะไร ตกลงกันในแชทอย่างไร เมื่อโอนเงินแล้วทำไมไม่ส่งของ..."
                  rows={5}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: "1px solid var(--color-border2)",
                    borderRadius: 8,
                    fontSize: 14,
                    resize: "vertical",
                    outline: "none",
                    backgroundColor: "var(--color-bg)",
                    color: "var(--color-text)",
                    lineHeight: 1.6,
                  }}
                />
              </div>

              <div
                style={{
                  backgroundColor: "#fffbeb",
                  borderRadius: 8,
                  padding: "12px 16px",
                  fontSize: 13,
                  color: "#92400e",
                  border: "1px solid #fde68a",
                  lineHeight: 1.6,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                }}
              >
                <CanvasIcon name="warning" size={18} color="#92400e" style={{ marginTop: 2 }} />
                <span>
                  <strong>ข้อควรระวัง:</strong> การแจ้งข้อมูลเท็จหรือแกล้งใส่ร้ายผู้อื่นมีความผิดตาม พ.ร.บ. คอมพิวเตอร์ และประมวลกฎหมายอาญา กรุณาตรวจสอบข้อมูลให้ถูกต้องตามความเป็นจริง
                </span>
              </div>

              <button
                onClick={submitReport}
                style={{
                  padding: "14px",
                  backgroundColor: currentUser ? "var(--color-red)" : "var(--color-navy)",
                  color: "white",
                  border: "none",
                  borderRadius: 10,
                  fontWeight: 800,
                  fontSize: 15,
                  cursor: "pointer",
                  boxShadow: "0 4px 14px rgba(225, 29, 72, 0.25)",
                  transition: "all 0.15s ease",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <CanvasIcon name={currentUser ? "check" : "user"} size={18} color="white" />
                <span>{currentUser ? "ส่งข้อมูลรายงานคนโกงเข้าสู่ระบบ" : "เข้าสู่ระบบก่อนส่งรายงาน"}</span>
              </button>
            </div>
          )}
        </main>
      )}

      {/* ── APPEAL PAGE ── */}
      {page === "appeal" && (
        <main style={{ maxWidth: 860, margin: "0 auto", padding: "2.5rem 1.5rem", width: "100%", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <div style={{ width: 4, height: 28, backgroundColor: "var(--color-blue)", borderRadius: 2 }} />
            <E editMode={em} tag="h1" style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0 }}>
              ศูนย์ยื่นคำร้องอุทธรณ์ข้อมูล
            </E>
          </div>
          <E editMode={em} tag="p" style={{ color: "var(--color-muted)", fontSize: 14, marginBottom: 20 }}>
            หากท่านพบว่าข้อมูลในระบบไม่ถูกต้อง หรือมีการชดเชยค่าเสียหายและปรับความเข้าใจเรียบร้อยแล้ว สามารถยื่นคำร้องเพื่อให้แอดมินตรวจสอบและปลดรายชื่อได้
          </E>

          {/* Subtabs */}
          <div style={{ display: "flex", gap: 8, marginBottom: 22, borderBottom: "1px solid var(--color-border)", paddingBottom: 10 }}>
            <button
              onClick={() => setAppealTab("form")}
              style={{
                padding: "8px 18px",
                borderRadius: 8,
                border: "none",
                backgroundColor: appealTab === "form" ? "#2563eb" : "var(--color-surface2)",
                color: appealTab === "form" ? "white" : "var(--color-muted)",
                fontWeight: 700,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              ยื่นคำร้องใหม่
            </button>
            {canViewAppealStatus && (
              <button
                onClick={() => setAppealTab("list")}
                style={{
                  padding: "8px 18px",
                  borderRadius: 8,
                  border: "none",
                  backgroundColor: appealTab === "list" ? "#2563eb" : "var(--color-surface2)",
                  color: appealTab === "list" ? "white" : "var(--color-muted)",
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                ตรวจสอบสถานะคำร้องอุทธรณ์ ({appeals.length})
              </button>
            )}
          </div>

          {(!canViewAppealStatus || appealTab === "form") && (
            <>
              {appealSubmitted ? (
                <div
                  style={{
                    backgroundColor: "white",
                    border: "1px solid #86efac",
                    borderRadius: 16,
                    padding: "3rem 2rem",
                    textAlign: "center",
                  }}
                >
                  <div style={{ marginBottom: 14 }}>
                    <CanvasIcon name="inbox" size={48} color="#16a34a" />
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 20, color: "#16a34a", marginBottom: 8 }}>
                    ส่งคำร้องอุทธรณ์เข้าสู่ระบบเรียบร้อยแล้ว
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", maxWidth: 500, margin: "0 auto 24px", lineHeight: 1.6 }}>
                    แอดมินจะตรวจสอบหลักฐานข้อเท็จจริงตามขั้นตอน และจะดำเนินการตามข้อมูลที่ยื่นเข้ามา
                  </div>
                  <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
                    {canViewAppealStatus && (
                      <button
                        onClick={() => { setAppealSubmitted(false); setAppealTab("list"); }}
                        style={{
                          padding: "10px 22px",
                          backgroundColor: "#2563eb",
                          color: "white",
                          border: "none",
                          borderRadius: 8,
                          fontWeight: 700,
                          fontSize: 14,
                          cursor: "pointer",
                        }}
                      >
                        ดูรายการคำร้อง ({appeals.length})
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setAppealSubmitted(false);
                        setAppealForm({ reportName: "", accountNumber: "", reason: appealReasons[0] ?? "", detail: "", evidence: "", contact: "" });
                      }}
                      style={{
                        padding: "10px 18px",
                        backgroundColor: "var(--color-surface2)",
                        color: "var(--color-text)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 8,
                        fontWeight: 600,
                        fontSize: 14,
                        cursor: "pointer",
                      }}
                    >
                      ยื่นคำร้องอื่นเพิ่ม
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    backgroundColor: "white",
                    borderRadius: 16,
                    border: "1px solid var(--color-border)",
                    padding: "2rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: 18,
                  }}
                >
                  <FormField
                    label="ชื่อ-นามสกุล หรือชื่อร้านที่ถูกแจ้งในระบบ *"
                    value={appealForm.reportName}
                    onChange={v => setAppealForm(f => ({ ...f, reportName: v }))}
                    placeholder="ระบุชื่อตามที่ปรากฏในระบบค้นหา"
                  />

                  <FormField
                    label="เลขที่บัญชี / พร้อมเพย์ที่ต้องการยื่นอุทธรณ์ *"
                    value={appealForm.accountNumber}
                    onChange={v => setAppealForm(f => ({ ...f, accountNumber: v }))}
                    placeholder="กรอกเลขที่บัญชีที่ถูกแจ้ง"
                  />

                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text)", display: "block", marginBottom: 6 }}>
                      เหตุผลในการขออุทธรณ์ *
                    </label>
                    <select
                      value={appealForm.reason}
                      onChange={e => setAppealForm(f => ({ ...f, reason: e.target.value }))}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid var(--color-border2)",
                        borderRadius: 8,
                        fontSize: 14,
                        backgroundColor: "var(--color-bg)",
                        color: "var(--color-text)",
                        outline: "none",
                      }}
                    >
                      {appealReasons.map(r => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </div>

                  <FormField
                    label="ช่องทางติดต่อกลับ (เบอร์โทรศัพท์ / อีเมล / Line ID) *"
                    value={appealForm.contact}
                    onChange={v => setAppealForm(f => ({ ...f, contact: v }))}
                    placeholder="ระบุช่องทางที่เจ้าหน้าที่สามารถติดต่อได้"
                  />

                  <FormField
                    label="ลิงก์หลักฐานความบริสุทธิ์ (สลิปโอนคืน / แชท / ใบแจ้งความ)"
                    value={appealForm.evidence}
                    onChange={v => setAppealForm(f => ({ ...f, evidence: v }))}
                    placeholder="กรอกลิงก์หลักฐาน เช่น ลิงก์ Google Drive หรือรูปภาพ"
                  />

                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text)", display: "block", marginBottom: 6 }}>
                      รายละเอียดคำร้องและข้อเท็จจริง *
                    </label>
                    <textarea
                      value={appealForm.detail}
                      onChange={e => setAppealForm(f => ({ ...f, detail: e.target.value }))}
                      placeholder="อธิบายข้อเท็จจริง เช่น มีการตกลงคืนเงินแล้วอย่างไร หรือถูกแอบอ้างสวมสิทธิ์อย่างไร..."
                      rows={5}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid var(--color-border2)",
                        borderRadius: 8,
                        fontSize: 14,
                        resize: "vertical",
                        outline: "none",
                        backgroundColor: "var(--color-bg)",
                        color: "var(--color-text)",
                        lineHeight: 1.6,
                      }}
                    />
                  </div>

                  <button
                    onClick={submitAppeal}
                    style={{
                      padding: "14px",
                      backgroundColor: "#2563eb",
                      color: "white",
                      border: "none",
                      borderRadius: 8,
                      fontWeight: 800,
                      fontSize: 15,
                      cursor: "pointer",
                    }}
                  >
                    ส่งคำร้องอุทธรณ์ให้เจ้าหน้าที่พิจารณา
                  </button>
                </div>
              )}
            </>
          )}

          {/* Appeal Status List */}
          {canViewAppealStatus && appealTab === "list" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {appeals.length === 0 ? (
                <div style={{ backgroundColor: "white", padding: "3rem", borderRadius: 14, textAlign: "center", border: "1px solid var(--color-border)" }}>
                  <div style={{ marginBottom: 10 }}>
                    <CanvasIcon name="inbox" size={40} color="var(--color-muted)" />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>ยังไม่มีประวัติการยื่นอุทธรณ์ในระบบ</div>
                  <button
                    onClick={() => setAppealTab("form")}
                    style={{ marginTop: 12, padding: "8px 16px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 13 }}
                  >
                    ยื่นคำร้องใหม่
                  </button>
                </div>
              ) : (
                appeals.map(ap => (
                  <div key={ap.id} style={{ backgroundColor: "white", borderRadius: 12, border: "1px solid var(--color-border)", padding: "1.3rem 1.5rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 16 }}>{ap.reportName}</div>
                        <div style={{ fontSize: 13, color: "var(--color-muted)", marginTop: 2 }}>
                          บัญชี: {ap.accountNumber} · วันที่ยื่น: {ap.date}
                        </div>
                      </div>
                      <span
                        style={{
                          padding: "4px 12px",
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 700,
                          backgroundColor:
                            ap.status === "อนุมัติแก้ไข"
                              ? "#dcfce7"
                              : ap.status === "ปฏิเสธ"
                              ? "#fee2e2"
                              : ap.status === "กำลังตรวจสอบ"
                              ? "#fef3c7"
                              : "#eff6ff",
                          color:
                            ap.status === "อนุมัติแก้ไข"
                              ? "#15803d"
                              : ap.status === "ปฏิเสธ"
                              ? "#b91c1c"
                              : ap.status === "กำลังตรวจสอบ"
                              ? "#b45309"
                              : "#1d4ed8",
                        }}
                      >
                        {ap.status}
                      </span>
                    </div>

                    <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 8, padding: "10px 14px", marginTop: 8, fontSize: 13, lineHeight: 1.6 }}>
                      <div style={{ fontWeight: 700, color: "#1e40af", marginBottom: 2 }}>เหตุผล: {ap.reason}</div>
                      <div>{ap.detail}</div>
                      {ap.evidence && (
                        <div style={{ marginTop: 6, fontSize: 12 }}>
                          หลักฐาน:{" "}
                          <a href={ap.evidence} target="_blank" rel="noreferrer" style={{ color: "#2563eb", textDecoration: "underline" }}>
                            {ap.evidence}
                          </a>
                        </div>
                      )}
                      {ap.contact && (
                        <div style={{ marginTop: 4, fontSize: 12, color: "var(--color-muted)" }}>
                          ช่องทางติดต่อ: {ap.contact}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      )}

      {/* ── ABOUT PAGE ── */}
      {page === "about" && (
        <main style={{ maxWidth: 840, margin: "0 auto", padding: "2.5rem 1.5rem", width: "100%", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
            <div style={{ width: 4, height: 28, backgroundColor: "var(--color-navy)", borderRadius: 2 }} />
            <E editMode={em} tag="h1" style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0 }}>
              เกี่ยวกับ Blacklist Seller
            </E>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {[
              {
                title: "วัตถุประสงค์โครงการ",
                iconName: "target" as IconName,
                content:
                  "Blacklist Seller จัดทำขึ้นเพื่อเป็นศูนย์กลางช่วยเหลือสังคมในการตรวจสอบประวัติผู้ขายและข้อมูลการชำระเงินก่อนตัดสินใจซื้อขายออนไลน์ เพื่อลดความเสียหายจากมิจฉาชีพในยุคดิจิทัล",
              },
              {
                title: "ข้อจำกัดความรับผิดชอบ (Disclaimer)",
                iconName: "scale" as IconName,
                content:
                  "เว็บไซต์นี้ไม่ใช่หน่วยงานของรัฐ ไม่ใช่ศาล และไม่มีอำนาจทางกฎหมาย ข้อมูลที่แสดงผลเป็นข้อมูลที่ได้รับแจ้งจากประชาชนผู้ใช้งาน หากมีข้อผิดพลาดสามารถใช้ระบบยื่นอุทธรณ์เพื่อตรวจสอบแก้ไขได้ตลอดเวลา",
              },
              {
                title: "ความปลอดภัยและความเป็นส่วนตัว",
                iconName: "lock" as IconName,
                content:
                  "เราให้ความสำคัญกับข้อมูลส่วนบุคคล มีการยืนยันตัวตนและการเข้าสู่ระบบก่อนการรายงานเพื่อป้องกันการกลั่นแกล้ง และมีแอดมินดูแลตรวจสอบอย่างสม่ำเสมอ",
              },
            ].map(s => (
              <div
                key={s.title}
                style={{
                  backgroundColor: "white",
                  borderRadius: 14,
                  border: "1px solid var(--color-border)",
                  padding: "1.5rem 1.75rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <CanvasIcon name={s.iconName} size={22} color="var(--color-navy)" />
                  <E editMode={em} tag="h3" style={{ fontWeight: 800, fontSize: 16, margin: 0 }}>
                    {s.title}
                  </E>
                </div>
                <E editMode={em} tag="p" style={{ fontSize: 14, color: "var(--color-muted)", lineHeight: 1.7, margin: 0 }}>
                  {s.content}
                </E>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* ── ADMIN DASHBOARD PAGE ── */}
      {page === "admin" && isAdmin && (
        <main style={{ maxWidth: 1240, margin: "0 auto", padding: "2.5rem 1.5rem", width: "100%", flex: 1 }}>
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <CanvasIcon name="shield" size={26} color="var(--color-navy)" />
                <h1 style={{ fontSize: "1.8rem", fontWeight: 800, margin: 0, color: "var(--color-navy)" }}>
                  แอดมิน Dashboard (Admin Panel)
                </h1>
              </div>
              <p style={{ color: "var(--color-muted)", fontSize: 14, margin: "4px 0 0" }}>
                ระบบจัดการฐานข้อมูลคนโกง ตรวจสอบคำร้องอุทธรณ์ และจัดการระบบ
              </p>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <button
                onClick={handlePurgeMockData}
                style={{
                  padding: "8px 16px",
                  borderRadius: 8,
                  backgroundColor: "#fee2e2",
                  color: "#b91c1c",
                  border: "1px solid #fca5a5",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <CanvasIcon name="trash" size={14} color="#b91c1c" />
                <span>ล้างข้อมูล Mockup ทั้งหมด ({mockReportsCount})</span>
              </button>
              <button
                onClick={() => setEditMode(!em)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 8,
                  backgroundColor: em ? "#2563eb" : "#f1f5f9",
                  color: em ? "white" : "#475569",
                  border: "1px solid var(--color-border2)",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <CanvasIcon name="pencil" size={14} color={em ? "white" : "#475569"} />
                <span>{em ? "ปิดโหมดแก้ไข" : "เปิดโหมดแก้ไขหน้าเว็บ"}</span>
              </button>
            </div>
          </div>

          {/* Admin Stats Overview */}
          <div
            className="admin-stats-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 14,
              marginBottom: 28,
            }}
          >
            {[
              { label: "รายงานทั้งหมด", value: reports.length, color: "#0f172a", iconName: "chart" as IconName },
              { label: "ข้อมูลจริง (จากผู้ใช้)", value: realReportsCount, color: "#16a34a", iconName: "user" as IconName },
              { label: "ข้อมูลจำลอง (Mockup)", value: mockReportsCount, color: "#64748b", iconName: "package" as IconName },
              { label: "คำร้องรอพิจารณา", value: adminAppeals.filter(a => a.status === "รอตรวจสอบ").length, color: "#d97706", iconName: "clock" as IconName },
              { label: "ความเสียหายรวม", value: `฿${totalDamage.toLocaleString()}`, color: "#dc2626", iconName: "money" as IconName },
            ].map((stat, i) => (
              <div
                key={i}
                className="admin-stat-card"
                style={{
                  backgroundColor: "white",
                  borderRadius: 12,
                  padding: "16px 18px",
                  border: "1px solid var(--color-border)",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 13, color: "var(--color-muted)", fontWeight: 600 }}>{stat.label}</span>
                  <CanvasIcon name={stat.iconName} size={18} color={stat.color} />
                </div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: stat.color, marginTop: 6 }}>
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          {/* Admin Tabs */}
          <div style={{ display: "flex", gap: 10, marginBottom: 20, borderBottom: "1px solid var(--color-border)", paddingBottom: 12 }}>
            <button
              onClick={() => setAdminActiveTab("reports")}
              style={{
                padding: "9px 20px",
                borderRadius: 8,
                border: "none",
                backgroundColor: adminActiveTab === "reports" ? "#0f172a" : "white",
                color: adminActiveTab === "reports" ? "white" : "var(--color-muted)",
                fontWeight: 700,
                fontSize: 14,
                cursor: "pointer",
                boxShadow: adminActiveTab === "reports" ? "0 2px 6px rgba(0,0,0,0.15)" : "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <CanvasIcon name="document" size={15} color={adminActiveTab === "reports" ? "white" : "var(--color-muted)"} />
              <span>จัดการรายงานคนโกง ({reports.length})</span>
            </button>
            <button
              onClick={() => setAdminActiveTab("appeals")}
              style={{
                padding: "9px 20px",
                borderRadius: 8,
                border: "none",
                backgroundColor: adminActiveTab === "appeals" ? "#0f172a" : "white",
                color: adminActiveTab === "appeals" ? "white" : "var(--color-muted)",
                fontWeight: 700,
                fontSize: 14,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <CanvasIcon name="scale" size={15} color={adminActiveTab === "appeals" ? "white" : "var(--color-muted)"} />
              <span>จัดการคำร้องอุทธรณ์ ({adminAppeals.length})</span>
            </button>
          </div>

          {/* 1. Admin Reports Management */}
          {adminActiveTab === "reports" && (
            <div style={{ backgroundColor: "white", borderRadius: 14, border: "1px solid var(--color-border)", padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>รายการรายงานทั้งหมดในระบบ</div>
                <div style={{ fontSize: 13, color: "var(--color-muted)" }}>
                  สามารถแก้ไขข้อมูล หรือลบรายงานที่ไม่ถูกต้องได้ทันที
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", minWidth: 1120, borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
                  <thead>
                    <tr style={{ backgroundColor: "var(--color-bg)", borderBottom: "1px solid var(--color-border)" }}>
                      <th style={{ padding: "10px 12px" }}>ID</th>
                      <th style={{ padding: "10px 12px" }}>ชื่อผู้ถูกแจ้ง</th>
                      <th style={{ padding: "10px 12px" }}>การชำระเงิน</th>
                      <th style={{ padding: "10px 12px" }}>เลขที่บัญชี</th>
                      <th style={{ padding: "10px 12px" }}>ประเภท</th>
                      <th style={{ padding: "10px 12px" }}>สิ่งของที่โดนโกง</th>
                      <th style={{ padding: "10px 12px" }}>ยอดเงิน</th>
                      <th style={{ padding: "10px 12px" }}>สถานะ / แหล่งที่มา</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>การดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map(r => (
                      <tr key={r.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                        <td style={{ padding: "10px 12px", color: "var(--color-muted)", fontFamily: "monospace" }}>#{r.id}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 700 }}>{r.name}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <span style={{ backgroundColor: "#f1f5f9", padding: "2px 8px", borderRadius: 4, fontSize: 11.5, fontWeight: 600 }}>
                            {r.payment}
                          </span>
                        </td>
                        <td style={{ padding: "10px 12px", fontFamily: "monospace" }}>{r.accountNumber}</td>
                        <td style={{ padding: "10px 12px" }}>{r.category}</td>
                        <td style={{ padding: "10px 12px", color: "#b91c1c", fontWeight: 600 }}>{r.itemDetail || "-"}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 700, color: "var(--color-red)" }}>฿{r.amount.toLocaleString()}</td>
                        <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
                          <span
                            style={{
                              backgroundColor: r.status === "pending" ? "#fef3c7" : r.status === "rejected" ? "#fee2e2" : "#dcfce7",
                              color: r.status === "pending" ? "#92400e" : r.status === "rejected" ? "#b91c1c" : "#15803d",
                              padding: "2px 8px",
                              borderRadius: 12,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {r.status === "pending" ? "รอตรวจสอบ" : r.status === "rejected" ? "ไม่อนุมัติ" : "อนุมัติแล้ว"}
                          </span>
                          <span style={{ backgroundColor: r.isMock ? "#f1f5f9" : "#dcfce7", color: r.isMock ? "#64748b" : "#15803d", padding: "2px 8px", borderRadius: 12, fontSize: 11, fontWeight: 700 }}>
                            {r.isMock ? "Mockup" : "ผู้ใช้รายงาน"}
                          </span>
                          </div>
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            {r.status === "pending" && (
                              <button
                                onClick={() => handleApproveReport(r.id)}
                                style={{
                                  padding: "4px 8px",
                                  borderRadius: 6,
                                  border: "1px solid #86efac",
                                  backgroundColor: "#dcfce7",
                                  color: "#15803d",
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                ยืนยันข้อมูล
                              </button>
                            )}
                            <button
                              onClick={() => setEditingReport(r)}
                              style={{
                                padding: "4px 8px",
                                borderRadius: 6,
                                border: "1px solid #cbd5e1",
                                backgroundColor: "white",
                                fontSize: 12,
                                cursor: "pointer",
                              }}
                            >
                              แก้ไข
                            </button>
                            <button
                              onClick={() => handleDeleteReport(r.id)}
                              style={{
                                padding: "4px 8px",
                                borderRadius: 6,
                                border: "1px solid #fca5a5",
                                backgroundColor: "#fee2e2",
                                color: "#b91c1c",
                                fontSize: 12,
                                cursor: "pointer",
                              }}
                            >
                              ลบ
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. Admin Appeals Management */}
          {adminActiveTab === "appeals" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {adminAppeals.length === 0 ? (
                <div style={{ backgroundColor: "white", padding: "3rem", borderRadius: 14, textAlign: "center", border: "1px solid var(--color-border)" }}>
                  <div style={{ marginBottom: 10 }}>
                    <CanvasIcon name="inbox" size={40} color="var(--color-muted)" />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>ยังไม่มีรายการคำร้องอุทธรณ์ในระบบ</div>
                </div>
              ) : (
                adminAppeals.map(ap => (
                  <div key={ap.id} style={{ backgroundColor: "white", borderRadius: 14, border: "1px solid var(--color-border)", padding: "1.5rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 17 }}>{ap.reportName}</div>
                        <div style={{ fontSize: 13, color: "var(--color-muted)", marginTop: 2 }}>
                          บัญชี: <strong>{ap.accountNumber}</strong> · วันที่ยื่น: {ap.date}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span style={{ fontSize: 12, color: "var(--color-muted)" }}>เปลี่ยนสถานะ:</span>
                        {(["รอตรวจสอบ", "กำลังตรวจสอบ", "อนุมัติแก้ไข", "ปฏิเสธ"] as const).map(st => (
                          <button
                            key={st}
                            onClick={() => handleUpdateAppealStatus(ap.id, st)}
                            style={{
                              padding: "4px 10px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: ap.status === st ? 700 : 500,
                              cursor: "pointer",
                              border: ap.status === st ? "none" : "1px solid var(--color-border)",
                              backgroundColor:
                                ap.status === st
                                  ? st === "อนุมัติแก้ไข"
                                    ? "#16a34a"
                                    : st === "ปฏิเสธ"
                                    ? "#dc2626"
                                    : "#2563eb"
                                  : "var(--color-bg)",
                              color: ap.status === st ? "white" : "var(--color-text)",
                            }}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 10, padding: "12px 16px", fontSize: 13.5, lineHeight: 1.6 }}>
                      <div style={{ fontWeight: 700, color: "#1e40af", marginBottom: 4 }}>เหตุผล: {ap.reason}</div>
                      <div>{ap.detail}</div>
                      {ap.evidence && (
                        <div style={{ marginTop: 8 }}>
                          หลักฐานที่แนบ:{" "}
                          <a href={ap.evidence} target="_blank" rel="noreferrer" style={{ color: "#2563eb", textDecoration: "underline" }}>
                            {ap.evidence}
                          </a>
                        </div>
                      )}
                      {ap.contact && (
                        <div style={{ marginTop: 6, color: "var(--color-muted)", fontSize: 12.5 }}>
                          ติดต่อ: {ap.contact}
                        </div>
                      )}
                    </div>

                    <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                      <button
                        onClick={() => handleRemoveReportFromAppeal(ap)}
                        style={{
                          padding: "8px 16px",
                          borderRadius: 8,
                          backgroundColor: "#15803d",
                          color: "white",
                          border: "none",
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <CanvasIcon name="check" size={14} color="white" />
                        <span>อนุมัติ & ลบรายงานคนโกงออกจากระบบทันที</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      )}

      {/* ── EDIT REPORT MODAL (ADMIN ONLY) ── */}
      {editingReport && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.65)",
            zIndex: 130,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            backdropFilter: "blur(3px)",
          }}
          onClick={() => setEditingReport(null)}
        >
          <div
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              maxWidth: 580,
              width: "100%",
              padding: "2rem",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>แก้ไขข้อมูลรายงาน #{editingReport.id}</div>
              <button
                onClick={() => setEditingReport(null)}
                style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "var(--color-muted)" }}
              >
                ×
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <FormField
                label="ชื่อผู้ถูกแจ้ง"
                value={editingReport.name}
                onChange={v => setEditingReport(r => r ? { ...r, name: v } : null)}
              />

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 5 }}>การชำระเงิน</label>
                  <select
                    value={editingReport.payment}
                    onChange={e => setEditingReport(r => r ? { ...r, payment: e.target.value } : null)}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--color-border2)", fontSize: 13 }}
                  >
                    {payments.filter(p => p !== "ทุกช่องทางชำระเงิน").map(p => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <FormField
                  label="เลขที่บัญชี"
                  value={editingReport.accountNumber}
                  onChange={v => setEditingReport(r => r ? { ...r, accountNumber: v } : null)}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 5 }}>ประเภทสิ่งของ</label>
                  <select
                    value={editingReport.category}
                    onChange={e => setEditingReport(r => r ? { ...r, category: e.target.value } : null)}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--color-border2)", fontSize: 13 }}
                  >
                    {categories.filter(c => c !== "ทุกประเภท").map(c => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <FormField
                  label="รายละเอียดประเภทของ (เช่น สิ่งของที่โดนโกง)"
                  value={editingReport.itemDetail || ""}
                  onChange={v => setEditingReport(r => r ? { ...r, itemDetail: v } : null)}
                />
              </div>

              <FormField
                label="ยอดความเสียหาย (บาท)"
                value={editingReport.amount.toString()}
                type="number"
                onChange={v => setEditingReport(r => r ? { ...r, amount: Number(v) || 0 } : null)}
              />

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 5 }}>รายละเอียด</label>
                <textarea
                  value={editingReport.detail}
                  onChange={e => setEditingReport(r => r ? { ...r, detail: e.target.value } : null)}
                  rows={4}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--color-border2)", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                <button
                  onClick={handleUpdateReport}
                  style={{
                    flex: 1,
                    padding: "11px",
                    backgroundColor: "var(--color-navy)",
                    color: "white",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  บันทึกการเปลี่ยนแปลง
                </button>
                <button
                  onClick={() => setEditingReport(null)}
                  style={{
                    padding: "11px 18px",
                    backgroundColor: "var(--color-bg)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    cursor: "pointer",
                  }}
                >
                  ยกเลิก
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── AUTHENTICATION MODAL (LOGIN & SIGN UP FOR REGULAR USERS & ADMIN) ── */}
      {authModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.65)",
            zIndex: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            backdropFilter: "blur(4px)",
          }}
          onClick={closeAuthModal}
        >
          <div
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              maxWidth: 460,
              width: "100%",
              padding: "2rem",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header & Tabs */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              {!adminPortalMode ? (
                authMode === "forgotPassword" ? (
                  <button
                    type="button"
                    onClick={() => { setAuthMode("login"); setAuthError(""); setAuthSuccess(""); }}
                    style={{ padding: "7px 12px", border: "none", background: "#f1f5f9", borderRadius: 8, color: "var(--color-navy)", fontWeight: 700, cursor: "pointer" }}
                  >
                    กลับไปเข้าสู่ระบบ
                  </button>
                ) : (
                <div style={{ display: "flex", gap: 4, backgroundColor: "#f1f5f9", padding: "4px", borderRadius: 10 }}>
                  <button
                    onClick={() => { setAuthMode("login"); setAuthError(""); setAuthSuccess(""); }}
                    style={{
                      padding: "7px 14px",
                      borderRadius: 7,
                      border: "none",
                      backgroundColor: authMode === "login" ? "white" : "transparent",
                      color: authMode === "login" ? "var(--color-navy)" : "var(--color-muted)",
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                      boxShadow: authMode === "login" ? "0 2px 4px rgba(0,0,0,0.06)" : "none",
                    }}
                  >
                    เข้าสู่ระบบ
                  </button>
                  <button
                    onClick={() => { setAuthMode("register"); setAuthError(""); setAuthSuccess(""); }}
                    style={{
                      padding: "7px 14px",
                      borderRadius: 7,
                      border: "none",
                      backgroundColor: authMode === "register" ? "white" : "transparent",
                      color: authMode === "register" ? "var(--color-navy)" : "var(--color-muted)",
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                      boxShadow: authMode === "register" ? "0 2px 4px rgba(0,0,0,0.06)" : "none",
                    }}
                  >
                    สมัครสมาชิก (คนธรรมดา)
                  </button>
                </div>
                )
              ) : (
                <div style={{ fontWeight: 800, fontSize: 17, display: "flex", alignItems: "center", gap: 8 }}>
                  <CanvasIcon name="crown" size={18} color="#f59e0b" />
                  <span>เข้าสู่ระบบผู้ดูแลระบบ (Admin)</span>
                </div>
              )}

              <button
                onClick={closeAuthModal}
                style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "var(--color-muted)", lineHeight: 1 }}
              >
                ×
              </button>
            </div>

            {/* Subtitle / Explainer */}
            {!adminPortalMode && (
              <div style={{ fontSize: 12.5, color: "var(--color-muted)", marginBottom: 14, lineHeight: 1.4 }}>
                {authMode === "register"
                  ? "สมัครสมาชิกสำหรับประชาชนทั่วไป เพื่อร่วมตรวจสอบ ติดตามรายงาน และแจ้งเตือนภัยคนโกง"
                  : authMode === "forgotPassword"
                  ? "กรอกอีเมลที่ใช้สมัคร เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้คุณ"
                  : "เข้าสู่ระบบสมาชิกสำหรับบุคคลทั่วไป เพื่อจัดการรายงานและติดตามสถานะ"}
              </div>
            )}

            {/* Error & Success Messages */}
            {authError && (
              <div
                style={{
                  backgroundColor: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: 8,
                  padding: "10px 14px",
                  color: "#dc2626",
                  fontSize: 13,
                  marginBottom: 14,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <CanvasIcon name="warning" size={16} color="#dc2626" />
                <span>{authError}</span>
              </div>
            )}

            {authSuccess && (
              <div style={{ backgroundColor: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "10px 14px", color: "#166534", fontSize: 13, marginBottom: 14 }}>
                {authSuccess}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleAuthSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {adminPortalMode ? (
                <div>
                  <FormField
                    label="รหัสผ่านผู้ดูแลระบบ (Admin Passcode) *"
                    value={adminPasscode}
                    onChange={setAdminPasscode}
                    placeholder="กรอกรหัสผ่าน เช่น admin1234"
                    type="password"
                  />
                  <div style={{ fontSize: 12, color: "var(--color-muted)", marginTop: 6 }}>
                    สำหรับแอดมินเพื่อจัดการรายงานและแก้ไขเว็บไซต์
                  </div>
                </div>
              ) : (
                <>
                  {authMode === "register" && (
                    <FormField
                      label="ชื่อ-นามสกุล หรือชื่อผู้ใช้งาน *"
                      value={authFullName}
                      onChange={setAuthFullName}
                      placeholder="เช่น นายสมศักดิ์ หรือ user123"
                    />
                  )}

                  <FormField
                    label="ที่อยู่อีเมล *"
                    value={authEmail}
                    onChange={setAuthEmail}
                    placeholder="เช่น yourname@example.com"
                    type="email"
                  />

                  {authMode !== "forgotPassword" && (
                    <FormField
                      label="รหัสผ่าน *"
                      value={authPassword}
                      onChange={setAuthPassword}
                      placeholder="ความยาวอย่างน้อย 6 ตัวอักษร"
                      type="password"
                    />
                  )}

                  {authMode === "login" && (
                    <button
                      type="button"
                      onClick={() => { setAuthMode("forgotPassword"); setAuthError(""); setAuthSuccess(""); }}
                      style={{ alignSelf: "flex-end", padding: 0, border: "none", background: "none", color: "#2563eb", fontSize: 12.5, fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}
                    >
                      ลืมรหัสผ่าน?
                    </button>
                  )}

                  {authMode === "register" && (
                    <FormField
                      label="ยืนยันรหัสผ่าน *"
                      value={authConfirmPassword}
                      onChange={setAuthConfirmPassword}
                      placeholder="กรอกรหัสผ่านอีกครั้ง"
                      type="password"
                    />
                  )}

                </>
              )}

              <button
                type="submit"
                disabled={authLoading}
                style={{
                  width: "100%",
                  marginTop: 6,
                  padding: "12px",
                  border: "none",
                  borderRadius: 8,
                  backgroundColor: adminPortalMode ? "var(--color-navy)" : authMode === "register" ? "var(--color-red)" : "#2563eb",
                  color: "white",
                  fontWeight: 800,
                  fontSize: 14.5,
                  cursor: authLoading ? "not-allowed" : "pointer",
                  opacity: authLoading ? 0.6 : 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  boxShadow: authMode === "register" ? "0 4px 12px rgba(225,29,72,0.3)" : "0 4px 12px rgba(37,99,235,0.25)",
                }}
              >
                <CanvasIcon name={adminPortalMode ? "crown" : authMode === "register" ? "check" : "user"} size={16} color="white" />
                <span>
                  {authLoading
                    ? "กำลังดำเนินการ..."
                    : adminPortalMode
                    ? "เข้าสู่ระบบแอดมิน"
                    : authMode === "register"
                    ? "สมัครสมาชิกสำหรับคนธรรมดา"
                    : authMode === "forgotPassword"
                    ? "ส่งลิงก์รีเซ็ตรหัสผ่าน"
                    : "เข้าสู่ระบบ"}
                </span>
              </button>

              {/* Bottom toggle for Admin / Regular user */}
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--color-border)", display: "flex", justifyContent: "center", alignItems: "center", fontSize: 12 }}>
                {!adminPortalMode && authMode === "forgotPassword" ? (
                  <button
                    type="button"
                    onClick={() => { setAuthMode("login"); setAuthError(""); setAuthSuccess(""); }}
                    style={{ background: "none", border: "none", color: "#2563eb", cursor: "pointer", textDecoration: "underline", fontSize: 12 }}
                  >
                    กลับไปเข้าสู่ระบบ
                  </button>
                ) : !adminPortalMode ? (
                  <button
                    type="button"
                    onClick={() => { setAdminPortalMode(true); setAuthError(""); }}
                    style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", textDecoration: "underline", fontSize: 12 }}
                  >
                    สำหรับเจ้าหน้าที่ / ผู้ดูแลระบบ (Admin) &gt;
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setAdminPortalMode(false); setAuthError(""); }}
                    style={{ background: "none", border: "none", color: "#2563eb", cursor: "pointer", textDecoration: "underline", fontSize: 12 }}
                  >
                    กลับสู่หน้าเข้าสู่ระบบทั่วไป
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {changePasswordModalOpen && currentUser && !isAdmin && (
        <div
          style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.65)", zIndex: 130, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", backdropFilter: "blur(4px)" }}
          onClick={() => setChangePasswordModalOpen(false)}
        >
          <div
            style={{ backgroundColor: "white", borderRadius: 16, maxWidth: 460, width: "100%", padding: "2rem", boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)" }}
            onClick={event => event.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>เปลี่ยนรหัสผ่าน</h2>
              <button type="button" onClick={() => setChangePasswordModalOpen(false)} style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "var(--color-muted)" }}>×</button>
            </div>
            {passwordChangeError && (
              <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 14px", color: "#dc2626", fontSize: 13, marginBottom: 14 }}>
                {passwordChangeError}
              </div>
            )}
            <form onSubmit={handlePasswordChange} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <FormField label="รหัสผ่านใหม่ *" value={newPassword} onChange={setNewPassword} placeholder="อย่างน้อย 6 ตัวอักษร" type="password" />
              <FormField label="ยืนยันรหัสผ่านใหม่ *" value={confirmNewPassword} onChange={setConfirmNewPassword} placeholder="กรอกรหัสผ่านใหม่อีกครั้ง" type="password" />
              <button type="submit" disabled={passwordChangeLoading} style={{ padding: 12, border: "none", borderRadius: 8, backgroundColor: "#2563eb", color: "white", fontWeight: 800, cursor: passwordChangeLoading ? "not-allowed" : "pointer", opacity: passwordChangeLoading ? 0.6 : 1 }}>
                {passwordChangeLoading ? "กำลังบันทึก..." : "บันทึกรหัสผ่านใหม่"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── USER'S MY REPORTS MODAL (สำหรับคนธรรมดา) ── */}
      {userReportsModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.65)",
            zIndex: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            backdropFilter: "blur(4px)",
          }}
          onClick={() => setUserReportsModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              maxWidth: 680,
              width: "100%",
              maxHeight: "88vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--color-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: "rgba(37,99,235,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <CanvasIcon name="document" size={18} color="#2563eb" />
                </div>
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: "var(--color-navy)" }}>รายงานคนโกงของฉัน</h3>
                  <div style={{ fontSize: 12, color: "var(--color-muted)", marginTop: 2 }}>
                    ประวัติรายการที่คุณแจ้งในระบบ ({currentUser?.fullName || currentUser?.email})
                  </div>
                </div>
              </div>
              <button
                onClick={() => setUserReportsModalOpen(false)}
                style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "var(--color-muted)", lineHeight: 1 }}
              >
                ×
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: "1.5rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              {(() => {
                let myIds: number[] = [];
                try {
                  const s = localStorage.getItem("bs_my_report_ids");
                  if (s) myIds = JSON.parse(s);
                } catch {}
                const userReports = reports.filter(r => myIds.includes(r.id) || (currentUser?.email && (r.phone === currentUser.email || r.detail.includes(currentUser.email))));

                if (userReports.length === 0) {
                  return (
                    <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
                      <div style={{ marginBottom: 12, display: "flex", justifyContent: "center" }}>
                        <CanvasIcon name="inbox" size={48} color="#94a3b8" />
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: "#334155" }}>
                        คุณยังไม่เคยส่งรายงานคนโกง
                      </div>
                      <p style={{ fontSize: 13, color: "var(--color-muted)", maxWidth: 360, margin: "8px auto 20px" }}>
                        หากคุณเคยถูกหลอกหรือพบเจอมิจฉาชีพ สามารถร่วมสร้างสังคมออนไลน์ที่ปลอดภัยได้โดยการส่งรายงาน
                      </p>
                      <button
                        onClick={() => {
                          setUserReportsModalOpen(false);
                          setPage("report");
                        }}
                        style={{
                          backgroundColor: "var(--color-red)",
                          color: "white",
                          border: "none",
                          borderRadius: 8,
                          padding: "9px 20px",
                          fontWeight: 700,
                          fontSize: 13.5,
                          cursor: "pointer",
                          boxShadow: "0 2px 8px rgba(225, 29, 72, 0.3)",
                        }}
                      >
                        + แจ้งรายงานคนโกงใหม่
                      </button>
                    </div>
                  );
                }

                return userReports.map(r => (
                  <div
                    key={r.id}
                    style={{
                      border: "1px solid var(--color-border)",
                      borderRadius: 10,
                      padding: "1rem 1.25rem",
                      backgroundColor: "#f8fafc",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontWeight: 800, fontSize: 15, color: "var(--color-navy)" }}>{r.name}</span>
                          <span style={{ backgroundColor: "#e2e8f0", fontSize: 11, fontWeight: 600, padding: "2px 7px", borderRadius: 4 }}>
                            {r.category}
                          </span>
                          {r.itemDetail && (
                            <span style={{ backgroundColor: "#f0fdf4", color: "#166534", fontSize: 11, fontWeight: 600, padding: "2px 7px", borderRadius: 4, display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <CanvasIcon name="tag" size={11} color="#166534" />
                              <span>{r.itemDetail}</span>
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12.5, color: "#475569", marginTop: 4 }}>
                          {r.payment} · {r.accountNumber}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 800, fontSize: 15, color: "var(--color-red)" }}>
                          ฿{r.amount.toLocaleString()}
                        </div>
                        <span style={{ display: "inline-block", marginTop: 4, fontSize: 11, fontWeight: 700, backgroundColor: "#dcfce7", color: "#15803d", padding: "2px 8px", borderRadius: 12 }}>
                          ✓ เผยแพร่ในระบบแล้ว
                        </span>
                      </div>
                    </div>
                    <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 8, lineHeight: 1.5, borderTop: "1px solid #e2e8f0", paddingTop: 8 }}>
                      {r.detail}
                    </div>
                  </div>
                ));
              })()}
            </div>

            {/* Modal Footer */}
            <div style={{ padding: "1rem 1.5rem", borderTop: "1px solid var(--color-border)", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#f8fafc" }}>
              <button
                onClick={() => {
                  setUserReportsModalOpen(false);
                  setPage("report");
                }}
                style={{
                  backgroundColor: "var(--color-red)",
                  color: "white",
                  border: "none",
                  borderRadius: 8,
                  padding: "8px 16px",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                + แจ้งรายงานคนโกงเพิ่มเติม
              </button>
              <button
                onClick={() => setUserReportsModalOpen(false)}
                style={{
                  backgroundColor: "white",
                  border: "1px solid var(--color-border)",
                  borderRadius: 8,
                  padding: "8px 16px",
                  fontSize: 13,
                  cursor: "pointer",
                  color: "var(--color-text)",
                }}
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── REPORT DETAIL MODAL ── */}
      {selectedReport && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.65)",
            zIndex: 110,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            backdropFilter: "blur(3px)",
          }}
          onClick={() => setSelectedReport(null)}
        >
          <div
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              border: "1px solid var(--color-border)",
              maxWidth: 560,
              width: "100%",
              padding: "2rem",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span
                    style={{
                      backgroundColor: "var(--color-red-light)",
                      color: "var(--color-red)",
                      fontSize: 11.5,
                      fontWeight: 800,
                      padding: "3px 10px",
                      borderRadius: 20,
                      border: "1px solid rgba(225, 29, 72, 0.2)",
                    }}
                  >
                    {selectedReport.category}
                  </span>
                  {selectedReport.itemDetail && (
                    <span
                      style={{
                        backgroundColor: "#fee2e2",
                        color: "#991b1b",
                        fontSize: 11.5,
                        fontWeight: 700,
                        padding: "3px 10px",
                        borderRadius: 20,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <CanvasIcon name="package" size={13} color="#991b1b" />
                      <span>{selectedReport.itemDetail}</span>
                    </span>
                  )}
                  {selectedReport.isMock && (
                    <span style={{ backgroundColor: "#f1f5f9", color: "#64748b", fontSize: 11, padding: "3px 8px", borderRadius: 20 }}>
                      Mock Data
                    </span>
                  )}
                </div>
                <div style={{ fontWeight: 800, fontSize: "1.45rem", marginTop: 8, color: "var(--color-navy)" }}>
                  {selectedReport.name}
                </div>
              </div>
              <button
                onClick={() => setSelectedReport(null)}
                style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "var(--color-muted)", lineHeight: 1 }}
              >
                ×
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
              <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 10, padding: "12px" }}>
                <div style={{ fontSize: 11, color: "var(--color-muted)", marginBottom: 2 }}>การชำระเงิน</div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{selectedReport.payment}</div>
              </div>

              <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 10, padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 11, color: "var(--color-muted)", marginBottom: 2 }}>เลขที่บัญชี / ข้อมูลชำระเงิน</div>
                  <div style={{ fontWeight: 800, fontSize: 14, fontFamily: "monospace" }}>{selectedReport.accountNumber}</div>
                </div>
                <button
                  onClick={() => handleCopyText(selectedReport.accountNumber, "ข้อมูลการชำระเงิน")}
                  style={{ backgroundColor: "white", border: "1px solid #cbd5e1", borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontSize: 11, fontWeight: 600 }}
                >
                  คัดลอก
                </button>
              </div>

              <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 10, padding: "12px" }}>
                <div style={{ fontSize: 11, color: "var(--color-muted)", marginBottom: 2 }}>ยอดความเสียหาย</div>
                <div style={{ fontWeight: 800, fontSize: 15, color: "var(--color-red)" }}>
                  ฿{selectedReport.amount.toLocaleString()}
                </div>
              </div>

              <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 10, padding: "12px" }}>
                <div style={{ fontSize: 11, color: "var(--color-muted)", marginBottom: 2 }}>จำนวนผู้แจ้ง / ครั้ง</div>
                <div style={{ fontWeight: 800, fontSize: 15, color: "var(--color-orange)" }}>
                  {selectedReport.times} ครั้ง
                </div>
              </div>
            </div>

            {selectedReport.idCard && (
              <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 10, padding: "10px 14px", marginBottom: 10, fontSize: 12.5, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: "var(--color-muted)" }}>เลขบัตรประชาชน: <strong>{selectedReport.idCard}</strong></span>
                <button onClick={() => handleCopyText(selectedReport.idCard!, "เลขบัตรประชาชน")} style={{ background: "white", border: "1px solid #cbd5e1", borderRadius: 4, padding: "2px 8px", cursor: "pointer", fontSize: 11 }}>คัดลอก</button>
              </div>
            )}

            {selectedReport.phone && (
              <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 10, padding: "10px 14px", marginBottom: 10, fontSize: 12.5, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: "var(--color-muted)" }}>เบอร์โทรศัพท์: <strong>{selectedReport.phone}</strong></span>
                <button onClick={() => handleCopyText(selectedReport.phone!, "เบอร์โทรศัพท์")} style={{ background: "white", border: "1px solid #cbd5e1", borderRadius: 4, padding: "2px 8px", cursor: "pointer", fontSize: 11 }}>คัดลอก</button>
              </div>
            )}

            <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 10, padding: "14px", fontSize: 13, lineHeight: 1.7, marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 12, color: "var(--color-muted)", marginBottom: 4 }}>รายละเอียดเหตุการณ์:</div>
              {selectedReport.detail}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => {
                  setAppealForm({
                    reportName: selectedReport.name,
                    accountNumber: selectedReport.accountNumber,
                    reason: appealReasons[0] ?? "",
                    detail: `ขออุทธรณ์รายการรายงานของ ${selectedReport.name} บัญชี ${selectedReport.accountNumber} เนื่องจาก: `,
                    evidence: "",
                    contact: currentUser?.email || "",
                  });
                  setSelectedReport(null);
                  setAppealTab("form");
                  setPage("appeal");
                }}
                style={{ flex: 1, padding: "11px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: 8, fontWeight: 700, fontSize: 13.5, cursor: "pointer" }}
              >
                ยื่นอุทธรณ์รายการนี้
              </button>
              <button
                onClick={() => setSelectedReport(null)}
                style={{ padding: "11px 20px", backgroundColor: "var(--color-surface2)", color: "var(--color-text)", border: "1px solid var(--color-border)", borderRadius: 8, fontWeight: 600, fontSize: 13.5, cursor: "pointer" }}
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FOOTER ── */}
      <footer style={{ backgroundColor: "#0f172a", color: "#94a3b8", padding: "2.5rem 1.5rem", textAlign: "center", fontSize: 13, marginTop: "auto", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <E editMode={em} tag="div" style={{ marginBottom: 8, color: "white", fontWeight: 700, fontSize: 14 }}>
            BLACKLIST SELLER — ศูนย์กลางตรวจสอบและเตือนภัยคนโกงออนไลน์
          </E>
          <E editMode={em} tag="div" style={{ fontSize: 12, lineHeight: 1.6, color: "#64748b" }}>
            © 2026 Blacklist Seller Platform · จัดทำเพื่อสาธารณประโยชน์ในการเตือนภัยสังคมออนไลน์ · ไม่ใช่หน่วยงานราชการหรือศาล
          </E>
          <div style={{ marginTop: 14, display: "flex", justifyContent: "center", gap: 16, fontSize: 12.5, flexWrap: "wrap" }}>
            <button onClick={() => setPage("home")} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}>หน้าหลัก</button>
            <button onClick={() => setPage("search")} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}>ตรวจสอบบัญชี</button>
            <button onClick={() => setPage("report")} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}>แจ้งคนโกง</button>
            <button onClick={() => setPage("appeal")} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}>ยื่นอุทธรณ์</button>
            <button onClick={() => setPage("about")} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}>เกี่ยวกับเรา</button>
            {isAdmin && (
              <button onClick={() => setPage("admin")} style={{ background: "none", border: "none", color: "#60a5fa", cursor: "pointer", fontWeight: 700 }}>
                แอดมิน Dashboard
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

// ─── SearchBox Component ───────────────────────────────────────────────────
function SearchBox({
  query,
  setQuery,
  onSearch,
  searching,
  onClear,
}: {
  query: { account: string; name: string; idcard: string; item: string };
  setQuery: React.Dispatch<React.SetStateAction<{ account: string; name: string; idcard: string; item: string }>>;
  onSearch: () => void;
  searching: boolean;
  onClear: () => void;
}) {
  const hasQuery = query.account || query.name || query.idcard || query.item;

  return (
    <div
      style={{
        backgroundColor: "white",
        borderRadius: 16,
        padding: "1.75rem",
        boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
        textAlign: "left",
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 14 }}>
        <div>
          <label style={{ fontSize: 12.5, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
            เลขที่บัญชี / พร้อมเพย์ / วอลเล็ท
          </label>
          <input
            value={query.account}
            onChange={e => setQuery(prev => ({ ...prev, account: e.target.value }))}
            onKeyDown={e => e.key === "Enter" && onSearch()}
            placeholder="เช่น 092-1-84729-1 หรือ 082938"
            style={{
              width: "100%",
              padding: "10px 12px",
              border: "1.5px solid #e2e8f0",
              borderRadius: 8,
              fontSize: 14,
              outline: "none",
              backgroundColor: "#f8fafc",
            }}
          />
        </div>
        <div>
          <label style={{ fontSize: 12.5, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
            ชื่อ-นามสกุล / ชื่อร้านค้า
          </label>
          <input
            value={query.name}
            onChange={e => setQuery(prev => ({ ...prev, name: e.target.value }))}
            onKeyDown={e => e.key === "Enter" && onSearch()}
            placeholder="กรอกชื่อบุคคลหรือชื่อร้านค้า"
            style={{
              width: "100%",
              padding: "10px 12px",
              border: "1.5px solid #e2e8f0",
              borderRadius: 8,
              fontSize: 14,
              outline: "none",
              backgroundColor: "#f8fafc",
            }}
          />
        </div>
        <div>
          <label style={{ fontSize: 12.5, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
            สาเหตุ / หมวดหมู่การโกง 
          </label>
          <input
            value={query.item}
            onChange={e => setQuery(prev => ({ ...prev, item: e.target.value }))}
            onKeyDown={e => e.key === "Enter" && onSearch()}
            placeholder="เช่น ตัวอย่าง: สินค้า, ของใช้"
            style={{
              width: "100%",
              padding: "10px 12px",
              border: "1.5px solid #e2e8f0",
              borderRadius: 8,
              fontSize: 14,
              outline: "none",
              backgroundColor: "#f8fafc",
            }}
          />
        </div>
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <button
          onClick={onSearch}
          disabled={searching}
          style={{
            flex: 3,
            padding: "12px",
            backgroundColor: searching ? "#94a3b8" : "var(--color-red)",
            color: "white",
            border: "none",
            borderRadius: 8,
            fontWeight: 800,
            fontSize: 15,
            cursor: searching ? "not-allowed" : "pointer",
            boxShadow: "0 4px 12px rgba(225, 29, 72, 0.25)",
            transition: "all 0.15s ease",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <CanvasIcon name="search" size={16} color="white" />
          <span>{searching ? "กำลังสแกนค้นหา..." : "ค้นหาข้อมูลคนโกง"}</span>
        </button>

        {hasQuery && (
          <button
            onClick={onClear}
            style={{
              flex: 1,
              padding: "12px",
              backgroundColor: "#f1f5f9",
              color: "#475569",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            ล้างคำค้น
          </button>
        )}
      </div>
    </div>
  );
}

// ─── ReportCard Component ──────────────────────────────────────────────────
function ReportCard({
  report: r,
  editMode,
  delay,
  onClick,
  onCopyAccount,
  layout = "card",
}: {
  report: Report;
  editMode: boolean;
  delay?: number;
  onClick: () => void;
  onCopyAccount?: () => void;
  layout?: "card" | "row";
}) {
  // If layout is 'row', render stacked 1-by-1 wide item with clean, balanced spacing
  if (layout === "row") {
    return (
      <div
        className="fade-in"
        style={{
          animationDelay: `${delay ?? 0}ms`,
          backgroundColor: "white",
          borderRadius: 12,
          border: "1px solid var(--color-border)",
          padding: "1.25rem 1.5rem",
          cursor: "pointer",
          transition: "all 0.15s ease",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
        onClick={onClick}
        onMouseEnter={e => {
          (e.currentTarget as HTMLDivElement).style.boxShadow = "0 8px 20px -4px rgba(0,0,0,0.08)";
          (e.currentTarget as HTMLDivElement).style.borderColor = "#cbd5e1";
          (e.currentTarget as HTMLDivElement).style.transform = "translateY(-1.5px)";
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLDivElement).style.boxShadow = "0 1px 3px rgba(0,0,0,0.03)";
          (e.currentTarget as HTMLDivElement).style.borderColor = "var(--color-border)";
          (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <E editMode={editMode} tag="span" style={{ fontWeight: 800, fontSize: 17, color: "var(--color-navy)" }}>
                {r.name}
              </E>
              <span
                style={{
                  backgroundColor: "#f1f5f9",
                  color: "#334155",
                  fontSize: 12,
                  fontWeight: 700,
                  padding: "2.5px 10px",
                  borderRadius: 6,
                  border: "1px solid #e2e8f0",
                }}
              >
                {r.category}
              </span>
              {r.itemDetail && (
                <span
                  style={{
                    backgroundColor: "#f0fdf4",
                    color: "#166534",
                    fontSize: 12,
                    fontWeight: 600,
                    padding: "2.5px 10px",
                    borderRadius: 6,
                    border: "1px solid #bbf7d0",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <CanvasIcon name="tag" size={12} color="#166534" />
                  <span>{r.itemDetail}</span>
                </span>
              )}
              {r.isMock && (
                <span style={{ backgroundColor: "#f8fafc", color: "#64748b", fontSize: 11, padding: "2px 8px", borderRadius: 6, border: "1px solid #e2e8f0" }}>
                  Mock
                </span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, flexWrap: "wrap", fontSize: 13 }}>
              <span style={{ backgroundColor: "var(--color-bg)", padding: "2px 8px", borderRadius: 4, fontWeight: 600, color: "#334155" }}>
                {r.payment}
              </span>
              <span style={{ fontFamily: "monospace", fontSize: 13.5, color: "#1e293b", fontWeight: 600 }}>
                {r.accountNumber}
              </span>
              {onCopyAccount && (
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onCopyAccount();
                  }}
                  title="คัดลอกเลขบัญชี"
                  style={{
                    backgroundColor: "white",
                    border: "1px solid #cbd5e1",
                    borderRadius: 4,
                    padding: "2px 7px",
                    fontSize: 11,
                    cursor: "pointer",
                    color: "#475569",
                  }}
                >
                  คัดลอก
                </button>
              )}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16, flexShrink: 0 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 11.5, color: "var(--color-muted)" }}>มูลค่าความเสียหาย</div>
              <E editMode={editMode} tag="div" style={{ fontWeight: 800, fontSize: 17, color: "var(--color-red)" }}>
                ฿{r.amount.toLocaleString()}
              </E>
            </div>
            <div style={{ textAlign: "center", backgroundColor: "var(--color-bg)", padding: "6px 12px", borderRadius: 8, border: "1px solid var(--color-border)" }}>
              <div style={{ fontSize: 11, color: "var(--color-muted)" }}>ถูกแจ้ง</div>
              <E editMode={editMode} tag="div" style={{ fontWeight: 800, fontSize: 13, color: "var(--color-orange)" }}>
                {r.times} ครั้ง
              </E>
            </div>
            <div style={{ fontSize: 12, color: "var(--color-muted)", minWidth: 70, textAlign: "right" }}>
              {r.date}
            </div>
          </div>
        </div>

        <div
          style={{
            fontSize: 13,
            color: "#64748b",
            lineHeight: 1.6,
            borderTop: "1px solid #f8fafc",
            paddingTop: 8,
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {r.detail}
        </div>
      </div>
    );
  }

  // Card layout (used in Search page)
  return (
    <div
      className="fade-in"
      style={{
        animationDelay: `${delay ?? 0}ms`,
        backgroundColor: "white",
        borderRadius: 14,
        border: "1px solid var(--color-border)",
        padding: "1.3rem 1.4rem",
        cursor: "pointer",
        transition: "all 0.2s ease",
        boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
      }}
      onClick={onClick}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = "0 10px 25px -5px rgba(0,0,0,0.08)";
        (e.currentTarget as HTMLDivElement).style.borderColor = "#fda4af";
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = "0 2px 4px rgba(0,0,0,0.02)";
        (e.currentTarget as HTMLDivElement).style.borderColor = "var(--color-border)";
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <E editMode={editMode} tag="div" style={{ fontWeight: 800, fontSize: 16, color: "var(--color-navy)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {r.name}
          </E>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
            <E editMode={editMode} tag="span" style={{ fontSize: 12.5, color: "var(--color-muted)", fontWeight: 600 }}>
              {r.payment}
            </E>
            <span style={{ fontSize: 11, color: "#cbd5e1" }}>·</span>
            <E editMode={editMode} tag="span" style={{ fontSize: 13, color: "#334155", fontFamily: "monospace", fontWeight: 500 }}>
              {r.accountNumber}
            </E>
            {onCopyAccount && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  onCopyAccount();
                }}
                title="คัดลอกเลขบัญชี"
                style={{
                  backgroundColor: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: 4,
                  padding: "1px 6px",
                  fontSize: 10,
                  cursor: "pointer",
                  color: "#475569",
                }}
              >
                คัดลอก
              </button>
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, marginLeft: 8 }}>
          <span
            style={{
              backgroundColor: "#f1f5f9",
              color: "#334155",
              fontSize: 11,
              fontWeight: 700,
              padding: "2.5px 8px",
              borderRadius: 6,
              border: "1px solid #e2e8f0",
              flexShrink: 0,
            }}
          >
            {r.category}
          </span>
          {r.itemDetail && (
            <span
              style={{
                backgroundColor: "#f0fdf4",
                color: "#166534",
                fontSize: 10.5,
                fontWeight: 600,
                padding: "2px 8px",
                borderRadius: 6,
                border: "1px solid #bbf7d0",
                maxWidth: 160,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <CanvasIcon name="tag" size={11} color="#166534" />
              <span>{r.itemDetail}</span>
            </span>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 10 }}>
        <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "var(--color-muted)" }}>ความเสียหาย</div>
          <E editMode={editMode} tag="div" style={{ fontWeight: 800, fontSize: 14, color: "var(--color-red)", marginTop: 2 }}>
            ฿{r.amount.toLocaleString()}
          </E>
        </div>
        <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "var(--color-muted)" }}>ถูกแจ้ง</div>
          <E editMode={editMode} tag="div" style={{ fontWeight: 800, fontSize: 14, color: "var(--color-orange)", marginTop: 2 }}>
            {r.times} ครั้ง
          </E>
        </div>
        <div style={{ backgroundColor: "var(--color-bg)", borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "var(--color-muted)" }}>วันที่</div>
          <E editMode={editMode} tag="div" style={{ fontWeight: 600, fontSize: 12, color: "var(--color-text)", marginTop: 2 }}>
            {r.date}
          </E>
        </div>
      </div>

      <div
        style={{
          fontSize: 12.5,
          color: "var(--color-muted)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          lineHeight: 1.5,
        }}
      >
        {r.detail}
      </div>
    </div>
  );
}

// ─── FormField Component ───────────────────────────────────────────────────
function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text)", display: "block", marginBottom: 6 }}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%",
          padding: "10px 12px",
          border: "1px solid var(--color-border2)",
          borderRadius: 8,
          fontSize: 14,
          outline: "none",
          backgroundColor: "var(--color-bg)",
          color: "var(--color-text)",
        }}
      />
    </div>
  );
}
