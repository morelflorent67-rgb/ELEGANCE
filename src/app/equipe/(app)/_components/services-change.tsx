"use client";

import { useEffect, useState, useTransition } from "react";
import { formatDuration, formatPrice } from "@/lib/format";
import type { ServiceChangeWarning } from "@/modules/booking";
import type { CatalogService } from "@/modules/catalog";
import type { PlanningAppointment } from "@/modules/planning";
import { teamMessage } from "../../_lib/messages";
import {
  changeServicesAction,
  previewServiceChangeAction,
  type ServiceChangePreviewView,
} from "../../actions";
import { ServicePicker, pickedTotals } from "./service-picker";

const ghostButton =
  "h-[52px] border border-line-strong text-[11px] uppercase tracking-[0.2em] text-ivory transition-colors duration-200 hover:bg-graphite-light";
const primaryButton =
  "h-[52px] bg-ivory text-[11px] font-medium uppercase tracking-[0.2em] text-ink disabled:bg-disabled disabled:text-stone-dark";

/** Le texte d'un avertissement, tel que l'équipe le lit avant de répondre « Oui » ou « Non ». */
export function warningText(warning: ServiceChangeWarning, endTime: string): string {
  switch (warning.kind) {
    case "not_qualified":
      return `${warning.staffFirstName} n’est pas habilité pour toutes ces prestations.`;
    case "outside_hours":
      return `Le rendez-vous finirait à ${endTime}, après la fermeture du salon.`;
    case "absence":
      return "Le coiffeur est absent sur une partie de ce créneau.";
  }
}

/**
 * « Changer la prestation » dans la fiche d'un RDV (R-106, D-136) : même heure, même coiffeur. L'aperçu (durée, prix,
 * nouvelle fin, avertissements) vient du serveur ; un avertissement demande « Êtes-vous sûr ? » avant d'écrire.
 */
export function ServicesChange({
  appointment,
  catalog,
  onCancel,
  onDone,
}: {
  appointment: PlanningAppointment;
  catalog: CatalogService[];
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const initial = appointment.items.map((i) => i.serviceId);
  const [serviceIds, setServiceIds] = useState<string[]>(initial);
  const [loaded, setLoaded] = useState<{ key: string; preview: ServiceChangePreviewView } | null>(
    null,
  );
  const [askSure, setAskSure] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const key = serviceIds.join(",");
  useEffect(() => {
    if (serviceIds.length === 0) return;
    let stopped = false;
    const timer = setTimeout(() => {
      previewServiceChangeAction({ appointmentId: appointment.id, serviceIds }).then((result) => {
        if (stopped) return;
        if (result.ok) {
          setLoaded({ key, preview: result.preview });
          setError(null);
        } else {
          setError(teamMessage(result.error));
        }
      });
    }, 200);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
    // La clé résume la liste choisie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, appointment.id]);

  const preview = loaded?.key === key ? loaded.preview : null;
  const { totalCents, totalMinutes } = pickedTotals(catalog, serviceIds);
  const ready = serviceIds.length > 0 && !!preview && !preview.unchanged && !pending;
  const first = appointment.customerName.split(" ")[0];

  const submit = (confirmWarnings: boolean) => {
    setError(null);
    startTransition(async () => {
      const result = await changeServicesAction({
        appointmentId: appointment.id,
        serviceIds,
        confirmWarnings,
      });
      if (!result.ok) {
        setAskSure(false);
        setError(teamMessage(result.error));
        return;
      }
      const email = !result.emailed
        ? appointment.status === "upcoming" && !appointment.hasEmail
          ? " · pas d’email sur la fiche : prévenez le client."
          : ""
        : " · le client reçoit un email.";
      onDone(`Prestations de ${first} changées : ${formatPrice(result.totalPriceCents)}${email}`);
    });
  };

  const confirm = () => {
    if (!preview) return;
    if (preview.warnings.length > 0) setAskSure(true);
    else submit(false);
  };

  if (askSure && preview) {
    return (
      <div
        role="alertdialog"
        aria-label="Êtes-vous sûr ?"
        className="flex flex-col gap-4 border border-amber-300/70 p-4.5"
      >
        <span className="text-[16px]">Êtes-vous sûr ?</span>
        <ul className="flex flex-col gap-2 text-[14px] leading-normal text-ivory-soft">
          {preview.warnings.map((w) => (
            <li key={w.kind}>{warningText(w, preview.endTime)}</li>
          ))}
        </ul>
        {error ? (
          <p role="alert" className="border border-brick p-3 text-[13px] leading-normal">
            {error}
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setAskSure(false)} className={ghostButton}>
            Non
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => submit(true)}
            className={primaryButton}
          >
            {pending ? "…" : "Oui"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 border border-ivory p-4.5 animate-panel-in">
      <span className="text-[16px]">Changer la prestation</span>
      <p className="text-[13px] leading-normal text-stone">
        Même heure, même coiffeur. Le prix suit la carte
        {appointment.adjustedAmountCents !== null
          ? ` : le montant corrigé (${formatPrice(appointment.adjustedAmountCents)}) est remplacé`
          : ""}
        .
      </p>
      <div className="max-h-[42dvh] overflow-y-auto pr-1">
        <ServicePicker catalog={catalog} value={serviceIds} onChange={setServiceIds} />
      </div>
      {serviceIds.length > 0 ? (
        <p role="status" className="text-[14px] text-ivory">
          {formatDuration(totalMinutes)} · {formatPrice(totalCents)}
          {preview ? ` · fin à ${preview.endTime}` : ""}
        </p>
      ) : (
        <p className="text-[13px] text-stone">Choisissez au moins une prestation.</p>
      )}
      {preview && preview.warnings.length > 0 ? (
        <ul
          role="note"
          className="flex flex-col gap-1.5 text-[13px] leading-normal text-amber-300/90"
        >
          {preview.warnings.map((w) => (
            <li key={w.kind}>{warningText(w, preview.endTime)}</li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <p role="alert" className="border border-brick p-3 text-[13px] leading-normal">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} className={ghostButton}>
          Retour
        </button>
        <button type="button" disabled={!ready} onClick={confirm} className={primaryButton}>
          {pending ? "…" : "Confirmer"}
        </button>
      </div>
    </div>
  );
}
