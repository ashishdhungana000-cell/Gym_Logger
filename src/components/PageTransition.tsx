"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";

const TAB_MAP: Record<string, number> = {
  "/": 0,
  "/templates": 1,
  "/movements": 2,
  "/history": 3,
  "/settings": 4,
};

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const [direction, setDirection] = useState<"left" | "right" | "none">("none");
  const prevIndexRef = useRef<number>(0);

  const currentIndex = TAB_MAP[pathname] ?? 0;

  useEffect(() => {
    const prevIndex = prevIndexRef.current;
    if (currentIndex > prevIndex) {
      setDirection("left");
    } else if (currentIndex < prevIndex) {
      setDirection("right");
    } else {
      setDirection("none");
    }
    prevIndexRef.current = currentIndex;
  }, [currentIndex]);

  if (shouldReduceMotion) {
    return <div className="w-full">{children}</div>;
  }

  const variants = {
    enter: (dir: "left" | "right" | "none") => ({
      x: dir === "left" ? "20%" : dir === "right" ? "-20%" : 0,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        x: { type: "spring" as const, stiffness: 380, damping: 35 },
        opacity: { duration: 0.18 },
      },
    },
    exit: (dir: "left" | "right" | "none") => ({
      x: dir === "left" ? "-20%" : dir === "right" ? "20%" : 0,
      opacity: 0,
      transition: {
        x: { type: "spring" as const, stiffness: 380, damping: 35 },
        opacity: { duration: 0.12 },
      },
    }),
  };

  return (
    <div className="relative w-full overflow-x-hidden">
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.div
          key={pathname}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          className="w-full"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
