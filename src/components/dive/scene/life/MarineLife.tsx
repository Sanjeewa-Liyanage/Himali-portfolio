'use client';

// Marine life arranged by real ocean depth zone. Each zone only renders and animates while
// the camera is near it (see Band), so the whole water column costs about one zone at a time.

import { useFrame } from '@react-three/fiber';
import { zoneY } from '../../journey/ocean';
import { AbyssalLife } from './Abyssal';
import { swimClock } from './anatomy';
import { HadalLife } from './Hadal';
import { MidnightLife } from './Midnight';
import { Band, lifeTime } from './motion';
import { SunlightLife, type Quality } from './Sunlight';
import { TwilightLife } from './Twilight';

export function MarineLife({ lowEffects, mobile }: { lowEffects: boolean; mobile: boolean }) {
  const q: Quality = { level: lowEffects ? 0 : mobile ? 1 : 2 };
  useFrame((state) => {
    swimClock.value = lifeTime(state.clock.elapsedTime);
  }, -2);

  const sun = zoneY('epipelagic');
  const twi = zoneY('mesopelagic');
  const mid = zoneY('bathypelagic');
  const aby = zoneY('abyssopelagic');
  const had = zoneY('hadopelagic');
  return (
    <>
      <Band top={sun.top + 2} bottom={sun.bottom - 1}>
        <SunlightLife q={q} />
      </Band>
      <Band top={twi.top} bottom={twi.bottom}>
        <TwilightLife q={q} />
      </Band>
      <Band top={mid.top} bottom={mid.bottom}>
        <MidnightLife q={q} />
      </Band>
      <Band top={aby.top} bottom={aby.bottom}>
        <AbyssalLife q={q} />
      </Band>
      <Band top={had.top} bottom={had.bottom - 2}>
        <HadalLife q={q} />
      </Band>
    </>
  );
}
