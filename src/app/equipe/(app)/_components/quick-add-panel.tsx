"use client";

import { useEffect, useState, useTransition } from "react";
import { formatDuration, formatPrice } from "@/lib/format";
import type { CatalogService } from "@/modules/catalog";
import { teamMessage } from "../../_lib/messages";
import {
  createSalonCustomerAction,
  quickBookAction,
  searchCustomersAction,
  type CustomerHitView,
} from "../../actions";
import { CustomerForm, EMPTY_FIELDS, type CustomerFields } from "./customer-form";
import { ServicePicker, pickedTotals } from "./service-picker";

/** La case touchée dans le planning : un coiffeur, un jour, une heure (minutes depuis minuit, heure de Paris). */
export interface QuickDraft {
  staffId: string;
  staffFirstName: string;
  date: string;
  dayLabel: string;
  minute: number;
}

interface PickedClient {
  id: string;
  name: string;
  hasAccount: boolean;
  /** Null : fiche existante choisie depuis le formulaire, on ne sait pas encore. */
  hasEmail: boolean | null;
}

const hhmm = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

const ghostButton =
  "h-[52px] border border-line-strong text-[11px] uppercase tracking-[0.2em] text-ivory transition-colors duration-200 hover:bg-graphite-light";
const label = "text-label uppercase tracking-[0.26em] text-stone";

/** Un numéro, ou « prénom nom » : ce qui a été tapé pré-remplit la nouvelle fiche. */
function prefill(text: string): CustomerFields {
  const trimmed = text.trim();
  if (/^[\d+\s.]+$/.test(trimmed)) return { ...EMPTY_FIELDS, phone: trimmed };
  const [firstName = "", ...rest] = trimmed.split(/\s+/);
  return { ...EMPTY_FIELDS, firstName, lastName: rest.join(" ") };
}

/**
 * Ajout rapide (D-137) : une case vide du planning touchée ouvre ce panneau, coiffeur et heure déjà choisis. Il reste le
 * client (recherche ou nouvelle fiche sans compte, D-76) et les prestations ; rien n'est réservé avant « Réserver ».
 * Le serveur fait tous les contrôles de la réservation au salon (R-26) : horaires, chevauchement, habilitation.
 */
