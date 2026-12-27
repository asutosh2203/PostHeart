#!/bin/sh
# Renders design/theme-art/sketches/*.png into the app's WebP assets.
# Needs ImageMagick with WebP support.
set -e
cd "$(dirname "$0")/.."
src=design/theme-art/sketches
wdir=android/app/src/main/res/drawable-nodpi
adir=assets/themes
mkdir -p "$wdir" "$adir"
for f in "$src"/*_card.png; do
  id=$(basename "$f" _card.png)
  # widget banner (about 3:1). Object-style banners fill the strip edge to edge, so shrink the
  # subject to 82% on its own background colour; scene banners (beach, mountain, sunset) stay full-bleed.
  banner="$src/${id}_banner.png"
  case "$id" in
    beach|mountain|sunset) ;;
    *)
      bg=$(magick "$banner" -format "%[pixel:p{5,5}]" info:)
      magick "$banner" -resize 82% -background "$bg" -gravity center -extent 2000x569 /tmp/banner_$id.png
      banner=/tmp/banner_$id.png ;;
  esac
  magick "$banner" -resize 1200x -quality 82 "$wdir/theme_${id}_banner.webp"
  # app card (4:3)
  magick "$f" -resize 1200x -quality 82 "$adir/${id}_card.webp"
  # history thumbnail: centre square of the card
  magick "$f" -gravity center -crop 1200x1200+0+0 +repage -resize 192x192 -quality 85 "$adir/${id}_thumb.webp"
done
