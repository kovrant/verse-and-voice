#!/usr/bin/env bash
# Back up the live Supabase project to this Mac: the database and the uploaded
# files. The Free plan has no restorable backups, so this is the only copy.
# Read-only: changes nothing on Supabase.
#
#   bash scripts/db-backup.sh        asks for the database password (typing is hidden)
#
# Forgot the password? Supabase → Database → Settings → Reset database password.
# The website doesn't use it (it uses the API keys), so resetting breaks nothing.
#
# Writes, OUTSIDE the repo (it holds children's data; keep it private):
#   ~/VersenVoice-backups/<date>/full.dump   database + logins, pg_restore format
#   ~/VersenVoice-backups/<date>/public.sql  readable copy of the app's tables
#   ~/VersenVoice-backups/files/<bucket>/    uploaded files; only new ones are fetched,
#                                            and files deleted online are kept here
# And, INSIDE the repo (safe to commit, no data):
#   supabase/baseline.sql                    schema-only snapshot of `public`
set -euo pipefail
umask 077

export PGHOST="${PGHOST:-aws-1-ap-south-1.pooler.supabase.com}" # Session pooler
export PGPORT="${PGPORT:-5432}"
export PGUSER="${PGUSER:-postgres.xuqjrwusdvgbryjzkaqg}"
export PGDATABASE="${PGDATABASE:-postgres}"
export PGSSLMODE="${PGSSLMODE:-require}"
files_url="${FILES_URL:-https://xuqjrwusdvgbryjzkaqg.supabase.co/storage/v1/object/public}"

if [ -z "${PGPASSWORD:-}" ]; then
  read -rsp "Database password (hidden while you type): " PGPASSWORD
  echo
  export PGPASSWORD
fi
psql -qAtc 'select 1' >/dev/null || { echo "✗ Could not connect. Nothing was saved."; exit 1; }

repo="$(cd "$(dirname "$0")/.." && pwd)"
root="${BACKUP_DIR:-$HOME/VersenVoice-backups}"
out="$root/$(date +%Y-%m-%d_%H%M)"
mkdir -p "$out"

echo "→ database"
pg_dump -Fc --no-owner --no-privileges \
  -n public -n auth -n storage -n supabase_migrations -f "$out/full.dump"
pg_dump --no-owner --no-privileges -n public -f "$out/public.sql"
pg_dump --schema-only --no-owner --no-privileges -n public \
  | grep -v -e '^-- Dumped \(from\|by\)' -e '^\\\(un\)\?restrict ' > "$repo/supabase/baseline.sql"

# Count the rows that really are in the backup.
rows() { awk -v t="COPY public.$1 " 'index($0,t)==1{f=1;next} $0=="\\."{f=0} f{n++} END{print n+0}' "$out/public.sql"; }
students=$(rows students)
echo "  $students students, $(rows fee_payments) fee months, $(rows class_sessions) classes"
[ "$students" -gt 0 ] || { echo "✗ No students in the backup: do not rely on it."; exit 1; }

echo "→ uploaded files"
psql -qAtc "select coalesce(json_agg(json_build_object('path', bucket_id || '/' || name, 'size', (metadata->>'size')::bigint)), '[]')
            from storage.objects where metadata is not null" > "$out/files.json"
node - "$out/files.json" "$root/files" "$files_url" <<'JS'
const fs = require("fs"), path = require("path")
const [list, dir, url] = process.argv.slice(2)
const files = JSON.parse(fs.readFileSync(list, "utf8"))
;(async () => {
  let fetched = 0
  const failed = []
  for (const f of files) {
    const to = path.resolve(dir, f.path)
    if (!to.startsWith(path.resolve(dir) + path.sep)) { failed.push(f.path); continue }
    if (fs.existsSync(to) && fs.statSync(to).size === f.size) continue
    try {
      const res = await fetch(url + "/" + f.path.split("/").map(encodeURIComponent).join("/"))
      const body = Buffer.from(await res.arrayBuffer())
      if (!res.ok || body.length !== f.size) throw new Error("HTTP " + res.status)
      fs.mkdirSync(path.dirname(to), { recursive: true })
      fs.writeFileSync(to, body)
      fetched++
    } catch (e) { failed.push(`${f.path} (${e.message})`) }
  }
  console.log(`  ${files.length - failed.length} of ${files.length} files saved (${fetched} new)`)
  if (failed.length) { console.error("✗ Missing files:\n  " + failed.join("\n  ")); process.exit(1) }
})()
JS

echo "✓ Backup complete: $out"
