import React, { useEffect, useMemo, useState } from "react";
import API_BASE from "../lib/api";

function strengthInfo(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["Very weak", "Weak", "Okay", "Good", "Strong", "Elite"];
  return { score, label: labels[score] ?? "Very weak" };
}

export default function RegisterPage() {
  // form state
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  // ui state
  const [departments, setDepartments] = useState([]);
  const [deptLoading, setDeptLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // server feedback
  const [banner, setBanner] = useState("");
  const [serverErrors, setServerErrors] = useState([]);

  // modal
  const [showModal, setShowModal] = useState(false);
  const [countdown, setCountdown] = useState(3);

  // touched flags
  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    confirm: false,
  });

  // load departments
  useEffect(() => {
    (async () => {
      try {
        setDeptLoading(true);
        const res = await fetch(`${API_BASE}/api/Departments`);
        if (res.ok) setDepartments(await res.json());
      } finally {
        setDeptLoading(false);
      }
    })();
  }, []);

  // derived validations
  const emailValid = useMemo(
    () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()),
    [email]
  );
  const nameValid = useMemo(() => displayName.trim().length > 0, [displayName]);

  // ✅ Updated password validation: ≥8 chars, at least 1 uppercase, 1 lowercase, 1 number, 1 symbol
  const passPolicyOk = useMemo(
    () =>
      password.length >= 8 &&
      /[A-Z]/.test(password) &&      // at least one uppercase
      /[a-z]/.test(password) &&      // at least one lowercase
      /\d/.test(password) &&         // at least one digit
      /[^A-Za-z0-9]/.test(password), // at least one symbol
    [password]
  );

  const confirmOk = useMemo(
    () => confirm.length > 0 && confirm === password,
    [confirm, password]
  );

  const isFormValid = nameValid && emailValid && passPolicyOk && confirmOk;

  // field messages
  const nameMsg = !nameValid ? "Display name is required." : "";
  const emailMsg = !emailValid ? "Enter a valid email address." : "";
  const passMsg = !passPolicyOk
    ? "Password must be ≥ 8 chars and include uppercase, lowercase, numbers, and a symbol."
    : "";
  const confirmMsg = !confirmOk ? "Passwords must match." : "";

  const pwStrength = useMemo(() => strengthInfo(password), [password]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBanner("");
    setServerErrors([]);
    if (!isFormValid) return;

    setSubmitting(true);
    try {
      const body = {
        displayName: displayName.trim(),
        email: email.trim(),
        password,
        confirmPassword: confirm,
        ...(departmentId ? { departmentId } : {}),
      };

      const res = await fetch(`${API_BASE}/api/Auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setShowModal(true);
        let seconds = 3;
        setCountdown(seconds);
        const it = setInterval(() => {
          seconds -= 1;
          setCountdown(seconds);
          if (seconds <= 0) {
            clearInterval(it);
            window.location.href = "/login";
          }
        }, 1000);
        return;
      }

      // ✅ Improved server error handling
      let title = "Registration failed.";
      let list = [];
      try {
        const data = await res.json();

        if (res.status === 409) {
          title = "Email already exists.";
        } else if (data?.message) {
          title = data.message;
        } else if (data?.title) {
          title = data.title;
        }

        if (Array.isArray(data?.errors)) {
          list = data.errors.map((e) => e.description || e);
        } else if (data?.errors && typeof data.errors === "object") {
          for (const [k, v] of Object.entries(data.errors)) {
            list.push(`${k}: ${Array.isArray(v) ? v.join(" ") : v}`);
          }
        } else if (data?.detail) {
          list.push(data.detail);
        }
      } catch {
        list.push("Unexpected error occurred.");
      }

      setBanner(title);
      setServerErrors(list);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow p-8 relative">
        <h1 className="text-3xl font-extrabold text-black text-center">
          Create your CollabZ account
        </h1>

        {banner && (
          <div className="mt-6 rounded-lg bg-rose-50 text-rose-700 px-4 py-3 text-sm">
            <div className="font-medium">{banner}</div>
            {serverErrors.length > 0 && (
              <ul className="mt-2 list-disc pl-5 space-y-1">
                {serverErrors.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form className="mt-6 space-y-5" onSubmit={onSubmit} noValidate>
          {/* Display Name */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Display name <span className="text-rose-600">*</span>
            </label>
            <input
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, name: true }))}
              placeholder="Jane Doe"
            />
            {touched.name && !nameValid && (
              <p className="mt-1 text-xs text-rose-600">{nameMsg}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Email <span className="text-rose-600">*</span>
            </label>
            <input
              required
              type="email"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, email: true }))}
              placeholder="you@example.com"
            />
            {touched.email && !emailValid && (
              <p className="mt-1 text-xs text-rose-600">{emailMsg}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Password <span className="text-rose-600">*</span>
            </label>
            <input
              required
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
              placeholder="••••••••"
            />
            {touched.password && !passPolicyOk && (
              <p className="mt-1 text-xs text-rose-600">{passMsg}</p>
            )}

            {password && (
              <div className="mt-2">
                {/* width still reflects overall strength; color reflects policy */}
                <div className="h-2 w-full bg-slate-200 rounded-full">
                  {(() => {
                    const meetsPolicy = passPolicyOk; // already computed above
                    const widthPct = Math.min(
                      100,
                      Math.round((pwStrength.score / 5) * 100)
                    );
                    const colorClass = meetsPolicy
                      ? "bg-emerald-500" // green ONLY when policy is met
                      : pwStrength.score >= 3
                      ? "bg-yellow-500" // getting close
                      : "bg-rose-500"; // weak

                    return (
                      <div
                        className={`h-full ${colorClass} rounded-full transition-all`}
                        style={{ width: `${widthPct}%` }}
                      />
                    );
                  })()}
                </div>

                <p className="text-xs mt-1 text-slate-500">
                  Strength: {pwStrength.label} · Policy:{" "}
                  <span
                    className={
                      passPolicyOk ? "text-emerald-600" : "text-rose-600"
                    }
                  >
                    {passPolicyOk
                      ? "Met"
                      : "Not met (8+ chars, uppercase, lowercase, numbers & symbol)"}
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Confirm password <span className="text-rose-600">*</span>
            </label>
            <input
              required
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
              placeholder="••••••••"
            />
            {touched.confirm && !confirmOk && (
              <p className="mt-1 text-xs text-rose-600">{confirmMsg}</p>
            )}
          </div>

          <button
  type="submit"
  disabled={!isFormValid || submitting}
  className={`w-full py-2 rounded-lg text-white border-2 font-bold transition-all duration-300 ease-in-out
    ${
      !isFormValid || submitting
        ? "bg-gray-400 cursor-not-allowed opacity-60" // <- grey when disabled
        : "bg-black hover:bg-black hover:text-white hover:border-2 hover:border-black"
    }
  `}
>
  {submitting ? "Creating…" : "Create account"}
</button>


          <p className="mt-4 text-center text-sm text-gray-600">
            Already have an account?{" "}
            <a href="/login" className="text-blue-600 hover:underline">
              Sign in
            </a>
          </p>
        </form>

        {/* Success Modal */}
        {showModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/40">
            <div className="bg-white p-6 rounded-xl shadow-xl text-center w-80">
              <h2 className="text-lg font-bold text-black">
                Registration Successful
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Redirecting to login page in {countdown}…
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
