"use server";

import { redirect } from "next/navigation";
import {
  createPasswordResetToken,
  createSession,
  login,
  logout,
  registerUser,
  resetPasswordWithToken,
} from "@/lib/services/auth";
import { notifyUser } from "@/lib/services/notifications";
import { checkRateLimit } from "@/lib/services/rate-limit";
import { sanitizeRedirectPath } from "@/lib/services/session";
import { demoCredentials } from "@/lib/mock-data/user";

export interface AuthFormState {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
  devResetPath?: string;
}

const TEN_MINUTES_MS = 10 * 60 * 1000;

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const rawNext =
    typeof formData.get("next") === "string" ? String(formData.get("next")) : null;
  const nextPath = sanitizeRedirectPath(rawNext);

  const limit = checkRateLimit(`login:${email || "anon"}`, 10, TEN_MINUTES_MS);
  if (!limit.allowed) {
    return {
      error: `Too many sign-in attempts. Wait ${limit.retryAfterSeconds}s and try again.`,
    };
  }

  const result = await login(email, password);
  if (result.error || !result.user) {
    return { error: result.error ?? "Something went wrong. Try again." };
  }
  if (result.user.role === "admin" && (!rawNext || nextPath === "/dashboard")) {
    redirect("/dashboard/admin");
  }
  redirect(nextPath);
}

export async function demoLoginAction(formData?: FormData): Promise<void> {
  const nextRaw = formData?.get("next");
  const nextPath = sanitizeRedirectPath(
    typeof nextRaw === "string" ? nextRaw : null,
  );
  await login(demoCredentials.email, demoCredentials.password);
  redirect(nextPath);
}

export async function adminDemoLoginAction(): Promise<void> {
  const { adminCredentials } = await import("@/lib/mock-data/user");
  await login(adminCredentials.email, adminCredentials.password);
  redirect("/dashboard/admin");
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/login");
}

export async function signupAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const planRaw = String(formData.get("plan") ?? "").trim();

  const limit = checkRateLimit(`signup:${email || "anon"}`, 6, TEN_MINUTES_MS);
  if (!limit.allowed) {
    return {
      error: `Too many signup attempts. Wait ${limit.retryAfterSeconds}s and try again.`,
    };
  }

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 80) {
    fieldErrors.name = "Tell us your name (2–80 characters).";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }
  if (password.length < 8 || password.length > 128) {
    fieldErrors.password = "Use between 8 and 128 characters.";
  }
  if (password !== confirmPassword) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const result = await registerUser({
    name,
    email,
    password,
    plan: planRaw || "diagnosis",
  });

  if (result.error || !result.user) {
    return { error: result.error ?? "Could not create your account." };
  }

  await createSession(result.user);
  if (
    planRaw === "diagnosis" ||
    planRaw === "guided_repair" ||
    planRaw === "retainer"
  ) {
    redirect(`/dashboard/new-repair?plan=${planRaw}`);
  }
  redirect("/dashboard");
}

export async function forgotPasswordAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      error: "Enter a valid email address.",
      fieldErrors: { email: "Enter a valid email address." },
    };
  }

  const limit = checkRateLimit(`reset:${email}`, 5, TEN_MINUTES_MS);
  if (!limit.allowed) {
    return {
      error: `Too many reset requests. Wait ${limit.retryAfterSeconds}s and try again.`,
    };
  }

  const created = await createPasswordResetToken(email);
  let devResetPath: string | undefined;

  if (created) {
    const resetPath = `/reset-password?token=${encodeURIComponent(created.rawToken)}`;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:4000";
    await notifyUser({
      user: created.user,
      event: "passwordReset",
      subject: "Reset your password",
      body: `Use this link within one hour to set a new password:\n${appUrl}${resetPath}`,
    });
    if (process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY) {
      devResetPath = resetPath;
    }
  }

  return {
    success:
      "If an account exists for that address, a reset link is on its way. Check your inbox.",
    devResetPath,
  };
}

export async function resetPasswordAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (!token) {
    return { error: "Reset token is missing." };
  }
  if (password.length < 8 || password.length > 128) {
    fieldErrors.password = "Use between 8 and 128 characters.";
  }
  if (password !== confirmPassword) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const result = await resetPasswordWithToken(token, password);
  if (!result.ok) {
    return { error: result.error ?? "Unable to reset password." };
  }

  return { success: "Password updated. You can now log in with your new password." };
}
