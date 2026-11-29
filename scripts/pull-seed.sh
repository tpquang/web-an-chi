#!/usr/bin/env bash
# Chép sản phẩm, bài viết, đợt nhập (kèm danh mục, nguyên liệu, nhà cung cấp, chủ đề, ảnh) từ production về làm seed chuẩn:
# apps/api/prisma/sample-data.json + apps/api/prisma/sample-media/. Chạy ở máy dev: npm run db:pull-seed
#
# Các bước:
#   1. SSH vào VPS, pg_dump database production. Bỏ dữ liệu của bảng khách, đơn, chat, nhân viên.
#      Chỉ đọc, không sửa gì trên server.
#   2. Nạp bản dump vào database tạm ở máy dev (mặc định anchi_snapshot, cùng server Postgres với DATABASE_URL
#      trong apps/api/.env), chạy prisma migrate deploy để lên schema mới nhất.
#   3. Chạy apps/api/prisma/export-seed.ts trên database tạm, ghi đè sample-data.json và sample-media/.
#   4. Xoá database tạm và file dump.
# Sau đó: xem git diff, rồi npm run db:seed:reset -w @an-chi/api để database dev giống production.
#
# Cấu hình (biến môi trường hoặc file .pull-seed.env ở gốc repo, file này không commit):
#   PROD_SSH            bắt buộc, ví dụ root@203.0.113.10
#   PROD_DB_CONTAINER   container Postgres trên VPS, mặc định anchi-postgres-1
#   PROD_DB_USER        mặc định anchi; PROD_DB_NAME mặc định anchi
#   SNAPSHOT_DB         tên database tạm ở máy dev, mặc định anchi_snapshot
#   KEEP_SNAPSHOT=1     giữ database tạm để xem lại
#   PG_BIN              thư mục chứa psql, pg_restore nếu không có trong PATH
#                       (Windows tự tìm ở C:\Program Files\PostgreSQL\<bản>\bin)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
log() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
die() { printf '\033[1;31mLỗi: %s\033[0m\n' "$*" >&2; exit 1; }

# shellcheck disable=SC1091
[ -f "$ROOT/.pull-seed.env" ] && . "$ROOT/.pull-seed.env"
: "${PROD_SSH:?Đặt PROD_SSH, ví dụ PROD_SSH=root@203.0.113.10, hoặc ghi vào .pull-seed.env}"
PROD_DB_CONTAINER="${PROD_DB_CONTAINER:-anchi-postgres-1}"
PROD_DB_USER="${PROD_DB_USER:-anchi}"
PROD_DB_NAME="${PROD_DB_NAME:-anchi}"
SNAPSHOT_DB="${SNAPSHOT_DB:-anchi_snapshot}"

# Công cụ Postgres ở máy dev
if [ -z "${PG_BIN:-}" ] && ! command -v pg_restore >/dev/null 2>&1; then
  PG_BIN="$(ls -d "/c/Program Files/PostgreSQL/"*/bin 2>/dev/null | sort -V | tail -1 || true)"
fi
PSQL="${PG_BIN:+$PG_BIN/}psql"
PG_RESTORE="${PG_BIN:+$PG_BIN/}pg_restore"
"$PG_RESTORE" --version >/dev/null 2>&1 || die "Không thấy pg_restore. Cài PostgreSQL client hoặc đặt PG_BIN."

# Database dev lấy từ apps/api/.env, database tạm cùng server, khác tên
BASE_URL="$(grep -E '^DATABASE_URL=' "$ROOT/apps/api/.env" | head -1 | cut -d= -f2- | tr -d '"\r')"
[ -n "$BASE_URL" ] || die "Không đọc được DATABASE_URL trong apps/api/.env"
SNAP_URL="$(printf '%s' "$BASE_URL" | sed -E "s#/[^/?]+(\?|$)#/${SNAPSHOT_DB}\1#")"
ADMIN_URL="$(printf '%s' "$BASE_URL" | sed -E 's#/[^/?]+(\?|$)#/postgres\1#')"

DUMP="$(mktemp -t anchi-prod-XXXXXX.dump)"
cleanup() {
  rm -f "$DUMP"
  [ "${KEEP_SNAPSHOT:-0}" = "1" ] || "$PSQL" "$ADMIN_URL" -q -c "DROP DATABASE IF EXISTS \"$SNAPSHOT_DB\"" >/dev/null 2>&1 || true
}
trap cleanup EXIT

log "Dump database production qua $PROD_SSH (bỏ dữ liệu khách, đơn, chat, nhân viên)"
EXCLUDE=""
for table in Customer Order OrderItem OrderEvent Conversation ChatMessage StaffUser; do
  EXCLUDE="$EXCLUDE --exclude-table-data='\"$table\"'"
done
# shellcheck disable=SC2029
ssh -o BatchMode=yes "$PROD_SSH" "docker exec $PROD_DB_CONTAINER pg_dump -U $PROD_DB_USER -d $PROD_DB_NAME -Fc --no-owner --no-acl $EXCLUDE" > "$DUMP"
[ -s "$DUMP" ] || die "File dump rỗng"

log "Nạp vào database tạm $SNAPSHOT_DB"
"$PSQL" "$ADMIN_URL" -q -c "DROP DATABASE IF EXISTS \"$SNAPSHOT_DB\"" -c "CREATE DATABASE \"$SNAPSHOT_DB\""
"$PG_RESTORE" -d "$SNAP_URL" --no-owner --no-acl "$DUMP"

log "Nâng database tạm lên schema mới nhất"
cd "$ROOT/apps/api"
DATABASE_URL="$SNAP_URL" npx prisma migrate deploy

log "Xuất sample-data.json và sample-media/"
DATABASE_URL="$SNAP_URL" npx tsx prisma/export-seed.ts

log "Xong. Xem git diff apps/api/prisma, rồi chạy: npm run db:seed:reset -w @an-chi/api"
