"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useSettings } from "../contexts/SettingsContext";
import { useToast } from "../contexts/ToastContext";
import { Movement, Workout, WorkoutEntry } from "../types";
import {
  getMovements,
  getWorkout,
  getWorkouts,
  addEntryToWorkout,
  deleteWorkoutEntry,
  updateWorkoutEntry,
  completeWorkout,
  deleteWorkout,
} from "../lib/firestore";
import WorkoutForm from "../components/workout/WorkoutForm";
import WorkoutList from "../components/workout/WorkoutList";
import { SkeletonList } from "../components/feedback/Skeleton";
import { Dumbbell, Award, Flame, RotateCcw, Check } from "lucide-react";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { cn } from "../lib/utils";

export default function Home() {
  const { user } = useAuth();
  const { unit: defaultUnit } = useSettings();
  const { showToast } = useToast();

  const [movements, setMovements] = useState<Movement[]>([]);
  const [entries, setEntries] = useState<WorkoutEntry[]>([]);
  const [history, setHistory] = useState<Workout[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [createdAt, setCreatedAt] = useState<number | null>(null);

  const [finishStage, setFinishStage] = useState<"initial" | "confirm">("initial");
  
  const finishTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const deleteSyncTimeouts = useRef<Record<string, NodeJS.Timeout>>({});
  const previousEntriesRef = useRef<WorkoutEntry[]>([]);

  // Get local date string YYYY-MM-DD
  const getTodayId = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const todayId = getTodayId();

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      setLoading(true);
      try {
        const [movs, todayWorkout, pastWorkouts] = await Promise.all([
          getMovements(user.uid),
          getWorkout(user.uid, todayId),
          getWorkouts(user.uid),
        ]);

        setMovements(movs);
        setHistory(pastWorkouts);

        if (todayWorkout) {
          setEntries(todayWorkout.entries || []);
          setCompleted(todayWorkout.completed || false);
          setCreatedAt(todayWorkout.createdAt || Date.now());
        } else {
          setEntries([]);
          setCompleted(false);
          setCreatedAt(null);
        }
      } catch (err) {
        console.error("Error loading today's workout:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [user, todayId]);

  // Cleanup timeouts
  useEffect(() => {
    return () => {
      if (finishTimeoutRef.current) clearTimeout(finishTimeoutRef.current);
      Object.values(deleteSyncTimeouts.current).forEach(clearTimeout);
    };
  }, []);

  // Smart prefill logic: Search current workout or past history
  const getLastSetForMovement = (name: string): { reps: number; weight: number; unit: "kg" | "lbs"; notes?: string } | null => {
    // 1. Search in today's logged entries first (newest to oldest)
    const todayMatch = [...entries].reverse().find((e) => e.movementName.toLowerCase() === name.toLowerCase());
    if (todayMatch) {
      return {
        reps: todayMatch.reps,
        weight: todayMatch.weight,
        unit: todayMatch.unit,
        notes: todayMatch.notes,
      };
    }

    // 2. Search past workouts history
    for (const workout of history) {
      const pastMatch = [...(workout.entries || [])]
        .reverse()
        .find((e) => e.movementName.toLowerCase() === name.toLowerCase());
      if (pastMatch) {
        return {
          reps: pastMatch.reps,
          weight: pastMatch.weight,
          unit: pastMatch.unit,
          notes: pastMatch.notes,
        };
      }
    }

    return null;
  };

  const handleLogSet = async (newEntryData: {
    movementName: string;
    reps: number;
    weight: number;
    unit: "kg" | "lbs";
    notes?: string;
  }) => {
    if (!user) return;

    const newEntry: WorkoutEntry = {
      id: Math.random().toString(36).substring(2, 9),
      ...newEntryData,
      createdAt: Date.now(),
    };

    const updatedEntries = [...entries, newEntry];
    setEntries(updatedEntries);

    const workoutCreatedTime = createdAt || Date.now();
    if (!createdAt) {
      setCreatedAt(workoutCreatedTime);
    }

    // Optimistically log set in Firestore
    await addEntryToWorkout(user.uid, todayId, newEntry);
  };

  const handleDuplicateEntry = async (entry: WorkoutEntry) => {
    if (!user) return;

    const duplicated: WorkoutEntry = {
      ...entry,
      id: Math.random().toString(36).substring(2, 9),
      createdAt: Date.now(),
    };

    const updatedEntries = [...entries, duplicated];
    setEntries(updatedEntries);

    await addEntryToWorkout(user.uid, todayId, duplicated);
  };

  const handleUpdateEntry = async (entryId: string, reps: number, weight: number) => {
    if (!user) return;

    const updatedEntries = entries.map((e) => {
      if (e.id === entryId) {
        return { ...e, reps, weight };
      }
      return e;
    });
    setEntries(updatedEntries);

    await updateWorkoutEntry(user.uid, todayId, entryId, { reps, weight });
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!user) return;

    const updatedEntries = entries.filter((e) => e.id !== entryId);
    setEntries(updatedEntries);

    await deleteWorkoutEntry(user.uid, todayId, entryId);
    
    if (updatedEntries.length === 0) {
      setCreatedAt(null);
    }
  };

  const handleDeleteMovement = (movementName: string) => {
    if (!user) return;

    const originalEntries = [...entries];
    previousEntriesRef.current = originalEntries;

    const updatedEntries = originalEntries.filter((e) => e.movementName !== movementName);
    setEntries(updatedEntries);

    if (deleteSyncTimeouts.current[movementName]) {
      clearTimeout(deleteSyncTimeouts.current[movementName]);
    }

    showToast(`Deleted all sets of ${movementName}`, {
      action: {
        label: "Undo",
        onClick: () => {
          setEntries(originalEntries);
          if (deleteSyncTimeouts.current[movementName]) {
            clearTimeout(deleteSyncTimeouts.current[movementName]);
            delete deleteSyncTimeouts.current[movementName];
          }
        },
      },
    });

    deleteSyncTimeouts.current[movementName] = setTimeout(async () => {
      delete deleteSyncTimeouts.current[movementName];
      if (updatedEntries.length === 0) {
        await deleteWorkout(user.uid, todayId);
        setCreatedAt(null);
      } else {
        await setDoc(
          doc(db, "users", user.uid, "workouts", todayId),
          {
            entries: updatedEntries,
            completed: completed,
          },
          { merge: true }
        );
      }
    }, 5000);
  };

  const handleFinishWorkout = async () => {
    if (!user || entries.length === 0) return;

    if (finishStage === "initial") {
      setFinishStage("confirm");
      finishTimeoutRef.current = setTimeout(() => {
        setFinishStage("initial");
      }, 4000);
    } else {
      if (finishTimeoutRef.current) clearTimeout(finishTimeoutRef.current);
      setFinishStage("initial");

      const totalVolume = entries.reduce((sum, e) => sum + e.reps * e.weight, 0);
      const setWord = entries.length === 1 ? "set" : "sets";

      await completeWorkout(user.uid, todayId, true);
      setCompleted(true);

      showToast(`Finished! ${entries.length} ${setWord} · ${totalVolume} ${defaultUnit} total volume.`, {
        duration: 5000,
      });
    }
  };

  const handleResumeWorkout = async () => {
    if (!user) return;
    await completeWorkout(user.uid, todayId, false);
    setCompleted(false);
    showToast("Workout re-opened.");
  };

  // Stats calculators
  const totalVolume = entries.reduce((sum, e) => sum + e.reps * e.weight, 0);

  if (loading) {
    return (
      <div className="space-y-6 py-4">
        <div className="h-6 w-36 bg-bg-tertiary rounded skeleton mb-4" />
        <div className="h-56 bg-bg-secondary border border-border/40 rounded-3xl skeleton" />
        <SkeletonList count={2} />
      </div>
    );
  }

  if (completed) {
    return (
      <div className="space-y-8 py-6 text-center animate-slide-up max-w-sm mx-auto">
        <div className="w-20 h-20 bg-success/10 text-success rounded-full flex items-center justify-center mx-auto shadow-btn-hover animate-pulse-ring">
          <Award className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-black text-text-primary">Workout Complete!</h2>
          <p className="text-sm text-text-secondary">
            Outstanding job. Rest up, refuel, and get ready for the next session!
          </p>
        </div>

        {/* Stats card */}
        <div className="bg-bg-secondary border border-border p-6 rounded-3xl shadow-card grid grid-cols-2 gap-4">
          <div className="text-center space-y-1">
            <span className="text-xs font-bold text-text-tertiary uppercase tracking-wider block">
              Logged Sets
            </span>
            <span className="text-2xl font-black text-accent">{entries.length}</span>
          </div>
          <div className="text-center space-y-1">
            <span className="text-xs font-bold text-text-tertiary uppercase tracking-wider block">
              Total Volume
            </span>
            <span className="text-2xl font-black text-accent">
              {totalVolume} <span className="text-xs font-normal text-text-secondary">{defaultUnit}</span>
            </span>
          </div>
        </div>

        {/* Resuming workout button */}
        <button
          onClick={handleResumeWorkout}
          className="w-full py-3.5 bg-bg-secondary border border-border text-text-secondary hover:text-text-primary font-bold rounded-2xl active:scale-95 transition-all flex items-center justify-center space-x-2 text-sm"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Log More Sets / Resume</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4 animate-fade-in">
      {/* Header Info */}
      <div className="flex items-center justify-between select-none">
        <div>
          <h2 className="text-xl font-black tracking-tight text-text-primary">Active Workout</h2>
          <p className="text-xs text-text-tertiary font-bold uppercase tracking-wider">
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
          </p>
        </div>
        {entries.length > 0 && (
          <div className="flex items-center space-x-1.5 text-xs bg-bg-accent text-accent px-3 py-1 rounded-full font-bold">
            <Flame className="w-3.5 h-3.5 text-orange-500 animate-pulse" />
            <span>Active Session</span>
          </div>
        )}
      </div>

      {/* Logger Form */}
      <WorkoutForm
        movements={movements}
        onLogSet={handleLogSet}
        lastLoggedSet={entries.length > 0 ? entries[entries.length - 1] : null}
        getLastSetForMovement={getLastSetForMovement}
        defaultUnit={defaultUnit}
      />

      {/* Logged sets title & summary */}
      {entries.length > 0 && (
        <div className="space-y-4 pt-2">
          <div className="flex justify-between items-end border-b border-border/20 pb-2 select-none">
            <h3 className="text-xs font-black text-text-secondary uppercase tracking-wider">
              Logged Sets
            </h3>
            <span className="text-xs font-bold text-text-tertiary">
              {entries.length} sets · {totalVolume} {defaultUnit} total
            </span>
          </div>

          <WorkoutList
            entries={entries}
            onDeleteMovement={handleDeleteMovement}
            onDeleteEntry={handleDeleteEntry}
            onUpdateEntry={handleUpdateEntry}
            onDuplicateEntry={handleDuplicateEntry}
          />

          {/* Finish Workout Action */}
          <div className="pt-6 pb-4">
            <button
              onClick={handleFinishWorkout}
              className={cn(
                "w-full py-4 text-text-on-accent font-black rounded-2xl transition-all shadow-btn flex items-center justify-center space-x-2",
                finishStage === "confirm"
                  ? "bg-danger hover:bg-danger-hover shadow-red-500/20 active:scale-95"
                  : "bg-success hover:bg-success/90 shadow-green-500/20 active:scale-95"
              )}
            >
              <Check className="w-5 h-5 stroke-[2.5]" />
              <span>
                {finishStage === "confirm" ? "Tap Again to Confirm!" : "Finish Workout"}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
