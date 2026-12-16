#!/usr/bin/env bash
# Cập nhật code mới và build lại: sudo bash scripts/update.sh
# Cần chạy scripts/deploy.sh một lần trước đó trên VPS này (nó tạo .env, database, nginx, HTTPS).
#
# Biến tuỳ chọn:
#   SEED=1      nạp lại file seed (bản sao production lấy bằng npm run db:pull-seed). Ghi đè sản phẩm, bài viết
#               cùng slug bằng bản trong file: sửa trên CMS sau lần chép gần nhất sẽ mất. Thường không cần dùng.
#   SEED_PRODUCTS=1  chỉ nạp danh mục, nguyên liệu, sản phẩm theo file seed (db:seed:products), kể cả gỡ danh mục trong
#               removedCategories. Không đụng đợt nhập, tồn kho, bài viết, cấu hình. Sửa sản phẩm trên CMS sau lần chép
#               gần nhất sẽ bị file ghi đè.
#   SEED_BEADS=1  đưa hạt trang thiết kế vòng về bảng trong apps/api/prisma/seed-beads.ts (db:seed:beads): giá hạt, tồn kho
#               và giá vốn nguyên liệu hạt, tạm ẩn hạt khác. Tồn kho hạt bị đặt lại đúng số trong bảng (ghi sổ kho ADJUST).
#   NO_PULL=1   không git pull, build đúng code đang có trong thư mục
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
log() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
die() { printf '\033[1;31mLỗi: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die "Hãy chạy bằng sudo: sudo bash scripts/update.sh"
cd "$APP_DIR"
[ -f .deploy.env ] || die "Chưa có .deploy.env. Chạy sudo bash scripts/deploy.sh trước."
# shellcheck disable=SC1091
. ./.deploy.env

if [ "${NO_PULL:-0}" != "1" ]; then
  log "Tải code mới (git pull)"
  # Script chạy bằng sudo nhưng repo thuộc user khác
  git config --global --add safe.directory "$APP_DIR" >/dev/null 2>&1 || true
  git pull --ff-only
fi

# npm ci và build Next cần khoảng 2-3 GB RAM. VPS ít RAM mà chưa có swap thì tiến trình bị Killed
if [ "$(swapon --noheadings | wc -l)" -eq 0 ] && [ "$(awk '/MemTotal/ {print $2}' /proc/meminfo)" -lt 4000000 ]; then
  log "Tạo swap 4 GB vì VPS ít RAM"
  [ -f /swapfile ] || { fallocate -l 4G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=4096; }
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
# Ghi KEY=VALUE vào file .env: có rồi thì thay, chưa có thì thêm cuối file
set_env() {
  local file="$1" key="$2" value="$3"
  if grep -q "^${key}=" "$file"; then
    sed -i "s#^${key}=.*#${key}=${value}#" "$file"
  else
    [ -n "$(tail -c1 "$file")" ] && echo >> "$file"
    echo "${key}=${value}" >> "$file"
  fi
}
# API báo web xoá cache ngay khi CMS lưu: mã bí mật sinh một lần, dùng chung cho .env của API và web
# (deploy.sh viết lại apps/web/.env mỗi lần chạy nên lấy mã từ apps/api/.env)
REVALIDATE_SECRET="$(sed -n 's/^REVALIDATE_SECRET=//p' apps/api/.env)"
[ -n "$REVALIDATE_SECRET" ] || REVALIDATE_SECRET="$(openssl rand -hex 32)"
set_env apps/api/.env REVALIDATE_SECRET "$REVALIDATE_SECRET"
set_env apps/api/.env WEB_URL "http://127.0.0.1:${WEB_PORT}"
set_env apps/web/.env REVALIDATE_SECRET "$REVALIDATE_SECRET"

# Giới hạn bộ nhớ Node để build không chiếm hết RAM
export NODE_OPTIONS="--max-old-space-size=1536"

log "Cài thư viện và build API"
npm ci --include=dev
npm run build -w @an-chi/api

log "Chạy migration database"
npm run db:deploy -w @an-chi/api
# Văn bản HTML mới (quy định, hợp đồng CTV): chỉ tạo trang chưa có, không đụng bản đã sửa ở CMS
npm run db:seed:pages -w @an-chi/api
if [ "${SEED:-0}" = "1" ]; then
  log "Nạp dữ liệu ban đầu"
  npm run db:seed:initial -w @an-chi/api
fi
if [ "${SEED_PRODUCTS:-0}" = "1" ]; then
  log "Nạp sản phẩm theo file seed"
  npm run db:seed:products -w @an-chi/api
fi
if [ "${SEED_BEADS:-0}" = "1" ]; then
  log "Đặt bảng hạt vòng theo seed-beads"
  npm run db:seed:beads -w @an-chi/api
fi

# Next prerender trang lúc build nên API phải chạy trước khi build web
log "Khởi động lại API"
pm2 delete anchi-api >/dev/null 2>&1 || true
pm2 start npm --name anchi-api --cwd "$APP_DIR/apps/api" -- start
for _ in $(seq 1 30); do
  curl -s -o /dev/null "http://127.0.0.1:${API_PORT}/health" && break
  sleep 1
done
curl -s -o /dev/null "http://127.0.0.1:${API_PORT}/health" || { pm2 logs anchi-api --lines 30 --nostream; die "API không khởi động được"; }

# Mã phiên bản cho Next, cùng giá trị lúc build và lúc chạy (pm2 kế thừa biến đã export)
export DEPLOYMENT_ID="$(git rev-parse --short HEAD 2>/dev/null || echo local)-$(date +%Y%m%d%H%M%S)"

log "Build CMS và web"
npm run build -w @an-chi/cms
npm run build -w @an-chi/web

log "Khởi động lại web"
pm2 delete anchi-web >/dev/null 2>&1 || true
pm2 start "$APP_DIR/node_modules/next/dist/bin/next" --name anchi-web --cwd "$APP_DIR/apps/web" -- start -p "$WEB_PORT" -H 127.0.0.1
pm2 save >/dev/null

log "Chép CMS vào ${CMS_ROOT}"
mkdir -p "$CMS_ROOT"
rm -rf "${CMS_ROOT:?}"/*
cp -r apps/cms/dist/. "$CMS_ROOT/"

log "Xong"
echo "Web: https://${DOMAIN}"
echo "CMS: https://${CMS_DOMAIN}"
pm2 status
