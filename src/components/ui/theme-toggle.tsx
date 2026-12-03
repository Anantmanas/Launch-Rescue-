"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  /** Show the "Day / Night" mono label next to the switch. */
  withLabel?: boolean;
}

export function ThemeToggle({ className, withLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = theme === "dark";

  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      data-state={mounted ? (isDark ? "dark" : "light") : "light"}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={cn(
        "theme-toggle group inline-flex items-center gap-2.5 rounded-sm border border-line-strong/25 bg-transparent p-1 transition-colors hover:bg-surface-sunken/50",
        className,
      )}
    >
      {withLabel ? (
        <span className="label-mono pl-2 text-fg-muted">
          {mounted ? (isDark ? "Night" : "Day") : "Theme"}
        </span>
      ) : null}

      <span className="theme-track relative flex h-7 w-[3.25rem] items-center rounded-sm bg-surface-sunken">
        {/* Faint target icon on the opposite side of the track */}
        <span
          aria-hidden="true"
          className={cn(
            "absolute grid size-3.5 place-items-center text-fg-muted/45 transition-opacity duration-300",
            isDark ? "left-1.5 opacity-100" : "right-1.5 opacity-100",
          )}
        >
          {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
        </span>

        {/* Knob carries the icon of the theme currently on screen */}
        <span
          aria-hidden="true"
          className="theme-knob absolute left-1 grid size-5 place-items-center rounded-sm bg-accent-signal"
        >
          {mounted ? (
            isDark ? (
              <Moon
                key="moon"
                className="theme-icon size-3.5 text-accent-ink"
                aria-hidden="true"
              />
            ) : (
              <Sun
                key="sun"
                className="theme-icon size-3.5 text-accent-ink"
                aria-hidden="true"
              />
            )
          ) : (
            <span className="block size-3.5 bg-accent-ink/30" />
          )}
        </span>
      </span>
    </button>
  );
}
