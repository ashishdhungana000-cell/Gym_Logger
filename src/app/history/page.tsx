"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { Workout, WorkoutEntry } from "../../types";
import {
  getWorkouts,
  deleteWorkout,
  deleteWorkoutMovement,
  deleteWorkoutEntry,
  updateWorkoutEntry,
  addEntryToWorkout,
} from "../../lib/firestore";
import WorkoutList from "../../components/workout/WorkoutList";
import { SkeletonList } from "../../components/feedback/Skeleton";
import { StaggeredList } from "../../components/feedback/StaggeredList";
import { ChevronDown, ChevronUp, Trash2, Calendar, Dumbbell, AlertTriangle, X } from "lucide-react";

export default function HistoryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedWorkouts, setExpandedWorkouts] = useState<Record<string, boolean>>({});
  
  // Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "workout" | "movement";
    workoutId: string;
    movementName?: string;
  } | null>(null);

  useEffect(() => {
    async function fetchHistory() {
      if (!user) return;
      setLoading(true);
      try {
        const historyData = await getWorkouts(user.uid);
        setWorkouts(historyData);
        
        // Expand the newest workout by default if any
        if (historyData.length > 0) {
          setExpandedWorkouts({ [historyData[0].id]: true });
        }
      } catch (err) {
        console.error("Error loading workout history:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchHistory();
  }, [user]);

  // Modal Dismiss handler (Escape key)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Format relative date labels: Today/Yesterday/Weekday or date
  const getRelativeDateLabel = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    // Format YYYY-MM-DD for comparison
    const formatDate = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    if (dateStr === formatDate(today)) return "Today";
    if (dateStr === formatDate(yesterday)) return "Yesterday";

    // If within 6 days, show weekday name
    const diffTime = Math.abs(today.getTime() - d.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays < 7) {
      return d.toLocaleDateString(undefined, { weekday: "long" });
    }

    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  };

  // Helper to find Sunday start of week
  const getSundayOfDate = (dateStr: string): Date => {
    const date = new Date(dateStr);
    const day = date.getDay(); // 0 is Sunday
    const diff = date.getDate() - day;
    return new Date(date.setDate(diff));
  };

  // Group workouts by week start date (Sunday)
  const groupWorkoutsByWeek = () => {
    const groups: { [key: string]: Workout[] } = {};

    workouts.forEach((w) => {
      const sunday = getSundayOfDate(w.date);
      const sundayKey = `${sunday.getFullYear()}-${String(sunday.getMonth() + 1).padStart(2, "0")}-${String(sunday.getDate()).padStart(2, "0")}`;
      if (!groups[sundayKey]) {
        groups[sundayKey] = [];
      }
      groups[sundayKey].push(w);
    });

    return groups;
  };

  const getWeekRangeHeader = (sundayKey: string) => {
    const parts = sundayKey.split("-");
    const sunday = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const saturday = new Date(sunday);
    saturday.setDate(sunday.getDate() + 6);

    const formatOptions: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
    return `Week of ${sunday.toLocaleDateString(undefined, formatOptions)} — ${saturday.toLocaleDateString(undefined, formatOptions)}`;
  };

  const toggleExpand = (workoutId: string) => {
    setExpandedWorkouts((prev) => ({
      ...prev,
      [workoutId]: !prev[workoutId],
    }));
  };

  // Inline Handlers for Expanded Workouts
  const handleUpdateEntry = async (workoutId: string, entryId: string, reps: number, weight: number) => {
    if (!user) return;
    setWorkouts((prev) =>
      prev.map((w) => {
        if (w.id === workoutId) {
          const updatedEntries = w.entries.map((e) => (e.id === entryId ? { ...e, reps, weight } : e));
          return { ...w, entries: updatedEntries };
        }
        return w;
      })
    );
    await updateWorkoutEntry(user.uid, workoutId, entryId, { reps, weight });
  };

  const handleDuplicateEntry = async (workoutId: string, entry: WorkoutEntry) => {
    if (!user) return;
    const duplicated: WorkoutEntry = {
      ...entry,
      id: Math.random().toString(36).substring(2, 9),
      createdAt: Date.now(),
    };

    setWorkouts((prev) =>
      prev.map((w) => {
        if (w.id === workoutId) {
          return { ...w, entries: [...(w.entries || []), duplicated] };
        }
        return w;
      })
    );
    await addEntryToWorkout(user.uid, workoutId, duplicated);
  };

  const handleDeleteEntry = async (workoutId: string, entryId: string) => {
    if (!user) return;
    
    // Optimistic UI updates
    setWorkouts((prev) =>
      prev
        .map((w) => {
          if (w.id === workoutId) {
            const updatedEntries = (w.entries || []).filter((e) => e.id !== entryId);
            return { ...w, entries: updatedEntries };
          }
          return w;
        })
        .filter((w) => w.entries.length > 0)
    );

    await deleteWorkoutEntry(user.uid, workoutId, entryId);
  };

  const confirmDelete = async () => {
    if (!user || !deleteTarget) return;
    const { type, workoutId, movementName } = deleteTarget;

    if (type === "workout") {
      setWorkouts((prev) => prev.filter((w) => w.id !== workoutId));
      await deleteWorkout(user.uid, workoutId);
      showToast("Workout deleted.");
    } else if (type === "movement" && movementName) {
      setWorkouts((prev) =>
        prev
          .map((w) => {
            if (w.id === workoutId) {
              const updatedEntries = (w.entries || []).filter((e) => e.movementName !== movementName);
              return { ...w, entries: updatedEntries };
            }
            return w;
          })
          .filter((w) => w.entries.length > 0)
      );
      await deleteWorkoutMovement(user.uid, workoutId, movementName);
      showToast(`Deleted all sets of ${movementName}.`);
    }

    setDeleteTarget(null);
  };

  const groupedWeeks = groupWorkoutsByWeek();
  const sortedWeekKeys = Object.keys(groupedWeeks).sort((a, b) => b.localeCompare(a));

  if (loading) {
    return (
      <div className="space-y-6 py-4">
        <div className="h-6 w-36 bg-bg-tertiary rounded skeleton" />
        <SkeletonList count={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4 animate-fade-in relative min-h-[75dvh]">
      {/* Title */}
      <div className="select-none">
        <h2 className="text-xl font-black tracking-tight text-text-primary">Workout History</h2>
        <p className="text-xs text-text-tertiary font-bold uppercase tracking-wider">
          Review and edit past training logs
        </p>
      </div>

      {workouts.length === 0 ? (
        <div className="text-center py-12 bg-bg-secondary border border-border/50 rounded-3xl p-6 space-y-4 animate-fade-in">
          <Calendar className="w-12 h-12 text-text-tertiary mx-auto opacity-60" />
          <div className="space-y-1">
            <h3 className="font-bold text-text-primary">No workouts logged yet</h3>
            <p className="text-xs text-text-secondary">
              Go to the Workout tab and log your first set to start tracking!
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {sortedWeekKeys.map((weekKey) => {
            const weekWorkouts = groupedWeeks[weekKey];

            return (
              <div key={weekKey} className="space-y-4">
                {/* Week Header */}
                <h3 className="text-xs font-black text-accent uppercase tracking-wider pl-1 select-none">
                  {getWeekRangeHeader(weekKey)}
                </h3>

                <StaggeredList className="space-y-4">
                  {weekWorkouts.map((workout) => {
                    const isExpanded = !!expandedWorkouts[workout.id];
                    const entryCount = workout.entries?.length || 0;
                    
                    // Create preview of movements: e.g. "Squat, Bench Press, Lat Pulldown"
                    const movementPreview = Array.from(
                      new Set(workout.entries?.map((e) => e.movementName))
                    )
                      .slice(0, 3)
                      .join(", ");

                    return (
                      <div
                        key={workout.id}
                        className="bg-bg-secondary border border-border/50 rounded-3xl overflow-hidden card-depth"
                      >
                        {/* Card Header (Collapsible trigger) */}
                        <div className="flex items-center justify-between px-5 py-4 cursor-pointer select-none">
                          <div className="flex-1 min-w-0 pr-4" onClick={() => toggleExpand(workout.id)}>
                            <div className="flex items-center space-x-2">
                              <span className="font-extrabold text-text-primary text-base leading-tight">
                                {getRelativeDateLabel(workout.date)}
                              </span>
                              <span className="text-[10px] bg-bg-tertiary text-text-secondary px-2 py-0.5 rounded-full font-bold select-none">
                                {entryCount} {entryCount === 1 ? "set" : "sets"}
                              </span>
                            </div>
                            
                            <p className="text-xs text-text-tertiary font-medium truncate mt-1">
                              {movementPreview}
                              {Array.from(new Set(workout.entries?.map((e) => e.movementName))).length > 3 && "..."}
                            </p>
                          </div>

                          <div className="flex items-center space-x-1 shrink-0">
                            {/* Delete workout button */}
                            <button
                              onClick={() =>
                                setDeleteTarget({ type: "workout", workoutId: workout.id })
                              }
                              className="p-2 hover:bg-red-500/10 hover:text-danger text-text-tertiary rounded-xl transition-all active:scale-90"
                              title="Delete entire workout"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            {/* Expand toggle chevron */}
                            <button
                              onClick={() => toggleExpand(workout.id)}
                              className="p-2 hover:bg-bg-tertiary text-text-secondary rounded-xl transition-all active:scale-90"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4.5 h-4.5" />
                              ) : (
                                <ChevronDown className="w-4.5 h-4.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Collapsible Content */}
                        {isExpanded && (
                          <div className="px-5 pb-5 pt-1 border-t border-border/20 bg-bg-primary/10">
                            <WorkoutList
                              entries={workout.entries || []}
                              onDeleteMovement={(movementName) =>
                                setDeleteTarget({
                                  type: "movement",
                                  workoutId: workout.id,
                                  movementName,
                                })
                              }
                              onDeleteEntry={(entryId) =>
                                handleDeleteEntry(workout.id, entryId)
                              }
                              onUpdateEntry={(entryId, reps, weight) =>
                                handleUpdateEntry(workout.id, entryId, reps, weight)
                              }
                              onDuplicateEntry={(entry) =>
                                handleDuplicateEntry(workout.id, entry)
                              }
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </StaggeredList>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop blur */}
          <div
            onClick={() => setDeleteTarget(null)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          />

          {/* Modal Container */}
          <div className="bg-bg-secondary border border-border/80 p-6 rounded-[32px] shadow-card-lg max-w-sm w-full space-y-6 relative z-10 animate-modal-in text-center">
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 text-danger rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <h4 className="text-lg font-black text-text-primary">Confirm Deletion</h4>
              <p className="text-sm text-text-secondary leading-relaxed">
                {deleteTarget.type === "workout"
                  ? "Are you sure you want to permanently delete this entire workout session? This action cannot be undone."
                  : `Are you sure you want to delete all sets of ${deleteTarget.movementName}?`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="py-3 bg-bg-tertiary hover:bg-border text-text-secondary hover:text-text-primary font-bold rounded-2xl active:scale-95 transition-all text-sm"
              >
                Cancel
              </button>
              
              <button
                onClick={confirmDelete}
                className="py-3 bg-danger hover:bg-danger-hover text-text-on-accent font-bold rounded-2xl active:scale-95 transition-all shadow-btn text-sm"
              >
                Delete
              </button>
            </div>

            <button
              onClick={() => setDeleteTarget(null)}
              className="absolute top-4 right-4 text-text-tertiary hover:text-text-secondary p-1 hover:bg-bg-tertiary rounded-lg active:scale-90"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
