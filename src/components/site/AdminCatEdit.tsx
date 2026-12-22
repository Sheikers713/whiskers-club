import { getCurrentUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/auth/roles";
import { CatEditButton } from "@/components/admin/CatQuickEdit";

/** «Редактировать» for signed-in editors; renders nothing for visitors. */
export async function AdminCatEdit({ catId, variant }: { catId: string; variant: "card" | "page" }) {
  const user = await getCurrentUser();
  if (!user || !hasRole(user.roles, ["EDITOR"])) return null;
  return <CatEditButton catId={catId} variant={variant} />;
}
