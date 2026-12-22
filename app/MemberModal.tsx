"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Props = { open: boolean; setOpen: (v: boolean) => void; user: any };
const fmt = (n: number) => new Intl.NumberFormat("zh-TW").format(n);
const BANK_NAME = "中華郵政 700";
const BANK_ACCOUNT = "01214040243618";
const ACCOUNT_NAME = "楊芷琪";

const toZhError = (msg?: string) => {
  if (!msg) return "操作未完成，請稍後再試。";
  const secMatch = msg.match(/after (\d+) seconds/i);
  if (secMatch) return `操作太頻繁囉！請於 ${secMatch[1]} 秒後再試一次。`;
  if (msg.includes("rate limit")) return "目前系統較忙碌，請稍候 1 分鐘再試一次。";
  if (msg.includes("User already registered")) return "此信箱已經註冊過了，請直接切換至「登入」分頁。";
  if (msg.includes("Invalid login credentials")) return "信箱或密碼輸入錯誤，請重新確認。";
  if (msg.includes("Email not confirmed")) return "此信箱尚未完成驗證，請先輸入信箱收到的 6 位數驗證碼。";
  if (msg.includes("Token has expired") || msg.includes("invalid token") || msg.includes("Otp")) return "驗證碼輸入錯誤或已過期，請重新確認或點擊「重新發送驗證碼」。";
  if (msg.includes("Password should be at least")) return "密碼長度不足，請至少設定 6 個字元以上。";
  if (msg.includes("New password should be different")) return "新密碼不能與舊密碼相同，請重新設定。";
  if (msg.includes("Unable to validate email") || msg.includes("invalid format")) return "信箱格式不正確，請檢查是否有漏字或空格。";
  if (/[a-zA-Z]/.test(msg)) return "系統忙碌中，請稍候片刻再試一次。";
  return msg;
};

