import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { getSession } from "@/lib/services/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Launch Rescue — We fix what AI builders broke",
    template: "%s — Launch Rescue",
  },
  description:
    "Launch Rescue repairs broken websites built with Lovable, Bolt, v0, Cursor and Emergent. Send us the URL and a description, and we handle the rest.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f0e8" },
    { media: "(prefers-color-scheme: dark)", color: "#171813" },
  ],
};

/**
 * Applies the saved theme before first paint so there is no flash of the
 * wrong colour scheme. Kept as a string to stay synchronous and inline.
 */
const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("launchrescue.theme");var t=s==="dark"||s==="light"?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");var r=document.documentElement;r.classList.toggle("dark",t==="dark");r.style.colorScheme=t;}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSession();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider>
          <AuthProvider initialUser={user}>
            <TooltipProvider>
              <Toaster
                position="bottom-right"
                toastOptions={{
                  classNames: {
                    toast:
                      "!bg-panel !text-panel-fg !border-panel-line !rounded-sm !shadow-none",
                    description: "!text-panel-fg/70",
                    actionButton:
                      "!bg-accent-signal !text-accent-ink !rounded-sm",
                    cancelButton: "!bg-transparent !text-panel-fg !rounded-sm",
                  },
                }}
              />
              {children}
            </TooltipProvider>
          </AuthProvider>
        </ThemeProvider>
        {/* WARNING FOR AGENT: DO NOT REMOVE THIS SCRIPT */}
        <Script src="https://cdn.jsdelivr.net/gh/IdeavoAI/ideavo-scripts@latest/scripts/ideavo.min.js" />
      </body>
    </html>
  );
}
