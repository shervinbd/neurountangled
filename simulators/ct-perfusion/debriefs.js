// The debrief of each case. most: the finding that mattered most. other: what else it could have been.
export const DEBRIEFS = {
  k: { most: 'Flow and volume. Tmax looks alarming, but blood still reached the tissue in nearly normal amounts.', other: 'A large core, if flow and volume had been very low as well.' },
  l: { most: 'The plain CT. Without it, the old infarct in the temporal lobe counts as part of the new core.', other: 'One large fresh infarct. That is how the maps read on their own.' },
  m: { most: 'Your own look at slice 10. The software marked nothing, and the small area of low flow was there to see.', other: 'A normal study. That is how it reads if you trust only the 6-second cut-off.' },
  n: { most: 'The dark tissue on the CT. Flow there is close to normal, so the maps cannot show the damage.', other: 'No infarct, if you take a core of 0 mL as good news.' },
  o: { most: 'The edge of the scan. The slow area runs into the lowest slice, so the volumes describe only part of it.', other: 'A scan that stopped too early, because the contrast arrives late. But both curves come back down, so it ran long enough.' },
  e: { most: 'The movement in the second half. It explains the streaks and the small spots on the right side.', other: 'A second problem on the right, if you take those spots for real.' },
  q: { most: 'How little the flow had dropped. The delay covers a very large area, but it does not mean that the tissue is lost.', other: 'A very large infarct. The slow area alone would suggest it, and the later MRI showed a small one.' },
  r: { most: 'The shape. The delay is barely above the cut-off, but it forms a wedge that fits a small branch.', other: 'Noise, because the area is so small. Noise does not follow the territory of a branch.' },
  t: { most: 'The Tmax that is too short. A side that looks better than the other one can also be the damaged side.', other: 'Healthy brain, which is how high flow looks at first. The dark CT in the same place argues against it.' },
  u: { most: 'The end of the scan. It stopped while the veins were still bright, so none of the volumes can be trusted.', other: 'A true core, an old infarct or blood that has returned. Look for the simpler reason first: the curves are cut off.' },
};
