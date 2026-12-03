"use client";

import * as React from "react";
import { Check, MessageSquare, Plus, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import {
  createSupportTicketAction,
  replySupportTicketAction,
  toggleTicketStatusAction,
} from "@/app/actions/support-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/dashboard/page-header";
import { useProjects } from "@/components/providers/projects-provider";
import type { SupportTicket, TicketPriority } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SupportClientProps {
  initialTickets: SupportTicket[];
}

export function SupportClient({ initialTickets }: SupportClientProps) {
  const { projects } = useProjects();
  const [tickets, setTickets] = React.useState<SupportTicket[]>(initialTickets);
  const [openTicketId, setOpenTicketId] = React.useState<string | null>(
    initialTickets[0]?.id ?? null,
  );

  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [priority, setPriority] = React.useState<TicketPriority>("normal");
  const [projectId, setProjectId] = React.useState<string>("none");
  const [errors, setErrors] = React.useState<{
    subject?: string;
    message?: string;
  }>({});
  const [sending, setSending] = React.useState(false);

  const [replyText, setReplyText] = React.useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = React.useState<string | null>(null);

  function validate(): boolean {
    const next: { subject?: string; message?: string } = {};
    if (subject.trim().length < 4) {
      next.subject = "Give your ticket a short subject.";
    }
    if (message.trim().length < 15) {
      next.message = "Tell us a little more, at least 15 characters.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;
    setSending(true);
    try {
      const result = await createSupportTicketAction({
        subject,
        message,
        priority,
        projectId: projectId === "none" ? null : projectId,
      });
      if (result.error || !result.ticket) {
        toast.error(result.error ?? "Could not open ticket.");
        return;
      }
      setTickets((current) => [result.ticket!, ...current]);
      setOpenTicketId(result.ticket.id);
      setSubject("");
      setMessage("");
      setPriority("normal");
      setProjectId("none");
      toast.success(
        `Ticket ${result.ticket.id} opened. We reply within one day.`,
      );
    } finally {
      setSending(false);
    }
  }

  async function sendReply(ticketId: string) {
    const body = (replyText[ticketId] ?? "").trim();
    if (body.length < 2) {
      toast.error("Write a reply first.");
      return;
    }
    setReplyingId(ticketId);
    try {
      const result = await replySupportTicketAction(ticketId, body);
      if (result.error || !result.ticket) {
        toast.error(result.error ?? "Could not send reply.");
        return;
      }
      setTickets((current) =>
        current.map((t) => (t.id === ticketId ? result.ticket! : t)),
      );
      setReplyText((prev) => ({ ...prev, [ticketId]: "" }));
      toast.success("Reply sent.");
    } finally {
      setReplyingId(null);
    }
  }

  async function toggleStatus(ticket: SupportTicket) {
    const nextStatus = ticket.status === "Open" ? "Resolved" : "Open";
    const result = await toggleTicketStatusAction(ticket.id, nextStatus);
    if (result.error || !result.ticket) {
      toast.error(result.error ?? "Could not update ticket.");
      return;
    }
    setTickets((current) =>
      current.map((t) => (t.id === ticket.id ? result.ticket! : t)),
    );
    toast.success(`Ticket marked ${nextStatus.toLowerCase()}.`);
  }

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Support"
        title="Talk to a human"
        description="Ask a question about a repair, a plan or a charge."
      />

      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <section aria-label="Open a support ticket">
          <h3 className="border-b border-border pb-3 text-lg font-semibold tracking-tight text-fg">
            Open a ticket
          </h3>

          <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                name="subject"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                aria-invalid={Boolean(errors.subject)}
                placeholder="What do you need help with?"
              />
              {errors.subject ? (
                <p className="text-xs text-destructive">{errors.subject}</p>
              ) : null}
            </div>

            {projects.length > 0 ? (
              <div className="space-y-2">
                <Label htmlFor="ticket-project">Related project (optional)</Label>
                <Select value={projectId} onValueChange={setProjectId}>
                  <SelectTrigger id="ticket-project">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">General question</SelectItem>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                name="message"
                rows={5}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                aria-invalid={Boolean(errors.message)}
                placeholder="Add any details that help us answer faster."
              />
              {errors.message ? (
                <p className="text-xs text-destructive">{errors.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={priority}
                onValueChange={(value) =>
                  setPriority(value as TicketPriority)
                }
              >
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low — no rush</SelectItem>
                  <SelectItem value="normal">Normal — this week</SelectItem>
                  <SelectItem value="high">High — blocking my launch</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              disabled={sending}
              className="h-11 rounded-sm px-6"
            >
              <Plus className="size-4" aria-hidden="true" />
              {sending ? "Opening…" : "Open Ticket"}
            </Button>
          </form>
        </section>

        <section aria-label="Your tickets">
          <h3 className="border-b border-border pb-3 text-lg font-semibold tracking-tight text-fg">
            Your tickets
          </h3>

          {tickets.length === 0 ? (
            <p className="py-8 text-sm text-muted-foreground">
              No tickets yet. Open one and we will get back to you.
            </p>
          ) : (
            <ul>
              {tickets.map((ticket) => {
                const expanded = openTicketId === ticket.id;
                const messages = ticket.messages ?? [];
                return (
                  <li key={ticket.id} className="border-b border-border py-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenTicketId(expanded ? null : ticket.id)
                        }
                        className="flex flex-1 items-start gap-3 text-left"
                      >
                        <MessageSquare
                          className="mt-0.5 size-4 shrink-0 text-accent-olive"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-semibold text-fg hover:text-accent-signal">
                            {ticket.subject}
                          </p>
                          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
                            {ticket.message}
                          </p>
                          <p className="label-mono mt-2 text-muted-foreground/70">
                            {ticket.id} ·{" "}
                            {new Date(ticket.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              },
                            )}{" "}
                            · {ticket.priority} priority
                            {ticket.projectName ? ` · ${ticket.projectName}` : ""}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "label-mono inline-flex shrink-0 rounded-sm border px-2 py-1 text-[0.6875rem]",
                            ticket.status === "Open"
                              ? "border-accent-signal/60 bg-accent-signal/10 text-accent-signal"
                              : "border-accent-olive/60 bg-accent-olive/12 text-accent-olive",
                          )}
                        >
                          {ticket.status}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleStatus(ticket)}
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-fg"
                        >
                          {ticket.status === "Open" ? (
                            <>
                              <Check className="size-3.5" aria-hidden="true" />
                              Resolve
                            </>
                          ) : (
                            <>
                              <RotateCcw className="size-3.5" aria-hidden="true" />
                              Reopen
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    {expanded ? (
                      <div className="mt-4 space-y-3 border-l-2 border-border pl-4">
                        {messages.map((msg) => (
                          <div key={msg.id} className="text-sm">
                            <p className="label-mono text-muted-foreground">
                              {msg.authorName} ·{" "}
                              {msg.authorRole === "admin" ? "Engineer" : "You"}
                            </p>
                            <p className="mt-1 text-fg/85">{msg.body}</p>
                          </div>
                        ))}

                        <div className="flex gap-2 pt-2">
                          <Input
                            value={replyText[ticket.id] ?? ""}
                            onChange={(event) =>
                              setReplyText((prev) => ({
                                ...prev,
                                [ticket.id]: event.target.value,
                              }))
                            }
                            placeholder="Write a reply…"
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={replyingId === ticket.id}
                            onClick={() => sendReply(ticket.id)}
                            className="h-9 rounded-sm px-3"
                          >
                            <Send className="size-3.5" aria-hidden="true" />
                            Send
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
