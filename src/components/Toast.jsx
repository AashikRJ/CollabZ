// src/components/Toast.jsx
import React, { useEffect, useState } from "react";

export default function Toast({ message, onClose, duration = 2000 }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!message) return;

    setVisible(true); // trigger fade in

    // fade out before removing
    const hideTimer = setTimeout(() => {
      setVisible(false);
    }, duration - 300); // start fade-out 300ms before end

    const removeTimer = setTimeout(() => {
      onClose?.();
    }, duration);

    return () => {
      clearTimeout(hideTimer);
      clearTimeout(removeTimer);
    };
  }, [message, duration, onClose]);

  if (!message) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      <div
        className={`px-6 py-3 rounded-lg text-white text-lg shadow-lg transition-opacity duration-300 ${
          visible ? "opacity-60 bg-black" : "opacity-0 bg-black"
        }`}
      >
        {message}
      </div>
    </div>
  );
}