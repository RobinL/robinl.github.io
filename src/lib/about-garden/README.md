# About garden

On `/about/` each visit gets a new seed. Use `/about/?garden=11` to reproduce a
planting or `/about/?garden=off` for the plain page. A resize keeps the seed.
With at least 175 CSS pixels beside the article, the garden grows in the margins.
Otherwise it grows below the footer. The portrait always gets a different
planting from the borders. On wide screens each of the bean and orchard
plantings has a 20% chance of replacing one margin. A weeping cherry can
still grow on the right. See `planting.ts` for the combinations.

Desktop wreaths extend into a garland. Compare sweet peas (seed 20),
roses (23), wisteria (26) and clematis (32) above the same layout of pots.
Where tall borders reach the photo, the arms stay inside the text column.
Roses and wisteria use the wreath sheet. Sweet peas and clematis load their
own small petal sheet only when selected.

To compare the designs on a wide screen, use seeds 2 (berries, apple tree and
flowers), 11 (wreath and meadow), and 16 (beans and cherry blossom). On a phone,
try seed 21 for a meadow and pots. The mobile footer appears as you scroll.

`wind.ts` measures the attachment point of each painted part in canvas
coordinates. Gusts travel across each bed every 8–12 seconds. Mouse movement
adds short, local pulses. Reduced motion disables both. The painter reuses
the still cherry canopy, leaving individual sprigs free to move.

`AboutGarden.astro` waits for the page to load and the browser to be idle before
requesting the renderer. Save Data skips it. Each planting loads one small WebP
sheet, shared by both sides. The footer sheet waits until the reader approaches.
To repack the sheets, point the script at the Bee Letters source directory
at the revision linked below, e.g. `node src/lib/about-garden/pack-art.mjs ../bee_letters/src`.
It reads the original gallery paintings from `art/` and the additional fruit
and petal paintings from Bee Letters. Commit the outputs in `sheets/`.

The six studies at `/about-garden/` load `/about/?garden=off` in a same-origin
frame and use the original artwork. Each hash selects a design. Replay uses the
same seed, while Shuffle generates another planting.

The canvas painters in `bee/` and images in `art/` come from
[RobinL/bee_letters at 47791c2](https://github.com/RobinL/bee_letters/tree/47791c21c406b52cb4a4bccd6a94c7170003355c/src).
The modules follow the source paths, except that planting.js and climber.js
contain gardenRandom and the adapted climber and garland painters. The blog adapts the
insect art and flight paths for canvas, trims unused flower families, slims
stems and corrects the orientation of heart leaves.
Images are from assets/images/{garden,flower/bloom,patch},
grouped by use. No game engine or remote checkout is needed at build or run time.

The site's own compositions are in plants.ts. Each one builds its stems and
buds once from a seed and accepts a growth fraction from 0 to 1. This lets the
gallery draw the same plants fully grown and the viewer seek or reflow without
changing the planting.
