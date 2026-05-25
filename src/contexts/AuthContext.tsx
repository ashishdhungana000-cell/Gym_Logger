"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signOut,
  signInWithPopup,
  signInWithRedirect,
  User,
} from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";
import { getMovements, seedMovementsInBatch, seedTemplatesInBatch, saveSettings, getSettings } from "../lib/firestore";
import { DEFAULT_MOVEMENTS, DEFAULT_TEMPLATES } from "../lib/seedData";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthContextProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.warn("Popup sign-in failed, falling back to redirect:", error);
      if (
        error.code === "auth/popup-blocked" ||
        error.code === "auth/popup-closed-by-user" ||
        error.code === "auth/cancelled-popup-request"
      ) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        throw error;
      }
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          // Perform first-time seeding check
          const movements = await getMovements(currentUser.uid);
          if (movements.length === 0) {
            console.log("Seeding default movements, templates, and settings...");
            await seedMovementsInBatch(currentUser.uid, DEFAULT_MOVEMENTS);
            await seedTemplatesInBatch(currentUser.uid, DEFAULT_TEMPLATES);
            
            // Check if settings already exist, if not, save default settings
            const currentSettings = await getSettings(currentUser.uid);
            if (!currentSettings) {
              await saveSettings(currentUser.uid, {
                unit: "kg",
                theme: "system",
              });
            }
            console.log("Seeding completed successfully.");
          }
        } catch (err) {
          console.error("Error during auth seeding check:", err);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthContextProvider");
  }
  return context;
}
