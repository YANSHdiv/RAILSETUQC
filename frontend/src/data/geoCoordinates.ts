export type LatLng = [number, number]

export const STATION_COORDS: Record<string, LatLng> = {
  // Northern Railway (NR)
  DLI: [28.6619, 77.228],
  NDLS: [28.6419, 77.2207],
  DEC: [28.5921, 77.1211],
  GZB: [28.6538, 77.4326],
  FDB: [28.4089, 77.3178],
  GGN: [28.491, 77.0114],
  PWL: [28.1487, 77.332],
  MTC: [28.9845, 77.674],
  ALJN: [27.8974, 78.088],
  MTJ: [27.4765, 77.6737],
  NZM: [28.5877, 77.2512],
  PNP: [29.3909, 76.9635],
  UMB: [30.338, 76.827],
  ROK: [28.8955, 76.6066],
  TKD: [28.5082, 77.2896],
  TDL: [27.2134, 78.2348],

  // Western Railway (WR)
  MMCT: [18.9696, 72.8194],
  BVI: [19.2292, 72.8573],
  BOR: [19.696, 72.765],
  VAPI: [20.3717, 72.9052],
  ST: [21.205, 72.8407],
  BRC: [22.3106, 73.1812],
  ADI: [23.0268, 72.6008],
  MAN: [22.9994, 72.6164],
  RTM: [23.3315, 75.0367],
  KOTA: [25.2233, 75.8794],
  GDA: [22.7755, 73.6149],
  SUR: [21.196, 72.84],

  // Central Railway (CR)
  CSMT: [18.9401, 72.8352],
  KYN: [19.2351, 73.1305],
  LNL: [18.7499, 73.4094],
  PUNE: [18.5289, 73.8744],
  STR: [17.6914, 74.0009],
  IGP: [19.6992, 73.5629],
  BPL: [23.2689, 77.4126],
  ET: [22.6119, 77.767],
  NGP: [21.1498, 79.0882],
  BSL: [21.045, 75.787],
  BD: [20.9034, 77.743],
  DR: [19.0184, 72.8432],

  // Eastern Railway (ER)
  SDAH: [22.5676, 88.3697],
  BWN: [23.2512, 87.87],
  ASN: [23.6908, 86.974],
  HWH: [22.5839, 88.3426],
  KGP: [22.3396, 87.3248],
  TATA: [22.7717, 86.2029],
  DGR: [23.4926, 87.3119],
  BHP: [23.6667, 87.7167],
  MLDT: [25.0028, 88.1333],
  NFK: [24.805, 87.91],
  LLH: [22.6203, 88.3389],
  NH: [22.8933, 88.4209],

  // Southern Railway (SR)
  MAS: [13.0827, 80.2755],
  TRL: [13.1444, 79.9089],
  AJJ: [13.0793, 79.6695],
  KPD: [12.9718, 79.1378],
  CBE: [10.997, 76.9668],
  VM: [11.9401, 79.4861],
  TPJ: [10.7905, 78.7047],
  MDU: [9.9195, 78.1193],
  TEN: [8.73, 77.708],
  SBC: [12.9784, 77.5712],
  MYS: [12.3133, 76.6413],
  GDR: [14.1487, 79.846],
}

export interface FocusPreset {
  label: string
  center: LatLng
  zoom: number
}

export const ZONE_FOCUS_PRESETS: Record<string, FocusPreset[]> = {
  ALL: [
    { label: 'Delhi Central', center: [28.6419, 77.2207], zoom: 11 },
    { label: 'GZB - NDLS', center: [28.648, 77.326], zoom: 12 },
    { label: 'NDLS - TKD', center: [28.575, 77.255], zoom: 12 },
    { label: 'ALJN - TDL', center: [27.55, 78.16], zoom: 10 },
    { label: 'PNP - UMB', center: [29.86, 76.89], zoom: 10 },
    { label: 'Fit Delhi (NR)', center: [28.45, 77.35], zoom: 8 },
  ],
  NR: [
    { label: 'Delhi Central', center: [28.6419, 77.2207], zoom: 11 },
    { label: 'GZB - NDLS', center: [28.648, 77.326], zoom: 12 },
    { label: 'NDLS - TKD', center: [28.575, 77.255], zoom: 12 },
    { label: 'ALJN - TDL', center: [27.55, 78.16], zoom: 10 },
    { label: 'PNP - UMB', center: [29.86, 76.89], zoom: 10 },
    { label: 'Fit Delhi (NR)', center: [28.45, 77.35], zoom: 8 },
  ],
  WR: [
    { label: 'Mumbai Central', center: [18.9696, 72.8194], zoom: 11 },
    { label: 'MMCT - BVI', center: [19.1, 72.84], zoom: 12 },
    { label: 'VAPI - ST', center: [20.78, 72.87], zoom: 10 },
    { label: 'RTM - KOTA', center: [24.28, 75.45], zoom: 8 },
    { label: 'Fit Western (WR)', center: [21.9, 73.6], zoom: 7 },
  ],
  CR: [
    { label: 'CSMT - KYN', center: [19.08, 72.98], zoom: 11 },
    { label: 'PUNE - STR', center: [18.11, 73.93], zoom: 9 },
    { label: 'NGP - BSL', center: [21.1, 77.4], zoom: 8 },
    { label: 'Fit Central (CR)', center: [19.8, 75.2], zoom: 7 },
  ],
  ER: [
    { label: 'HWH - SDAH', center: [22.575, 88.356], zoom: 12 },
    { label: 'BWN - ASN', center: [23.47, 87.42], zoom: 10 },
    { label: 'HWH - KGP', center: [22.46, 87.83], zoom: 10 },
    { label: 'Fit Eastern (ER)', center: [23.4, 87.6], zoom: 8 },
  ],
  SR: [
    { label: 'Chennai Central', center: [13.0827, 80.2755], zoom: 11 },
    { label: 'MAS - TRL', center: [13.11, 80.09], zoom: 11 },
    { label: 'MAS - VM', center: [12.51, 79.88], zoom: 9 },
    { label: 'TPJ - MDU', center: [10.35, 78.41], zoom: 9 },
    { label: 'Fit Southern (SR)', center: [11.6, 78.7], zoom: 7 },
  ],
}

export function resolveSectionCoords(sectionCode: string, zoneCode?: string): [LatLng, LatLng] {
  const parts = sectionCode.toUpperCase().split('-')
  const a = parts[0] ? STATION_COORDS[parts[0]] : undefined
  const b = parts[1] ? STATION_COORDS[parts[1]] : undefined
  if (a && b) return [a, b]
  if (a) return [a, [a[0] + 0.12, a[1] + 0.14]]
  if (b) return [[b[0] - 0.12, b[1] - 0.14], b]

  const z = (zoneCode || 'NR').toUpperCase()
  const fallbackHub: LatLng =
    z === 'WR' ? [21.2, 72.84] : z === 'CR' ? [18.53, 73.87] : z === 'ER' ? [22.58, 88.34] : z === 'SR' ? [13.08, 80.27] : [28.64, 77.22]
  return [fallbackHub, [fallbackHub[0] + 0.14, fallbackHub[1] + 0.16]]
}

export function midpoint(a: LatLng, b: LatLng): LatLng {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
}
