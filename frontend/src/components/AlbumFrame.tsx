import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { clearAlbumOrigin, peekAlbumOrigin } from "@/albums/albumOrigin";

interface AlbumFrameProps {
  albumId: string;
  variant: "modal" | "page";
  // Modal only: when true, the frame shrinks back into its polaroid, then onClosed runs.
  closing?: boolean;
  onClosed?: () => void;
  children: ReactNode;
}

// The empty box shown while the modal grows out of a card (opening) or shrinks back into it
// (closing). "to" is null until the end position has been measured.
interface Ghost {
  from: DOMRect;
  to: DOMRect | null;
  closing: boolean;
}

const GROW_TRANSITION = { type: "spring", bounce: 0, duration: 0.4 } as const;
// The card's look and the modal's look, so the box changes between them as it moves.
const CARD_STYLE = { backgroundColor: "#ffffff", borderRadius: 2 };
const MODAL_STYLE = { backgroundColor: "#e0dfd5", borderRadius: 12 };

function toBox(rect: DOMRect) {
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

// The album's polaroid in the location panel, if it's on the page.
function findAlbumCard(albumId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `[data-album-card="${CSS.escape(albumId)}"]`,
  );
}

// The sand box around an album. The modal and the full page each render one with the same
// layoutId, so maximize and minimize animate the box between the two sizes. Opening from a
// polaroid grows an empty box out of the card, and closing shrinks one back into it.
export function AlbumFrame({
  albumId,
  variant,
  closing = false,
  onClosed,
  children,
}: AlbumFrameProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  // Only the modal grows out of a card, and only right after one was clicked.
  const [origin] = useState(() =>
    variant === "modal" && !reduceMotion ? peekAlbumOrigin(albumId) : null,
  );
  const [ghost, setGhost] = useState<Ghost | null>(
    origin ? { from: origin, to: null, closing: false } : null,
  );

  // Opening: measure the frame once the dialog is open, then grow the box to it.
  useEffect(() => {
    clearAlbumOrigin(albumId);
    if (!origin) {
      return;
    }
    const frameId = requestAnimationFrame(() => {
      const frame = frameRef.current;
      setGhost(
        frame
          ? { from: origin, to: frame.getBoundingClientRect(), closing: false }
          : null,
      );
    });
    return () => cancelAnimationFrame(frameId);
  }, [albumId, origin]);

  // Closing: shrink a box from the frame back into the card, or close straight away if there's
  // no card to go to.
  useEffect(() => {
    if (!closing) {
      return;
    }
    const frameId = requestAnimationFrame(() => {
      const frame = frameRef.current;
      const card = findAlbumCard(albumId);
      if (reduceMotion || !frame || !card) {
        onClosed?.();
        return;
      }
      // After a minimize, the card may be scrolled out of sight in its carousel, so bring it
      // into view first, and the box lands somewhere visible.
      card.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "instant",
      });
      setGhost({
        from: frame.getBoundingClientRect(),
        to: card.getBoundingClientRect(),
        closing: true,
      });
    });
    return () => cancelAnimationFrame(frameId);
  }, [closing, albumId, reduceMotion, onClosed]);

  return (
    <>
      {ghost && (
        // Empty, so there's nothing in it to stretch. It animates its real size and position,
        // not a scale, so the corners stay exact too.
        <motion.div
          key={ghost.closing ? "closing" : "opening"}
          aria-hidden="true"
          className="pointer-events-none fixed z-10 shadow-xl"
          initial={{
            ...toBox(ghost.from),
            ...(ghost.closing ? MODAL_STYLE : CARD_STYLE),
          }}
          animate={{
            ...toBox(ghost.to ?? ghost.from),
            ...(ghost.closing ? CARD_STYLE : MODAL_STYLE),
          }}
          transition={GROW_TRANSITION}
          onAnimationComplete={() => {
            if (!ghost.to) {
              return;
            }
            if (ghost.closing) {
              onClosed?.();
            } else {
              setGhost(null);
            }
          }}
        />
      )}

      {/*
        Hides the real frame while the box is showing, but keeps its size so it can be measured.
        This can't go on the frame itself: Motion controls the visibility of elements with a layoutId.
      */}
      <div
        style={{ opacity: ghost ? 0 : 1 }}
        className={variant === "page" ? "h-full" : undefined}
      >
        <motion.div
          ref={frameRef}
          layoutId={`album-frame-${albumId}`}
          transition={GROW_TRANSITION}
          // borderRadius as a style so Motion can animate it on maximize and minimize.
          style={{ borderRadius: variant === "modal" ? 12 : 0 }}
          className={cn(
            "overflow-y-auto bg-sand",
            // A fixed height, so the box always grows to the same size, loaded or not.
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
            animate={{ opacity: ghost ? 0 : 1 }}
            transition={{ delay: origin ? 0 : 0.15, duration: 0.25 }}
          >
            {children}
          </motion.div>
        </motion.div>
      </div>
    </>
  );
}
