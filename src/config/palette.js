export const PALETTE = {
  inkVoid: '#130f11',
  inkPlum: '#18101a',
  inkIndigo: '#1c2b4f',
  inkIndigoTop: '#162344',
  inkIndigoHorizon: '#31497d',
  parchment: '#e2d5b8',
  warmWindow: '#faeeb8',
  goldRim: '#e5cf94',
  sakuraLight: '#fff0f5',
  sakuraMid: '#f3b6cb',
  sakuraShadow: '#cb6d90',
  vermilion: '#c83334',
  vermilionDark: '#8c1e22',
  woodRoof: '#1a1d2c',
  roadWet: '#171212',
};

export const STREET = {
  ROAD_HALF_WIDTH: 11.5,
  SIDEWALK_OUTER: 17.6,
  BUILDING_X: 18.0,
  RAIL_GAUGE_HALF: 1.15,
  LAMP_SPACING: 18.0,
  STREET_Z_MIN: -64,
  STREET_Z_MAX: 84,
  LAKE_Z_MIN: -152,
  LAKE_Z_MAX: -66,
  BRIDGE_Z: -108,
  TOWER_POS: [0, 0, -195],
  MOON_POS: [0, 102, -460],
  ALLEY_ORIGIN: [-56, 0, 42],
  ALLEY_YAW: -Math.atan2(56, 237),
};

export const CAMERA_PRESETS = {
  tram: {
    label: '壹 · 浅草电车',
    pos: [0, 3.25, 31.5],
    target: [0, 4.8, -55],
    fov: 46,
  },
  lanternAlley: {
    label: '贰 · 提灯夜宴',
    pos: [-55.0, 2.25, 38.5],
    target: [-34.0, 6.8, -48.0],
    fov: 52,
  },
  bridge: {
    label: '叁 · 月见石桥',
    pos: [8.5, 3.7, -68.5],
    target: [-1.0, 8.2, -135.0],
    fov: 48,
  },
  tower: {
    label: '肆 · 凌云花火',
    pos: [22, 27, -96],
    target: [0, 38, -205],
    fov: 48,
  },
  panorama: {
    label: '伍 · 帝都全景',
    pos: [-64, 98, 122],
    target: [0, 14, -175],
    fov: 46,
  },
  topdown: {
    label: '陆 · 桜轮俯瞰',
    pos: [0, 232, -138],
    target: [0, 0, -178],
    fov: 48,
  },
  chase: {
    label: '随车漫行',
    pos: [3.8, 3.2, 23.5],
    target: [0, 3.6, 4.0],
    fov: 48,
  },
};
