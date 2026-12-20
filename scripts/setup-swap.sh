#!/usr/bin/env bash
# ============================================================
# scripts/setup-swap.sh — افزودن ۲GB swap به سرور پروداکشن
# ============================================================
# مشکل: سرور ۴GB RAM بدون swap — پیک‌های کامپایل Next.js
# (next build / dev compile ~۲.۵GB) باعث OOM-kill می‌شود.
#
# اجرا (یک‌بار، به‌عنوان root):
#   sudo bash scripts/setup-swap.sh
#
# چه می‌کند:
#  ۱) فایل swap 2GB می‌سازد (اگر swapfile موجود نباشد)
#  ۲) مجوزها را 600 قفل می‌کند (امنیت)
#  ۳) swappiness=10 → فقط زیر فشار واقعی استفاده شود (سرعت حفظ می‌شود)
#  ۴) در /etc/fstab ثبت می‌شود → بعد از ریبوت هم فعال
#  ۵) idempotent است — اجرای دوباره خطا نمی‌دهد
# ============================================================
set -euo pipefail

SWAP_SIZE_MB="${1:-2048}"
SWAP_FILE="/swapfile"

# باید root باشیم
if [[ "$(id -u)" -ne 0 ]]; then
  echo "❌ به‌عنوان root اجرا کنید: sudo bash scripts/setup-swap.sh" >&2
  exit 1
fi

# اگر swap فعال است → گزارش و خروج (idempotent)
if swapon --show=NAME --noheadings | grep -q .; then
  echo "✅ swap از قبل فعال است:"
  swapon --show
  exit 0
fi

echo "→ ساخت فایل swap ${SWAP_SIZE_MB}MB در ${SWAP_FILE} …"
if [[ -f "$SWAP_FILE" ]]; then
  swapoff "$SWAP_FILE" 2>/dev/null || true
  rm -f "$SWAP_FILE"
fi

# fallocate سریع‌تر از dd است؛ fallback به dd
if ! fallocate -l "${SWAP_SIZE_MB}M" "$SWAP_FILE" 2>/dev/null; then
  dd if=/dev/zero of="$SWAP_FILE" bs=1M count="$SWAP_SIZE_MB" status=progress
fi

chmod 600 "$SWAP_FILE"
mkswap "$SWAP_FILE"
swapon "$SWAP_FILE"

# ثبت دائمی در fstab (بدون تکرار)
if ! grep -q "^${SWAP_FILE} " /etc/fstab; then
  echo "${SWAP_FILE} none swap sw 0 0" >> /etc/fstab
  echo "→ در /etc/fstab ثبت شد (پس از ریبوت هم فعال)"
fi

# فقط زیر فشار واقعی از swap استفاده شود — عملکرد عادی دست‌نخورده
sysctl -w vm.swappiness=10 >/dev/null
if ! grep -q "^vm.swappiness" /etc/sysctl.conf; then
  echo "vm.swappiness=10" >> /etc/sysctl.conf
fi

echo ""
echo "✅ swap فعال شد:"
swapon --show
free -h
echo ""
echo "نکته: swappiness=10 یعنی swap فقط وقتی RAM واقعاً پر شود استفاده می‌شود؛"
echo "پیک‌های کامپایل (next build) دیگر باعث OOM-kill نمی‌شوند."
