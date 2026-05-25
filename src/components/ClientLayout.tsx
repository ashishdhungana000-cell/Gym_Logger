"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AuthContextProvider } from "../contexts/AuthContext";
import { ThemeProvider } from "../contexts/ThemeContext";
import { SettingsProvider } from "../contexts/SettingsContext";
import AuthGuard from "./AuthGuard";
import { ErrorBoundary } from "./feedback/ErrorBoundary";
import PageTransition from "./PageTransition";
import BottomNav from "./BottomNav";
import { ToastProvider } from "../contexts/ToastContext";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";

  return (
    <AuthContextProvider>
      <ThemeProvider>
        <SettingsProvider>
          <ToastProvider>
            <AuthGuard>
              <ErrorBoundary>
                {isLoginPage ? (
                  <main className="w-full min-h-dvh flex flex-col justify-center">
                    {children}
                  </main>
                ) : (
                  <div className="flex flex-col min-h-dvh w-full pb-24">
                    <div className="w-full max-w-lg mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))]">
                      <PageTransition>{children}</PageTransition>
                    </div>
                    <BottomNav />
                  </div>
                )}
              </ErrorBoundary>
            </AuthGuard>
          </ToastProvider>
        </SettingsProvider>
      </ThemeProvider>
    </AuthContextProvider>
  );
}
