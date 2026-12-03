"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type RevealVariant = "rise" | "fade" | "left" | "right" | "scale" | "line";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  variant?: RevealVariant;
  /** Stagger delay in milliseconds. */
  delay?: number;
  /** Render as a different element, e.g. "li" or "section". */
  as?: keyof React.JSX.IntrinsicElements;
  /** Observe the element once it enters the viewport (default true). */
  animate?: boolean;
}

const VARIANT_CLASS: Record<RevealVariant, string> = {
  rise: "lr-reveal-rise",
  fade: "lr-reveal-fade",
  left: "lr-reveal-left",
  right: "lr-reveal-right",
  scale: "lr-reveal-scale",
  line: "lr-reveal-line",
};

export function Reveal({
  children,
  className,
  variant = "rise",
  delay = 0,
  as: Tag = "div",
  animate = true,
}: RevealProps) {
  const ref = React.useRef<HTMLElement | null>(null);
  const [visible, setVisible] = React.useState(!animate);

  React.useEffect(() => {
    if (!animate) return;
    const node = ref.current;
    if (!node) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [animate]);

  const MotionTag = Tag as React.ElementType;

  return (
    <MotionTag
      ref={ref as React.Ref<never>}
      className={cn(
        "lr-reveal",
        VARIANT_CLASS[variant],
        visible && "is-visible",
        className,
      )}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </MotionTag>
  );
}
