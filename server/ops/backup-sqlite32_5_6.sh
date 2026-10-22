#!/usr/bin/env bash
# Offline-friendly SQLite backup using sqlite3 online backup API, safe while WAL is active.
set -euo pipefail
umask 077
: "${NEXO_SQLITE_DB:?Set NEXO_SQLITE_DB to the absolute path of the SQLite file}"
: "${NEXO_BACKUP_DIR:?Set NEXO_BACKUP_DIR to the absolute path of the backup directory}"
command -v sqlite3 >/dev/null || { echo 'sqlite3 CLI required' >&2; exit 1; }
[[ -f "$NEXO_SQLITE_DB" ]] || { echo 'Database file missing' >&2; exit 1; }
[[ "$NEXO_SQLITE_DB" = /* && "$NEXO_BACKUP_DIR" = /* ]] || { echo 'Absolute paths are required' >&2; exit 1; }
mkdir -p -- "$NEXO_BACKUP_DIR"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup="$NEXO_BACKUP_DIR/nexo-push-$stamp-$$.sqlite3"
sqlite3 "$NEXO_SQLITE_DB" ".backup '$backup'"
result="$(sqlite3 "$backup" 'PRAGMA integrity_check;')"
if [[ "$result" != 'ok' ]]; then
  rm -f -- "$backup"
  echo 'Backup verification failed' >&2
  exit 1
fi
chmod 600 -- "$backup"
echo 'SQLite backup verified (integrity_check=ok). Store off-host encrypted; perform a restore drill.'
