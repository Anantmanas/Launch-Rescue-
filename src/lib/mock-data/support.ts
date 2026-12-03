import type { SupportTicket } from "@/lib/types";

export const seededTickets: SupportTicket[] = [
  {
    id: "tkt_221",
    subject: "Can I switch my monthly plan to a one-time repair?",
    message:
      "I only need help with one more bug before launch. Can I move off the retainer and pay per repair instead?",
    priority: "normal",
    status: "Resolved",
    createdAt: "2026-11-08T10:15:00.000Z",
  },
  {
    id: "tkt_238",
    subject: "GitHub access request still pending",
    message:
      "I shared a read-only link last week but the project still says it is waiting for code access. Can someone check?",
    priority: "high",
    status: "Open",
    createdAt: "2026-11-27T09:40:00.000Z",
  },
];