export default function MemberModal({ open, setOpen, user }: Props) {
  const [mode, setMode] = useState<"login" | "signup" | "verify" | "forgot" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [sel, setSel] = useState<any>(null);

  const loadOrders = () => {
    supabase.from("orders").select("*").order("created_at", { ascending: false }).then(({ data }) => { if (data) setOrders(data); });
  };

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") { setMode("reset"); setOpen(true); } });
    return () => sub.subscription.unsubscribe();
  }, [setOpen]);

  useEffect(() => {
    if (open && user) {
      setSel(null);
      setMsg("");
      setPassword("");
      setOtp("");
      setMode("login");
      loadOrders();
    }
  }, [open, user]);

  if (!open) return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setMsg("");
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        if (error.message.includes("Email not confirmed")) {
          await supabase.auth.resend({ type: "signup", email });
          setOtp("");
          setMode("verify");
          setMsg("此帳號尚未驗證，已重新寄送 6 位數驗證碼至您的信箱！");
        } else {
          setMsg("登入失敗：" + toZhError(error.message));
        }
      } else {
        setOpen(false);
      }
    } else if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim(), phone: phone.trim() } } });
      if (error) {
        setMsg("註冊失敗：" + toZhError(error.message));
      } else if (data?.session) {
        setOpen(false);
      } else {
        setOtp("");
        setMode("verify");
        setMsg("驗證碼已寄出！請至信箱查看 6 位數數字並輸入於上方。");
      }
    } else if (mode === "verify") {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp.trim(),
        type: "signup",
      });
      if (error) {
        setMsg("驗證失敗：" + toZhError(error.message));
      } else {
        setOtp("");
        setOpen(false);
      }
    } else if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      setMsg(error ? "發送失敗：" + toZhError(error.message) : "重設密碼信已寄出！");
    } else if (mode === "reset") {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) setMsg("更新失敗：" + toZhError(error.message));
      else {
        setPassword("");
        setMsg("密碼已成功更新！");
        setMode("login");
      }
    }
    setLoading(false);
  };
  const handleResendOtp = async () => {
    if (loading || !email) return;
    setLoading(true);
    setMsg("");
    const { error } = await supabase.auth.resend({ type: "signup", email });
    if (error) setMsg("重寄失敗：" + toZhError(error.message));
    else setMsg("新的 6 位數驗證碼已重新寄出，請至信箱查收！");
    setLoading(false);
  };

  const updateStatus = async (o: any, nextStatus: string, okMsg: string) => {
    const { error } = await supabase.from("orders").update({ status: nextStatus }).eq("id", o.id);
    if (error) return alert("操作失敗：" + toZhError(error.message));
    alert(okMsg); setSel({ ...o, status: nextStatus }); loadOrders();
  };

  const handleCancel = (o: any) => {
    if (confirm("確定要申請取消這筆訂單嗎？（若已匯款請同步聯繫 LINE 客服）")) updateStatus(o, "⚠️ 申請取消中", "已送出取消申請！");
  };

  const handleReturn = (o: any) => {
    const reason = prompt("請輸入退貨原因（例如：商品瑕疵、寄錯款式）：");
    if (!reason || !reason.trim()) return;
    updateStatus(o, `🔄 申請退貨中（${reason.trim()}）`, "已送出退貨申請！請同步透過 LINE 官方帳號傳送商品照片以便為您處理。");
  };
  const inp = { padding: 10, border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13, width: "100%" };

  return (
    <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 70, display: "grid", placeItems: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 460, maxHeight: "88vh", overflowY: "auto", background: "#fcfaf6", borderRadius: 12, padding: 22, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #dfd6c7", paddingBottom: 10 }}><b style={{ fontSize: 18 }}>🐑 小羊日常會員中心</b><button onClick={() => setOpen(false)} style={{ background: "none", border: 0, fontSize: 20, cursor: "pointer" }}>✕</button></div>
        {user && mode !== "reset" ? (
          sel ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13, lineHeight: 1.6 }}>
              <button onClick={() => setSel(null)} style={{ alignSelf: "flex-start", background: "#ebe3d5", border: 0, borderRadius: 6, padding: "6px 12px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>← 返回訂單列表</button>
              <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 14, borderRadius: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #eee", paddingBottom: 8, marginBottom: 8 }}><span>單號：#{sel.id.slice(0, 8)}</span><b style={{ color: "#8c584c" }}>{sel.status}</b></div>
                <div style={{ color: "#8c7864", fontSize: 12, marginBottom: 8 }}>時間：{new Date(sel.created_at).toLocaleString("zh-TW")}</div>
                <b>🛒 訂購商品：</b><div style={{ whiteSpace: "pre-line", background: "#f8f5ef", padding: 8, borderRadius: 6, margin: "4px 0 8px" }}>{sel.items_text}</div>
                {sel.gifts_text && <div style={{ color: "#8c584c", marginBottom: 8 }}>🎁 <b>符合贈品：</b>{sel.gifts_text}</div>}
                <div style={{ fontSize: 15, fontWeight: "bold", borderTop: "1px solid #eee", paddingTop: 8, marginBottom: 8 }}>💰 應付總額：NT$ {fmt(sel.total_amount)}</div>
                <div style={{ background: "#f8f5ef", padding: 10, borderRadius: 6, marginBottom: 8, fontSize: 12 }}><b style={{ color: "#8c7864" }}>🏦 匯款轉帳資訊：</b><div>銀行：{BANK_NAME}</div><div>帳號：{BANK_ACCOUNT}（戶名：{ACCOUNT_NAME}）</div></div>
                <b>📦 收件資訊：</b><div>收件人：{sel.customer_name}（{sel.customer_phone}）</div><div>寄送：{sel.delivery_method}｜{sel.delivery_address}</div>
                {sel.status === "待匯款 / 處理中" && <button onClick={() => handleCancel(sel)} style={{ marginTop: 12, width: "100%", background: "#fff5f2", color: "#8c584c", border: "1px solid #edd6cb", borderRadius: 6, padding: 10, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>❌ 申請取消此訂單</button>}
                {sel.status === "已完成" && <button onClick={() => handleReturn(sel)} style={{ marginTop: 12, width: "100%", background: "#ebe3d5", color: "#5c4e41", border: 0, borderRadius: 6, padding: 10, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>🔄 申請退貨</button>}
              </div>
            </div>
          ) : (
            <>
              <div style={{ background: "#ebe3d5", padding: 12, borderRadius: 8, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span>帳號：<b>{user.email}</b></span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { setMode("reset"); setMsg(""); setPassword(""); }} style={{ background: "#fff", border: "1px solid #dfd6c7", borderRadius: 4, padding: "4px 10px", fontSize: 12, cursor: "pointer", color: "#5c4e41" }}>🔑 修改密碼</button>
                  <button onClick={() => { supabase.auth.signOut(); setOpen(false); }} style={{ background: "#fff", border: "1px solid #dfd6c7", borderRadius: 4, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}>登出</button>
                </div>
              </div>
              {msg && <div style={{ background: "#e8f2e8", color: "#3d5c3d", padding: 10, borderRadius: 6, fontSize: 12, textAlign: "center", fontWeight: 600 }}>✅ {msg}</div>}
              <b style={{ fontSize: 15 }}>📦 我的歷史訂單（點擊查看明細）</b>
              {orders.length === 0 ? <p style={{ color: "#968778", fontSize: 13 }}>目前尚無訂單紀錄！</p> : orders.map((o) => (
                <div key={o.id} onClick={() => setSel(o)} style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8, fontSize: 12, lineHeight: 1.6, cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 6 }}><span style={{ color: "#8c7864" }}>{new Date(o.created_at).toLocaleDateString("zh-TW")}</span><b style={{ color: "#8c584c" }}>{o.status} ›</b></div>
                  <div style={{ whiteSpace: "pre-line" }}>{o.items_text}</div>
                  <div style={{ marginTop: 6, fontWeight: "bold", fontSize: 13, display: "flex", justifyContent: "space-between" }}><span>NT$ {fmt(o.total_amount)}</span><span style={{ color: "#8c7864", fontWeight: "normal" }}>查看明細 →</span></div>
                </div>
              ))}
            </>
          )
        ) : (
          <form onSubmit={handleAuth} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {mode !== "reset" && mode !== "verify" && (
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={() => { setMode("login"); setMsg(""); }} style={{ flex: 1, padding: 8, borderRadius: 6, border: "1px solid #dfd6c7", background: mode === "login" ? "#8c7864" : "#fff", color: mode === "login" ? "#fff" : "#5c4e41", cursor: "pointer" }}>會員登入</button>
                <button type="button" onClick={() => { setMode("signup"); setMsg(""); }} style={{ flex: 1, padding: 8, borderRadius: 6, border: "1px solid #dfd6c7", background: mode === "signup" ? "#8c7864" : "#fff", color: mode === "signup" ? "#fff" : "#5c4e41", cursor: "pointer" }}>註冊新帳號</button>
              </div>
            )}
            {mode === "verify" ? (
              <>
                <div style={{ background: "#f8f5ef", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8, fontSize: 13, color: "#5c4e41", lineHeight: 1.6 }}>
                  我們已將 6 位數驗證碼寄送至：<br />
                  <b style={{ color: "#8c584c" }}>{email}</b>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="請輸入 6 位數驗證碼"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  style={{ ...inp, textAlign: "center", fontSize: 20, letterSpacing: 6, fontWeight: 700 }}
                />
                <button type="submit" disabled={loading || otp.length < 6} style={{ background: "#8c7864", color: "#fff", border: 0, borderRadius: 6, padding: 12, fontSize: 14, fontWeight: 600, cursor: loading || otp.length < 6 ? "not-allowed" : "pointer", opacity: loading || otp.length < 6 ? 0.65 : 1 }}>
                  {loading ? "驗證中..." : "確認驗證並登入"}
                </button>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 2 }}>
                  <button type="button" onClick={() => { setMode("signup"); setMsg(""); setOtp(""); }} style={{ background: "none", border: 0, color: "#8c7864", fontSize: 12, cursor: "pointer", textDecoration: "underline" }}>← 返回修改信箱</button>
                  <button type="button" onClick={handleResendOtp} disabled={loading} style={{ background: "none", border: 0, color: "#8c584c", fontSize: 12, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", textDecoration: "underline" }}>重新發送驗證碼</button>
                </div>
              </>
            ) : (
              <>
                {mode === "signup" && <div style={{ fontSize: 12, color: "#8c584c" }}>* 標示（必填）之欄位請務必填寫完整</div>}
                {mode === "signup" && (
                  <>
                    <input type="text" required placeholder="* 請輸入真實姓名（必填）" value={fullName} onChange={(e) => setFullName(e.target.value)} style={inp} />
                    <input type="tel" required placeholder="* 請輸入聯絡電話（必填）" value={phone} onChange={(e) => setPhone(e.target.value)} style={inp} />
                  </>
                )}
                {mode !== "reset" && <input type="email" required placeholder={mode === "signup" ? "* 請輸入 Email 信箱（必填）" : "請輸入 Email 信箱"} value={email} onChange={(e) => setEmail(e.target.value)} style={inp} />}
                {mode !== "forgot" && <input type="password" required minLength={6} placeholder={mode === "reset" ? "請輸入新密碼（至少6碼）" : mode === "signup" ? "* 請輸入密碼（至少6碼，必填）" : "請輸入密碼（至少6碼）"} value={password} onChange={(e) => setPassword(e.target.value)} style={inp} />}
                <button type="submit" disabled={loading} style={{ background: "#8c7864", color: "#fff", border: 0, borderRadius: 6, padding: 12, fontSize: 14, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.65 : 1 }}>{loading ? "處理中..." : mode === "login" ? "登入會員" : mode === "signup" ? "立即註冊" : mode === "forgot" ? "寄送重設密碼信" : "確認修改密碼"}</button>
                {mode === "reset" && user && (
                  <button type="button" onClick={() => { setMode("login"); setMsg(""); setPassword(""); }} style={{ background: "#ebe3d5", color: "#5c4e41", border: 0, borderRadius: 6, padding: 10, fontSize: 13, cursor: "pointer" }}>取消返回</button>
                )}
                {mode === "login" && <button type="button" onClick={() => { setMode("forgot"); setMsg(""); }} style={{ background: "none", border: 0, color: "#8c7864", fontSize: 12, cursor: "pointer", textDecoration: "underline" }}>忘記密碼？點此重設</button>}
              </>
            )}
            {msg && <div style={{ background: "#ebe3d5", padding: 10, borderRadius: 6, fontSize: 12, textAlign: "center" }}>{msg}</div>}
          </form>
        )}
      </div>
    </div>
  );
}
