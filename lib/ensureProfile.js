import { supabase } from "@/lib/supabaseClient";

// If the logged-in user doesn't have a profile row yet (e.g. because the
// insert at signup time was blocked by RLS due to pending email confirmation),
// create one here.
export async function ensureProfileExists(pendingSignupData) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (existing) return existing;

  // Use the pending signup data saved in localStorage if available,
  // otherwise fall back to sensible defaults.
  const pending = pendingSignupData || JSON.parse(localStorage.getItem("pendingProfile") || "null");

  const { data, error } = await supabase.from("profiles").insert({
    auth_user_id: user.id,
    full_name: pending?.full_name || user.email?.split("@")[0] || "New Player",
    email: user.email,
    position: pending?.position || "Spiker",
    jersey_number: pending?.jersey_number || null,
    status: "Active",
  }).select().single();

  if (!error) localStorage.removeItem("pendingProfile");
  return data;
}
