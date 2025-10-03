import React, { useState, useEffect } from "react";

const API_BASE = import.meta.env.VITE_API_BASE;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(""); //  toast text

  // Auto-hide toast after 2s
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/Auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        setError("Could not send reset email.");
        return;
      }

      setSent(true);
      setToast("Reset link sent to your email"); //show toast
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 relative">
      {/* Toast (top-right) */}
      {toast && (
        <div className="fixed top-4 right-4 bg-black text-white px-4 py-2 rounded shadow-lg opacity-90 transition-opacity">
          {toast}
        </div>
      )}

      <div className="w-full max-w-md bg-white shadow rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-black mb-4">
          <b>Forgot Password</b>
          <br />
        </h1>

        {sent ? (
          <div className="text-black">
            A reset link has been sent to your Email.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="text-sm text-red-600">{error}</div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                type="email"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-2 rounded-lg text-white transition ${
                loading
                  ? "bg-black opacity-50 cursor-not-allowed"
                  : "bg-black hover:bg-white hover:text-black hover:border-black border-2"
              }`}
            >
              {loading ? "Sending reset link…" : "Send reset link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}