export type AtmospherePresetId = 'dawn' | 'daylight' | 'twilight' | 'spotlight';

export interface MuseumAtmosphereState {
  preset: AtmospherePresetId;
  /** Sun / primary light elevation angle in degrees (6° horizon – 82° zenith) */
  sunElevationDeg: number;
  /** Sun compass azimuth angle in degrees (-180° – 180°) */
  sunAzimuthDeg: number;
  /** Atmospheric valley mist / fog density multiplier (0.25 – 2.2) */
  mistDensity: number;
  /** Dedicated gallery spotlight & light-well intensity multiplier (0.2 – 2.5) */
  spotlightIntensity: number;
  /** Interior architectural amber glow emitted from sanctuary lanterns & sconces (0.0 – 2.0) */
  interiorGlow: number;
}

export interface ComputedAtmosphereLighting {
  preset: AtmospherePresetId;
  label: string;
  subtitle: string;
  skyTopColor: string;
  skyMidColor: string;
  skyHorizonColor: string;
  skyGroundColor: string;
  sunColor: string;
  sunDirection: [number, number, number];
  sunPosition: [number, number, number];
  sunLightIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  fillRimColor: string;
  fillRimIntensity: number;
  fogColor: string;
  fogDensity: number;
  oculusBeamColor: string;
  oculusBeamOpacity: number;
  oculusPointIntensity: number;
  activeSpotlightIntensity: number;
  activeSpotlightColor: string;
  activeBeamOpacity: number;
  interiorEmissiveIntensity: number;
  slitGlowColor: string;
  waterColor: string;
  exposure: number;
  galleryWallColor: string;
  galleryCeilingColor: string;
  galleryPlinthColor: string;
  amphitheatreStepColor: string;
  cantileverRockColor: string;
}

export type ClockAtmospherePhaseId =
  | 'morning_golden_hour'
  | 'daylight'
  | 'evening_golden_hour'
  | 'twilight';

export interface AtmosphereClockSnapshot {
  preset: AtmospherePresetId;
  phaseId: ClockAtmospherePhaseId;
  phaseLabel: string;
  localTimeLabel: string;
  hourDecimal: number;
  state: MuseumAtmosphereState;
}

export const ATMOSPHERE_PRESETS: Array<{
  id: AtmospherePresetId;
  label: string;
  shortLabel: string;
  subtitle: string;
}> = [
  {
    id: 'daylight',
    label: 'Natural Daylight',
    shortLabel: 'Daylight',
    subtitle: 'Clear sky illumination over honed French limestone colonnades and forest canopy',
  },
  {
    id: 'dawn',
    label: 'Golden Hour',
    shortLabel: 'Golden Hour',
    subtitle: 'Low amber sun raking across travertine colonnades, ceramic vaults, and forest canopy',
  },
  {
    id: 'twilight',
    label: 'Evening Blue Hour',
    shortLabel: 'Twilight',
    subtitle: 'Dusk blue sky contrasting with warm tungsten gallery sconces and brass fixtures',
  },
  {
    id: 'spotlight',
    label: 'Archival Spotlight',
    shortLabel: 'Spotlight',
    subtitle: 'Focused conservation beams isolating artefacts inside darkened limestone halls',
  },
];

