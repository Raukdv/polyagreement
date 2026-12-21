export const AGREEMENT_CATEGORIES = ["base", "negotiable", "non_negotiable", "boundary"] as const;
export type AgreementCategory = (typeof AGREEMENT_CATEGORIES)[number];

export const SPACE_KINDS = ["relationship", "professional", "other"] as const;
export type SpaceKind = (typeof SPACE_KINDS)[number];

export type ProfileSummary = {
  first_name: string | null;
  last_name: string | null;
  email: string | null;
};

export type SpaceSummary = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  kind: SpaceKind;
  membersCount: number;
  agreementsCount: number;
};

export type SpaceMember = {
  user_id: string;
  role: "owner" | "member";
  profile: ProfileSummary | null;
};

export type Agreement = {
  id: string;
  space_id: string;
  author_id: string;
  category: AgreementCategory;
  title: string;
  description: string | null;
  updated_at: string;
  author: ProfileSummary | null;
};

export type SpaceDetail = Omit<SpaceSummary, "membersCount" | "agreementsCount"> & {
  members: SpaceMember[];
  agreements: Agreement[];
};

/** Result returned by every Server Action used with useActionState. */
export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  /** Changes on every response so the client can react to repeated results. */
  id?: number;
};

export const initialActionState: ActionState = { status: "idle" };

export function displayName(profile: ProfileSummary | null | undefined): string {
  if (!profile) return "—";
  const full = [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim();
  if (full) return full;
  return profile.email?.split("@")[0] ?? "—";
}
