// src/pages/ManagerReportsPage.jsx
import React, { useEffect, useMemo, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE;

function toISODate(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Monday as start-of-week
function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0..6 (Sun..Sat)
  const diff = (day + 6) % 7; // days since Monday
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Build midnight-UTC ISO string for the given local date
function weekStartToISODateTimeUTC(d) {
  const atUTC = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0));
  return atUTC.toISOString(); // e.g., 2025-09-15T00:00:00.000Z
}

export default function ManagerReportsPage() {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const isManager =
    user?.role === "Manager" ||
    (Array.isArray(user?.roles) && user.roles.includes("Manager")) ||
    user?.isManager === true;

  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [data, setData] = useState(null);

  const weekStart = useMemo(() => startOfWeek(anchorDate), [anchorDate]);
  const weekStartISO = useMemo(() => toISODate(weekStart), [weekStart]);

  async function load() {
    if (!token) return (window.location.href = "/login");
    if (!isManager) return setErr("You don’t have access to Manager Reports.");

    setLoading(true);
    setErr("");
    try {
      const weekStartISODateTime = weekStartToISODateTimeUTC(weekStart);
      const url = `${API_BASE}/api/manager/reports/weekly?weekStart=${encodeURIComponent(
        weekStartISODateTime
      )}`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status} ${res.statusText}${text ? ` - ${text}` : ""}`);
      }

      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error("Weekly report error:", e);
      setData(null);
    //   setErr(`Failed to fetch weekly report. ${e?.message ?? ""}`);
      setErr(`Development under progress...`)
    
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStartISO]);

  const rows = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (typeof data === "object") return [data];
    return [];
  }, [data]);

  const columns = useMemo(() => {
    const set = new Set();
    rows.forEach((r) => Object.keys(r || {}).forEach((k) => set.add(k)));
    return [...set];
  }, [rows]);

  function downloadCSV() {
    if (!rows.length) return;
    const esc = (v) => {
      if (v == null) return "";
      const s = String(v);
      if (s.includes(",") || s.includes("\n") || s.includes('"')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const header = columns.map(esc).join(",");
    const body = rows.map((r) => columns.map((c) => esc(r?.[c])).join(",")).join("\n");
    const csv = header + "\n" + body;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "weekly_report_" + weekStartISO + ".csv"; // filename
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Manager Weekly Reports</h1>
            <p className="text-slate-600 text-sm">
              Week starting <span className="font-medium">{weekStartISO}</span>
            </p>
          </div>
          <div className="flex items-end gap-2">
            <label className="text-sm">
              Week anchor date
              <input
                type="date"
                className="ml-2 border rounded px-2 py-1"
                value={toISODate(anchorDate)}
                onChange={(e) => setAnchorDate(new Date(e.target.value))}
              />
            </label>
            <button
              onClick={load}
              className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-sm"
            >
              Refresh
            </button>
            <button
              onClick={downloadCSV}
              className="px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700 text-sm"
              disabled={!rows.length}
            >
              Export CSV
            </button>
          </div>
        </div>

        {err && <div className="text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded">{err}</div>}

        {loading ? (
          <div className="text-slate-600">Loading…</div>
        ) : !rows.length ? (
          <div className="text-slate-600">No data for this week.</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {columns.map((c) => (
                    <th
                      key={c}
                      className="text-left px-3 py-2 font-medium text-slate-700 border-b"
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="odd:bg-white even:bg-slate-50/30">
                    {columns.map((c) => (
                      <td key={c} className="px-3 py-2 border-b align-top">
                        {typeof row?.[c] === "object" ? (
                          <pre className="text-xs whitespace-pre-wrap">
                            {JSON.stringify(row[c], null, 2)}
                          </pre>
                        ) : (
                          String(row?.[c] ?? "")
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}