import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../services/api.js";

export default function AuthPage() {
  const location = useLocation();
  const registerMode = location.pathname === "/register";
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/products"} replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const currentUser = await signIn(registerMode ? "register" : "login", form);
      navigate(currentUser.role === "admin" ? "/admin" : "/products");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-story">
        <p className="eyebrow">WELCOME TO MARKETWAY</p>
        <h1>Good finds.<br /><span>Made simple.</span></h1>
        <p>Explore everyday essentials, keep your cart in sync, and follow every order from checkout to delivery.</p>
        <div className="story-points"><span>01 &nbsp; Browse products</span><span>02 &nbsp; Secure checkout</span><span>03 &nbsp; Track your order</span></div>
      </div>
      <form className="panel auth-card" onSubmit={submit}>
        <p className="eyebrow">{registerMode ? "GET STARTED" : "YOUR ACCOUNT"}</p>
        <h2>{registerMode ? "Create your account" : "Welcome back"}</h2>
        <p className="muted">{registerMode ? "Join us to save your cart and manage orders." : "Sign in to pick up where you left off."}</p>
        {registerMode && <label>Full name<input required minLength="2" maxLength="80" autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>}
        <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        <label>Password<input required type="password" minLength="8" autoComplete={registerMode ? "new-password" : "current-password"} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
        {error && <p className="notice notice-error">{error}</p>}
        <button className="button button-primary button-wide" disabled={busy}>{busy ? "Please wait…" : registerMode ? "Create account" : "Sign in"}</button>
        <p className="auth-switch">{registerMode ? "Already a member?" : "New to Marketway?"} <Link to={registerMode ? "/login" : "/register"}>{registerMode ? "Sign in" : "Create account"}</Link></p>
      </form>
    </section>
  );
}
