import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const FOOTER_SECTIONS = [
  {
    title: "Service",
    links: [
      { label: "How It Works", href: "/#how-it-works" },
      { label: "Pricing", href: "/#pricing" },
      { label: "Supported Builders", href: "/#builders" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "FAQ", href: "/#faq" },
      { label: "Support", href: "/dashboard/support" },
      { label: "Log In", href: "/login" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-panel text-panel-fg">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Logo inverted />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-panel-fg/60">
              We repair websites that AI builders left broken, so founders can
              get back to launching.
            </p>
          </div>

          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title}>
              <h3 className="label-mono text-panel-fg/50">{section.title}</h3>
              <ul className="mt-4 space-y-2">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-panel-fg/80 transition-colors hover:text-accent-signal"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-panel-fg/15 pt-6 text-xs text-panel-fg/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Launch Rescue. All rights reserved.</p>
          <p className="label-mono">Repair shop est. 2026</p>
        </div>
      </div>
    </footer>
  );
}
