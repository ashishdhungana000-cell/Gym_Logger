"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { Template, TemplateEntry, Workout, WorkoutEntry, Movement } from "../../types";
import {
  getTemplates,
  getWorkouts,
  getWorkout,
  getMovements,
  addTemplate,
  updateTemplate,
  deleteTemplate,
  updateTemplatesOrder,
  addEntriesToWorkout,
} from "../../lib/firestore";
import TemplateEditor from "../../components/workout/TemplateEditor";
import { SkeletonList } from "../../components/feedback/Skeleton";
import { StaggeredList } from "../../components/feedback/StaggeredList";
import { Play, Edit2, Trash2, ChevronUp, ChevronDown, Check, Plus, FolderPlus, Dumbbell } from "lucide-react";

export default function TemplatesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [templates, setTemplates] = useState<Template[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayWorkoutEntries, setTodayWorkoutEntries] = useState<WorkoutEntry[]>([]);
  
  // Editor View states
  const [isEditing, setIsEditing] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);

  // Load animation states
  const [loadingTemplateId, setLoadingTemplateId] = useState<string | null>(null);
  const [successTemplateId, setSuccessTemplateId] = useState<string | null>(null);

  const getTodayId = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const todayId = getTodayId();

  // Load and Auto-sync templates on mount
  useEffect(() => {
    async function loadData() {
      if (!user) return;
      setLoading(true);
      try {
        const [temps, history, today, movs] = await Promise.all([
          getTemplates(user.uid),
          getWorkouts(user.uid),
          getWorkout(user.uid, todayId),
          getMovements(user.uid),
        ]);

        setMovements(movs);
        if (today) {
          setTodayWorkoutEntries(today.entries || []);
        }

        // Auto-sync weights/reps with latest from workout history
        const synced = syncTemplateWeights(temps, history);
        setTemplates(synced);

        // Perform background write for any templates that actually changed
        for (const orig of temps) {
          const updated = synced.find((s) => s.id === orig.id);
          if (updated && JSON.stringify(updated.entries) !== JSON.stringify(orig.entries)) {
            await updateTemplate(user.uid, orig.id, { entries: updated.entries });
          }
        }
      } catch (err) {
        console.error("Error loading templates:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user, todayId]);

  // Auto-sync weights/reps from workout history
  const syncTemplateWeights = (templatesList: Template[], historyWorkouts: Workout[]): Template[] => {
    const latestStats: Record<string, { reps: number; weight: number; unit: "kg" | "lbs" }> = {};
    
    // Sort workouts chronological oldest-to-newest to let latest overwrite
    const sorted = [...historyWorkouts].reverse();
    sorted.forEach((w) => {
      (w.entries || []).forEach((e) => {
        latestStats[e.movementName.toLowerCase()] = {
          reps: e.reps,
          weight: e.weight,
          unit: e.unit,
        };
      });
    });

    return templatesList.map((temp) => {
      let changed = false;
      const syncedEntries = temp.entries.map((entry) => {
        const stats = latestStats[entry.movementName.toLowerCase()];
        if (stats && (stats.reps !== entry.reps || stats.weight !== entry.weight)) {
          changed = true;
          return {
            ...entry,
            reps: stats.reps,
            weight: stats.weight,
            unit: stats.unit,
          };
        }
        return entry;
      });

      return changed ? { ...temp, entries: syncedEntries } : temp;
    });
  };

  const handleLoadTemplate = async (template: Template) => {
    if (!user) return;
    setLoadingTemplateId(template.id);

    try {
      const workoutEntries: WorkoutEntry[] = template.entries.map((entry) => ({
        id: Math.random().toString(36).substring(2, 9),
        movementName: entry.movementName,
        reps: entry.reps,
        weight: entry.weight,
        unit: entry.unit,
        createdAt: Date.now(),
      }));

      await addEntriesToWorkout(user.uid, todayId, workoutEntries);
      
      setLoadingTemplateId(null);
      setSuccessTemplateId(template.id);

      setTimeout(() => {
        setSuccessTemplateId(null);
        router.push("/");
      }, 1200);
    } catch (err) {
      console.error(err);
      showToast("Error loading routine.");
      setLoadingTemplateId(null);
    }
  };

  const handleCreateTemplate = () => {
    setActiveTemplate(null);
    setIsEditing(true);
  };

  const handleCreateFromToday = () => {
    if (todayWorkoutEntries.length === 0) return;
    
    const initialEntries: TemplateEntry[] = todayWorkoutEntries.map((e) => ({
      movementName: e.movementName,
      reps: e.reps,
      weight: e.weight,
      unit: e.unit,
    }));

    const d = new Date();
    const tempObj: Template = {
      id: "",
      name: `Routine ${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`,
      entries: initialEntries,
      createdAt: Date.now(),
      order: templates.length,
    };

    setActiveTemplate(tempObj);
    setIsEditing(true);
  };

  const handleEditTemplate = (template: Template) => {
    setActiveTemplate(template);
    setIsEditing(true);
  };

  const handleDeleteTemplate = async (id: string, name: string) => {
    if (!user) return;
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    await deleteTemplate(user.uid, id);
    showToast(`Deleted routine "${name}".`);
  };

  const handleSaveEditor = async (name: string, entries: TemplateEntry[]) => {
    if (!user) return;

    if (activeTemplate && activeTemplate.id) {
      // Editing existing
      const updated = { ...activeTemplate, name, entries };
      setTemplates((prev) =>
        prev.map((t) => (t.id === activeTemplate.id ? updated : t))
      );
      await updateTemplate(user.uid, activeTemplate.id, { name, entries });
      showToast(`Updated routine "${name}".`);
    } else {
      // Creating new
      const newTempObj = {
        name,
        entries,
        createdAt: Date.now(),
        order: templates.length,
      };

      const newId = await addTemplate(user.uid, newTempObj);
      setTemplates((prev) => [...prev, { id: newId, ...newTempObj }]);
      showToast(`Created routine "${name}".`);
    }

    setIsEditing(false);
    setActiveTemplate(null);
  };

  const handleReorder = async (index: number, direction: "up" | "down") => {
    if (!user) return;
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === templates.length - 1) return;

    const targetIdx = direction === "up" ? index - 1 : index + 1;
    const reordered = [...templates];
    
    // Swap
    const temp = reordered[index];
    reordered[index] = reordered[targetIdx];
    reordered[targetIdx] = temp;

    const updated = reordered.map((t, idx) => ({ ...t, order: idx }));
    setTemplates(updated);

    // Optimistic background save
    await updateTemplatesOrder(user.uid, updated.map((t) => ({ id: t.id, order: t.order })));
  };

  if (isEditing) {
    return (
      <TemplateEditor
        template={activeTemplate}
        movements={movements}
        onSave={handleSaveEditor}
        onCancel={() => {
          setIsEditing(false);
          setActiveTemplate(null);
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="space-y-6 py-4">
        <div className="h-6 w-36 bg-bg-tertiary rounded skeleton" />
        <SkeletonList count={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4 animate-fade-in pb-12">
      {/* Title */}
      <div className="flex justify-between items-center select-none">
        <div>
          <h2 className="text-xl font-black tracking-tight text-text-primary">Workout Routines</h2>
          <p className="text-xs text-text-tertiary font-bold uppercase tracking-wider">
            Quickly load pre-built workouts
          </p>
        </div>

        <button
          onClick={handleCreateTemplate}
          className="p-2.5 bg-accent hover:bg-accent-hover text-text-on-accent rounded-xl shadow-btn active:scale-90 transition-all flex items-center justify-center"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Save Today as Template Button (Conditional) */}
      {todayWorkoutEntries.length > 0 && (
        <button
          onClick={handleCreateFromToday}
          className="w-full py-3.5 bg-bg-accent text-accent hover:bg-accent hover:text-text-on-accent font-bold rounded-2xl active:scale-95 transition-all flex items-center justify-center space-x-2 text-sm border border-accent/20"
        >
          <FolderPlus className="w-4.5 h-4.5" />
          <span>Save Today's Workout as Routine</span>
        </button>
      )}

      {templates.length === 0 ? (
        <div className="text-center py-12 bg-bg-secondary border border-border/50 rounded-3xl p-6 space-y-4">
          <Dumbbell className="w-12 h-12 text-text-tertiary mx-auto opacity-60" />
          <div className="space-y-1">
            <h3 className="font-bold text-text-primary">No routines saved</h3>
            <p className="text-xs text-text-secondary">
              Create a new custom template or save today's session to begin!
            </p>
          </div>
        </div>
      ) : (
        <StaggeredList className="space-y-4">
          {templates.map((temp, index) => {
            const isThisLoading = loadingTemplateId === temp.id;
            const isThisSuccess = successTemplateId === temp.id;

            const preview = Array.from(new Set(temp.entries.map((e) => e.movementName)))
              .slice(0, 3)
              .join(", ");

            return (
              <div
                key={temp.id}
                className="bg-bg-secondary border border-border/50 rounded-3xl overflow-hidden card-depth p-5 flex flex-col space-y-4"
              >
                <div className="flex justify-between items-start select-none">
                  <div>
                    <h3 className="font-black text-text-primary text-base leading-tight">
                      {temp.name}
                    </h3>
                    <p className="text-xs text-text-tertiary font-medium mt-1 truncate max-w-[200px]">
                      {preview}
                      {Array.from(new Set(temp.entries.map((e) => e.movementName))).length > 3 &&
                        "..."}
                    </p>
                  </div>

                  {/* Reorder and Delete controls */}
                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      onClick={() => handleReorder(index, "up")}
                      disabled={index === 0}
                      className="p-1.5 hover:bg-bg-tertiary text-text-tertiary disabled:opacity-40 disabled:pointer-events-none rounded-lg"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleReorder(index, "down")}
                      disabled={index === templates.length - 1}
                      className="p-1.5 hover:bg-bg-tertiary text-text-tertiary disabled:opacity-40 disabled:pointer-events-none rounded-lg"
                    >
                      <ChevronDown className="w-4.5 h-4.5" />
                    </button>
                    <button
                      onClick={() => handleEditTemplate(temp)}
                      className="p-2 hover:bg-bg-tertiary text-text-tertiary hover:text-text-secondary rounded-xl transition-all active:scale-90"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteTemplate(temp.id, temp.name)}
                      className="p-2 hover:bg-red-500/10 text-text-tertiary hover:text-danger rounded-xl transition-all active:scale-90"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Load button */}
                <button
                  onClick={() => handleLoadTemplate(temp)}
                  disabled={isThisLoading || isThisSuccess}
                  className={`w-full py-3.5 rounded-2xl font-black text-sm active:scale-95 transition-all flex items-center justify-center space-x-2 shadow-btn select-none ${
                    isThisSuccess
                      ? "bg-success text-text-on-accent"
                      : "bg-accent hover:bg-accent-hover text-text-on-accent"
                  }`}
                >
                  {isThisLoading ? (
                    <div className="w-5 h-5 border-2 border-text-on-accent/30 border-t-text-on-accent rounded-full animate-spin" />
                  ) : isThisSuccess ? (
                    <>
                      <Check className="w-4.5 h-4.5 stroke-[2.5]" />
                      <span>Loaded!</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Start Routine ({temp.entries.length} sets)</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </StaggeredList>
      )}
    </div>
  );
}
