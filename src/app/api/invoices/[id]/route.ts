import { NextResponse } from "next/server";
import { getSession, getUserById } from "@/lib/services/auth";
import { getInvoiceByIdForUser } from "@/lib/services/billing";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const invoice = await getInvoiceByIdForUser(id, user.id, user.role === "admin");
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const owner = invoice.userId ? await getUserById(invoice.userId) : user;
  const issuedDate = new Date(invoice.date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(invoice.id)} — Launch Rescue</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f3f0e8; color: #20211e; padding: 40px; margin: 0; }
    .card { max-width: 680px; margin: 0 auto; background: #faf8f2; border: 1px solid #c7c1b3; padding: 32px; }
    .mono { font-family: ui-monospace, monospace; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #6f7460; }
    h1 { margin: 8px 0 24px; font-size: 24px; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
    th, td { border-bottom: 1px solid #c7c1b3; padding: 12px 0; text-align: left; font-size: 14px; }
    .right { text-align: right; }
    .status { display: inline-block; padding: 3px 8px; border: 1px solid #73785b; font-size: 11px; text-transform: uppercase; }
  </style>
</head>
<body>
  <div class="card">
    <p class="mono">Launch Rescue · Receipt</p>
    <h1>Invoice ${escapeHtml(invoice.id)}</h1>
    <p class="mono">Billed To</p>
    <p>${escapeHtml(owner?.name ?? user.name)} (${escapeHtml(owner?.email ?? user.email)})</p>
    <p class="mono" style="margin-top:16px;">Issued</p>
    <p>${escapeHtml(issuedDate)} · <span class="status">${escapeHtml(invoice.status)}</span></p>
    <table>
      <thead>
        <tr>
          <th class="mono">Description</th>
          <th class="mono right">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${escapeHtml(invoice.description)}</td>
          <td class="right">$${invoice.amount} USD</td>
        </tr>
        <tr>
          <td><strong>Total</strong></td>
          <td class="right"><strong>$${invoice.amount} USD</strong></td>
        </tr>
      </tbody>
    </table>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="launchrescue-${invoice.id}.html"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
