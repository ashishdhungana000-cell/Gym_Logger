"use client";

import React, { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useSettings } from "../../contexts/SettingsContext";
import { useToast } from "../../contexts/ToastContext";
import { getWorkouts } from "../../lib/firestore";
import { LogOut, Sun, Moon, Laptop, Download, Info, Settings } from "lucide-react";
import { cn } from "../../lib/utils";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { unit, setUnit, themePreference, updateThemePreference } = useSettings();
  const { showToast } = useToast();

  const [exporting, setExporting] = useState(false);

  const handleExportCSV = async () => {
    if (!user) return;
    setExporting(true);
    try {
      const workouts = await getWorkouts(user.uid);
      
      const csvRows = [
        ["Date", "Movement", "Weight", "Unit", "Reps", "Notes"].join(","),
      ];

      workouts.forEach((workout) => {
        (workout.entries || []).forEach((entry) => {
          const date = workout.date;
          const movement = escapeCSV(entry.movementName);
          const weight = entry.weight;
          const entryUnit = entry.unit;
          const reps = entry.reps;
          const notes = escapeCSV(entry.notes || "");

          csvRows.push([date, movement, weight, entryUnit, reps, notes].join(","));
        });
      });

      const csvString = csvRows.join("\n");
      const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      const d = new Date();
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      
      link.href = url;
      link.setAttribute("download", `gym-log-${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      showToast("Data exported as CSV successfully!");
    } catch (err) {
      console.error(err);
      showToast("Failed to export data. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const escapeCSV = (str: string) => {
    if (!str) return '""';
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  return (
    <div className="space-y-6 py-4 animate-fade-in pb-16">
      {/* Title */}
      <div className="select-none">
        <h2 className="text-xl font-black tracking-tight text-text-primary">Settings</h2>
        <p className="text-xs text-text-tertiary font-bold uppercase tracking-wider">
          Customize your logging preferences
        </p>
      </div>

      <div className="space-y-4">
        {/* Profile Card */}
        <div className="bg-bg-secondary border border-border/50 p-5 rounded-3xl card-depth flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider block">
              Signed in as
            </span>
            <span className="font-extrabold text-sm text-text-primary truncate block max-w-[200px]">
              {user?.email || "Unknown User"}
            </span>
          </div>

          <button
            onClick={logout}
            className="flex items-center space-x-1.5 py-2.5 px-4 bg-red-500/10 text-danger hover:bg-danger hover:text-text-on-accent font-bold rounded-xl active:scale-95 duration-100 transition-all text-xs"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>

        {/* Appearance Card */}
        <div className="bg-bg-secondary border border-border/50 p-5 rounded-3xl card-depth space-y-3.5">
          <span className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider block">
            Appearance
          </span>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "system", label: "System", icon: Laptop },
              { id: "light", label: "Light", icon: Sun },
              { id: "dark", label: "Dark", icon: Moon },
            ].map((theme) => {
              const isActive = themePreference === theme.id;
              const Icon = theme.icon;

              return (
                <button
                  key={theme.id}
                  onClick={() => updateThemePreference(theme.id as any)}
                  className={cn(
                    "flex flex-col items-center justify-center p-3 rounded-2xl border font-bold text-xs transition-all active:scale-95 duration-100",
                    isActive
                      ? "bg-accent text-text-on-accent border-accent shadow-btn"
                      : "bg-bg-primary border-border/60 text-text-secondary hover:text-text-primary"
                  )}
                >
                  <Icon className="w-4 h-4 mb-1.5" />
                  <span>{theme.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Weight Unit Card */}
        <div className="bg-bg-secondary border border-border/50 p-5 rounded-3xl card-depth space-y-3.5">
          <span className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider block">
            Weight Unit
          </span>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: "kg", label: "Kilograms (kg)" },
              { id: "lbs", label: "Pounds (lbs)" },
            ].map((unitItem) => {
              const isActive = unit === unitItem.id;

              return (
                <button
                  key={unitItem.id}
                  onClick={() => setUnit(unitItem.id as any)}
                  className={cn(
                    "py-3.5 rounded-2xl border font-bold text-xs transition-all active:scale-95 duration-100",
                    isActive
                      ? "bg-accent text-text-on-accent border-accent shadow-btn"
                      : "bg-bg-primary border-border/60 text-text-secondary hover:text-text-primary"
                  )}
                >
                  {unitItem.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Data Section Card */}
        <div className="bg-bg-secondary border border-border/50 p-5 rounded-3xl card-depth space-y-3.5">
          <div>
            <span className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider block">
              Backup & Export
            </span>
            <p className="text-xs text-text-secondary mt-1">
              Download your entire workout logs to a CSV spreadsheet file.
            </p>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={exporting}
            className="w-full py-3.5 bg-bg-primary border border-border text-text-secondary hover:text-text-primary font-bold rounded-2xl active:scale-95 transition-all flex items-center justify-center space-x-2 text-xs hover:bg-border/30 disabled:opacity-60"
          >
            {exporting ? (
              <div className="w-4.5 h-4.5 border-2 border-text-secondary/30 border-t-text-secondary rounded-full animate-spin" />
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Export All Data as CSV</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center py-6 select-none space-y-1">
        <p className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider flex items-center justify-center space-x-1">
          <Settings className="w-3 h-3 rotate-[20deg]" />
          <span>Gym Logger • Built with Next.js & Firebase</span>
        </p>
        <p className="text-[9px] text-text-tertiary/75">
          Version 1.0.0
        </p>
      </footer>
    </div>
  );
}
