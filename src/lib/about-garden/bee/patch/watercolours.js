import { colourWash } from '../garden/botany.js';

// A wash over the same outline preserves the pencil marks and registration
// as the skin goes from green to blush to its final colour. Keep only the
// stages this round actually needs and share them across fruit on a truss.
const berry = ['#8cbb38', 1, '#f7ffad8b'];
const washes = {
    'young-cherry': berry, 'blush-cherry': ['#ef883c', 0.77, '#ffcc6044'],
    'young-apple': ['#91ba3f', 1, '#bae36142'],
    'young-pear': ['#78a933', 1, '#6b9f3d5b'],
    'young-plum': ['#89b542', 1, '#b9dc5b66'],
    'blush-apple': ['#efad47', 0.76, '#ffdd722a'],
    'blush-pear': ['#a5bb3d', 0.64, '#b3ca4233'],
    'blush-plum': ['#d16090', 0.8, '#f5989a47'],
    'young-strawberry': berry, 'young-blueberry': ['#549363', 1, '#f2ffaf6f'],
    'blush-strawberry': ['#ffcda5', 1, '#fffcef97'],
    'blush-blueberry': ['#f185a4', 0.91, '#ff9cad3d'],
    'young-roma-tomato': ['#8ab33d', 1, '#e0f58742'],
    'young-orange-pepper': ['#439438', 1, '#26812844'],
};

export function patchArt(tile) {
    const cache = new Map();
    return function art(key) {
        if (!cache.has(key)) {
            const image = washes[key]
                ? colourWash(art(key.slice(6)), ...washes[key])
                : tile(key);
            cache.set(key, image);
        }
        return cache.get(key);
    };
}
