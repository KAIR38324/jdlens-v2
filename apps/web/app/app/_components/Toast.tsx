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
import { WorkIcon } from "./WorkIcon";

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

interface ToastTimer {
  handle: ReturnType<typeof setTimeout> | undefined;
  started: number;
  remaining: number;
  pausedBy: Set<"pointer" | "keyboard">;
}

export function useToast(): (options: ToastOptions) => void {
  return useContext(ToastContext);
}

export function ToastProvider({ children, defaultDuration = 4000 }: { children: React.ReactNode; defaultDuration?: number }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const visible = useRef<ToastRecord[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ToastTimer>());

  useEffect(() => {
    const ownedTimers = timers.current;
    return () => {
      for (const timer of ownedTimers.values()) clearTimeout(timer.handle);
      ownedTimers.clear();
    };
  }, []);

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer.handle);
    timers.current.delete(id);
    visible.current = visible.current.filter(toast => toast.id !== id);
    setToasts(visible.current);
  }, []);

  const pauseTimer = (id: number, source: "pointer" | "keyboard", pause: boolean) => {
    const timer = timers.current.get(id);
    if (!timer) return;
    if (pause) {
      timer.pausedBy.add(source);
      if (timer.handle === undefined) return;
      clearTimeout(timer.handle);
      timer.handle = undefined;
      timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.started));
    } else if (timer.pausedBy.delete(source) && !timer.pausedBy.size) {
      timer.started = Date.now();
      timer.handle = setTimeout(() => dismiss(id), timer.remaining);
    }
  };

  const push = useCallback(
    (options: ToastOptions) => {
      const durationMs = options.durationMs ?? (options.action ? 8000 : defaultDuration);
      // Identical messages can share a lifetime. Two undo buttons may refer to
      // different objects even if their labels match, so keep both actions.
      const duplicate = !options.action && visible.current.find(toast =>
        !toast.action && toast.message === options.message && toast.tone === (options.tone ?? "info")
        && toast.durationMs === durationMs);
      if (duplicate) dismiss(duplicate.id);
      if (visible.current.length >= 4) dismiss(visible.current[0]!.id);
      const id = nextId.current++;
      const record: ToastRecord = {
        id,
        message: options.message,
        tone: options.tone ?? "info",
        action: options.action,
        durationMs,
      };
      visible.current = [...visible.current, record];
      setToasts(visible.current);
      if (durationMs > 0) {
        timers.current.set(id, {
          handle: setTimeout(() => dismiss(id), durationMs),
          remaining: durationMs, started: Date.now(), pausedBy: new Set(),
        });
      }
    },
    [defaultDuration, dismiss],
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
            className="jd-toast pointer-events-auto flex max-w-md items-center gap-3"
            data-tone={toast.tone}
            onPointerEnter={() => pauseTimer(toast.id, "pointer", true)}
            onPointerLeave={() => pauseTimer(toast.id, "pointer", false)}
            onPointerCancel={() => pauseTimer(toast.id, "pointer", false)}
            onFocus={() => pauseTimer(toast.id, "keyboard", true)}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) pauseTimer(toast.id, "keyboard", false);
            }}
            style={toast.durationMs > 500 ? { "--desk-toast-exit": `${toast.durationMs - 150}ms` } as React.CSSProperties : undefined}
          >
            <WorkIcon name={toast.tone === "success" ? "success" : toast.tone === "danger" ? "warning" : "info"} />
            <span className="text-sm">{toast.message}</span>
            {toast.action ? (
              <button
                type="button"
                className="jd-toast-action"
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
              className="jd-toast-close"
              onClick={() => dismiss(toast.id)}
            >
              <WorkIcon name="close" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
