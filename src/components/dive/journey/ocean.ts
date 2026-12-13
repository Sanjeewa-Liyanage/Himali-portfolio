// Real-ocean depth zones mapped onto the dive route. Pure data; no three.js.
//
// The scene is only ~76 m tall, so world depth is remapped piecewise onto the real water
// column. Each portfolio stop sits inside one pelagic zone:
//   About -> Sunlight, Projects -> Twilight, Volunteering -> Midnight,
//   Skills -> Abyssal, Contact -> Hadal.

export interface OceanZone {
  id: 'epipelagic' | 'mesopelagic' | 'bathypelagic' | 'abyssopelagic' | 'hadopelagic';
  name: string;
  common: string;
  /** Real depth range in metres. */
  from: number;
  to: number;
  /** World depth (positive metres below y = 0) where the zone starts and ends in the scene. */
  worldTop: number;
  worldBottom: number;
  light: string;
  life: string[];
}

export const OCEAN_ZONES: OceanZone[] = [
  {
    id: 'epipelagic',
    name: 'Epipelagic',
    common: 'Sunlight zone',
    from: 0,
    to: 200,
    worldTop: 0,
    worldBottom: 12,
    light: 'Full sunlight · photosynthesis',
    life: ['Sardines', 'Tuna', 'Dolphins', 'Great white', 'Moon jellies', 'Coral reef', 'Humpback whale'],
  },
  {
    id: 'mesopelagic',
    name: 'Mesopelagic',
    common: 'Twilight zone',
    from: 200,
    to: 1000,
    worldTop: 12,
    worldBottom: 31,
    light: 'Faint blue light · bioluminescence',
    life: ['Lanternfish', 'Hatchetfish', 'Bristlemouths', 'Firefly squid', 'Comb jellies', 'Krill'],
  },
  {
    id: 'bathypelagic',
    name: 'Bathypelagic',
    common: 'Midnight zone',
    from: 1000,
    to: 4000,
    worldTop: 31,
    worldBottom: 47,
    light: 'No sunlight · marine snow',
    life: ['Anglerfish', 'Gulper eel', 'Giant squid', 'Atolla jellyfish', 'Deep-sea crabs'],
  },
  {
    id: 'abyssopelagic',
    name: 'Abyssopelagic',
    common: 'Abyssal zone',
    from: 4000,
    to: 6000,
    worldTop: 47,
    worldBottom: 63,
    light: 'Near freezing · hydrothermal vents',
    life: ['Giant tube worms', 'Vent chimneys', 'Amphipods', 'Sea pigs', 'Tripod fish', 'Yeti crabs'],
  },
  {
    id: 'hadopelagic',
    name: 'Hadopelagic',
    common: 'Hadal zone',
    from: 6000,
    to: 10935,
    worldTop: 63,
    worldBottom: 76,
    light: 'Trenches · crushing pressure',
    life: ['Snailfish', 'Hadal amphipods', 'Deep-sea shrimp', 'Sea cucumbers'],
  },
];

/** Converts scene depth (positive metres below the surface) to a real ocean depth in metres. */
export function realDepth(worldDepth: number) {
  const d = Math.max(0, worldDepth);
  for (const z of OCEAN_ZONES) {
    if (d <= z.worldBottom) {
      const f = (d - z.worldTop) / (z.worldBottom - z.worldTop);
      return z.from + f * (z.to - z.from);
    }
  }
  return OCEAN_ZONES[OCEAN_ZONES.length - 1].to;
}

/** Index of the ocean zone at a scene depth. */
export function oceanZoneIndex(worldDepth: number) {
  const i = OCEAN_ZONES.findIndex((z) => worldDepth < z.worldBottom);
  return i === -1 ? OCEAN_ZONES.length - 1 : i;
}

/** World y range (top, bottom as negative y) of a zone, for placing creatures. */
export function zoneY(id: OceanZone['id']) {
  const z = OCEAN_ZONES.find((o) => o.id === id)!;
  return { top: -z.worldTop, bottom: -z.worldBottom };
}
