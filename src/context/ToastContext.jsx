import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, Loader2, X } from 'lucide-react';

const ToastContext = createContext(null);

const TYPE_STYLE = {
  success: {
    border: 'border-emerald-500/35',
    iconBg: 'bg-emerald-500/15 text-emerald-400',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-rose-500/35',
    iconBg: 'bg-rose-500/15 text-rose-400',
    Icon: AlertCircle,
  },
  loading: {
    border: 'border-[#ff5a00]/45',
    iconBg: 'bg-[#ff5a00]/15 text-[#ff8a3d]',
    Icon: Loader2,
  },
  info: {
    border: 'border-[#ff8a3d]/35',
    iconBg: 'bg-[#ff5a00]/12 text-[#ff8a3d]',
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const seqRef = useRef(1);

  const dismiss = useCallback((id) => {
    const t = timersRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const scheduleRemove = useCallback(
    (id, duration) => {
      const existing = timersRef.current.get(id);
      if (existing) clearTimeout(existing);
      if (duration && duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timersRef.current.set(id, timer);
      }
    },
    [dismiss]
  );

  const push = useCallback(
    (type, message, opts = {}) => {
      const id = opts.id || `toast-${seqRef.current++}`;
      const duration =
        opts.duration !== undefined
          ? opts.duration
          : type === 'loading'
            ? 0
            : type === 'error'
              ? 4800
              : 3400;

      setToasts((prev) => {
        const next = prev.filter((item) => item.id !== id);
        return [...next.slice(-3), { id, type, message, title: opts.title || '' }];
      });

      scheduleRemove(id, duration);
      return id;
    },
    [scheduleRemove]
  );

  const update = useCallback(
    (id, type, message, opts = {}) => {
      if (!id) return push(type, message, opts);
      const duration =
        opts.duration !== undefined
          ? opts.duration
          : type === 'loading'
            ? 0
            : type === 'error'
              ? 4800
              : 3400;

      setToasts((prev) => {
        const exists = prev.some((item) => item.id === id);
        if (!exists) {
          return [...prev.slice(-3), { id, type, message, title: opts.title || '' }];
        }
        return prev.map((item) =>
          item.id === id
            ? { ...item, type, message, title: opts.title !== undefined ? opts.title : item.title }
            : item
        );
      });

      scheduleRemove(id, duration);
      return id;
    },
    [push, scheduleRemove]
  );

  const api = useRef({
    success: (msg, opts) => push('success', msg, opts),
    error: (msg, opts) => push('error', msg, opts),
    info: (msg, opts) => push('info', msg, opts),
    loading: (msg, opts) => push('loading', msg, opts),
    update,
    dismiss,
  });

  // Keep latest callbacks bound on api ref
  api.current.success = (msg, opts) => push('success', msg, opts);
  api.current.error = (msg, opts) => push('error', msg, opts);
  api.current.info = (msg, opts) => push('info', msg, opts);
  api.current.loading = (msg, opts) => push('loading', msg, opts);
  api.current.update = update;
  api.current.dismiss = dismiss;

  return (
    <ToastContext.Provider value={api.current}>
      {children}

      {/* Floating Toast Stack — Safe-area top on mobile, Bottom-right on desktop */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed z-[120] top-[max(0.75rem,env(safe-area-inset-top))] inset-x-3 sm:top-auto sm:left-auto sm:bottom-5 sm:right-5 flex flex-col gap-2 items-center sm:items-end pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const st = TYPE_STYLE[t.type] || TYPE_STYLE.info;
            const Icon = st.Icon;
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95, transition: { duration: 0.16 } }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={`pointer-events-auto w-full max-w-[calc(100vw-1.5rem)] sm:max-w-sm rounded-2xl bg-[var(--card)] border ${st.border} shadow-[0_18px_46px_-14px_rgba(0,0,0,0.72)] px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-start gap-2.5 sm:gap-3 text-[var(--text)]`}
              >
                <span className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${st.iconBg}`}>
                  <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${t.type === 'loading' ? 'animate-spin' : ''}`} />
                </span>
                <div className="flex-1 min-w-0 pt-0.5">
                  {t.title && (
                    <p className="text-[12px] sm:text-[12.5px] font-semibold text-[var(--text)] leading-tight mb-0.5">
                      {t.title}
                    </p>
                  )}
                  <p className="text-[12.5px] sm:text-[13.5px] leading-snug text-[var(--muted)] break-words">
                    {t.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-full text-[var(--dim)] hover:text-[var(--text)] hover:bg-[var(--card-2)] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
