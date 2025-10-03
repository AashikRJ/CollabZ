// src/pages/ResetPasswordPage.jsx
import React, { useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_BASE;

// simple strength evaluator (letters+numbers minimum)
function evaluateStrength(pw) {
  const hasLetter = /[A-Za-z]/.test(pw);
  const hasNumber = /\d/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);
  const len = pw.length;

  if (len === 0) return { label: "", score: 0 };
  if (len < 8 || !(hasLetter && hasNumber))
    return { label: "Weak", score: 1 };

  // medium vs strong
  if ((hasLetter && hasNumber && len >= 8) && (len < 12 || !hasSymbol))
    return { label: "Medium", score: 2 };

  return { label: "Strong", score: 3 };
}

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const strength = useMemo(() => evaluateStrength(password), [password]);
  const meetsPolicy = useMemo(() => {
    const hasLetter = /[A-Za-z]/.test(password);
    const hasNumber = /\d/.test(password);
    return password.length >= 8 && hasLetter && hasNumber;
  }, [password]);

  const matches = password.length > 0 && password === confirm;
  const canSubmit = !submitting && meetsPolicy && matches && !!email && !!token;

  async function handleSubmit(e) {
  e.preventDefault();
  setError("");

  if (!canSubmit) return;

  setSubmitting(true);
  try {
    // searchParams already decodes, but some mail clients can still mangle +/%
    const safeEmail = decodeURIComponent(email);
    const safeToken = decodeURIComponent(token);

    const res = await fetch(`${API_BASE}/api/Auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: safeEmail,
        token: safeToken,
        newPassword: password,
        confirmNewPassword: confirm,
      }),
    });

    if (!res.ok) {
      // Try JSON first, then fallback to text to surface the real reason
      let msg = "Failed to reset password.";
      try {
        const ct = res.headers.get("content-type") || "";
        if (ct.includes("application/json")) {
          const data = await res.json();
          msg =
            data?.title ||
            data?.detail ||
            (data?.errors
              ? Object.values(data.errors).flat().join(" ")
              : msg);
        } else {
          const text = await res.text();
          if (text) msg = text;
        }
      } catch {}
      setError(msg);
      return;
    }

    setToast("Password reset successful! Redirecting to login…");
    setTimeout(() => navigate("/login", { replace: true }), 2000);
  } catch {
    setError("Network error. Please try again.");
  } finally {
    setSubmitting(false);
  }
}

  // bar styles by score
  const barClasses = [
    "bg-gray-200", // 0
    "bg-red-500",  // 1 weak
    "bg-yellow-500", // 2 medium
    "bg-green-600", // 3 strong
  ];
  const barWidth = ["w-0", "w-1/3", "w-2/3", "w-full"][strength.score];

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 relative">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 bg-black text-white px-4 py-2 rounded shadow-lg transition-opacity duration-300">
          {toast}
        </div>
      )}

      <div className="w-full max-w-md bg-white shadow rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-blue-700 mb-4">Reset Password</h1>

        {/* Hidden technical fields preview (read-only) */}
        <div className="mb-4 text-xs text-slate-500">
          <div><span className="font-medium">Email:</span> {email || "(missing in URL)"}</div>
          <div><span className="font-medium">Token:</span> {token ? "present" : "(missing in URL)"}</div>
        </div>

        {error && (
          <div className="mb-4 rounded bg-rose-50 text-rose-700 px-4 py-2 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* New password */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              New Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="At least 8 chars, letters & numbers"
              required
            />

            {/* Strength meter */}
            <div className="mt-2">
              <div className="h-2 w-full bg-gray-200 rounded">
                <div
                  className={`h-2 ${barWidth} ${barClasses[strength.score]} rounded transition-all duration-300`}
                ></div>
              </div>
              {strength.label && (
                <div
                  className={`mt-1 text-xs ${
                    strength.score === 1
                      ? "text-red-600"
                      : strength.score === 2
                      ? "text-yellow-700"
                      : strength.score === 3
                      ? "text-green-700"
                      : "text-slate-500"
                  }`}
                >
                  {strength.label}
                </div>
              )}
              <ul className="mt-2 text-xs text-slate-600 space-y-1">
                <li className={password.length >= 8 ? "text-green-700" : ""}>
                  • At least 8 characters
                </li>
                <li className={/[A-Za-z]/.test(password) ? "text-green-700" : ""}>
                  • Includes a letter (a-z)
                </li>
                <li className={/\d/.test(password) ? "text-green-700" : ""}>
                  • Includes a number (0-9)
                </li>
              </ul>
            </div>
          </div>

          {/* Confirm password */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                setError("");
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Re-enter password"
              required
            />
            {confirm.length > 0 && !matches && (
              <p className="mt-1 text-xs text-rose-600">
                Passwords do not match.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className={`w-full py-2 rounded-lg text-white transition ${
              canSubmit
                ? "bg-blue-600 hover:bg-blue-700"
                : "bg-blue-400 cursor-not-allowed"
            }`}
          >
            {submitting ? "Resetting password…" : "Reset password"}
          </button>
        </form>
      </div>
    </div>
  );
}