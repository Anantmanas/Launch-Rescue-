import type { Invoice, Plan } from "@/lib/types";

export const plans: Plan[] = [
  {
    tier: "diagnosis",
    name: "Diagnosis",
    price: 149,
    cadence: "one-time",
    summary: "We review your live site and write down exactly what is broken.",
    features: [
      "Full review of your live website",
      "Written report of every problem found",
      "Plain-language explanation of causes",
      "No code access needed",
    ],
  },
  {
    tier: "guided_repair",
    name: "Guided Repair",
    price: 490,
    cadence: "per repair",
    summary: "We fix the broken parts once we can open your code.",
    features: [
      "Everything in Diagnosis",
      "We fix the issues with your code access",
      "Async updates while we work",
      "Deploy to your hosting when finished",
    ],
  },
  {
    tier: "retainer",
    name: "Done-with-you Retainer",
    price: 1200,
    cadence: "per month",
    summary: "Ongoing help whenever your site breaks or your team ships something new.",
    features: [
      "Everything in Guided Repair",
      "Unlimited requests each month",
      "Priority turnaround, usually same day",
      "Direct access to your engineer",
    ],
  },
];

export const currentPlan: Plan = {
  tier: "guided_repair",
  name: "Guided Repair",
  price: 490,
  cadence: "per repair",
  summary: "We fix the broken parts once we can open your code.",
  features: [
    "Everything in Diagnosis",
    "We fix the issues with your code access",
    "Async updates while we work",
    "Deploy to your hosting when finished",
  ],
};

export const invoices: Invoice[] = [
  {
    id: "inv_1042",
    date: "2026-11-20T00:00:00.000Z",
    description: "Guided Repair — ShipFast Clone",
    amount: 490,
    status: "Paid",
  },
  {
    id: "inv_1035",
    date: "2026-10-31T00:00:00.000Z",
    description: "Guided Repair — Launchpad SaaS",
    amount: 490,
    status: "Paid",
  },
  {
    id: "inv_1029",
    date: "2026-10-30T00:00:00.000Z",
    description: "Diagnosis — Launchpad SaaS",
    amount: 149,
    status: "Paid",
  },
  {
    id: "inv_1044",
    date: "2026-12-02T00:00:00.000Z",
    description: "Guided Repair — MindfulApp Landing",
    amount: 490,
    status: "Pending",
  },
];
