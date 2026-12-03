"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Wraps route content so each navigation plays a short enter animation.
 * The key changes with the pathname, which remounts the subtree and
 * restarts the CSS animation.
 */
export function PageTransition({ children, className }: PageTransitionProps) {
  const pathname = usePathname();
  const [displayPath, setDisplayPath] = React.useState(pathname);

  React.useEffect(() => {
    setDisplayPath(pathname);
  }, [pathname]);

  return (
    <div
      key={displayPath}
      className={cn("route-enter", className)}
      style={{ animationDuration: "0.5s" }}
    >
      {children}
    </div>
  );
}
