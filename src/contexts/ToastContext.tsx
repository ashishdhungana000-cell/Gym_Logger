"use client";

import React, { createContext, useContext, useState, useCallback, useRef } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface Toast {
  id: string;
  message: string;
  action?: ToastAction;
  duration?: number;
}

interface ToastContextType {
  showToast: (message: string, options?: { action?: ToastAction; duration?: number }) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timeouts = useRef<Record<string, NodeJS.Timeout>>({});

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (timeouts.current[id]) {
      clearTimeout(timeouts.current[id]);
      delete timeouts.current[id];
    }
  }, []);

  const showToast = useCallback(
    (message: string, options?: { action?: ToastAction; duration?: number }) => {
      const id = Math.random().toString(36).substring(2, 9);
      const duration = options?.duration ?? 5000;

      const newToast: Toast = {
        id,
        message,
        action: options?.action,
        duration,
      };

      setToasts((prev) => [...prev, newToast]);

      timeouts.current[id] = setTimeout(() => {
        dismissToast(id);
      }, duration);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      
      {/* Toast Render Area */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4 flex flex-col space-y-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="pointer-events-auto w-full bg-bg-secondary border border-border/80 text-text-primary px-4 py-3.5 rounded-2xl shadow-card-lg flex items-center justify-between space-x-3 overflow-hidden relative"
            >
              {/* Progress Bar background timer indication */}
              {toast.duration && (
                <motion.div
                  initial={{ width: "100%" }}
                  animate={{ width: "0%" }}
                  transition={{ duration: toast.duration / 1000, ease: "linear" }}
                  className="absolute bottom-0 left-0 h-1 bg-accent/40"
                />
              )}

              <span className="text-sm font-medium pr-2 select-none leading-tight">
                {toast.message}
              </span>

              <div className="flex items-center space-x-2 shrink-0">
                {toast.action && (
                  <button
                    onClick={() => {
                      toast.action?.onClick();
                      dismissToast(toast.id);
                    }}
                    className="px-3 py-1.5 bg-accent-light text-accent rounded-xl text-xs font-bold hover:bg-accent hover:text-text-on-accent transition-all active:scale-95 duration-100"
                  >
                    {toast.action.label}
                  </button>
                )}
                
                <button
                  onClick={() => dismissToast(toast.id)}
                  className="p-1 hover:bg-bg-tertiary rounded-lg text-text-tertiary hover:text-text-primary transition-all active:scale-90"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