export function QuickAddPanel({
  draft,
  step,
  catalog,
  onMinuteChange,
  onClose,
  onCreated,
}: {
  draft: QuickDraft;
  /** Pas de la grille du salon : les flèches avancent ou reculent l'heure d'autant. */
  step: number;
  catalog: CatalogService[];
  onMinuteChange: (minute: number) => void;
  onClose: () => void;
  onCreated: (appointmentId: string, message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ text: string; hits: CustomerHitView[] } | null>(null);
  const [client, setClient] = useState<PickedClient | null>(null);
  const [creating, setCreating] = useState(false);
  const [forName, setForName] = useState("");
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Recherche : 250 ms après la dernière touche, 2 caractères au moins (comme « Réserver »).
  useEffect(() => {
    if (client) return;
    const text = query.trim();
    if (text.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const result = await searchCustomersAction(text);
      if (cancelled) return;
      if (result.ok) setFound({ text, hits: result.hits });
      else setError(teamMessage(result.error));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, client]);

  const text = query.trim();
  const hits = found && found.text === text ? found.hits : [];
  const searched = !!found && found.text === text;
  const { totalCents, totalMinutes } = pickedTotals(catalog, serviceIds);
  const ready = !!client && serviceIds.length > 0 && !pending;

  const book = () => {
    if (!client || serviceIds.length === 0) return;
    setError(null);
    startTransition(async () => {
      const result = await quickBookAction({
        customerId: client.id,
        serviceIds,
        staffId: draft.staffId,
        date: draft.date,
        minute: draft.minute,
        ...(forName.trim() ? { forName: forName.trim() } : {}),
      });
      if (!result.ok) {
        setError(teamMessage(result.error));
        return;
      }
      const who = (forName.trim() || client.name).split(" ")[0];
      const email =
        client.hasEmail === null
          ? ""
          : client.hasEmail
            ? " · le client reçoit l’email de confirmation."
            : " · pas d’email sur la fiche, aucune confirmation n’est envoyée.";
      onCreated(
        result.appointmentId,
        `Rendez-vous de ${who} ajouté à ${hhmm(draft.minute)} avec ${draft.staffFirstName}${email}`,
      );
    });
  };

  return (
    <aside
      aria-label="Nouveau rendez-vous"
      className="fixed inset-x-0 bottom-0 z-30 flex max-h-[88dvh] flex-col gap-5 overflow-y-auto border-t border-line bg-charcoal px-6 pb-6 pt-5 animate-panel-in lg:static lg:max-h-none lg:w-[400px] lg:shrink-0 lg:border-l lg:border-t-0 [&>*]:shrink-0"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-label uppercase tracking-[0.26em] text-gold">
            Nouveau rendez-vous
          </span>
          <h2 className="text-[20px] font-light leading-tight">
            {draft.dayLabel} · avec {draft.staffFirstName}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex h-12 w-12 shrink-0 items-center justify-center"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div role="group" aria-label="Heure" className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`${step} minutes plus tôt`}
          onClick={() => onMinuteChange(Math.max(0, draft.minute - step))}
          className="flex h-12 w-12 items-center justify-center border border-line-strong text-[18px]"
        >
          −
        </button>
        <output
          aria-label="Heure du rendez-vous"
          className="flex-1 text-center text-[28px] font-light tabular-nums"
        >
          {hhmm(draft.minute)}
        </output>
        <button
          type="button"
          aria-label={`${step} minutes plus tard`}
          onClick={() => onMinuteChange(Math.min(24 * 60 - step, draft.minute + step))}
          className="flex h-12 w-12 items-center justify-center border border-line-strong text-[18px]"
        >
          +
        </button>
      </div>

      <section aria-label="Client" className="flex flex-col gap-2.5">
        <span className={label}>Client</span>
        {client ? (
          <div className="flex flex-col gap-2.5 bg-graphite p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="text-[17px]">{client.name}</span>
              <button
                type="button"
                onClick={() => setClient(null)}
                className="min-h-10 text-[13px] text-ivory-soft underline underline-offset-4"
              >
                Changer
              </button>
            </div>
            {client.hasEmail !== false ? null : (
              <p className="text-[13px] leading-normal text-stone">
                Pas d’email : le client ne recevra ni confirmation ni rappel.
              </p>
            )}
            <label htmlFor="quick-for-name" className="text-[13px] text-ivory-soft">
              Pour qui ? <span className="text-stone">(facultatif, le prénom d’un proche)</span>
            </label>
            <input
              id="quick-for-name"
              type="text"
              maxLength={40}
              autoComplete="off"
              value={forName}
              onChange={(event) => setForName(event.target.value)}
              className="h-12 w-full min-w-0 border border-line-strong bg-ink px-3 text-[15px] text-ivory"
            />
          </div>
        ) : creating ? (
          <CustomerForm
            idPrefix="quick-client"
            initial={prefill(query)}
            submitLabel="Enregistrer la fiche"
            onSubmit={(fields, samePhoneConfirmed) =>
              createSalonCustomerAction({ fields, samePhoneConfirmed })
            }
            onDone={(id, fields) => {
              setCreating(false);
              setClient({
                id,
                name: `${fields.firstName.trim()} ${fields.lastName.trim()}`,
                hasAccount: false,
                hasEmail: fields.email.trim() !== "",
              });
            }}
            onPick={(existing) => {
              setCreating(false);
              setClient({
                id: existing.id,
                name: existing.name,
                hasAccount: existing.hasAccount,
                hasEmail: null,
              });
            }}
            onCancel={() => setCreating(false)}
          />
        ) : (
          <>
            <input
              id="quick-client-search"
              type="search"
              aria-label="Rechercher un client"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nom, prénom ou téléphone"
              className="h-12 w-full min-w-0 border border-ivory bg-ink px-3 text-[16px] text-ivory placeholder:text-stone-dark"
            />
            {hits.length > 0 ? (
              <ul className="flex flex-col border-t border-line" aria-label="Clients trouvés">
                {hits.map((hit) => (
                  <li key={hit.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setClient({
                          id: hit.id,
                          name: hit.name,
                          hasAccount: hit.hasAccount,
                          hasEmail: hit.hasEmail,
                        })
                      }
                      className="flex min-h-14 w-full flex-col justify-center gap-0.5 border-b border-line text-left"
                    >
                      <span className="text-[15px]">{hit.name}</span>
                      <span className="text-[12px] tabular-nums text-stone">
                        {hit.maskedPhone}
                        {hit.lastVisitLabel ? ` · Dernier RDV : ${hit.lastVisitLabel}` : ""}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : searched ? (
              <p role="status" className="text-[13px] text-stone">
                Aucun client ne correspond.
              </p>
            ) : null}
            <button type="button" onClick={() => setCreating(true)} className={ghostButton}>
              + Nouvelle fiche sans compte
            </button>
          </>
        )}
      </section>

      <section aria-label="Prestations du rendez-vous" className="flex flex-col gap-1">
        <span className={label}>Prestations</span>
        <ServicePicker catalog={catalog} value={serviceIds} onChange={setServiceIds} />
      </section>

      {serviceIds.length > 0 ? (
        <p role="status" className="text-[14px] text-ivory">
          {hhmm(draft.minute)} – {hhmm(draft.minute + totalMinutes)} ·{" "}
          {formatDuration(totalMinutes)} · {formatPrice(totalCents)}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="border border-brick p-3 text-[13px] leading-normal">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onClose} className={ghostButton}>
          Annuler
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={book}
          className="h-[52px] bg-ivory text-[11px] font-medium uppercase tracking-[0.2em] text-ink disabled:bg-disabled disabled:text-stone-dark"
        >
          {pending
            ? "…"
            : !client
              ? "Choisir un client"
              : serviceIds.length === 0
                ? "Choisir une prestation"
                : "Réserver"}
        </button>
      </div>
    </aside>
  );
}
