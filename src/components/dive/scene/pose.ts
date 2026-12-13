import type { SkillGroup } from '@/content/types';
import { targetKey, type Target } from '../journey/store';
import { inspectPose, type InspectPose } from '../journey/world';

const cache = new Map<string, InspectPose | null>();
let skillGroups: SkillGroup[] = [];

/** Skill groups decide where each skill module sits; set by DiveCanvas from the loaded content. */
export function setSkillGroups(groups: SkillGroup[]) {
  if (groups === skillGroups) return;
  skillGroups = groups;
  cache.clear();
}

/** Inspection pose for a target, cached by target key. */
export function poseFor(target: Target | null): InspectPose | null {
  if (!target) return null;
  const key = targetKey(target)!;
  if (!cache.has(key)) {
    const groups = skillGroups;
    const index = target.kind === 'skills' ? groups.findIndex((g) => g.id === target.groupId) : -1;
    cache.set(key, inspectPose(target, index, groups.length));
  }
  return cache.get(key) ?? null;
}
