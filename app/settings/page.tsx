import { requireAuthenticatedUser } from "@/lib/auth";
import { SettingsClient } from "@/components/settings-client";

export default async function SettingsPage() {
  await requireAuthenticatedUser();
  return <SettingsClient />;
}
