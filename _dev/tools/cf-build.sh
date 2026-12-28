#!/bin/sh
# Cloudflare Pages 建置：把網站複製到 _site，略過底線／點開頭的資料夾（_dev、.github…），等同 GitHub Pages(Jekyll) 不發布的東西。
# Cloudflare Pages 設定：Build command `sh _dev/tools/cf-build.sh`，Build output `_site`。
set -e
rm -rf _site && mkdir _site
for p in * .well-known; do
  [ -e "$p" ] || continue
  case "$p" in _*|.*|node_modules|functions) [ "$p" = .well-known ] || continue;; esac
  cp -R "$p" _site/
done
find _site -mindepth 1 -type d \( -name '_*' -o -name node_modules \) -prune -exec rm -rf {} +
find _site -mindepth 1 -name '.*' -not -name '.well-known' -exec rm -rf {} + 2>/dev/null || true
# functions/ 是 Cloudflare Pages Functions，由 Cloudflare 直接從根目錄讀，不複製進 _site。
# robots.txt、sitemap.xml、每款遊戲的分享預覽（缺了就讓建置失敗，線上維持上一版）
node _dev/tools/seo.mjs _site
echo "built: $(find _site -type f | wc -l) files"
