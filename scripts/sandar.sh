#!/usr/bin/env bash
# Sandaran data (tempahan, katalog, akaun). Guna: scripts/sandar.sh "$DB_URL" [fail.sql]. Perlu pg_dump 17 atau lebih baharu.
# Fail ini mengandungi data peribadi pelanggan. Simpan di tempat disulitkan. Imej dalam Storage TIDAK termasuk.
set -euo pipefail
umask 077; out="${2:-sandaran/klang-$(date +%Y%m%d-%H%M).sql}"; mkdir -p "$(dirname "$out")"
pg_dump "$1" --data-only --no-owner --no-privileges --table='public.*' --table=auth.users --table=auth.identities -f "$out"
echo "Siap: $out ($(wc -c < "$out") bait)"
