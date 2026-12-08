"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAuthClient } from "@neon/auth/next";
import { ArrowRight, Eye, EyeOff, LogOut } from "lucide-react";

const client = createAuthClient();

export function SignIn({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await client.signIn.email({ email: String(form.get("email")).trim(), password: String(form.get("password")) });
      if (result.error) {
        setError(result.error.status >= 500 ? "Layanan masuk sedang tidak tersedia." : "Email atau kata sandi tidak sesuai.");
      } else {
        router.replace(returnTo);
        router.refresh();
      }
    } catch {
      setError("Koneksi bermasalah. Coba masuk lagi.");
    } finally {
      setPending(false);
    }
  }

  return <form className="form-stack" onSubmit={submit}>
    <label>Email kerja<input name="email" type="email" autoComplete="username" placeholder="nama@baznas.go.id" required /></label>
    <div className="password-field">
      <label htmlFor="login-password">Kata sandi</label>
      <div className="password-control">
        <input id="login-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan kata sandi" required />
        <button type="button" aria-controls="login-password" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          onClick={() => setShowPassword((visible) => !visible)}>
          {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        </button>
      </div>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button primary" disabled={pending}><ArrowRight size={16} />{pending ? "Memeriksa…" : "Masuk"}</button>
  </form>;
}

export function SignOut() {
  const router = useRouter();
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);

  async function exit() {
    setPending(true);
    setError(false);
    try {
      const result = await client.signOut();
      if (result.error) setError(true);
      else {
        router.replace("/masuk");
        router.refresh();
      }
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return <div><button className="button subtle" type="button" disabled={pending} onClick={exit}><LogOut size={16} />Keluar</button>
    {error && <p className="form-error" role="alert">Gagal keluar. Coba lagi.</p>}</div>;
}
