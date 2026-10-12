"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/**
 * Minimal toast notifications (status feedback, undo affordances).
 * Announced via role="status" (polite) for info/success and role="alert"
 * for errors; an optional action button supports 会话内撤销 (F04).
 */
export interface ToastOptions {
  message: string;
  tone?: "info" | "success" | "danger";
  action?: { label: string; onClick: () => void };
  /** ms before auto-dismiss; 0 keeps the toast until dismissed. */
  durationMs?: number;
}

interface ToastRecord extends Required<Omit<ToastOptions, "action" | "durationMs">> {
  id: number;
  action?: ToastOptions["action"];
  durationMs: number;
}

const ToastContext = createContext<(options: ToastOptions) => void>(() => {});

export function useToast(): (options: ToastOptions) => void {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const ownedTimers = timers.current;
    return () => {
      for (const timer of ownedTimers.values()) clearTimeout(timer);
      ownedTimers.clear();
    };
  }, []);

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (options: ToastOptions) => {
      const id = nextId.current++;
      const durationMs = options.durationMs ?? (options.action ? 8000 : 4000);
      const record: ToastRecord = {
        id,
        message: options.message,
        tone: options.tone ?? "info",
        action: options.action,
        durationMs,
      };
      setToasts((current) => [...current.slice(-3), record]);
      if (durationMs > 0) {
        timers.current.set(id, setTimeout(() => dismiss(id), durationMs));
      }
    },
    [dismiss],
  );

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="jd-toast-stack pointer-events-none fixed inset-x-0 z-[600] flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tone === "danger" ? "alert" : "status"}
            className="jd-toast jd-alert pointer-events-auto flex max-w-md items-center gap-3"
            data-tone={toast.tone}
          >
            <span className="text-sm">{toast.message}</span>
            {toast.action ? (
              <button
                type="button"
                className="jd-btn jd-btn--secondary shrink-0"
                onClick={() => {
                  toast.action?.onClick();
                  dismiss(toast.id);
                }}
              >
                {toast.action.label}
              </button>
            ) : null}
            <button
              type="button"
              aria-label="关闭通知"
              className="shrink-0 text-ink-soft"
              onClick={() => dismiss(toast.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
