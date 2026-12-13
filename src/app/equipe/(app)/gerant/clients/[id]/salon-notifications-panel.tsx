"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { teamMessage } from "../../../../_lib/messages";
import { setSalonNotificationsAction } from "../../../../actions";

/**
 * R-107 (D-138) : ce compte reçoit-il, dans l'app Elegance, les notifications du salon (RDV pris, déplacés ou annulés par
 * les clients) ? Le gérant le coche sur sa propre fiche client ; plusieurs comptes peuvent le recevoir.
 */
export function SalonNotificationsPanel({
  customerId,
  enabled,
  devices,
}: {
  customerId: string;
  enabled: boolean;
  /** Appareils où l'app est connectée à ce compte, notifications autorisées. */
  devices: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const toggle = () => {
    setError(null);
    startTransition(async () => {
      const result = await setSalonNotificationsAction({ customerId, enabled: !enabled });
      if (!result.ok) {
        if (result.error === "manager_locked") return router.push("/equipe/gerant");
        return setError(teamMessage(result.error));
      }
      router.refresh();
    });
  };

  return (
    <section
      aria-label="Notifications du salon"
      className="flex flex-col gap-3.5 border border-line p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[20px] font-light">Notifications du salon</h2>
          <p className="text-[14px] leading-normal text-stone">
            Ce compte reçoit dans l’app Elegance une notification à chaque rendez-vous pris,
            déplacé ou annulé par un client (site, app, liste d’attente). Rien pour ce que fait la
            tablette.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Recevoir les notifications du salon"
          disabled={pending}
          onClick={toggle}
          className={`relative h-9 w-16 shrink-0 border transition-colors duration-200 ${
            enabled ? "border-gold bg-gold/30" : "border-line-strong"
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-1 h-[26px] w-[26px] transition-all duration-200 ${
              enabled ? "left-[34px] bg-gold" : "left-1 bg-stone"
            }`}
          />
        </button>
      </div>
      <p role="status" className="text-[13px] leading-normal text-ivory-soft">
        {enabled
          ? devices > 0
            ? `Activé · ${devices === 1 ? "1 téléphone" : `${devices} téléphones`} avec l’app connectée.`
            : "Activé, mais aucun téléphone : connectez-vous dans l’app Elegance avec ce compte et acceptez les notifications."
          : "Désactivé."}
      </p>
      {error ? (
        <p role="alert" className="border border-brick p-3 text-[13px] leading-normal">
          {error}
        </p>
      ) : null}
    </section>
  );
}
