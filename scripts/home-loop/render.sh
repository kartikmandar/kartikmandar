#!/bin/bash
# From the project root on a Metal Mac with Swift, ffmpeg and sharp installed:
# bash scripts/home-loop/render.sh [output directory]
set -euo pipefail
out=${1:-public/media/home}
tmp=$(mktemp -d)
trap 'rm -r "$tmp"' EXIT
mkdir -p "$out"
swiftc -O scripts/home-loop/render.swift -o "$tmp/render"
if command -v anim >/dev/null; then encoder=(anim ffmpeg); else encoder=(ffmpeg); fi
render_loop() {
  local width=$1 height=$2 suffix=$3 rate=$4
  "$tmp/render" "$width" "$height" 480 0 1 |
    node --input-type=module -e '
      import sharp from "sharp"
      const [width,height,file]=process.argv.slice(1)
      const data=[]
      for await (const chunk of process.stdin) data.push(chunk)
      await sharp(Buffer.concat(data),{raw:{width:+width,height:+height,channels:4}})
        .removeAlpha().avif({quality:62,effort:5}).toFile(file)
    ' "$width" "$height" "$out/blackhole-poster$suffix.avif"
  "$tmp/render" "$width" "$height" 480 |
    "${encoder[@]}" -loglevel error -y -f rawvideo -pixel_format rgba -video_size "${width}x${height}" -framerate 60 -i - \
      -vf 'scale=out_color_matrix=bt709,format=yuv420p' -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
      -c:v libx264 -preset slow -crf 18 -maxrate "${rate}k" -bufsize "${rate}k" -g 240 -movflags +faststart -an "$out/blackhole-loop$suffix.mp4"
}
render_loop 1920 1080 "" 5100
render_loop 864 1536 "-portrait" 2750
"$tmp/render" 3584 1792 0 0 1 |
  node --input-type=module -e '
    import sharp from "sharp"
    const data=[]
    for await (const chunk of process.stdin) data.push(chunk)
    await sharp(Buffer.concat(data),{raw:{width:3584,height:1792,channels:4}})
      .removeAlpha().webp({quality:88,effort:5}).toFile(process.argv[1])
  ' "$out/star-sky.webp"
node --input-type=module -e '
  import sharp from "sharp"
  await sharp(process.argv[1]).resize(1792).webp({quality:90}).toFile(process.argv[2])
' "$out/star-sky.webp" "$out/star-sky-small.webp"
