// Adapted from Aceternity UI's Apple Cards Carousel (https://ui.aceternity.com/components/apple-cards-carousel).

import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconArrowNarrowLeft, IconArrowNarrowRight } from "@tabler/icons-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface CarouselProps {
  items: ReactNode[];
  className?: string;
}

// Each arrow click moves about one card.
const SCROLL_STEP_PX = 300;

export function Carousel({ items, className }: CarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const reduceMotion = useReducedMotion();

  function updateArrows() {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    const { scrollLeft, scrollWidth, clientWidth } = scroller;
    setCanScrollLeft(scrollLeft > 0);
    // The 1px allowance covers fractional scroll positions on high-resolution screens.
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
  }

  // Recheck the arrows whenever the row's size changes (window resize, cards added or removed).
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    const observer = new ResizeObserver(() => updateArrows());
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [items.length]);

  function scrollByStep(direction: -1 | 1) {
    scrollerRef.current?.scrollBy({
      left: direction * SCROLL_STEP_PX,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  return (
    <div className={cn("relative w-full", className)}>
      <div
        ref={scrollerRef}
        onScroll={updateArrows}
        className="flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth py-4 [scrollbar-width:none] motion-reduce:scroll-auto"
      >
        <div className="flex flex-row gap-4 px-1">
          {items.map((item, index) => (
            <motion.div
              key={index}
              className="shrink-0 snap-start"
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                // Stagger the first few cards only, so long rows don't take seconds to appear.
                delay: Math.min(index, 5) * 0.08,
                ease: "easeOut",
              }}
            >
              {item}
            </motion.div>
          ))}
        </div>
      </div>

      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          aria-label="Scroll left"
          onClick={() => scrollByStep(-1)}
          disabled={!canScrollLeft}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 shadow-sm hover:bg-white disabled:opacity-40"
        >
          <IconArrowNarrowLeft
            aria-hidden="true"
            className="h-6 w-6 text-gunmetal"
          />
        </button>
        <button
          type="button"
          aria-label="Scroll right"
          onClick={() => scrollByStep(1)}
          disabled={!canScrollRight}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 shadow-sm hover:bg-white disabled:opacity-40"
        >
          <IconArrowNarrowRight
            aria-hidden="true"
            className="h-6 w-6 text-gunmetal"
          />
        </button>
      </div>
    </div>
  );
}
