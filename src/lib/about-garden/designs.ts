export const designs = [
  {
    id: 'wreath', name: 'Portrait wreath', seed: 129,
    description: 'Two stems curl around the photograph and open into a loose ring of flowers.',
  },
  {
    id: 'meadow', name: 'Wildflower borders', seed: 874,
    description: 'Flowers fill the lower corners. On phones they grow by the portrait and below the footer.',
  },
  {
    id: 'wisteria', name: 'Wisteria canopy', seed: 266,
    description: 'Branches reach in from the top corners and spill lilac flowers down the page.',
  },
  {
    id: 'sprigs', name: 'Flowering headings', seed: 352,
    description: 'Little trailing stems mark the date and each new section as you read.',
  },
  {
    id: 'pots', name: 'Kitchen windowsill', seed: 45,
    description: 'Pots appear beside the photograph. Flowers give way to ripening vegetables.',
  },
  {
    id: 'cherry', name: 'Cherry blossom', seed: 671,
    description: 'A single tree grows at the right edge. A robin settles among the blossoms.',
  },
] as const;

export type Design = typeof designs[number];
