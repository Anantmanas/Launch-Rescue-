"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface TabSwitchProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

/**
 * Filter / tab row with a sliding active indicator.
 * The indicator is positioned with measured offsets so it stays accurate
 * at any container width, and it animates between items.
 */
export function TabSwitch<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: TabSwitchProps<T>) {
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = React.useState<{
    left: number;
    width: number;
  } | null>(null);

  React.useEffect(() => {
    function measure() {
      const list = listRef.current;
      if (!list) return;
      const active = list.querySelector<HTMLElement>(
        '[data-tab-value][data-active="true"]',
      );
      if (!active) return;
      setIndicator({
        left: active.offsetLeft,
        width: active.offsetWidth,
      });
    }

    measure();
    const observer = new ResizeObserver(measure);
    if (listRef.current) observer.observe(listRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [value, items]);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className={cn(
        "relative flex flex-wrap items-center gap-2 border-b border-border pb-3",
        className,
      )}
    >
      {indicator ? (
        <span
          aria-hidden="true"
          className="tab-indicator absolute bottom-0 z-0 h-[2px] bg-accent-signal"
          style={{
            left: indicator.left,
            width: indicator.width,
          }}
        />
      ) : null}

      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            data-tab-value={item.value}
            data-active={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "label-mono relative z-10 rounded-sm border px-3 py-1.5 transition-all duration-300",
              active
                ? "border-line-strong bg-panel text-panel-fg"
                : "border-transparent text-muted-foreground hover:border-line hover:text-fg",
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className="ml-2 text-fg-muted">{item.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
