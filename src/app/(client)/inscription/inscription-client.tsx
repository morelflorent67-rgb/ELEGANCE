"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SignUpForm } from "@/components/account-forms";
import { safeNext } from "@/lib/safe-redirect";

export function SignUpWithRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"), "/reservation");
  // Lien de parrainage partagé par un client (R-104) : le code est pré-rempli, le client peut le retirer.
  const referralCode = params.get("parrain")?.slice(0, 12) ?? undefined;
  return <SignUpForm onSuccess={() => router.push(next)} referralCode={referralCode} />;
}
