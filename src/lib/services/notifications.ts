import type { NotificationPreferences, User } from "@/lib/types";

export type NotificationEvent = keyof NotificationPreferences | "passwordReset" | "ticketReply";

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
}

async function deliverEmail({ to, subject, text }: SendEmailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Launch Rescue <noreply@launchrescue.com>";

  if (!apiKey) {
    console.info(`[email:dev] to=${to} subject="${subject}"\n${text}`);
    return;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, text }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`[email] Resend returned ${response.status}: ${detail}`);
    }
  } catch (error) {
    console.error("[email] Delivery failed:", error);
  }
}

/** Sends a founder notification when their corresponding preference allows it. */
export async function notifyUser(params: {
  user: Pick<User, "email" | "name" | "notifications">;
  event: NotificationEvent;
  subject: string;
  body: string;
}): Promise<void> {
  const { user, event, subject, body } = params;

  if (
    event === "statusUpdate" ||
    event === "approvalNeeded" ||
    event === "repairComplete"
  ) {
    if (!user.notifications[event]) return;
  }

  await deliverEmail({
    to: user.email,
    subject: `[Launch Rescue] ${subject}`,
    text: `Hi ${user.name},\n\n${body}\n\n— Launch Rescue`,
  });
}
