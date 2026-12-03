"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  updateNotificationsAction,
  updatePasswordAction,
  updateProfileAction,
} from "@/app/actions/settings-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/dashboard/page-header";
import { useAuth } from "@/components/providers/auth-provider";

const NOTIFICATIONS: {
  key: "statusUpdate" | "approvalNeeded" | "repairComplete";
  label: string;
  description: string;
}[] = [
  {
    key: "statusUpdate",
    label: "Email on status update",
    description: "Know when your repair moves forward.",
  },
  {
    key: "approvalNeeded",
    label: "Email when approval is needed",
    description: "Get told the moment a fix is ready to publish.",
  },
  {
    key: "repairComplete",
    label: "Email when a repair is complete",
    description: "A short summary once your site is working again.",
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const { user, setUser } = useAuth();

  const [name, setName] = React.useState(user?.name ?? "");
  const [email, setEmail] = React.useState(user?.email ?? "");
  const [company, setCompany] = React.useState(user?.company ?? "");
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [savingProfile, setSavingProfile] = React.useState(false);

  const [notifications, setNotifications] = React.useState(
    user?.notifications ?? {
      statusUpdate: true,
      approvalNeeded: true,
      repairComplete: true,
    },
  );
  const [savingNotifications, setSavingNotifications] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordError, setPasswordError] = React.useState<string | undefined>();
  const [savingPassword, setSavingPassword] = React.useState(false);

  const [errors, setErrors] = React.useState<{
    name?: string;
    email?: string;
  }>({});

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: { name?: string; email?: string } = {};
    if (name.trim().length < 2) next.name = "Tell us your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.set("name", name);
      formData.set("email", email);
      formData.set("company", company);
      if (avatarFile) {
        formData.set("avatar", avatarFile);
      }

      const result = await updateProfileAction(formData);
      if (result.error || !result.user) {
        toast.error(result.error ?? "Could not save profile.");
        return;
      }
      setUser(result.user);
      setAvatarFile(null);
      toast.success("Profile saved.");
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentPassword) {
      setPasswordError("Enter your current password.");
      return;
    }
    if (password.length < 8) {
      setPasswordError("Use at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const formData = new FormData();
      formData.set("currentPassword", currentPassword);
      formData.set("newPassword", password);
      formData.set("confirmPassword", confirmPassword);

      const result = await updatePasswordAction(formData);
      if (result.error) {
        setPasswordError(result.error);
        return;
      }
      setPasswordError(undefined);
      setCurrentPassword("");
      setPassword("");
      setConfirmPassword("");
      toast.success("Password updated.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function saveNotifications() {
    setSavingNotifications(true);
    try {
      const result = await updateNotificationsAction(notifications);
      if (result.error || !result.user) {
        toast.error(result.error ?? "Could not save notification preferences.");
        return;
      }
      setUser(result.user);
      toast.success("Notification preferences saved.");
      router.refresh();
    } finally {
      setSavingNotifications(false);
    }
  }

  const initials = (user?.name ?? "LR")
    .split(" ")
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Settings"
        title="Your account"
        description="Update your details, password and how we reach you."
      />

      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-10">
          <section aria-label="Profile">
            <h3 className="border-b border-border pb-3 text-lg font-semibold tracking-tight text-fg">
              Profile
            </h3>

            <form onSubmit={saveProfile} className="mt-6 space-y-5" noValidate>
              <div className="flex flex-wrap items-center gap-4">
                {user?.avatarUrl ? (
                  <Image
                    src={user.avatarUrl}
                    alt={user.name}
                    width={56}
                    height={56}
                    unoptimized
                    className="size-14 border border-border object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="label-mono grid size-14 place-items-center bg-panel text-panel-fg"
                  >
                    {initials}
                  </span>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="avatar" className="text-sm font-medium text-fg">
                    Profile photo
                  </Label>
                  <input
                    id="avatar"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) =>
                      setAvatarFile(event.target.files?.[0] ?? null)
                    }
                    className="block text-xs text-muted-foreground file:mr-3 file:cursor-pointer file:border file:border-border file:bg-surface-sunken file:px-3 file:py-1 file:text-xs file:text-fg"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                />
                {errors.name ? (
                  <p className="text-xs text-destructive">{errors.name}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email ? (
                  <p className="text-xs text-destructive">{errors.email}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="company">Company or project group</Label>
                <Input
                  id="company"
                  name="company"
                  value={company}
                  onChange={(event) => setCompany(event.target.value)}
                />
              </div>

              <Button
                type="submit"
                disabled={savingProfile}
                className="h-11 rounded-sm px-6"
              >
                {savingProfile ? "Saving…" : "Save Changes"}
              </Button>
            </form>
          </section>

          <section aria-label="Password">
            <h3 className="border-b border-border pb-3 text-lg font-semibold tracking-tight text-fg">
              Password
            </h3>

            <form onSubmit={savePassword} className="mt-6 space-y-5" noValidate>
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current password</Label>
                <Input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="newPassword">New password</Label>
                <Input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(passwordError)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmNewPassword">Confirm password</Label>
                <Input
                  id="confirmNewPassword"
                  name="confirmNewPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  aria-invalid={Boolean(passwordError)}
                />
                {passwordError ? (
                  <p className="text-xs text-destructive">{passwordError}</p>
                ) : null}
              </div>

              <Button
                type="submit"
                variant="outline"
                disabled={savingPassword}
                className="h-11 rounded-sm border-line-strong/25 bg-transparent px-6 hover:bg-surface-sunken/60 hover:text-fg"
              >
                {savingPassword ? "Updating…" : "Update Password"}
              </Button>
            </form>
          </section>
        </div>

        <section aria-label="Notifications">
          <h3 className="border-b border-border pb-3 text-lg font-semibold tracking-tight text-fg">
            Notifications
          </h3>

          <ul className="mt-2">
            {NOTIFICATIONS.map((item) => (
              <li
                key={item.key}
                className="flex items-start justify-between gap-6 border-b border-border py-5"
              >
                <div>
                  <p className="text-sm font-medium text-fg">{item.label}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <Switch
                  checked={notifications[item.key]}
                  onCheckedChange={(checked) =>
                    setNotifications((current) => ({
                      ...current,
                      [item.key]: checked,
                    }))
                  }
                  aria-label={item.label}
                />
              </li>
            ))}
          </ul>

          <Button
            className="mt-6 h-11 rounded-sm px-6"
            disabled={savingNotifications}
            onClick={saveNotifications}
          >
            {savingNotifications ? "Saving…" : "Save Preferences"}
          </Button>
        </section>
      </div>
    </div>
  );
}
