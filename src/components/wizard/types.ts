import type {
  AccessMethod,
  Builder,
  HostingPlatform,
  IssueType,
  PlanTier,
  Priority,
} from "@/lib/types";

export interface WizardState {
  step: number;
  projectName: string;
  url: string;
  builder: Builder | "";
  hosting: HostingPlatform | "";
  accessMethod: AccessMethod;
  repoUrl: string;
  zipName: string;
  issueTypes: IssueType[];
  description: string;
  attachments: string[];
  priority: Priority;
  plan: PlanTier;
  planManual: boolean;
  terms: boolean;
}

export type WizardAction =
  | { type: "set"; payload: Partial<WizardState> }
  | { type: "hydrate"; payload: WizardState }
  | { type: "toggleIssue"; payload: IssueType }
  | { type: "setStep"; payload: number }
  | { type: "reset" };

export const initialWizardState: WizardState = {
  step: 1,
  projectName: "",
  url: "",
  builder: "",
  hosting: "",
  accessMethod: "URL",
  repoUrl: "",
  zipName: "",
  issueTypes: [],
  description: "",
  attachments: [],
  priority: "standard",
  plan: "diagnosis",
  planManual: false,
  terms: false,
};

export function wizardReducer(
  state: WizardState,
  action: WizardAction,
): WizardState {
  switch (action.type) {
    case "set":
      return { ...state, ...action.payload };
    case "hydrate":
      return { ...action.payload };
    case "toggleIssue": {
      const exists = state.issueTypes.includes(action.payload);
      return {
        ...state,
        issueTypes: exists
          ? state.issueTypes.filter((type) => type !== action.payload)
          : [...state.issueTypes, action.payload],
      };
    }
    case "setStep":
      return { ...state, step: action.payload };
    case "reset":
      return { ...initialWizardState };
    default:
      return state;
  }
}

export const WIZARD_STEPS = [
  { number: 1, title: "Website & Builder", short: "Website" },
  { number: 2, title: "Code Access", short: "Access" },
  { number: 3, title: "Issue Details", short: "Issue" },
  { number: 4, title: "Review & Submit", short: "Review" },
];

export function validateStep(
  step: number,
  state: WizardState,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (step === 1) {
    const url = state.url.trim();
    if (!url) {
      errors.url = "Enter the address of your site.";
    } else {
      try {
        const parsed = new URL(
          url.startsWith("http") ? url : `https://${url}`,
        );
        if (!parsed.hostname.includes(".")) {
          errors.url = "That does not look like a full address.";
        }
      } catch {
        errors.url = "Enter a valid website address.";
      }
    }
    if (!state.builder) {
      errors.builder = "Tell us which tool you used.";
    }
    if (!state.hosting) {
      errors.hosting = "Tell us where the site is hosted.";
    }
  }

  if (step === 2) {
    if (
      state.accessMethod === "GitHub" &&
      !/^https:\/\/github\.com\/.+/.test(state.repoUrl.trim())
    ) {
      errors.repoUrl = "Paste a GitHub repository link.";
    }
    if (state.accessMethod === "ZIP" && !state.zipName) {
      errors.zipName = "Upload the project folder to continue.";
    }
  }

  if (step === 3) {
    if (state.issueTypes.length === 0) {
      errors.issueTypes = "Pick at least one problem type.";
    }
    if (state.description.trim().length < 20) {
      errors.description = "Give us at least 20 characters to work with.";
    }
  }

  if (step === 4) {
    if (!state.terms) {
      errors.terms = "Please accept the terms to submit.";
    }
  }

  return errors;
}
