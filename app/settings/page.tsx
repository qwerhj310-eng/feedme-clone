import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/profile-form";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/auth/login?next=/settings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name")
    .eq("id", data.claims.sub)
    .single();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold tracking-tight">설정</h1>
      <ProfileForm email={profile?.email ?? ""} displayName={profile?.display_name ?? ""} />
    </main>
  );
}
