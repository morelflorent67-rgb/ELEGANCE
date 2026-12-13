"use client";

import { formatDuration, formatPrice } from "@/lib/format";
import type { CatalogService } from "@/modules/catalog";

/** Les prestations choisies, dans l'ordre du choix, avec leur durée et leur prix additionnés (R-14). */
export function pickedTotals(catalog: CatalogService[], ids: string[]) {
  const picked = ids
    .map((id) => catalog.find((s) => s.id === id))
    .filter((s): s is CatalogService => !!s);
  return {
    picked,
    category: picked[0]?.performedBy,
    totalCents: picked.reduce((sum, s) => sum + s.priceCents, 0),
    totalMinutes: picked.reduce((sum, s) => sum + s.durationMin, 0),
  };
}

/**
 * Choix des prestations dans la barre de droite du planning (fiche RDV et ajout rapide, R-106, D-137) : liste compacte
 * par catégorie, une touche ajoute ou retire. On ne mélange pas coiffeurs et apprentis (R-18) : les autres sont grisées.
 */
export function ServicePicker({
  catalog,
  value,
  onChange,
}: {
  catalog: CatalogService[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const { category } = pickedTotals(catalog, value);
  const groups: { title: string; items: CatalogService[] }[] = [];
  for (const service of catalog) {
    const group = groups.find((g) => g.title === service.category);
    if (group) group.items.push(service);
    else groups.push({ title: service.category, items: [service] });
  }
  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((s) => s !== id) : [...value, id]);

  return (
    <div role="group" aria-label="Prestations" className="flex flex-col gap-1">
      {groups.map((group) => (
        <div key={group.title} className="flex flex-col">
          <span className="pb-1 pt-2 text-label uppercase tracking-[0.3em] text-stone">
            {group.title}
          </span>
          {group.items.map((item) => {
            const on = value.includes(item.id);
            const blocked = !!category && item.performedBy !== category && !on;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                disabled={blocked}
                onClick={() => toggle(item.id)}
                className={`flex min-h-12 items-center gap-3 border-t border-line-subtle px-1 text-left transition-colors duration-200 disabled:opacity-40 ${
                  on ? "bg-ivory text-ink" : "hover:bg-graphite-light"
                }`}
              >
                <span className="flex-1 text-[14px] leading-tight">{item.name}</span>
                <span
                  className={`shrink-0 text-[12px] tabular-nums ${on ? "text-ink" : "text-stone"}`}
                >
                  {formatDuration(item.durationMin)} · {formatPrice(item.priceCents)}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
