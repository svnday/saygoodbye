"use client";

import { motion } from "framer-motion";

export function SendAnimation() {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-white/80 backdrop-blur-sm">
      <motion.div
        animate={{
          y: [0, -20, -120],
          x: [0, 0, 140],
          rotate: [0, -2, 10],
          scale: [1, 0.92, 0.68],
          opacity: [1, 1, 0],
        }}
        className="relative h-40 w-56"
        initial={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 1.45, ease: "easeInOut" }}
      >
        <motion.div
          animate={{ rotateX: [0, 75, 75], y: [0, 28, 28] }}
          className="absolute inset-x-8 top-0 h-32 origin-bottom rounded-lg border border-black/10 bg-white paper-lines shadow-sm"
          transition={{ duration: 0.72, ease: "easeInOut" }}
        />
        <div className="absolute bottom-0 h-28 w-full overflow-hidden rounded-lg border border-black/15 bg-neutral-100 shadow-md">
          <div className="absolute inset-x-0 top-0 h-16 origin-top envelope-flap" />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-white" />
          <div className="absolute inset-x-0 bottom-0 h-24 envelope-pocket" />
        </div>
      </motion.div>
    </div>
  );
}
