import { useEffect, useId, useRef, useState } from "react";
import { IconDots } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

export interface ActionMenuItem {
  label: string;
  onSelect: () => void;
  destructive?: boolean;
}

interface ActionMenuProps {
  // The ⋯ button has no visible text, so this names it for screen readers.
  label: string;
  items: ActionMenuItem[];
  className?: string;
}

export function ActionMenu({ label, items, className }: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // Close on a click or tap anywhere outside the menu.
  useEffect(() => {
    if (!open) {
      return;
    }
    function handlePointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  return (
    <div
      ref={wrapperRef}
      className={cn("relative", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          // Close only the menu. Without this, Escape would also close the panel around it.
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
      onBlur={(event) => {
        // Tabbing out of the menu closes it.
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gunmetal shadow-sm hover:bg-white"
      >
        <IconDots aria-hidden="true" className="h-5 w-5" />
      </button>
      {open && (
        <ul
          id={menuId}
          className="absolute top-full left-0 z-10 mt-1 min-w-40 rounded-md bg-white py-1 shadow-lg ring-1 ring-black/5"
        >
          {items.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  // Focus goes back to ⋯ first, so when a dialog opened by this item
                  // closes, the browser returns focus here instead of to the page.
                  buttonRef.current?.focus();
                  item.onSelect();
                }}
                className={cn(
                  "w-full px-3 py-2 text-left text-sm hover:bg-sand/50",
                  item.destructive ? "text-red-700" : "text-gunmetal",
                )}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
