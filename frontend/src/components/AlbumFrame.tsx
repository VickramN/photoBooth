import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { clearAlbumOrigin, peekAlbumOrigin } from "@/albums/albumOrigin";

interface AlbumFrameProps {
  albumId: string;
  variant: "modal" | "page";
  children: ReactNode;
}

const GROW_TRANSITION = { type: "spring", bounce: 0, duration: 0.4 } as const;

function toBox(rect: DOMRect) {
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

// The sand box around an album. The modal and the full page each render one with the same
// layoutId, so maximize and minimize animate the box between the two sizes. When the modal is
// opened from a polaroid, an empty sand box first grows from the card to the modal's size.
export function AlbumFrame({ albumId, variant, children }: AlbumFrameProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  // Only the modal grows out of a card, and only right after one was clicked.
  const [origin] = useState(() =>
    variant === "modal" && !reduceMotion ? peekAlbumOrigin(albumId) : null,
  );
  // The frame's own position, measured once the dialog is open. The empty box grows to it.
  const [target, setTarget] = useState<DOMRect | null>(null);
  const [grown, setGrown] = useState(origin === null);

  useEffect(() => {
    clearAlbumOrigin(albumId);
    if (!origin) {
      return;
    }
    // Measured on the next frame, once the dialog is open and the frame has its real size.
    const frameId = requestAnimationFrame(() => {
      if (frameRef.current) {
        setTarget(frameRef.current.getBoundingClientRect());
      } else {
        setGrown(true);
      }
    });
    return () => cancelAnimationFrame(frameId);
  }, [albumId, origin]);

  return (
    <>
      {!grown && origin && (
        // Empty, so there's nothing in it to stretch. It animates its real size and position,
        // not a scale, so the corners stay exact too.
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed z-10 bg-sand shadow-xl"
          style={{ borderRadius: 12 }}
          initial={toBox(origin)}
          animate={toBox(target ?? origin)}
          transition={GROW_TRANSITION}
          onAnimationComplete={() => {
            if (target) {
              setGrown(true);
            }
          }}
        />
      )}
      <div
        style={{ opacity: grown ? 1 : 0 }}
        className={variant === "page" ? "h-full" : undefined}
      >
        <motion.div
          ref={frameRef}
          layoutId={`album-frame-${albumId}`}
          transition={GROW_TRANSITION}
          // borderRadius as a style so Motion can animate it on maximize and minimize. The frame
          // is hidden, but still takes up its space (so it can be measured), while the box grows.
          style={{
            borderRadius: variant === "modal" ? 12 : 0,
          }}
          className={cn(
            "overflow-y-auto bg-sand",
            variant === "modal"
              ? "h-[85dvh] p-6 shadow-xl"
              : "h-full px-4 py-6 sm:px-8",
          )}
        >
          {/*
          After growing out of a card, the photos fade in straight away. On maximize and
          minimize they wait a moment, while the frame is still changing size.
        */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: grown ? 1 : 0 }}
            transition={{ delay: origin ? 0 : 0.15, duration: 0.25 }}
          >
            {children}
          </motion.div>
        </motion.div>
      </div>
    </>
  );
}
