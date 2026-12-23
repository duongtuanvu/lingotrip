import { useCallback, useEffect, useId, useRef, useState } from "react";
import { type FormEvent } from "react";
import {
  type AccountStatus,
  type SignedInUser,
  authRequest,
  googleDestination,
  googleFailure,
} from "./auth-account-client.ts";
import "./auth-account.css";
type View = "login" | "register";
type Action = View | "logout" | "google";
const person = (
  <>
    <circle cx="12" cy="8" r="3.2" />
    <path d="M5 20v-1a7 7 0 0 1 14 0v1" />
  </>
);
const closeIcon = <path d="m6 6 12 12M18 6 6 18" />;
function Glyph({ name }: { name: "person" | "close" | "eye" | "eye-off" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "person" ? (
        person
      ) : name === "close" ? (
        closeIcon
      ) : (
        <>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="2.5" />
          {name === "eye-off" && <path d="m4 3 16 18" />}
        </>
      )}
    </svg>
  );
}
const describe = (e: unknown) =>
  e instanceof Error ? e.message : "Chưa xong thao tác. Vui lòng thử lại.";
export function AuthAccount({ className = "" }: { className?: string }) {
  const [status, setStatus] = useState<AccountStatus | null>(null),
    [statusErr, setStatusErr] = useState(""),
    [view, setView] = useState<View>("login"),
    [busy, setBusy] = useState<Action | null>(null);
  const [email, setEmail] = useState(""),
    [pw, setPw] = useState(""),
    [revealed, setRevealed] = useState(false),
    [err, setErr] = useState(""),
    [note, setNote] = useState("");
  const id = useId(),
    dlg = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    pwField = useRef<HTMLInputElement>(null),
    emailField = useRef<HTMLInputElement>(null);
  const seq = useRef(0),
    pending = useRef(false),
    mounted = useRef(true);
  const refresh = useCallback(async () => {
    const n = ++seq.current;
    try {
      const data = await authRequest<AccountStatus>("session");
      if (!mounted.current || n !== seq.current) return;
      setStatus(data);
      setStatusErr("");
    } catch (e) {
      if (!mounted.current || n !== seq.current) return;
      setStatus(null);
      setStatusErr(describe(e));
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void refresh();
    const localChange = () => {
      if (!pending.current) void refresh();
    };
    window.addEventListener("lingotrip:account-changed", localChange);
    const url = new URL(window.location.href);
    if (url.searchParams.get("auth") === "google-error") {
      url.searchParams.delete("auth");
      history.replaceState(
        history.state,
        "",
        url.pathname + url.search + url.hash,
      );
      setErr(googleFailure);
      if (!dlg.current?.open) dlg.current?.showModal();
    }
    return () => {
      mounted.current = false;
      seq.current++;
      window.removeEventListener("lingotrip:account-changed", localChange);
    };
  }, [refresh]);
  const switchView = (next: View) => {
    setView(next);
    setErr("");
    setNote("");
    setPw("");
    setRevealed(false);
    requestAnimationFrame(() => emailField.current?.focus());
  };
  const open = () => {
    if (dlg.current?.open) return;
    setView("login");
    setErr("");
    setNote("");
    dlg.current?.showModal();
    void refresh();
  };
  const closed = () => {
    setPw("");
    setEmail("");
    setRevealed(false);
    setErr("");
    setNote("");
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true }),
    );
  };
  async function run(action: Action) {
    if (pending.current) return;
    pending.current = true;
    seq.current++;
    setBusy(action);
    setErr("");
    setNote("");
    try {
      if (action === "register") {
        if (Array.from(pw).length < 15)
          throw Error("Mật khẩu mới cần ít nhất 15 ký tự.");
        await authRequest("register", { email: email.trim(), password: pw });
        if (!mounted.current) return;
        setView("login");
        setPw("");
        setRevealed(false);
        setNote("Bạn có thể đăng nhập bằng email này.");
        requestAnimationFrame(() => pwField.current?.focus());
      } else if (action === "login") {
        const { user } = await authRequest<{ user: SignedInUser }>("login", {
          email: email.trim(),
          password: pw,
        });
        if (!mounted.current) return;
        setStatus((prev) => (prev ? { ...prev, user } : null));
        setPw("");
        setRevealed(false);
        setNote("Đã đăng nhập.");
        window.dispatchEvent(new Event("lingotrip:account-changed"));
      } else if (action === "logout") {
        await authRequest("logout");
        if (!mounted.current) return;
        setStatus((prev) => (prev ? { ...prev, user: null } : null));
        setEmail("");
        setPw("");
        setNote("Đã đăng xuất. Nhân vật trên máy vẫn được giữ.");
        setView("login");
        window.dispatchEvent(new Event("lingotrip:account-changed"));
      } else {
        const r = await authRequest<{ url: string }>("google/start");
        if (!mounted.current) return;
        window.location.assign(googleDestination(r.url));
      }
    } catch (e) {
      if (mounted.current) setErr(describe(e));
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(null);
    }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(view);
  };
  const user = status?.user;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={"lt-account-trigger " + className}
        onClick={open}
        aria-haspopup="dialog"
      >
        <Glyph name="person" />
        <span>{user ? "Tài khoản" : "Đăng nhập"}</span>
      </button>
      <dialog
        ref={dlg}
        className="lt-account-dialog"
        aria-labelledby={id + "title"}
        onClose={closed}
        onCancel={(e) => {
          if (pending.current) e.preventDefault();
        }}
      >
        <header>
          <h2 id={id + "title"}>
            {user
              ? "Tài khoản của bạn"
              : view === "register"
                ? "Tạo tài khoản"
                : "Đăng nhập"}
          </h2>
          <button
            type="button"
            className="lt-account-icon"
            aria-label="Đóng cửa sổ tài khoản"
            disabled={!!busy}
            onClick={() => dlg.current?.close()}
          >
            <Glyph name="close" />
          </button>
        </header>
        <div className="lt-account-body">
          {err && (
            <p role="alert" className="lt-account-error">
              {err}
            </p>
          )}
          {note && (
            <p role="status" className="lt-account-note">
              {note}
            </p>
          )}
          {!status ? (
            statusErr ? (
              <>
                <p role="alert" className="lt-account-error">
                  {statusErr}
                </p>
                <button
                  className="lt-account-plain"
                  type="button"
                  onClick={() => {
                    setStatusErr("");
                    void refresh();
                  }}
                >
                  Thử lại
                </button>
              </>
            ) : (
              <p role="status">Đang kiểm tra tài khoản…</p>
            )
          ) : !status.enabled ? (
            <>
              <p>Tính năng đăng nhập chưa mở. Bạn vẫn có thể chơi như khách.</p>
              <button
                className="lt-account-primary"
                type="button"
                onClick={() => dlg.current?.close()}
              >
                Tiếp tục chơi
              </button>
            </>
          ) : user ? (
            <>
              <div className="lt-account-identity">
                <Glyph name="person" />
                <span>{user.email}</span>
              </div>
              <p className="lt-account-sub">
                Nhân vật và tiến độ chơi vẫn lưu trên thiết bị này.
              </p>
              <button
                className="lt-account-plain"
                type="button"
                disabled={!!busy}
                onClick={() => void run("logout")}
              >
                {busy === "logout" ? "Đang đăng xuất…" : "Đăng xuất"}
              </button>
            </>
          ) : (
            <>
              {status.googleAvailable && view === "login" && (
                <>
                  <button
                    className="lt-account-google"
                    type="button"
                    disabled={!!busy}
                    onClick={() => void run("google")}
                  >
                    {busy === "google"
                      ? "Đang mở Google…"
                      : "Đăng nhập bằng Google"}
                  </button>
                  <div className="lt-account-sep">
                    <span>hoặc dùng email</span>
                  </div>
                </>
              )}
              <form onSubmit={submit} aria-busy={!!busy}>
                <label htmlFor={id + "email"}>Email</label>
                <input
                  id={id + "email"}
                  ref={emailField}
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <label htmlFor={id + "pw"}>Mật khẩu</label>
                <div className="lt-account-secret">
                  <input
                    ref={pwField}
                    id={id + "pw"}
                    type={revealed ? "text" : "password"}
                    autoComplete={
                      view === "register" ? "new-password" : "current-password"
                    }
                    maxLength={256}
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    aria-describedby={
                      view === "register" ? id + "pw-hint" : undefined
                    }
                    required
                  />
                  <button
                    className="lt-account-icon"
                    aria-label={revealed ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    type="button"
                    aria-pressed={revealed}
                    onClick={() => setRevealed(!revealed)}
                  >
                    <Glyph name={revealed ? "eye-off" : "eye"} />
                  </button>
                </div>
                {view === "register" && (
                  <small id={id + "pw-hint"}>Tối thiểu 15 ký tự.</small>
                )}
                <button
                  type="submit"
                  className="lt-account-primary"
                  disabled={!!busy}
                >
                  {busy === view
                    ? "Đang xử lý…"
                    : view === "register"
                      ? "Tạo tài khoản"
                      : "Đăng nhập"}
                </button>
              </form>
              <p className="lt-account-switch">
                {view === "register"
                  ? "Đã có tài khoản?"
                  : "Chưa có tài khoản?"}{" "}
                <button
                  disabled={!!busy}
                  type="button"
                  onClick={() =>
                    switchView(view === "register" ? "login" : "register")
                  }
                >
                  {view === "register" ? "Đăng nhập" : "Tạo tài khoản"}
                </button>
              </p>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
