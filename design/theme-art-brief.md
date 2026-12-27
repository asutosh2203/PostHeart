# PostHeart theme art brief

Each theme needs TWO images, same scene and palette:

| Asset | Used for | Generate at | Subject placement |
|-------|----------|-------------|-------------------|
| `<theme>_card` | App note card (4:3). A centered square crop is the history thumbnail. | 4:3 (e.g. 2048x1536) | Subject fits inside the MIDDLE SQUARE (central 70% of the height), centered. Outer edges are calm background. |
| `<theme>_banner` | Home screen widget top strip (about 3.5:1) | Widest ratio the generator offers (21:9) | Subject sits in the horizontal CENTER BAND (middle 45% of the height). Top and bottom 25% are plain background or soft scenery, because they get cropped on some widget sizes. |

Sharp, not blurred: the old theme pictures were blurred on purpose so text stayed readable when it sat on top of them. In the new layout the text is on its own panel, so the art should be crisp and clean.

Rules for both: no text, no watermark, no logos, original characters (do not copy existing characters), nothing important in the outer 10% of the image.

## Shared style block (paste at the start of every prompt)

> Flat kawaii pastel illustration, soft rounded shapes, very minimal, gentle flat colors with soft blush cheeks, no outlines, subtle soft shading only, lots of calm negative space, cozy and sweet mood, clean vector-like finish, no text, no watermark.

## Themes (keep the current seven, same moods, new original art)

Plain-color themes (`light`, `pink`, `dark`) stay as they are: no art.

| id | Label | Palette | Card prompt (after the style block) | Banner prompt |
|----|-------|---------|--------------------------------------|---------------|
| duck_rain | Rain | cool gray-blue `#D6DBE1`, white, orange beak | A small round white duck looking sadly out of a rainy window, raindrops on the glass, blurred soft background, duck centered | Same rainy window scene stretched wide, the duck small in the center, raindrops across the whole width |
| bunny | Bunnies | peach `#F0D0C1`, cream, soft red heart | Two tiny round bunnies side by side with a small heart floating between them, one wears a tulip on its head, centered | Same two bunnies in the center of a wide peach field with a few tiny hearts and sparkles spread across |
| duck_wink | Wink | butter cream `#FBEFD0`, peach cheeks, orange beak | A round winking duck face with pink cheeks, only face, centered on a plain cream background | Same winking face small in the center of a wide plain cream field |
| duck_clueless | Huh | soft pink `#FFD1D6`, white, orange beak | A white long-necked duck with three small question marks above its head, looking puzzled, centered | Same puzzled duck in the center, question marks above, wide pink background |
| mm_hug | Hug | warm tan `#DCB59E`, cream, white | Two small round bears hugging tightly, one cream and one white, centered, soft radial glow behind them | Same hugging bears in the center of a wide warm tan field with a soft glow |
| beach | Beach | aqua `#9FE1CB`, sand `#FAE5C8`, pearl pink | Top-down view of a gentle wave rolling onto sand with a few shells and one starfish, composed around the center | Same shoreline stretched wide: waves on top, sand below, a few shells and starfish along the center band |
| mountain | Mountain | misty teal `#7FC2C9`, navy `#2C3E5C`, pale sky, tiny pink sun | Soft layered misty mountains over a still lake with one small pine tree on the left foreground, calm and quiet | Same range of misty mountains stretched wide, lake below, the tree small at one side of the center band |

## New themes (10)

`stars` is the one optional night theme: soft indigo, never black.

| id | Label | Palette | Card prompt (after the style block) | Banner prompt |
|----|-------|---------|--------------------------------------|---------------|
| cozy | Cozy | dusty pink `#E9D3DC`, amber `#F6C98F`, plum `#8A4767` | A small table lamp with a sleepy face and a soft round amber glow, centered on a plain dusty pink background | Same sleepy lamp small in the center of a wide dusty pink field, its glow spreading softly to both sides |
| coffee | Coffee | oat `#E9DCC9`, cream `#FFFDF8`, coffee brown `#7D5634` | A small round cream mug with a happy face, its steam curling into a heart, centered on a plain oat background | Same smiling mug in the center of a wide oat field, the heart steam short enough to stay inside the center band |
| snow | Snow | pale blue `#DCEAF6`, white, rose scarf `#D9737A` | A tiny round snowman in a rose scarf standing on soft snow, a few snowflakes, centered | Same snowman small in the center of a wide snowy field, sparse flakes across the width |
| bloom | Bloom | lavender `#E4DCF2`, tulip pink `#F29BAE`, sage `#8FBE98` | A single shy pink tulip with a blushing face and two leaves, centered on plain lavender | Same tulip in the center of a wide lavender field, a few loose petals drifting along the center band |
| sunset | Sunset | peach `#FFD3B8`, coral `#FF9F7A`, rose `#F4B5AC` | A half sun sinking into calm water with two tiny distant birds above, centered | Same sunset stretched wide, flat calm water across the width, the sun small in the center |
| picnic | Picnic | pistachio `#DCEBC4`, wicker `#DDAE6E`, strawberry `#E7686B` | A small wicker basket with one strawberry and a folded cloth peeking out, resting on a soft pink blanket, centered | Same basket in the center of a wide pistachio meadow, the blanket only under the basket |
| sprout | Sprout | mint `#D3E9DB`, leaf `#72B98C`, terracotta `#E8A283` | A small two-leaf sprout in a round terracotta pot with a happy face, centered on plain mint | Same potted sprout small in the center of a wide mint field with one or two tiny sparkles |
| nap | Nap | apricot `#F8DFC0`, ginger `#F0AE6E`, cream | A round ginger cat curled up asleep with eyes closed, two tiny sleep bubbles floating above, centered | Same sleeping cat in the center of a wide apricot field, a soft flat shadow beneath it |
| brolly | Brolly | periwinkle `#CFDBF5`, umbrella blue `#8298DC`, chick yellow `#FFE08A` | Two tiny round chicks huddled close under one blue umbrella, a few raindrops around them, centered | Same chicks under their umbrella in the center of a wide periwinkle field, the whole umbrella inside the center band, sparse raindrops across the width |
| stars | Stars | soft indigo `#3B4068`, butter moon `#F8E8AE` | A bright dozing crescent moon with closed eyes and pink cheeks, a few small stars around it, centered on soft indigo | Same sleeping moon small in the center of a wide soft indigo sky, tiny stars scattered across the width |

## Delivery

Name files `<id>_card.png` and `<id>_banner.png` and drop them in `design/theme-art/`. They get converted to WebP (about 1600px wide for cards, 2000px for banners).
