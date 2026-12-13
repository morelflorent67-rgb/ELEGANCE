import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/db/types";
import { customer } from "@/db/schema";
import { DomainError } from "@/lib/domain-error";
import { recordAudit } from "@/modules/audit/record";

/**
 * R-107 (D-138) : le gérant coche, sur la fiche d'un client qui a un compte, « reçoit les notifications du salon ». Plusieurs
 * comptes peuvent la recevoir. Refus : `unknown_customer` (introuvable ou supprimée), `no_app_account` (une fiche
 * sans compte n'a pas d'app où recevoir). Inscrit au journal.
 */
export async function setSalonNotifications(
  db: Database,
  input: { customerId: string; enabled: boolean; actorId: string | null },
  now: Date = new Date(),
): Promise<{ changed: boolean }> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(customer)
      .where(and(eq(customer.id, input.customerId), isNull(customer.anonymizedAt)))
      .for("update");
    if (!row) throw new DomainError("unknown_customer");
    if (input.enabled && !row.authUserId) throw new DomainError("no_app_account");
    if (row.salonNotifications === input.enabled) return { changed: false };
    await tx
      .update(customer)
      .set({ salonNotifications: input.enabled })
      .where(eq(customer.id, row.id));
    await recordAudit(
      tx,
      {
        actorType: "manager",
        actorId: input.actorId,
        action: input.enabled
          ? "customer.salon_notifications_on"
          : "customer.salon_notifications_off",
        entity: "customer",
        entityId: row.id,
        before: { salonNotifications: row.salonNotifications },
        after: { salonNotifications: input.enabled },
      },
      now,
    );
    return { changed: true };
  });
}
