# About garden studies

Open `/about-garden/`. The viewer loads the site's own `/about/` in a same-origin
frame and measures the free space in that document. The original page doesn't
import the experiment. Each hash selects a design. Replay uses the same seed,
while Shuffle generates another planting.

The canvas painters in `bee/` and images in `art/` come from
[RobinL/bee_letters at 47791c2](https://github.com/RobinL/bee_letters/tree/47791c21c406b52cb4a4bccd6a94c7170003355c/src).
The modules follow the source paths, except that planting.js and climber.js
contain only gardenRandom and raceme (exported here), and botany.js omits
unneeded flower families. Images are from assets/images/{garden,flower/bloom,patch},
grouped by use. No game engine or remote checkout is needed at build or run time.

The site's own compositions are in plants.ts. Each one builds its stems and
buds once from a seed and accepts a growth fraction from 0 to 1. This lets the
gallery draw the same plants fully grown and the viewer seek or reflow without
changing the planting.
