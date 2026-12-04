import { portfolio } from '@/content/portfolio';
import { targetKey, type Target } from '../journey/store';
import { inspectPose, type InspectPose } from '../journey/world';

const cache = new Map<string, InspectPose | null>();

/** Inspection pose for a target, cached by target key. */
export function poseFor(target: Target | null): InspectPose | null {
  if (!target) return null;
  const key = targetKey(target)!;
  if (!cache.has(key)) {
    const groups = portfolio.skillGroups;
    const index = target.kind === 'skills' ? groups.findIndex((g) => g.id === target.groupId) : -1;
    cache.set(key, inspectPose(target, index, groups.length));
  }
  return cache.get(key) ?? null;
}
