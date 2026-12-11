"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Props = { open: boolean; setOpen: (v: boolean) => void; user: any };
const fmt = (n: number) => new Intl.NumberFormat("zh-TW").format(n);

export default function MemberModal({ open, setOpen, user }: Props) {
  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((ev) => {
      if (ev === "PASSWORD_RECOVERY") { setMode("reset"); setOpen(true); }
    });
    return () => sub.subscription.unsubscribe();
  }, [setOpen]);

  useEffect(() => {
    if (open && user) {
      supabase.from("orders").select("*").order("created_at", { ascending: false }).then(({ data }) => {
        if (data) setOrders(data);
      });
    }
  }, [open, user]);

  if (!open) return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setMsg("");
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setMsg(error ? "登入失敗：" + error.message : "登入成功！");
    } else if (mode === "signup") {
      const { error } = await supabase.auth.signUp({ email, password });
      setMsg(error ? "註冊失敗：" + error.message : "註冊成功！已自動為您登入。");
    } else if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      setMsg(error ? "發送失敗：" + error.message : "重設密碼信已寄出，請至信箱點擊連結！");
    } else if (mode === "reset") {
      const { error } = await supabase.auth.updateUser({ password });
      setMsg(error ? "更新失敗：" + error.message : "密碼已成功更新！");
    }
    setLoading(false);
  };

  const inp = { padding: 10, border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13, width: "100%" };

  return (
    <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 70, display: "grid", placeItems: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 460, maxHeight: "88vh", overflowY: "auto", background: "#fcfaf6", borderRadius: 12, padding: 22, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #dfd6c7", paddingBottom: 10 }}>
          <b style={{ fontSize: 18 }}>🐑 小羊日常會員中心</b>
          <button onClick={() => setOpen(false)} style={{ background: "none", border: 0, fontSize: 20, cursor: "pointer" }}>✕</button>
        </div>

        {user && mode !== "reset" ? (
          <>
            <div style={{ background: "#ebe3d5", padding: 12, borderRadius: 8, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>會員帳號：<b>{user.email}</b></span>
              <button onClick={() => supabase.auth.signOut()} style={{ background: "#fff", border: "1px solid #dfd6c7", borderRadius: 4, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}>登出</button>
            </div>
            <b style={{ fontSize: 15 }}>📦 我的歷史訂單（共 {orders.length} 筆）</b>
            {orders.length === 0 ? <p style={{ color: "#968778", fontSize: 13 }}>目前尚無訂單紀錄，結帳時登入會員即可自動保存訂單！</p> : (
              orders.map((o) => (
                <div key={o.id} style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8, fontSize: 12, lineHeight: 1.6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 6 }}>
                    <span style={{ color: "#8c7864" }}>{new Date(o.created_at).toLocaleDateString("zh-TW")}</span>
                    <b style={{ color: "#8c584c" }}>{o.status}</b>
                  </div>
                  <div style={{ whiteSpace: "pre-line" }}>{o.items_text}</div>
                  {o.gifts_text && <div style={{ color: "#8c584c", marginTop: 4 }}>🎁 贈品：{o.gifts_text}</div>}
                  <div style={{ marginTop: 6, fontWeight: "bold", fontSize: 13 }}>應付總額：NT$ {fmt(o.total_amount)}（{o.delivery_method}）</div>
                </div>
              ))
            )}
          </>
        ) : (
          <form onSubmit={handleAuth} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => { setMode("login"); setMsg(""); }} style={{ flex: 1, padding: 8, borderRadius: 6, border: "1px solid #dfd6c7", background: mode === "login" ? "#8c7864" : "#fff", color: mode === "login" ? "#fff" : "#5c4e41", cursor: "pointer" }}>會員登入</button>
              <button type="button" onClick={() => { setMode("signup"); setMsg(""); }} style={{ flex: 1, padding: 8, borderRadius: 6, border: "1px solid #dfd6c7", background: mode === "signup" ? "#8c7864" : "#fff", color: mode === "signup" ? "#fff" : "#5c4e41", cursor: "pointer" }}>註冊新帳號</button>
            </div>
            {mode !== "reset" && <input type="email" required placeholder="請輸入 Email 信箱" value={email} onChange={(e) => setEmail(e.target.value)} style={inp} />}
            {mode !== "forgot" && <input type="password" required minLength={6} placeholder={mode === "reset" ? "請輸入新密碼（至少6碼）" : "請輸入密碼（至少6碼）"} value={password} onChange={(e) => setPassword(e.target.value)} style={inp} />}
            <button type="submit" disabled={loading} style={{ background: "#8c7864", color: "#fff", border: 0, borderRadius: 6, padding: 12, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              {loading ? "處理中..." : mode === "login" ? "登入會員" : mode === "signup" ? "立即註冊" : mode === "forgot" ? "寄送重設密碼信" : "確認修改密碼"}
            </button>
            {mode === "login" && <button type="button" onClick={() => { setMode("forgot"); setMsg(""); }} style={{ background: "none", border: 0, color: "#8c7864", fontSize: 12, cursor: "pointer", textDecoration: "underline" }}>忘記密碼？點此重設</button>}
            {msg && <div style={{ background: "#ebe3d5", padding: 10, borderRadius: 6, fontSize: 12, textAlign: "center" }}>{msg}</div>}
          </form>
        )}
      </div>
    </div>
  );
}
