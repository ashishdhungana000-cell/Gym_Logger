"use client";

import React from "react";

export function SkeletonCard() {
  return (
    <div className="w-full p-4 bg-bg-secondary border border-border rounded-2xl shadow-card flex flex-col space-y-3 relative overflow-hidden">
      {/* Shimmer element */}
      <div className="absolute inset-0 skeleton opacity-10" />
      
      <div className="flex justify-between items-center">
        <div className="h-5 w-1/3 bg-bg-tertiary rounded-md" />
        <div className="h-5 w-8 bg-bg-tertiary rounded-full" />
      </div>
      <div className="h-4 w-3/4 bg-bg-tertiary rounded-md" />
      <div className="h-4 w-1/2 bg-bg-tertiary rounded-md" />
    </div>
  );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4 w-full">
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} />
      ))}
    </div>
  );
}

export function SkeletonText({ className }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-bg-tertiary rounded-md ${className}`}>
      <div className="absolute inset-0 skeleton opacity-10" />
    </div>
  );
}
