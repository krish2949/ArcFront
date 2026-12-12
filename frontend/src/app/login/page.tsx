"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Alert from "@/components/Alert";
import AwsLogo from "@/components/AwsLogo";
import { useAuth } from "@/lib/auth";

const DEMO_CREDENTIALS = { account: "123456789012", username: "admin", password: "admin123" };

function LoginForm() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  // where to go after signing in (the console sets ?next= when it bounces you here)
  const next = useSearchParams().get("next") || "/hosted-zones";

  const [account, setAccount] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // someone who is already signed in has no business on this page
  useEffect(() => {
    if (!loading && user) router.replace(next);
  }, [loading, user, next, router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await login(account, username, password);
      router.replace(next);
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = () => {
    setAccount(DEMO_CREDENTIALS.account);
    setUsername(DEMO_CREDENTIALS.username);
    setPassword(DEMO_CREDENTIALS.password);
  };

  return (
    <div className="login-page">
      <AwsLogo width={88} textColor="currentColor" />
      <form className="login-card" onSubmit={submit}>
        <h1>Sign in as IAM user</h1>
        {error && <Alert>{error}</Alert>}

        <div className="field">
          <label htmlFor="account">Account ID (12 digits) or account alias</label>
          <input
            id="account"
            className="input"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            required
            autoFocus
          />
        </div>
        <div className="field">
          <label htmlFor="username">IAM user name</label>
          <input
            id="username"
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button className="login-btn" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>

        <div className="demo-box">
          Demo credentials: account <code>{DEMO_CREDENTIALS.account}</code>, user{" "}
          <code>{DEMO_CREDENTIALS.username}</code>, password <code>{DEMO_CREDENTIALS.password}</code>.{" "}
          <button type="button" className="btn btn-link" onClick={fillDemoCredentials}>
            Fill in
          </button>
        </div>
      </form>
    </div>
  );
}

// useSearchParams needs a Suspense boundary in the App Router
export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
