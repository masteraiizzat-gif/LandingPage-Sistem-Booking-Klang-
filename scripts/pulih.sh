#!/usr/bin/env bash
# Pulihkan sandaran ke projek Supabase BAHARU yang sudah menjalankan semua migrasi. Guna: scripts/pulih.sh "$DB_URL_BAHARU" fail.sql
# Berhenti jika projek sasaran sudah ada tempahan atau akaun. Semuanya dalam satu transaksi: berjaya penuh atau tiada perubahan.
set -euo pipefail
n=$(psql "$1" -Atc "select (select count(*) from public.bookings) + (select count(*) from auth.users)")
[ "$n" = 0 ] || { echo "Dihentikan: projek sasaran tidak kosong ($n rekod tempahan atau akaun)."; exit 1; }
psql "$1" -q -v ON_ERROR_STOP=1 --single-transaction -c "set session_replication_role = replica" \
  -c "do \$\$ begin execute (select 'truncate ' || string_agg(format('public.%I', tablename), ',') || ' cascade' from pg_tables where schemaname = 'public'); end \$\$" -f "$2" > /dev/null
psql "$1" -Atc "select 'Dipulihkan: ' || (select count(*) from public.bookings) || ' tempahan, ' || (select count(*) from public.payments) || ' bayaran, ' || (select count(*) from public.profiles) || ' akaun'"