export function formatLocalClockTime(date: Date): string {
  const hours = date.getHours();
  const mins = String(date.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${mins} ${period}`;
}

/**
 * Resolves museum atmosphere (Daylight, Morning/Evening Golden Hour, or Twilight)
 * dynamically from the visitor's live local clock.
 *
 * Solar windows:
 * - 05:30 – 08:30 → Morning Golden Hour (`dawn`)
 * - 08:30 – 16:45 → Natural Daylight (`daylight`)
 * - 16:45 – 19:00 → Evening Golden Hour (`dawn`, western azimuth)
 * - 19:00 – 05:30 → Evening Twilight / Blue Hour (`twilight`)
 */
export function resolveAtmosphereFromClock(date: Date = new Date()): AtmosphereClockSnapshot {
  const hourDecimal =
    date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const localTimeLabel = formatLocalClockTime(date);

  if (hourDecimal >= 5.5 && hourDecimal < 8.5) {
    const t = (hourDecimal - 5.5) / 3.0; // 0..1
    return {
      preset: 'dawn',
      phaseId: 'morning_golden_hour',
      phaseLabel: 'Morning Golden Hour',
      localTimeLabel,
      hourDecimal,
      state: {
        preset: 'dawn',
        sunElevationDeg: Math.round(7 + t * 17),
        sunAzimuthDeg: Math.round(-68 + t * 40),
        mistDensity: Number((1.18 - t * 0.26).toFixed(2)),
        spotlightIntensity: Number((1.12 - t * 0.1).toFixed(2)),
        interiorGlow: Number((1.22 - t * 0.28).toFixed(2)),
      },
    };
  }

  if (hourDecimal >= 8.5 && hourDecimal < 16.75) {
    const t = (hourDecimal - 8.5) / (16.75 - 8.5); // 0..1 across daytime
    const solarArc = Math.sin(t * Math.PI);
    return {
      preset: 'daylight',
      phaseId: 'daylight',
      phaseLabel: 'Natural Daylight',
      localTimeLabel,
      hourDecimal,
      state: {
        preset: 'daylight',
        sunElevationDeg: Math.round(24 + solarArc * 40),
        sunAzimuthDeg: Math.round(-28 + t * 72),
        mistDensity: Number((0.68 + Math.abs(t - 0.5) * 0.2).toFixed(2)),
        spotlightIntensity: 1.0,
        interiorGlow: Number((0.78 - solarArc * 0.12).toFixed(2)),
      },
    };
  }

  if (hourDecimal >= 16.75 && hourDecimal < 19.0) {
    const t = (hourDecimal - 16.75) / (19.0 - 16.75); // 0..1 toward sunset
    return {
      preset: 'dawn',
      phaseId: 'evening_golden_hour',
      phaseLabel: 'Evening Golden Hour',
      localTimeLabel,
      hourDecimal,
      state: {
        preset: 'dawn',
        sunElevationDeg: Math.round(24 - t * 17),
        sunAzimuthDeg: Math.round(44 + t * 30),
        mistDensity: Number((0.92 + t * 0.2).toFixed(2)),
        spotlightIntensity: Number((1.05 + t * 0.25).toFixed(2)),
        interiorGlow: Number((1.02 + t * 0.48).toFixed(2)),
      },
    };
  }

  // 19:00 – 05:30: Evening Twilight / Night Blue Hour / Pre-Dawn
  const isDusk = hourDecimal >= 19.0 && hourDecimal < 21.0;
  const isPreDawn = hourDecimal >= 4.25 && hourDecimal < 5.5;
  const duskProgress = isDusk ? (hourDecimal - 19.0) / 2.0 : 1;
  const preDawnProgress = isPreDawn ? (hourDecimal - 4.25) / 1.25 : 0;

  return {
    preset: 'twilight',
    phaseId: 'twilight',
    phaseLabel: isDusk
      ? 'Evening Twilight'
      : isPreDawn
      ? 'Pre-Dawn Twilight'
      : 'Night Blue Hour',
    localTimeLabel,
    hourDecimal,
    state: {
      preset: 'twilight',
      sunElevationDeg: isDusk
        ? Math.round(9 - duskProgress * 3)
        : isPreDawn
        ? Math.round(6 + preDawnProgress * 2)
        : 6,
      sunAzimuthDeg: isPreDawn || hourDecimal < 5.5 ? -76 : 68,
      mistDensity: isDusk ? 0.94 : 0.98,
      spotlightIntensity: isDusk ? 1.45 : 1.56,
      interiorGlow: isDusk ? 1.78 : 1.92,
    },
  };
}

export function getAtmosphereDefaults(preset: AtmospherePresetId): MuseumAtmosphereState {
  switch (preset) {
    case 'dawn':
      return {
        preset: 'dawn',
        sunElevationDeg: 16,
        sunAzimuthDeg: -34,
        mistDensity: 1.05,
        spotlightIntensity: 1.05,
        interiorGlow: 1.05,
      };
    case 'twilight':
      return {
        preset: 'twilight',
        sunElevationDeg: 9,
        sunAzimuthDeg: 46,
        mistDensity: 0.95,
        spotlightIntensity: 1.45,
        interiorGlow: 1.85,
      };
    case 'spotlight':
      return {
        preset: 'spotlight',
        sunElevationDeg: 74,
        sunAzimuthDeg: 18,
        mistDensity: 0.85,
        spotlightIntensity: 2.15,
        interiorGlow: 1.35,
      };
    case 'daylight':
    default:
      return {
        preset: 'daylight',
        sunElevationDeg: 58,
        sunAzimuthDeg: 28,
        mistDensity: 0.72,
        spotlightIntensity: 1.0,
        interiorGlow: 0.72,
      };
  }
}

export function computeAtmosphereLighting(
  state: MuseumAtmosphereState
): ComputedAtmosphereLighting {
  const elevRad = (Math.max(4, Math.min(86, state.sunElevationDeg)) * Math.PI) / 180;
  const azimRad = (state.sunAzimuthDeg * Math.PI) / 180;

  const cosE = Math.cos(elevRad);
  const dx = Number((cosE * Math.sin(azimRad)).toFixed(4));
  const dy = Number(Math.sin(elevRad).toFixed(4));
  const dz = Number((cosE * Math.cos(azimRad)).toFixed(4));

  const sunDist = 34;
  const sunPosition: [number, number, number] = [
    Number((dx * sunDist).toFixed(2)),
    Number((dy * sunDist).toFixed(2)),
    Number((dz * sunDist).toFixed(2)),
  ];

  const mist = Math.max(0.2, Math.min(2.5, state.mistDensity));
  const spotMult = Math.max(0.15, Math.min(2.6, state.spotlightIntensity));
  const glowMult = Math.max(0, Math.min(2.2, state.interiorGlow));

  if (state.preset === 'dawn') {
    const isEveningGoldenHour = state.sunAzimuthDeg > 0;
    return {
      preset: 'dawn',
      label: isEveningGoldenHour ? 'Evening Golden Hour' : 'Golden Hour Morning',
      subtitle: isEveningGoldenHour
        ? 'Low amber evening sun raking westward across limestone colonnades and forest canopy'
        : 'Low amber morning sun raking across travertine colonnades and woodland canopy',
      skyTopColor: isEveningGoldenHour ? '#324869' : '#3C5678',
      skyMidColor: isEveningGoldenHour ? '#AE8E88' : '#B59E90',
      skyHorizonColor: isEveningGoldenHour ? '#F0AD72' : '#EFC392',
      skyGroundColor: '#52493D',
      sunColor: isEveningGoldenHour ? '#FFB366' : '#FFC67B',
      sunDirection: [dx, dy, dz],
      sunPosition,
      sunLightIntensity: 2.35,
      hemiSkyColor: '#C5D3E6',
      hemiGroundColor: '#5B493A',
      hemiIntensity: 0.56,
      fillRimColor: '#7596C6',
      fillRimIntensity: 0.52,
      fogColor: isEveningGoldenHour ? '#D9AD89' : '#DFC2A4',
      fogDensity: Number((0.0042 * mist).toFixed(5)),
      oculusBeamColor: '#FFE5BD',
      oculusBeamOpacity: Number((0.072 * glowMult).toFixed(3)),
      oculusPointIntensity: Number((3.8 * glowMult).toFixed(2)),
      activeSpotlightIntensity: Number((5.6 * spotMult).toFixed(2)),
      activeSpotlightColor: '#FFF2DC',
      activeBeamOpacity: Number((0.048 * spotMult).toFixed(3)),
      interiorEmissiveIntensity: Number((0.58 * glowMult).toFixed(2)),
      slitGlowColor: '#FFD194',
      waterColor: '#2B3E46',
      exposure: 1.02,
      galleryWallColor: '#E2D6C2',
      galleryCeilingColor: '#CFC2B0',
      galleryPlinthColor: '#EADBC4',
      amphitheatreStepColor: '#DFD2BC',
      cantileverRockColor: '#9C8D7B',
    };
  }

  if (state.preset === 'twilight') {
    return {
      preset: 'twilight',
      label: 'Evening Blue Hour',
      subtitle: 'Deep twilight sky contrasting with warm tungsten sconces and bronze reliefs',
      skyTopColor: '#19263D',
      skyMidColor: '#344B6C',
      skyHorizonColor: '#6D686E',
      skyGroundColor: '#1C2120',
      sunColor: '#E7B07F',
      sunDirection: [dx, dy, dz],
      sunPosition,
      sunLightIntensity: 0.96,
      hemiSkyColor: '#6D8EC2',
      hemiGroundColor: '#262320',
      hemiIntensity: 0.58,
      fillRimColor: '#7A9CD0',
      fillRimIntensity: 0.52,
      fogColor: '#313946',
      fogDensity: Number((0.0042 * mist).toFixed(5)),
      oculusBeamColor: '#FFD99E',
      oculusBeamOpacity: Number((0.092 * glowMult).toFixed(3)),
      oculusPointIntensity: Number((6.2 * glowMult).toFixed(2)),
      activeSpotlightIntensity: Number((8.8 * spotMult).toFixed(2)),
      activeSpotlightColor: '#FFE7BD',
      activeBeamOpacity: Number((0.06 * spotMult).toFixed(3)),
      interiorEmissiveIntensity: Number((1.12 * glowMult).toFixed(2)),
      slitGlowColor: '#F6C27D',
      waterColor: '#192229',
      exposure: 1.08,
      galleryWallColor: '#48494C',
      galleryCeilingColor: '#34363A',
      galleryPlinthColor: '#9E9689',
      amphitheatreStepColor: '#938C80',
      cantileverRockColor: '#5B564D',
    };
  }

  if (state.preset === 'spotlight') {
    return {
      preset: 'spotlight',
      label: 'Archival Spotlight',
      subtitle: 'Chiaroscuro conservation shafts focused onto historical artefacts',
      skyTopColor: '#13161C',
      skyMidColor: '#222730',
      skyHorizonColor: '#3D424A',
      skyGroundColor: '#1B1C18',
      sunColor: '#F5EADB',
      sunDirection: [dx, dy, dz],
      sunPosition,
      sunLightIntensity: 0.65,
      hemiSkyColor: '#606670',
      hemiGroundColor: '#22201C',
      hemiIntensity: 0.44,
      fillRimColor: '#808690',
      fillRimIntensity: 0.46,
      fogColor: '#26292E',
      fogDensity: Number((0.0048 * mist).toFixed(5)),
      oculusBeamColor: '#FFEED0',
      oculusBeamOpacity: Number((0.075 * glowMult).toFixed(3)),
      oculusPointIntensity: Number((3.8 * glowMult).toFixed(2)),
      activeSpotlightIntensity: Number((11.8 * spotMult).toFixed(2)),
      activeSpotlightColor: '#FFF5E0',
      activeBeamOpacity: Number((0.072 * spotMult).toFixed(3)),
      interiorEmissiveIntensity: Number((0.92 * glowMult).toFixed(2)),
      slitGlowColor: '#DFBF87',
      waterColor: '#181E24',
      exposure: 1.04,
      galleryWallColor: '#323336',
      galleryCeilingColor: '#252629',
      galleryPlinthColor: '#686258',
      amphitheatreStepColor: '#5A564E',
      cantileverRockColor: '#504C45',
    };
  }

  // Default: Natural Sunlit Limestone & Warm Cloud-Filtered Daylight
  return {
    preset: 'daylight',
    label: 'Natural Daylight',
    subtitle: 'Sunlit limestone amphitheatre, terracotta canyon slabs, and serene mist-lit vaults',
    skyTopColor: '#8CA4B8',
    skyMidColor: '#D4D9DF',
    skyHorizonColor: '#ECE7DD',
    skyGroundColor: '#565A46',
    sunColor: '#FFF1D6',
    sunDirection: [dx, dy, dz],
    sunPosition,
    sunLightIntensity: 2.38,
    hemiSkyColor: '#C8D8EC',
    hemiGroundColor: '#786958',
    hemiIntensity: 0.68,
    fillRimColor: '#9DB5D8',
    fillRimIntensity: 0.52,
    fogColor: '#E6E2D9',
    fogDensity: Number((0.0026 * mist).toFixed(5)),
    oculusBeamColor: '#FFF4DC',
    oculusBeamOpacity: Number((0.068 * glowMult).toFixed(3)),
    oculusPointIntensity: Number((3.8 * glowMult).toFixed(2)),
    activeSpotlightIntensity: Number((5.8 * spotMult).toFixed(2)),
    activeSpotlightColor: '#FFF7E6',
    activeBeamOpacity: Number((0.046 * spotMult).toFixed(3)),
    interiorEmissiveIntensity: Number((0.42 * glowMult).toFixed(2)),
    slitGlowColor: '#FFE5BD',
    waterColor: '#3D5660',
    exposure: 1.04,
    galleryWallColor: '#EFEBE2',
    galleryCeilingColor: '#DFD9CE',
    galleryPlinthColor: '#F4F0E8',
    amphitheatreStepColor: '#E9E2D6',
    cantileverRockColor: '#C57B5E',
  };
}
