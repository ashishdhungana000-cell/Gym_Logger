"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { Movement, MovementCategory } from "../../types";
import { getMovements, addMovement, updateMovement, deleteMovement } from "../../lib/firestore";
import { Search, Plus, Trash2, Edit2, Check, X, Dumbbell } from "lucide-react";
import { StaggeredList } from "../../components/feedback/StaggeredList";
import { SkeletonList } from "../../components/feedback/Skeleton";

const CATEGORIES: MovementCategory[] = [
  "Legs",
  "Back",
  "Chest",
  "Shoulders",
  "Arms",
  "Core",
  "Cardio",
  "Other",
];

export default function MovementsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filtering and Search state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<MovementCategory | "All">("All");

  // Add Custom Movement form state
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<MovementCategory>("Legs");
  const [isAdding, setIsAdding] = useState(false);

  // Edit Movement inline state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState<MovementCategory>("Legs");

  useEffect(() => {
    async function loadMovements() {
      if (!user) return;
      setLoading(true);
      try {
        const data = await getMovements(user.uid);
        setMovements(data);
      } catch (err) {
        console.error("Error fetching movements:", err);
      } finally {
        setLoading(false);
      }
    }
    loadMovements();
  }, [user]);

  const handleAddMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newName.trim()) return;

    setIsAdding(true);
    try {
      const formattedName = newName.trim();
      
      // Check for duplicates
      const exists = movements.some(
        (m) => m.name.toLowerCase() === formattedName.toLowerCase()
      );
      if (exists) {
        showToast("Exercise already exists in your library!");
        setIsAdding(false);
        return;
      }

      const movementObj = {
        name: formattedName,
        category: newCategory,
        isCustom: true,
      };

      const newId = await addMovement(user.uid, movementObj);
      
      setMovements((prev) => [
        ...prev,
        { id: newId, ...movementObj },
      ]);
      setNewName("");
      showToast(`Added ${formattedName} to library.`);
    } catch (err) {
      console.error(err);
      showToast("Error adding movement.");
    } finally {
      setIsAdding(false);
    }
  };

  const handleStartEdit = (mov: Movement) => {
    setEditingId(mov.id);
    setEditName(mov.name);
    setEditCategory(mov.category);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveEdit = async (id: string) => {
    if (!user || !editName.trim()) return;

    const formattedName = editName.trim();
    
    // Check duplicates excluding itself
    const exists = movements.some(
      (m) => m.id !== id && m.name.toLowerCase() === formattedName.toLowerCase()
    );
    if (exists) {
      showToast("Another exercise already has this name!");
      return;
    }

    // Optimistic UI update
    setMovements((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, name: formattedName, category: editCategory } : m
      )
    );
    setEditingId(null);

    await updateMovement(user.uid, id, {
      name: formattedName,
      category: editCategory,
    });
    showToast("Exercise updated.");
  };

  const handleDelete = async (id: string, name: string) => {
    if (!user) return;
    
    // Immediate UI update, no confirmation
    setMovements((prev) => prev.filter((m) => m.id !== id));
    await deleteMovement(user.uid, id);
    showToast(`Deleted ${name} from library.`);
  };

  // Filter and group logic
  const filteredMovements = movements.filter((mov) => {
    const matchesSearch = mov.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "All" || mov.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Group by category for display
  const groupByCategory = (list: Movement[]) => {
    const groups: { [key in MovementCategory]?: Movement[] } = {};
    list.forEach((mov) => {
      if (!groups[mov.category]) {
        groups[mov.category] = [];
      }
      groups[mov.category]!.push(mov);
    });
    return groups;
  };

  const grouped = groupByCategory(filteredMovements);
  const activeCategories = (selectedCategory === "All" ? CATEGORIES : [selectedCategory]).filter(
    (cat) => grouped[cat] && grouped[cat]!.length > 0
  );

  return (
    <div className="space-y-6 py-4 animate-fade-in">
      {/* Title */}
      <div className="select-none">
        <h2 className="text-xl font-black tracking-tight text-text-primary">Exercise Library</h2>
        <p className="text-xs text-text-tertiary font-bold uppercase tracking-wider">
          Manage exercises and add custom movements
        </p>
      </div>

      {/* Add Custom Movement Form */}
      <form onSubmit={handleAddMovement} className="bg-bg-secondary border border-border/50 p-5 rounded-3xl shadow-card space-y-4">
        <h3 className="text-xs font-black text-text-secondary uppercase tracking-wider block">
          Add Custom Exercise
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Exercise Name (e.g. Hammer Strength Row)"
            className="w-full text-sm font-medium py-3 px-4 bg-bg-primary border border-border/60 rounded-xl focus:outline-none focus:border-accent transition-all"
          />
          <div className="flex space-x-2">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as MovementCategory)}
              className="flex-1 text-sm font-medium py-3 px-4 bg-bg-primary border border-border/60 rounded-xl focus:outline-none focus:border-accent transition-all appearance-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={isAdding}
              className="px-5 bg-accent hover:bg-accent-hover text-text-on-accent font-bold rounded-xl active:scale-95 transition-all flex items-center justify-center shrink-0 shadow-btn"
            >
              {isAdding ? (
                <div className="w-4 h-4 border-2 border-text-on-accent/30 border-t-text-on-accent rounded-full animate-spin" />
              ) : (
                <Plus className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Filter and Search Section */}
      <div className="space-y-3.5">
        {/* Search */}
        <div className="relative">
          <Search className="w-4.5 h-4.5 text-text-tertiary absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search exercises..."
            className="w-full text-sm font-medium py-3 pl-11 pr-4 bg-bg-secondary border border-border/60 rounded-2xl focus:outline-none focus:border-accent transition-all"
          />
        </div>

        {/* Category Pills (horizontal scrollable) */}
        <div className="flex overflow-x-auto pb-1.5 scrollbar-none space-x-2 select-none -mx-4 px-4 mask-gradient">
          <button
            onClick={() => setSelectedCategory("All")}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 active:scale-95 ${
              selectedCategory === "All"
                ? "bg-accent text-text-on-accent shadow-btn"
                : "bg-bg-secondary border border-border text-text-secondary hover:text-text-primary"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 active:scale-95 ${
                selectedCategory === cat
                  ? "bg-accent text-text-on-accent shadow-btn"
                  : "bg-bg-secondary border border-border text-text-secondary hover:text-text-primary"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Movements Lists grouped by Category */}
      {loading ? (
        <SkeletonList count={3} />
      ) : activeCategories.length === 0 ? (
        <div className="text-center py-10 bg-bg-secondary border border-border/50 rounded-3xl p-6 space-y-3">
          <Dumbbell className="w-10 h-10 text-text-tertiary mx-auto opacity-60" />
          <p className="text-xs text-text-secondary">No exercises match your search filters.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {activeCategories.map((cat) => {
            const catMovements = grouped[cat] || [];

            return (
              <div key={cat} className="space-y-3">
                <h4 className="text-xs font-black text-text-tertiary uppercase tracking-wider pl-1 select-none">
                  {cat} ({catMovements.length})
                </h4>

                <StaggeredList className="space-y-2">
                  {catMovements.map((mov) => {
                    const isEditing = editingId === mov.id;

                    return (
                      <div
                        key={mov.id}
                        className="bg-bg-secondary border border-border/40 px-5 py-3 rounded-2xl flex items-center justify-between space-x-3 shadow-card hover:border-border transition-all"
                      >
                        {isEditing ? (
                          <div className="flex-1 flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 w-full">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="flex-1 text-sm font-bold py-1.5 px-3 bg-bg-primary border border-accent rounded-lg focus:outline-none"
                            />
                            <div className="flex space-x-2 shrink-0">
                              <select
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value as MovementCategory)}
                                className="text-xs font-bold py-1.5 px-2 bg-bg-primary border border-accent rounded-lg focus:outline-none"
                              >
                                {CATEGORIES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                              <button
                                onClick={() => handleSaveEdit(mov.id)}
                                className="p-2 bg-success text-text-on-accent rounded-lg active:scale-90"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="p-2 bg-bg-tertiary text-text-secondary rounded-lg active:scale-90"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1">
                              <span className="font-bold text-text-primary text-sm block truncate">
                                {mov.name}
                              </span>
                              {mov.isCustom && (
                                <span className="text-[9px] bg-bg-accent text-accent font-black tracking-wider uppercase px-2 py-0.5 rounded-full select-none inline-block mt-0.5">
                                  Custom
                                </span>
                              )}
                            </div>

                            <div className="flex items-center space-x-1 shrink-0">
                              <button
                                onClick={() => handleStartEdit(mov)}
                                className="p-2 hover:bg-bg-tertiary text-text-tertiary hover:text-text-secondary rounded-xl transition-all active:scale-90"
                                title="Edit Exercise"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDelete(mov.id, mov.name)}
                                className="p-2 hover:bg-red-500/10 text-text-tertiary hover:text-danger rounded-xl transition-all active:scale-90"
                                title="Delete Exercise"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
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
    </div>
  );
}
