import { useState, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/utils/cn";

export type TouchAction = "left" | "right" | "throttle" | "brake" | "drift" | "nitro";

export function TouchControls({ onPress }: { onPress: (action: TouchAction, pressed: boolean) => void }) {
  const [active, setActive] = useState<Record<string, boolean>>({});

  const bind = (action: TouchAction) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setActive((a) => ({ ...a, [action]: true }));
      onPress(action, true);
    },
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setActive((a) => ({ ...a, [action]: false }));
      onPress(action, false);
    },
    onPointerCancel: () => {
      setActive((a) => ({ ...a, [action]: false }));
      onPress(action, false);
    },
    onPointerLeave: () => {
      setActive((a) => ({ ...a, [action]: false }));
      onPress(action, false);
    },
    onContextMenu: (e: ReactPointerEvent<HTMLButtonElement>) => e.preventDefault(),
  });

  const base =
    "pointer-events-auto relative flex select-none flex-col items-center justify-center rounded-full border font-display font-bold uppercase tracking-[0.12em] backdrop-blur-md transition-all duration-100 active:scale-95";

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-3 px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="flex items-end gap-2">
        <button
          {...bind("left")}
          aria-label="Steer left"
          className={cn(
            base,
            "h-[68px] w-[68px] text-2xl",
            active.left ? "border-accent bg-accent/25 text-accent shadow-[0_0_30px_rgba(92,225,255,0.5)]" : "border-white/20 bg-black/40 text-white/80"
          )}
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 4 7 12l8 8" />
          </svg>
        </button>
        <button
          {...bind("right")}
          aria-label="Steer right"
          className={cn(
            base,
            "h-[68px] w-[68px] text-2xl",
            active.right ? "border-accent bg-accent/25 text-accent shadow-[0_0_30px_rgba(92,225,255,0.5)]" : "border-white/20 bg-black/40 text-white/80"
          )}
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 4l8 8-8 8" />
          </svg>
        </button>
      </div>

      <div className="flex items-end gap-2">
        <div className="flex flex-col gap-2">
          <button
            {...bind("drift")}
            aria-label="Handbrake drift"
            className={cn(
              base,
              "h-11 w-[62px] rounded-[6px] text-[9px]",
              active.drift ? "border-accent2 bg-accent2/25 text-accent2 shadow-[0_0_26px_rgba(255,62,165,0.45)]" : "border-white/20 bg-black/40 text-white/70"
            )}
          >
            Drift
          </button>
          <button
            {...bind("nitro")}
            aria-label="Nitro boost"
            className={cn(
              base,
              "h-11 w-[62px] rounded-[6px] text-[9px]",
              active.nitro ? "border-gold bg-gold/25 text-gold shadow-[0_0_26px_rgba(245,197,66,0.45)]" : "border-white/20 bg-black/40 text-white/70"
            )}
          >
            N₂O
          </button>
        </div>
        <button
          {...bind("brake")}
          aria-label="Brake"
          className={cn(
            base,
            "h-[58px] w-[58px] text-[10px]",
            active.brake ? "border-danger bg-danger/25 text-danger shadow-[0_0_26px_rgba(255,59,82,0.45)]" : "border-white/20 bg-black/40 text-white/70"
          )}
        >
          Brk
        </button>
        <button
          {...bind("throttle")}
          aria-label="Accelerate"
          className={cn(
            base,
            "h-[86px] w-[86px] text-[11px]",
            active.throttle
              ? "border-accent bg-accent/30 text-accent shadow-[0_0_40px_rgba(92,225,255,0.55)]"
              : "border-accent/40 bg-accent/10 text-accent/90"
          )}
        >
          <svg viewBox="0 0 24 24" className="mb-0.5 h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
          Gas
        </button>
      </div>
    </div>
  );
}
