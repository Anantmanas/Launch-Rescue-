import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const SHELL_STEPS = [
  { code: "01", label: "Send the broken URL" },
  { code: "02", label: "We diagnose the fault" },
  { code: "03", label: "You approve, we repair" },
];

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[0.85fr_1.15fr]">
      <aside className="relative hidden overflow-hidden bg-panel text-panel-fg lg:block">
        <div className="grid-overlay-dark absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Logo inverted />

          <div>
            <p className="label-mono text-accent-signal">Repair shop</p>
            <p className="mt-4 max-w-xs text-3xl font-semibold leading-tight tracking-tight">
              Broken site? Send the address.
            </p>
            <ol className="mt-10 space-y-4">
              {SHELL_STEPS.map((step) => (
                <li key={step.code} className="flex items-center gap-4">
                  <span className="label-mono text-panel-fg/40">{step.code}</span>
                  <span className="border-b border-panel-fg/15 pb-2 text-sm text-panel-fg/85">
                    {step.label}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <p className="label-mono text-panel-fg/40">
            Lovable · Bolt · v0 · Cursor · Emergent
          </p>
        </div>
      </aside>

      <main className="flex flex-col bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4 lg:hidden">
          <Logo />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/" className="label-mono text-muted-foreground">
              Back
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-md">
            <h1 className="text-3xl font-semibold tracking-tight text-fg">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
            <div className="mt-8">{children}</div>
            {footer ? (
              <div className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
                {footer}
              </div>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
