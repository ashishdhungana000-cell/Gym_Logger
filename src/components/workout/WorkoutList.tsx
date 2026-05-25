"use client";

import React, { useState } from "react";
import { WorkoutEntry } from "../../types";
import { Trash2, Copy, Pencil, Check, X } from "lucide-react";
import { StaggeredList } from "../feedback/StaggeredList";

interface WorkoutListProps {
  entries: WorkoutEntry[];
  onDeleteMovement: (movementName: string) => void;
  onDeleteEntry: (entryId: string) => void;
  onUpdateEntry: (entryId: string, reps: number, weight: number) => void;
  onDuplicateEntry: (entry: WorkoutEntry) => void;
}

export default function WorkoutList({
  entries,
  onDeleteMovement,
  onDeleteEntry,
  onUpdateEntry,
  onDuplicateEntry,
}: WorkoutListProps) {
  // Group entries by movementName
  const groups: { [key: string]: WorkoutEntry[] } = {};
  entries.forEach((entry) => {
    if (!groups[entry.movementName]) {
      groups[entry.movementName] = [];
    }
    groups[entry.movementName].push(entry);
  });

  // Sort groups by earliest set's createdAt or custom sorting
  const movementNames = Object.keys(groups).sort((a, b) => {
    const aFirst = groups[a][0]?.createdAt || 0;
    const bFirst = groups[b][0]?.createdAt || 0;
    return aFirst - bFirst;
  });

  // State to track which cell is being edited inline: { entryId, field: 'reps' | 'weight' }
  const [editingCell, setEditingCell] = useState<{
    entryId: string;
    field: "reps" | "weight";
  } | null>(null);

  const [editValue, setEditValue] = useState<string>("");

  const startEditing = (entryId: string, field: "reps" | "weight", value: number) => {
    setEditingCell({ entryId, field });
    setEditValue(value.toString());
  };

  const saveEdit = (entry: WorkoutEntry) => {
    if (!editingCell || editValue === "" || isNaN(Number(editValue))) {
      setEditingCell(null);
      return;
    }

    const val = Number(editValue);
    if (editingCell.field === "reps") {
      onUpdateEntry(entry.id, val, entry.weight);
    } else {
      onUpdateEntry(entry.id, entry.reps, val);
    }
    setEditingCell(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, entry: WorkoutEntry) => {
    if (e.key === "Enter") {
      saveEdit(entry);
    } else if (e.key === "Escape") {
      setEditingCell(null);
    }
  };

  return (
    <StaggeredList className="space-y-6">
      {movementNames.map((movementName) => {
        const movementEntries = groups[movementName];
        
        return (
          <div
            key={movementName}
            className="bg-bg-secondary border border-border/55 rounded-3xl overflow-hidden shadow-card animate-fade-in"
          >
            {/* Movement Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-bg-accent/40 border-b border-border/40">
              <div>
                <h3 className="font-bold text-text-primary text-base leading-tight">
                  {movementName}
                </h3>
                <p className="text-xs text-text-tertiary font-medium">
                  {movementEntries.length} {movementEntries.length === 1 ? "set" : "sets"}
                </p>
              </div>
              
              <button
                onClick={() => onDeleteMovement(movementName)}
                className="p-2 hover:bg-red-500/10 hover:text-danger text-text-tertiary rounded-xl transition-all active:scale-90"
                title={`Delete all sets for ${movementName}`}
              >
                <Trash2 className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Sets Rows */}
            <div className="divide-y divide-border/30">
              {movementEntries.map((entry, index) => {
                const isEditingReps =
                  editingCell?.entryId === entry.id && editingCell?.field === "reps";
                const isEditingWeight =
                  editingCell?.entryId === entry.id && editingCell?.field === "weight";

                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between px-5 py-3 hover:bg-bg-primary/20 transition-all select-none"
                  >
                    {/* Set Number */}
                    <div className="flex items-center space-x-3.5">
                      <span className="w-6 h-6 rounded-full bg-bg-tertiary flex items-center justify-center text-xs font-bold text-text-secondary select-none">
                        {index + 1}
                      </span>

                      {/* Reps × Weight display */}
                      <div className="flex items-center space-x-1 text-sm font-medium text-text-primary">
                        {/* Reps Editable Cell */}
                        {isEditingReps ? (
                          <input
                            type="number"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveEdit(entry)}
                            onKeyDown={(e) => handleKeyDown(e, entry)}
                            className="w-12 text-center py-0.5 font-bold bg-bg-primary border border-accent rounded-lg focus:outline-none"
                          />
                        ) : (
                          <span
                            onClick={() => startEditing(entry.id, "reps", entry.reps)}
                            className="px-1.5 py-0.5 hover:bg-bg-tertiary rounded font-bold cursor-pointer transition-all border border-transparent hover:border-border/30"
                          >
                            {entry.reps}
                          </span>
                        )}

                        <span className="text-text-tertiary">reps</span>
                        <span className="text-text-tertiary px-0.5">×</span>

                        {/* Weight Editable Cell */}
                        {isEditingWeight ? (
                          <input
                            type="number"
                            step="any"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveEdit(entry)}
                            onKeyDown={(e) => handleKeyDown(e, entry)}
                            className="w-16 text-center py-0.5 font-bold bg-bg-primary border border-accent rounded-lg focus:outline-none"
                          />
                        ) : (
                          <span
                            onClick={() => startEditing(entry.id, "weight", entry.weight)}
                            className="px-1.5 py-0.5 hover:bg-bg-tertiary rounded font-bold cursor-pointer transition-all border border-transparent hover:border-border/30 text-accent"
                          >
                            {entry.weight}
                          </span>
                        )}
                        <span className="text-text-tertiary">{entry.unit}</span>
                      </div>
                    </div>

                    {/* Action buttons per set */}
                    <div className="flex items-center space-x-1 shrink-0">
                      {entry.notes && (
                        <span className="text-[10px] bg-bg-primary text-text-tertiary px-2 py-0.5 rounded-md font-bold mr-1 border border-border/20 max-w-[80px] truncate" title={entry.notes}>
                          {entry.notes}
                        </span>
                      )}

                      <button
                        onClick={() => onDuplicateEntry(entry)}
                        className="p-2 hover:bg-bg-tertiary text-text-tertiary hover:text-text-secondary rounded-xl transition-all active:scale-90"
                        title="Duplicate Set"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      
                      <button
                        onClick={() => onDeleteEntry(entry.id)}
                        className="p-2 hover:bg-red-500/10 text-text-tertiary hover:text-danger rounded-xl transition-all active:scale-90"
                        title="Delete Set"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </StaggeredList>
  );
}
