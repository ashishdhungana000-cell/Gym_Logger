"use client";

import React, { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { getMovements, getTemplates, seedMovementsInBatch, seedTemplatesInBatch } from "../../lib/firestore";
import { DEFAULT_MOVEMENTS, DEFAULT_TEMPLATES } from "../../lib/seedData";
import { Database, ArrowLeft, Check, AlertTriangle, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function SeedPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [seedingMovements, setSeedingMovements] = useState(false);
  const [seedingTemplates, setSeedingTemplates] = useState(false);

  const handleSeedMovements = async () => {
    if (!user) return;
    setSeedingMovements(true);
    try {
      const existing = await getMovements(user.uid);
      if (existing.length > 0) {
        showToast("Movements are already seeded! Skiped seeding.");
      } else {
        await seedMovementsInBatch(user.uid, DEFAULT_MOVEMENTS);
        showToast("Successfully seeded 60+ exercises!");
      }
    } catch (err) {
      console.error(err);
      showToast("Error seeding movements.");
    } finally {
      setSeedingMovements(false);
    }
  };

  const handleSeedTemplates = async () => {
    if (!user) return;
    setSeedingTemplates(true);
    try {
      const existing = await getTemplates(user.uid);
      if (existing.length > 0) {
        showToast("Templates are already seeded! Skiped seeding.");
      } else {
        await seedTemplatesInBatch(user.uid, DEFAULT_TEMPLATES);
        showToast("Successfully seeded 3 full-body templates!");
      }
    } catch (err) {
      console.error(err);
      showToast("Error seeding templates.");
    } finally {
      setSeedingTemplates(false);
    }
  };

  return (
    <div className="space-y-6 py-6 animate-fade-in max-w-sm mx-auto">
      {/* Back button */}
      <Link
        href="/"
        className="flex items-center space-x-1.5 text-xs font-bold text-text-secondary hover:text-text-primary select-none active:scale-95 duration-100"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Home</span>
      </Link>

      <div className="text-center space-y-2 select-none">
        <div className="w-12 h-12 bg-accent-light text-accent rounded-full flex items-center justify-center mx-auto shadow-btn">
          <Database className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-black text-text-primary">Dev Seeding Utility</h2>
        <p className="text-xs text-text-secondary">
          Manually initialize your Firestore data subcollections.
        </p>
      </div>

      <div className="bg-bg-secondary border border-border/60 p-5 rounded-3xl shadow-card space-y-4">
        <div className="flex items-start space-x-2 text-xs text-amber-500 bg-amber-500/5 p-3 rounded-2xl border border-amber-500/10">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            Note: Seeding check is idempotent and will skip operation if matching collections already contain items.
          </span>
        </div>

        <div className="space-y-3 pt-2">
          {/* Seeding movements */}
          <button
            onClick={handleSeedMovements}
            disabled={seedingMovements}
            className="w-full py-3.5 bg-accent hover:bg-accent-hover text-text-on-accent font-bold rounded-2xl active:scale-95 transition-all flex items-center justify-center space-x-2 shadow-btn disabled:opacity-60"
          >
            {seedingMovements ? (
              <div className="w-4.5 h-4.5 border-2 border-text-on-accent/30 border-t-text-on-accent rounded-full animate-spin" />
            ) : (
              <>
                <ShieldCheck className="w-4.5 h-4.5" />
                <span>Seed Exercises (~60 items)</span>
              </>
            )}
          </button>

          {/* Seeding templates */}
          <button
            onClick={handleSeedTemplates}
            disabled={seedingTemplates}
            className="w-full py-3.5 bg-accent hover:bg-accent-hover text-text-on-accent font-bold rounded-2xl active:scale-95 transition-all flex items-center justify-center space-x-2 shadow-btn disabled:opacity-60"
          >
            {seedingTemplates ? (
              <div className="w-4.5 h-4.5 border-2 border-text-on-accent/30 border-t-text-on-accent rounded-full animate-spin" />
            ) : (
              <>
                <ShieldCheck className="w-4.5 h-4.5" />
                <span>Seed Pre-Built Routines (3 items)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
