import { asc, and, eq } from "drizzle-orm";
import type { Database } from "@/db/types";
import { staff } from "@/db/schema";
import { DomainError } from "@/lib/domain-error";

export interface TeamMember {
  id: string;
  firstName: string;
  role: "barber" | "apprentice";
}

/** L'équipe active, dans l'ordre d'affichage : les colonnes du planning et les noms proposés pour signer (R-74). */
export async function listActiveStaff(db: Database): Promise<TeamMember[]> {
  return db
    .select({ id: staff.id, firstName: staff.firstName, role: staff.role })
    .from(staff)
    .where(eq(staff.active, true))
    .orderBy(asc(staff.sortOrder), asc(staff.firstName));
}

/**
 * R-74 (modifiée au lot 35, D-135) : la tablette ne demande plus « Qui fait la modification ? ». Une action du salon
 * sans auteur est signée « Équipe » (null). Un auteur donné (scripts, anciens appels) doit rester un membre actif :
 * refus `unknown_author` sinon.
 */
export async function assertActiveAuthor(
  db: Database,
  authorId: string | undefined | null,
): Promise<string | null> {
  if (!authorId) return null;
  const [member] = await db
    .select({ id: staff.id })
    .from(staff)
    .where(and(eq(staff.id, authorId), eq(staff.active, true)));
  if (!member) throw new DomainError("unknown_author");
  return member.id;
}
