import { plans } from "@/lib/mock-data/billing";
import type { Plan, PlanTier } from "@/lib/types";

export function getPlans(): Plan[] {
  return plans.map((plan) => ({ ...plan, features: [...plan.features] }));
}

export function getPlanByTier(tier: PlanTier): Plan {
  const plan = plans.find((candidate) => candidate.tier === tier);
  return plan
    ? { ...plan, features: [...plan.features] }
    : { ...plans[0], features: [...plans[0].features] };
}
