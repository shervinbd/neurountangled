// The debrief of each case. most: the finding that mattered most. other: what else it could have been. For Stroke MRI that is alt in cases.js. to: where to practice after a miss.
export const DEBRIEFS = {
  a: { most: 'FLAIR. The infarct is plain on DWI and almost missing on FLAIR. That gap is the only hint that it may be hours old.' },
  b: { most: 'The low ADC. An older infarct can be just as bright on FLAIR, but its ADC has come back up.' },
  c: { most: 'The high ADC. FLAIR alone looks alarming and could pass for a large infarct. ADC is what argues against it.', to: { mimic: ['venous-thrombosis', 'stroke-or-mimic'] } },
  d: { most: 'ADC in two places. The center is still low and the rim is back to normal, so a single tap can mislead you either way.' },
  e: { most: 'The second lesion. The old infarct in the right occipital lobe is easy to pass over once you have seen the bright one on the left.' },
  f: { most: 'The symmetry. Both capsules and the splenium do not belong to one artery, and that is the reason to check the glucose at once.' },
  g: { most: 'Measuring the center. The lesion is small, so a circle that reaches its edge gives an ADC that looks too normal.' },
  h: { most: 'The border it ignores. The bright cortex runs from the MCA territory into the PCA territory without a break. An infarct in one artery would stop there.' },
  i: { most: 'The mix. Some parts of the cortex still have a low ADC and others do not, so one measurement cannot answer the question.' },
  j: { most: 'The dark center on FLAIR. Fluid has replaced the tissue, and that takes weeks to months.' },
  k: { most: 'ADC at the same spot. It separates the infarct from the bright bands beside the ear bones, which have no matching dark area.' },
  l: { most: 'Checking one scan against another. The bright bands on DWI have no dark match on ADC, so they do not count.' },
  n: { most: 'The arrangement. The spots form a chain between artery areas, which says more about this stroke than any single spot.' },
  o: { most: 'The spread. No single artery feeds all of these places, so the search for a source starts upstream, in the heart and the aorta.' },
  p: { most: 'DWI with ADC. On FLAIR the small infarct is lost beside the old white matter change.' },
};
