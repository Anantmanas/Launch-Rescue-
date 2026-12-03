import { NextResponse } from "next/server";
import { sanitizeRedirectPath } from "@/lib/services/session";

export function GET(request: Request) {
  const url = new URL(request.url);
  const theme = url.searchParams.get("theme") === "dark" ? "dark" : "light";
  const target = sanitizeRedirectPath(url.searchParams.get("to"), "/");
  const safeTargetJson = JSON.stringify(target).replace(/</g, "\\u003c");

  const html = `<!doctype html><html><head><meta charset="utf-8"><script>
    try { localStorage.setItem("launchrescue.theme", "${theme}"); } catch (e) {}
    location.replace(${safeTargetJson});
  </script></head><body>redirecting</body></html>`;

  return new NextResponse(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-content-type-options": "nosniff",
    },
  });
}
