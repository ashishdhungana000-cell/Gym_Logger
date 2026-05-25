"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "next/navigation";
import { Dumbbell, AlertCircle, X } from "lucide-react";

export default function LoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    if (user) {
      router.push("/");
    }
  }, [user, router]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setError(null);
    try {
      await login();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during sign in. Please try again.");
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-dvh w-full flex items-center justify-center bg-gradient-to-tr from-bg-primary via-bg-secondary to-bg-accent px-4 py-8 relative overflow-hidden">
      {/* Background ambient glow shapes */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-accent/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent-active/5 rounded-full blur-[120px]" />

      <div className="w-full max-w-sm bg-bg-secondary/80 backdrop-blur-md border border-border/60 p-8 rounded-[32px] shadow-card-lg relative flex flex-col items-center text-center space-y-8 animate-slide-up">
        {/* App Logo */}
        <div className="relative">
          <div className="w-16 h-16 bg-accent rounded-2xl flex items-center justify-center text-text-on-accent shadow-btn animate-pulse-ring">
            <Dumbbell className="w-8 h-8 rotate-[-15deg]" />
          </div>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-text-primary via-accent to-accent-active bg-clip-text text-transparent">
            Gym Logger
          </h1>
          <p className="text-sm text-text-secondary">
            Log sets in seconds. Reach your goals faster.
          </p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="w-full bg-red-100/10 border border-danger/20 text-danger p-3.5 rounded-2xl text-xs font-semibold flex items-start space-x-2 relative animate-fade-in text-left">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1 pr-4">{error}</span>
            <button
              onClick={() => setError(null)}
              className="absolute top-3 right-3 text-danger/60 hover:text-danger active:scale-90"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="w-full space-y-4">
          <button
            onClick={handleSignIn}
            disabled={isSigningIn}
            className="w-full py-4 bg-accent hover:bg-accent-hover text-text-on-accent font-bold rounded-2xl shadow-btn hover:shadow-btn-hover active:scale-95 transition-all flex items-center justify-center space-x-3 disabled:opacity-75 disabled:pointer-events-none"
          >
            {isSigningIn ? (
              <div className="w-5 h-5 border-2 border-text-on-accent/30 border-t-text-on-accent rounded-full animate-spin" />
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Sign in with Google</span>
              </>
            )}
          </button>

          <p className="text-[10px] text-text-tertiary select-none">
            Gym Logger uses secure Google authentication. We do not store your password.
          </p>
        </div>
      </div>
    </div>
  );
}
