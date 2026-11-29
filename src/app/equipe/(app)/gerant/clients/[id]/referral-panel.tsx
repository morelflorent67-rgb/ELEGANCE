"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ReferralView } from "@/modules/referral/referral";
import { teamMessage, type TeamResult } from "../../../../_lib/messages";
import { removeReferrerAction, setReferrerAction } from "../../../../actions";

/**
 * Parrainage d'un client pour le gérant (R-104) : son code, son parrain (à poser avec le code du parrain, pour un
 * nouveau client), ses filleuls et si leurs points sont donnés.
 */
export function ReferralPanel({ customerId, view }: { customerId: string; view: ReferralView }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const run = (action: () => Promise<TeamResult>) => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        if (result.error === "manager_locked") return router.push("/equipe/gerant");
        return setError(teamMessage(result.error));
      }
      setCode("");
      router.refresh();
    });
  };

  return (
    <section aria-label="Parrainage" className="flex flex-col gap-4 border border-line p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[20px] font-light">Parrainage</h2>
        <span className="text-[18px] tracking-[0.2em] tabular-nums" aria-label="Code de parrainage du client">
          {view.code}
        </span>
      </div>
      <p className="text-[14px] text-stone">
        {view.points} points au parrain et {view.points} au filleul, à la première visite du filleul.
      </p>

      {view.referredBy ? (
        <div className="flex items-center justify-between gap-3 text-[15px]">
          <span>
            Parrainé par{" "}
            <Link href={`/equipe/gerant/clients/${view.referredBy.id}`} className="underline underline-offset-4">
              {view.referredBy.firstName}
            </Link>
          </span>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => removeReferrerAction({ customerId }))}
            className="min-h-11 px-3 text-[12px] uppercase tracking-[0.16em] text-stone underline underline-offset-4"
          >
            Retirer
          </button>
        </div>
      ) : view.canSetReferrer ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => setReferrerAction({ customerId, code }));
          }}
        >
          <span className="text-label uppercase tracking-[0.24em] text-stone">Ajouter le parrain</span>
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <input
              className="h-12 w-full border border-line-strong bg-transparent px-3 text-[16px] uppercase tracking-[0.2em] text-ivory"
              aria-label="Code de parrainage du parrain"
              placeholder="Code du parrain"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button
              type="submit"
              disabled={pending || code.trim().length < 6}
              className="h-12 border border-line-strong px-5 text-[11px] uppercase tracking-[0.2em] disabled:text-stone-dark"
            >
              {pending ? "…" : "Valider"}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-[14px] text-stone">Pas de parrain (réservé aux nouveaux clients).</p>
      )}

      {error ? (
        <p role="alert" className="border border-brick p-3 text-[13px]">
          {error}
        </p>
      ) : null}

      {view.referrals.length > 0 ? (
        <ul className="flex flex-col divide-y divide-line text-[14px]" aria-label="Filleuls">
          {view.referrals.map((r) => (
            <li key={r.id} className="flex items-baseline justify-between gap-4 py-2">
              <Link href={`/equipe/gerant/clients/${r.id}`} className="underline underline-offset-4">
                {r.firstName}
              </Link>
              <span className="text-stone">{r.rewarded ? "Points donnés" : "En attente de sa première visite"}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
