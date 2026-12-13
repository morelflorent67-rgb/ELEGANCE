import { connection } from "next/server";
import { db } from "@/db/client";
import { countAppointmentsToHandle } from "@/modules/absences";
import { countUnseenSalonActivity } from "@/modules/push/salon-activity";
import { staffOrNull } from "../../_lib/session";
import { TeamNav } from "./team-nav";

/**
 * La barre de la tablette, avec le nombre de rendez-vous à traiter et d'actions des clients pas encore vues (R-109).
 * Sans session équipe, aucun compte n'est lu.
 */
export async function TeamNavLoader() {
  await connection();
  const user = await staffOrNull();
  const [toHandle, unseen] = user
    ? await Promise.all([countAppointmentsToHandle(db()), countUnseenSalonActivity(db())])
    : [0, 0];
  return <TeamNav toHandle={toHandle} unseen={unseen} />;
}
