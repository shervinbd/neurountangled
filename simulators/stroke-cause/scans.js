/* Slice count, best slice, lesion count, volume (mL) and median ADC. Written from build/bake.py. */
export const SCANS = {
  lacune: {"n": 23, "z": 12, "k": 1, "ml": 0.8, "adc": 610, "norm": 980},
  carotid: {"n": 22, "z": 16, "k": 12, "ml": 10.9, "adc": 500, "norm": 790},
  af: {"n": 21, "z": 8, "k": 7, "ml": 34.7, "adc": 760, "norm": 970},
  pons: {"n": 20, "z": 4, "k": 1, "ml": 5.4, "adc": 390, "norm": 660},
  dissect: {"n": 22, "z": 4, "k": 4, "ml": 19.1, "adc": 400, "norm": 780},
  monitor: {"n": 22, "z": 16, "k": 1, "ml": 16.8, "adc": 510, "norm": 640},
  pfo: {"n": 19, "z": 12, "k": 2, "ml": 7.6, "adc": 640, "norm": 750},
  lv: {"n": 20, "z": 8, "k": 2, "ml": 30.2, "adc": 580, "norm": 690},
  endo: {"n": 21, "z": 7, "k": 22, "ml": 33.8, "adc": 600, "norm": 770},
  cancer: {"n": 20, "z": 12, "k": 63, "ml": 10.9, "adc": 630, "norm": 760},
  two: {"n": 23, "z": 14, "k": 5, "ml": 23.2, "adc": 580, "norm": 880},
  esus: {"n": 21, "z": 14, "k": 2, "ml": 8.0, "adc": 800, "norm": 990},
  Lwedge: {"n": 21, "z": 15, "k": 2, "ml": 29.8, "adc": 330, "norm": 650},
  Lscatter: {"n": 19, "z": 17, "k": 5, "ml": 6.5, "adc": 650, "norm": 790},
  Lborder: {"n": 19, "z": 13, "k": 17, "ml": 3.8, "adc": 480, "norm": 680},
  Llacune: {"n": 23, "z": 12, "k": 1, "ml": 1.2, "adc": 600, "norm": 880},
  Lbranch: {"n": 22, "z": 5, "k": 1, "ml": 2.3, "adc": 580, "norm": 980},
  Lmulti: {"n": 21, "z": 14, "k": 26, "ml": 16.0, "adc": 470, "norm": 660},
  Lpica: {"n": 20, "z": 4, "k": 1, "ml": 29.3, "adc": 750, "norm": 940},
  Lsmall2: {"n": 21, "z": 12, "k": 1, "ml": 1.7, "adc": 330, "norm": 710},
  Lwedge2: {"n": 23, "z": 15, "k": 2, "ml": 28.4, "adc": 460, "norm": 790},
  Ldeep: {"n": 22, "z": 14, "k": 1, "ml": 23.1, "adc": 750, "norm": 940},
};
/* Recorded cause of 930 strokes by pattern: [large artery, heart, small vessel, other, undetermined]. From build/odds.py. */
export const ODDS = {"small": [27, 16, 52, 5, 54], "large": [38, 25, 18, 9, 84], "several": [130, 77, 12, 34, 170], "both": [37, 31, 2, 14, 95]};
