#!/usr/bin/env bash
# Rebuild every onboarding clip: HyperFrames PNG-sequence master -> x264 MP4 + poster PNG.
# Usage: ./build.sh            (from motion/)
set -euo pipefail
cd "$(dirname "$0")"
TMP=$(mktemp -d)
OUT=renders
mkdir -p "$OUT"

render() { # <project> <outdir> [variables-json]
  if [ -n "${3:-}" ]; then
    (cd "$1" && npx hyperframes render --format png-sequence --variables "$3" -o "$2" --quiet)
  else
    (cd "$1" && npx hyperframes render --format png-sequence -o "$2" --quiet)
  fi
}

encode() { # <pngdir> <out.mp4> <crf>
  ffmpeg -y -v error -framerate 30 -i "$1/frame_%06d.png" \
    -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
    -c:v libx264 -preset veryslow -tune animation -crf "$3" -profile:v high -level 4.0 \
    -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -x264-params "keyint=300:min-keyint=300:aq-mode=3" -movflags +faststart -an "$2"
}

poster() { # <pngdir> <out.png> first|last
  local f
  if [ "$3" = first ]; then f=$(ls "$1" | head -1); else f=$(ls "$1" | tail -1); fi
  ffmpeg -y -v error -i "$1/$f" -pix_fmt rgb24 -compression_level 9 "$2"
}

clip() { # <name> <project> <crf> <poster> [variables-json]
  render "$2" "$TMP/$1" "${5:-}"
  encode "$TMP/$1" "$OUT/$1.mp4" "$3"
  poster "$TMP/$1" "$OUT/$1.png" "$4"
}

clip splash_sting splash_sting 16 last
clip welcome_loop welcome_loop 26 first
clip generating_week generating_week 16 first
clip commit_success commit_success 16 last
clip goal_lose_fat goal_loops 16 first '{"goal":"lose_fat"}'
clip goal_build_muscle goal_loops 16 first '{"goal":"build_muscle"}'
clip goal_recomp goal_loops 20 first '{"goal":"recomp"}'
clip goal_strength goal_loops 16 first '{"goal":"strength"}'

rm -rf "$TMP"
ls -l "$OUT"
