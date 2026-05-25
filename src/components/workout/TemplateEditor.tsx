"use client";

import React, { useState, useEffect, useRef } from "react";
import { Movement, Template, TemplateEntry } from "../../types";
import { useToast } from "../../contexts/ToastContext";
import { Search, ChevronUp, ChevronDown, Copy, Trash2, Save, X, Plus } from "lucide-react";
import { StaggeredList } from "../feedback/StaggeredList";

interface TemplateEditorProps {
  template: Template | null;
  movements: Movement[];
  onSave: (name: string, entries: TemplateEntry[]) => void;
  onCancel: () => void;
}

export default function TemplateEditor({
  template,
  movements,
  onSave,
  onCancel,
}: TemplateEditorProps) {
  const { showToast } = useToast();
  
  const [name, setName] = useState(template?.name || "New Template");
  const [entries, setEntries] = useState<TemplateEntry[]>(template?.entries || []);
  
  // Autocomplete movement search
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState<Movement[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  
  const deletedEntriesRef = useRef<{ index: number; entry: TemplateEntry } | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Suggestions search logic
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSuggestions([]);
      return;
    }
    const filtered = movements
      .filter((m) => m.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .slice(0, 8);
    setSuggestions(filtered);
  }, [searchTerm, movements]);

  // Click outside listener for autocomplete dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const handleSelectMovement = (mov: Movement) => {
    const newEntry: TemplateEntry = {
      movementName: mov.name,
      reps: 10,
      weight: 0,
      unit: "kg",
    };
    setEntries((prev) => [...prev, newEntry]);
    setSearchTerm("");
    setShowSuggestions(false);
  };

  const handleUpdateEntry = (index: number, fields: Partial<TemplateEntry>) => {
    setEntries((prev) =>
      prev.map((entry, idx) => (idx === index ? { ...entry, ...fields } : entry))
    );
  };

  const handleDuplicateEntry = (index: number) => {
    const target = entries[index];
    const duplicated = { ...target };
    setEntries((prev) => {
      const copy = [...prev];
      copy.splice(index + 1, 0, duplicated);
      return copy;
    });
  };

  const handleDeleteEntry = (index: number) => {
    const originalEntries = [...entries];
    const targetEntry = entries[index];
    deletedEntriesRef.current = { index, entry: targetEntry };

    setEntries((prev) => prev.filter((_, idx) => idx !== index));

    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);

    showToast(`Removed ${targetEntry.movementName} from template`, {
      action: {
        label: "Undo",
        onClick: () => {
          if (deletedEntriesRef.current) {
            const { index: origIdx, entry: origEntry } = deletedEntriesRef.current;
            setEntries((prev) => {
              const copy = [...prev];
              copy.splice(origIdx, 0, origEntry);
              return copy;
            });
            deletedEntriesRef.current = null;
          }
        },
      },
    });
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    setEntries((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[index - 1];
      copy[index - 1] = temp;
      return copy;
    });
  };

  const handleMoveDown = (index: number) => {
    if (index === entries.length - 1) return;
    setEntries((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[index + 1];
      copy[index + 1] = temp;
      return copy;
    });
  };

  const handleSave = () => {
    if (!name.trim()) {
      showToast("Template name is required.");
      return;
    }
    if (entries.length === 0) {
      showToast("Please add at least one exercise.");
      return;
    }
    onSave(name.trim(), entries);
  };

  return (
    <div className="space-y-6 py-2 animate-fade-in pb-12">
      {/* Header Cancel/Save buttons */}
      <div className="flex justify-between items-center bg-bg-secondary border border-border/50 px-4 py-3 rounded-2xl shadow-card select-none">
        <button
          onClick={onCancel}
          className="flex items-center space-x-1.5 py-2 px-3 text-sm font-bold text-text-secondary hover:text-text-primary hover:bg-bg-primary rounded-xl active:scale-95 duration-100"
        >
          <X className="w-4 h-4" />
          <span>Cancel</span>
        </button>

        <h3 className="font-extrabold text-sm text-text-primary truncate max-w-[150px]">
          {template ? "Edit Routine" : "New Routine"}
        </h3>

        <button
          onClick={handleSave}
          className="flex items-center space-x-1.5 py-2 px-3 text-sm font-bold bg-accent hover:bg-accent-hover text-text-on-accent rounded-xl shadow-btn active:scale-95 duration-100"
        >
          <Save className="w-4 h-4" />
          <span>Save</span>
        </button>
      </div>

      {/* Routine Title Form */}
      <div className="bg-bg-secondary border border-border/50 p-5 rounded-3xl shadow-card space-y-4">
        <div>
          <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1">
            Routine Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Legs & Shoulders"
            className="w-full text-base font-bold py-3 px-4 bg-bg-primary border border-border/60 rounded-xl focus:outline-none focus:border-accent transition-all"
          />
        </div>

        {/* Exercise search for template addition */}
        <div className="relative">
          <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1">
            Add Exercises
          </label>
          <div className="relative">
            <Search className="w-4.5 h-4.5 text-text-tertiary absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Search exercise to add..."
              className="w-full text-sm font-medium py-3 pl-11 pr-4 bg-bg-primary border border-border/60 rounded-xl focus:outline-none focus:border-accent transition-all"
            />
          </div>

          {showSuggestions && suggestions.length > 0 && (
            <div
              ref={suggestionsRef}
              className="absolute left-0 right-0 mt-1.5 bg-bg-secondary border border-border shadow-card-lg rounded-2xl overflow-hidden z-50 animate-fade-in max-h-60 overflow-y-auto"
            >
              {suggestions.map((mov) => (
                <button
                  key={mov.id}
                  type="button"
                  onClick={() => handleSelectMovement(mov)}
                  className="w-full text-left px-4 py-3 hover:bg-bg-accent hover:text-accent font-medium text-sm transition-all border-b border-border/30 last:border-b-0 flex items-center justify-between"
                >
                  <span>{mov.name}</span>
                  <span className="text-[10px] bg-bg-primary text-text-tertiary px-2 py-0.5 rounded-full uppercase tracking-wider">
                    {mov.category}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Exercises List inside template */}
      {entries.length === 0 ? (
        <div className="text-center py-12 bg-bg-secondary border border-border/50 rounded-3xl p-6 space-y-3">
          <Plus className="w-10 h-10 text-text-tertiary mx-auto opacity-60 animate-pulse" />
          <p className="text-xs text-text-secondary">Search and add exercises above to build this routine.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <h4 className="text-xs font-black text-text-tertiary uppercase tracking-wider pl-1 select-none">
            Routine Structure ({entries.length} sets)
          </h4>

          <StaggeredList className="space-y-3">
            {entries.map((entry, idx) => (
              <div
                key={idx}
                className="bg-bg-secondary border border-border/50 p-4 rounded-2xl shadow-card flex flex-col space-y-3.5"
              >
                <div className="flex justify-between items-start">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-text-tertiary uppercase tracking-wider mr-2">
                      Set {idx + 1}
                    </span>
                    <span className="font-bold text-text-primary text-sm truncate select-none">
                      {entry.movementName}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleMoveUp(idx)}
                      disabled={idx === 0}
                      className="p-1.5 hover:bg-bg-tertiary text-text-tertiary disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-all"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleMoveDown(idx)}
                      disabled={idx === entries.length - 1}
                      className="p-1.5 hover:bg-bg-tertiary text-text-tertiary disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-all"
                    >
                      <ChevronDown className="w-4.5 h-4.5" />
                    </button>
                    <button
                      onClick={() => handleDuplicateEntry(idx)}
                      className="p-1.5 hover:bg-bg-tertiary text-text-tertiary hover:text-text-secondary rounded-lg transition-all"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteEntry(idx)}
                      className="p-1.5 hover:bg-red-500/10 text-text-tertiary hover:text-danger rounded-lg transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Input fields reps / weight */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center bg-bg-primary rounded-xl border border-border/40 px-3 py-1.5">
                    <span className="text-xs font-bold text-text-tertiary uppercase shrink-0 mr-2">
                      Weight ({entry.unit})
                    </span>
                    <input
                      type="number"
                      step="any"
                      required
                      value={entry.weight}
                      onChange={(e) =>
                        handleUpdateEntry(idx, {
                          weight: e.target.value === "" ? 0 : Number(e.target.value),
                        })
                      }
                      className="w-full text-right font-extrabold text-text-primary text-sm bg-transparent focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center bg-bg-primary rounded-xl border border-border/40 px-3 py-1.5">
                    <span className="text-xs font-bold text-text-tertiary uppercase shrink-0 mr-2">
                      Reps
                    </span>
                    <input
                      type="number"
                      required
                      value={entry.reps}
                      onChange={(e) =>
                        handleUpdateEntry(idx, {
                          reps: e.target.value === "" ? 0 : Number(e.target.value),
                        })
                      }
                      className="w-full text-right font-extrabold text-text-primary text-sm bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </StaggeredList>
        </div>
      )}
    </div>
  );
}
