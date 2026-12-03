import type { User } from "@/lib/types";

export const demoUser: User = {
  id: "usr_demo_001",
  name: "Maya Okonkwo",
  email: "demo@launchrescue.com",
  company: "Folio Studio",
  role: "founder",
  plan: "guided_repair",
  notifications: {
    statusUpdate: true,
    approvalNeeded: true,
    repairComplete: true,
  },
};

export const demoCredentials = {
  email: "demo@launchrescue.com",
  password: "demo1234",
} as const;

export const adminUser: User = {
  id: "usr_admin_001",
  name: "Alex Rivera",
  email: "admin@launchrescue.com",
  company: "Launch Rescue",
  role: "admin",
  plan: "retainer",
  notifications: {
    statusUpdate: true,
    approvalNeeded: true,
    repairComplete: true,
  },
};

export const adminCredentials = {
  email: "admin@launchrescue.com",
  password: "admin1234",
} as const;
