"use client";

import React, { useState, useEffect, useRef } from "react";
import { Movement, WorkoutEntry } from "../../types";
import { Plus, RotateCcw, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "../../lib/utils";

interface WorkoutFormProps {
  movements: Movement[];
  onLogSet: (entry: {
    movementName: string;
    reps: number;
    weight: number;
    unit: "kg" | "lbs";
    notes?: string;
  }) => void;
  lastLoggedSet: WorkoutEntry | null;
  getLastSetForMovement: (name: string) => { reps: number; weight: number; unit: "kg" | "lbs"; notes?: string } | null;
  defaultUnit: "kg" | "lbs";
}

export default function WorkoutForm({
  movements,
  onLogSet,
  lastLoggedSet,
  getLastSetForMovement,
  defaultUnit,
}: WorkoutFormProps) {
  const [movementName, setMovementName] = useState("");
  const [reps, setReps] = useState<number | "">("");
  const [weight, setWeight] = useState<number | "">("");
  const [notes, setNotes] = useState("");
  
  const [showNotes, setShowNotes] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<Movement[]>([]);
  
  const movementInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Filter autocomplete suggestions
  useEffect(() => {
    if (!movementName.trim()) {
      setSuggestions([]);
      return;
    }
    const filtered = movements
      .filter((m) => m.name.toLowerCase().includes(movementName.toLowerCase()))
      .slice(0, 8);
    setSuggestions(filtered);
  }, [movementName, movements]);

  // Click outside listener for suggestions list
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        movementInputRef.current &&
        !movementInputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Autofill reps/weight when movement is selected/matching
  const handlePrefillForMovement = (name: string) => {
    const historicalSet = getLastSetForMovement(name);
    if (historicalSet) {
      setReps(historicalSet.reps);
      setWeight(historicalSet.weight);
      if (historicalSet.notes) {
        setNotes(historicalSet.notes);
      }
    } else {
      setReps("");
      setWeight("");
    }
  };

  const handleSelectSuggestion = (mov: Movement) => {
    setMovementName(mov.name);
    setShowSuggestions(false);
    handlePrefillForMovement(mov.name);
  };

  // Trigger default check if user blurs movement input after typing
  const handleMovementBlur = () => {
    // Wait a brief moment to allow clicking suggestion first
    setTimeout(() => {
      if (movementName.trim()) {
        const exactMatch = movements.find(
          (m) => m.name.toLowerCase() === movementName.trim().toLowerCase()
        );
        if (exactMatch && exactMatch.name !== movementName) {
          setMovementName(exactMatch.name);
          handlePrefillForMovement(exactMatch.name);
        } else {
          handlePrefillForMovement(movementName);
        }
      }
    }, 150);
  };

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementName.trim() || reps === "" || weight === "") return;

    onLogSet({
      movementName: movementName.trim(),
      reps: Number(reps),
      weight: Number(weight),
      unit: defaultUnit,
      notes: notes.trim() ? notes.trim() : undefined,
    });

    // Reset notes/fields but KEEP movement name for consecutive sets
    setNotes("");
    
    // Auto-prefill next set using the values we just logged
    // Refocus movement input
    if (movementInputRef.current) {
      movementInputRef.current.focus();
    }
  };

  const handleRepeatLast = () => {
    if (!lastLoggedSet) return;
    onLogSet({
      movementName: lastLoggedSet.movementName,
      reps: lastLoggedSet.reps,
      weight: lastLoggedSet.weight,
      unit: lastLoggedSet.unit,
      notes: lastLoggedSet.notes,
    });
    
    // Auto fill fields to match
    setMovementName(lastLoggedSet.movementName);
    setReps(lastLoggedSet.reps);
    setWeight(lastLoggedSet.weight);
    if (lastLoggedSet.notes) {
      setNotes(lastLoggedSet.notes);
    }
    
    if (movementInputRef.current) {
      movementInputRef.current.focus();
    }
  };

  return (
    <div className="bg-bg-secondary border border-border/50 p-5 rounded-3xl shadow-card relative">
      <form onSubmit={handleLog} className="space-y-4">
        {/* Movement Input */}
        <div className="relative">
          <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1">
            Exercise Name
          </label>
          <input
            ref={movementInputRef}
            type="text"
            required
            value={movementName}
            onChange={(e) => setMovementName(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={handleMovementBlur}
            placeholder="Bench Press, Squat..."
            className="w-full text-base font-medium py-3 px-4 bg-bg-primary border border-border/60 rounded-2xl focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all duration-150"
            autoComplete="off"
          />

          {/* Autocomplete Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div
              ref={suggestionsRef}
              className="absolute left-0 right-0 mt-1.5 bg-bg-secondary border border-border shadow-card-lg rounded-2xl overflow-hidden z-50 animate-fade-in max-h-60 overflow-y-auto"
            >
              {suggestions.map((mov) => (
                <button
                  key={mov.id}
                  type="button"
                  onClick={() => handleSelectSuggestion(mov)}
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

        {/* Reps and Weight inputs grid */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1">
              Weight ({defaultUnit})
            </label>
            <input
              type="number"
              step="any"
              required
              inputMode="decimal"
              value={weight}
              onChange={(e) => setWeight(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="0.0"
              className="w-full text-center text-lg font-bold py-3 px-4 bg-bg-primary border border-border/60 rounded-2xl focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all duration-150"
            />
          </div>
          
          <div>
            <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1">
              Reps
            </label>
            <input
              type="number"
              required
              inputMode="numeric"
              value={reps}
              onChange={(e) => setReps(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="0"
              className="w-full text-center text-lg font-bold py-3 px-4 bg-bg-primary border border-border/60 rounded-2xl focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all duration-150"
            />
          </div>
        </div>

        {/* Collapsible Notes */}
        <div>
          <button
            type="button"
            onClick={() => setShowNotes(!showNotes)}
            className="flex items-center text-xs font-bold text-text-tertiary hover:text-text-secondary active:scale-95 duration-100 select-none py-1"
          >
            <span>{showNotes ? "Hide Notes" : "Add Notes"}</span>
            {showNotes ? (
              <ChevronUp className="w-3.5 h-3.5 ml-1" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 ml-1" />
            )}
          </button>

          {showNotes && (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes for this set..."
              rows={2}
              className="w-full mt-1.5 text-sm py-2 px-3 bg-bg-primary border border-border/60 rounded-xl focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all duration-150 resize-none"
            />
          )}
        </div>

        {/* Buttons Grid */}
        <div className="flex flex-col space-y-2.5 pt-1.5">
          <button
            type="submit"
            className="w-full py-4 bg-accent hover:bg-accent-hover text-text-on-accent font-bold rounded-2xl shadow-btn hover:shadow-btn-hover active:scale-95 transition-all flex items-center justify-center space-x-2"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Log Set</span>
          </button>

          {lastLoggedSet && (
            <button
              type="button"
              onClick={handleRepeatLast}
              className="w-full py-3 bg-bg-tertiary text-text-secondary hover:text-text-primary hover:bg-border font-bold rounded-2xl active:scale-95 transition-all flex items-center justify-center space-x-2 text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Repeat Last: {lastLoggedSet.movementName} ({lastLoggedSet.weight}{lastLoggedSet.unit} × {lastLoggedSet.reps})</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
