"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ClipboardList, Dumbbell, BarChart2, Settings as SettingsIcon } from "lucide-react";
import { cn } from "../lib/utils"; // We should create this small helper if it doesn't exist

export default function BottomNav() {
  const pathname = usePathname();

  const tabs = [
    { name: "Workout", path: "/", icon: Activity },
    { name: "Templates", path: "/templates", icon: ClipboardList },
    { name: "Movements", path: "/movements", icon: Dumbbell },
    { name: "History", path: "/history", icon: BarChart2 },
    { name: "Settings", path: "/settings", icon: SettingsIcon },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex justify-center w-full px-4 pb-[env(safe-area-inset-bottom)] pointer-events-none">
      <div className="w-full max-w-lg bg-glass backdrop-blur-xl border-t border-border/40 pointer-events-auto flex items-center justify-around h-16 rounded-t-3xl shadow-card-lg relative">
        {tabs.map((tab) => {
          const isActive = pathname === tab.path;
          const Icon = tab.icon;

          return (
            <Link
              key={tab.path}
              href={tab.path}
              className={cn(
                "flex flex-col items-center justify-center w-16 h-full relative transition-all duration-150 active:scale-90 text-[10px] font-bold tracking-wider uppercase",
                isActive
                  ? "text-accent scale-105 drop-shadow-[0_0_8px_rgba(59,130,246,0.3)]"
                  : "text-text-tertiary hover:text-accent/70"
              )}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{tab.name}</span>
              {isActive && (
                <span className="absolute bottom-1 w-1 h-1 bg-accent rounded-full animate-fade-in" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
