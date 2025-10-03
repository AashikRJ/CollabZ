// src/components/ConfirmModal.jsx
import React from "react";
 
export default function ConfirmModal({ open, title, message, onConfirm, onCancel }) {
  if (!open) return null;
 
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm">
        <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
 
        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded bg-slate-200 text-slate-700 hover:bg-slate-300 transition-colors duration-300 ease-in-out"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700 transition-colors duration-300 ease-in-out"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}