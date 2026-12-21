"use client";
import { useState } from "react";
import Image from "next/image";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { request } from "../request";

export default function SignIn() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <div className="signin">
    <form onSubmit={async event => {
      event.preventDefault();
      if (busy) return;
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      setBusy(true);
      setError("");
      try {
        await request("login", fields);
        location.replace("/admin");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Sign-in failed.");
        setBusy(false);
      }
    }}>
      <Image src="/images/logo.webp" alt="Lake N Trails" width={72} height={72} />
      <small>Lake N Trails · Staff access</small>
      <h1>Resort management</h1>
      <label>Email address<input name="email" type="email" autoComplete="username" required /></label>
      <label>Access key<input type="password" name="key" autoComplete="current-password" required maxLength={128} /></label>
      {error && <p role="alert">{error}</p>}
      <button className="gold" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <ArrowRight /></button>
      <p><LockKeyhole /> Authorized administrators only</p>
    </form>
  </div>;
}
