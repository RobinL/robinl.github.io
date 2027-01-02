# About garden

On `/about/` each visit gets a new seed. Use `/about/?garden=11` to reproduce a
planting or `/about/?garden=off` for the plain page. A resize keeps the seed.
With at least 175 CSS pixels beside the article, the garden grows in the margins.
Otherwise it grows below the footer. The portrait always gets a different
planting from the borders. See `planting.ts` for the combinations.

`AboutGarden.astro` waits for the page to load and the browser to be idle before
requesting the renderer. Save Data skips it. Each planting loads one small WebP
sheet, shared by both sides. The footer sheet waits until the reader approaches.
Run `node src/lib/about-garden/pack-art.mjs` to rebuild the sheets and tile
coordinates after changing the source paintings. Commit the outputs in `sheets/`.

The six studies at `/about-garden/` load `/about/?garden=off` in a same-origin
frame and use the original artwork. Each hash selects a design. Replay uses the
same seed, while Shuffle generates another planting.

The canvas painters in `bee/` and images in `art/` come from
[RobinL/bee_letters at 47791c2](https://github.com/RobinL/bee_letters/tree/47791c21c406b52cb4a4bccd6a94c7170003355c/src).
The modules follow the source paths, except that planting.js and climber.js
contain only gardenRandom and raceme (exported here). The blog adapts the
insect art and flight paths for canvas, trims unused flower families, slims
stems and corrects the orientation of heart leaves.
Images are from assets/images/{garden,flower/bloom,patch},
grouped by use. No game engine or remote checkout is needed at build or run time.

The site's own compositions are in plants.ts. Each one builds its stems and
buds once from a seed and accepts a growth fraction from 0 to 1. This lets the
gallery draw the same plants fully grown and the viewer seek or reflow without
changing the planting.
