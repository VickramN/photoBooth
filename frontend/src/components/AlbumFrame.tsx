import type { ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

interface AlbumFrameProps {
  albumId: string;
  variant: "modal" | "page";
  children: ReactNode;
}

export function AlbumFrame({ albumId, variant, children }: AlbumFrameProps) {
  return (
    <motion.div
      layoutId={`album-frame-${albumId}`}
      transition={{ type: "spring", bounce: 0, duration: 0.4 }}
      style={{ borderRadius: variant === "modal" ? 12 : 0 }}
      className={cn(
        "overflow-y-auto bg-sand",
        variant === "modal"
          ? "max-h-[90dvh] p-6 shadow-xl"
          : "h-full px-4 py-6 sm:px-8",
      )}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.25 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
