#!/usr/bin/env bash
# Importe le fichier clients du salon (export Treatwell) dans la base du serveur (D-77, D-131).
# Usage : ssh -t n8n-velto "bash ~/elegance/deploy/import-customers.sh ~/import-clients/clients.csv"
# Le fichier est sur le serveur, HORS du dépôt (~/elegance est public sur GitHub). Il est monté en lecture seule dans le
# conteneur outils, sous l'utilisateur du serveur (le fichier et son dossier restent privés) ; la commande affiche un bilan chiffré, puis demande « oui » avant d'écrire. Rejouable sans doublon.
# Après l'import : effacer le fichier du serveur (rm).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "$#" -ne 1 ]; then
  echo "Usage : bash deploy/import-customers.sh <fichier.csv sur le serveur>" >&2
  exit 1
fi

file="$(realpath "$1" 2>/dev/null || true)"
if [ -z "$file" ] || [ ! -f "$file" ]; then
  echo "Fichier introuvable : $1" >&2
  exit 1
fi

repo="$(pwd -P)"
case "$file" in
  "$repo"/*)
    echo "Ce fichier est dans le dossier du projet (public sur GitHub). Déplacez-le, par exemple dans ~/import-clients/." >&2
    exit 1
    ;;
esac

dir="$(dirname "$file")"
name="$(basename "$file")"

exec docker compose -f deploy/docker-compose.yml run --rm --user "$(id -u):$(id -g)" -v "$dir:/import:ro" tools pnpm customers:import "/import/$name"
