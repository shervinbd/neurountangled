/* Slice count, tile size in pixels and gray scale of each sheet. HU = gray * st + lo. Six tiles a row, lowest slice first. */
export const SCANS = {
  ct1: { n: 28, S: 428, lo: -40, st: 1, mm: 0.4727 },
  ct2: { n: 28, S: 440, lo: -40, st: 1, mm: 0.5149 },
  ct3: { n: 23, S: 430, lo: -40, st: 1, mm: 0.4883 },
  ct4: { n: 24, S: 440, lo: -40, st: 1, mm: 0.4455 },
  ct5: { n: 28, S: 422, lo: -40, st: 1, mm: 0.4883 },
  ct6: { n: 27, S: 426, lo: -40, st: 1, mm: 0.4883 },
  cta1: { n: 40, S: 440, lo: -100, st: 3, mm: 0.4614 },
  cta2: { n: 40, S: 440, lo: -100, st: 3, mm: 0.4991 },
  cta3: { n: 40, S: 414, lo: -100, st: 3, mm: 0.473 },
  cta4: { n: 40, S: 394, lo: -100, st: 3, mm: 0.5059 },
  cta5: { n: 40, S: 440, lo: -100, st: 3, mm: 0.4668 },
  cta6: { n: 40, S: 426, lo: -100, st: 3, mm: 0.478 },
  inf: { n: 26, S: 440, lo: -40, st: 1, mm: 0.4375 }
};
