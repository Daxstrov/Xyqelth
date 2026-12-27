/* ==========================================================================
   REPUBLIC OF XYQELTH — components/shared/ToastNotification.tsx
   The Republic's toast system — same look and timing as the original.
   ========================================================================== */

'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

interface ToastContextValue {
  toast: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => undefined });

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

interface ToastEntry {
  id: number;
  message: string;
  leaving: boolean;
}

let nextToastId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>[]>>(new Map());

  const toast = useCallback((message: string) => {
    const id = nextToastId++;
    setToasts((prev) => [...prev.slice(-2), { id, message, leaving: false }]);
    timers.current.set(id, [
      setTimeout(() => {
        setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
      }, 2400),
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        timers.current.delete(id);
      }, 2750),
    ]);
  }, []);

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((list) => list.forEach(clearTimeout));
      map.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="toast-root" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={'toast' + (t.leaving ? ' leaving' : '')}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
