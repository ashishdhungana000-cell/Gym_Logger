"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { useTheme } from "./ThemeContext";
import { getSettings, saveSettings } from "../lib/firestore";
import { UserSettings } from "../types";

interface SettingsContextType {
  unit: "kg" | "lbs";
  setUnit: (unit: "kg" | "lbs") => Promise<void>;
  themePreference: "system" | "light" | "dark";
  updateThemePreference: (theme: "system" | "light" | "dark") => Promise<void>;
  loadingSettings: boolean;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { setTheme } = useTheme();
  
  const [unit, setUnitState] = useState<"kg" | "lbs">("kg");
  const [themePreference, setThemePreferenceState] = useState<"system" | "light" | "dark">("system");
  const [loadingSettings, setLoadingSettings] = useState(true);

  // Load settings when user changes
  useEffect(() => {
    async function loadUserSettings() {
      if (!user) {
        setUnitState("kg");
        setThemePreferenceState("system");
        setLoadingSettings(false);
        return;
      }

      setLoadingSettings(true);
      try {
        const fetched = await getSettings(user.uid);
        if (fetched) {
          setUnitState(fetched.unit || "kg");
          setThemePreferenceState(fetched.theme || "system");
          setTheme(fetched.theme || "system");
        } else {
          // Defaults if settings don't exist yet (though seeding should create them)
          setUnitState("kg");
          setThemePreferenceState("system");
          setTheme("system");
        }
      } catch (error) {
        console.error("Error loading user settings:", error);
      } finally {
        setLoadingSettings(false);
      }
    }

    loadUserSettings();
  }, [user, setTheme]);

  const setUnit = async (newUnit: "kg" | "lbs") => {
    setUnitState(newUnit);
    if (user) {
      await saveSettings(user.uid, {
        unit: newUnit,
        theme: themePreference,
      });
    }
  };

  const updateThemePreference = async (newTheme: "system" | "light" | "dark") => {
    setThemePreferenceState(newTheme);
    setTheme(newTheme);
    if (user) {
      await saveSettings(user.uid, {
        unit,
        theme: newTheme,
      });
    }
  };

  return (
    <SettingsContext.Provider
      value={{
        unit,
        setUnit,
        themePreference,
        updateThemePreference,
        loadingSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
