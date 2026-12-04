// Route areas and progress helpers. Kept free of three.js so the HTML UI stays light.

import type { Target } from './store';

export interface Zone {
  id: 'about' | 'projects' | 'experience' | 'skills' | 'contact';
  nav: string;
  name: string;
  code: string;
}

export const ZONES: Zone[] = [
  { id: 'about', nav: 'About', name: 'Surface Station', code: 'ST-00' },
  { id: 'projects', nav: 'Projects', name: 'Archive Capsules', code: 'AC' },
  { id: 'experience', nav: 'Volunteering', name: 'Log Stations', code: 'LOG' },
  { id: 'skills', nav: 'Skills', name: 'Experimental Zone', code: 'EX-04' },
  { id: 'contact', nav: 'Contact', name: 'Communication Beacon', code: 'CB-05' },
];

export const ZONE_COUNT = ZONES.length;

/** Scroll progress (0..1) of each zone stop. */
export const zoneProgress = (zone: number) => zone / (ZONE_COUNT - 1);

/** Nearest zone for a scroll progress value. */
export const zoneAt = (progress: number) => Math.round(progress * (ZONE_COUNT - 1));

/** Zone an object belongs to, used to keep the route position consistent. */
export function targetZone(target: Target): number {
  switch (target.kind) {
    case 'about':
      return 0;
    case 'capsule':
    case 'record':
      return 1;
    case 'log':
      return 2;
    case 'skills':
      return 3;
    case 'contact':
      return 4;
  }
}

