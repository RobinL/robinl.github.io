// The order also defines the drawing made by a seed with no explicit choice.
export const variations = {
    blossom: { spreading: 'Spreading', vase: 'Ivory', weeping: 'Weeping' },
    orchard: { orchard: 'Apples', cider: 'Pippins', grove: 'Citrus', stone: 'Cherries' },
    pond: { spring: 'Spring', bridge: 'Bridge', duckhouse: 'Duck house', willow: 'Willow', marsh: 'Reeds' },
    windmill: { tower: 'Tower', gallery: 'Gallery', post: 'Post mill', island: 'Island' }
};

export function variantFor(kind, random, requested, choices = Object.keys(variations[kind])) {
    // Always spend this draw. Opening a link to a specific tree must give
    // it precisely the same branchwork as the unpinned version of that tree.
    const drawn = choices[Math.floor(random() * choices.length)];
    return Object.hasOwn(variations[kind], requested) ? requested : drawn;
}

export function nextVariant(kind, current) {
    const choices = Object.keys(variations[kind]);
    return choices[(choices.indexOf(current) + 1) % choices.length];
}
