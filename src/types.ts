export enum SensorType {
  FullFrame = "Full Frame (FX)",
  APSC = "APS-C (DX)",
}

export interface CameraModel {
  id: string;
  name: string;
  type: "DSLR" | "Mirrorless";
  sensor: SensorType;
  isoRange: { min: number; max: number; boostMax?: number };
  shutterRange: { min: string; max: string }; // e.g., "30s" to "1/8000"
  description: string;
  image: string;
  specs?: {
    resolution: string;
    afPoints: number;
    video: string;
    weight: string;
  };
  hasTopLCD?: boolean;
}

export interface LensModel {
  id: string;
  name: string;
  focalLength: number | [number, number]; // Fixed or Zoom range
  maxAperture: number;
  minAperture: number;
  mount: "F" | "Z";
  description: string;
  recommendations?: {
    [key in SensorType]?: string;
  };
  specs?: {
    minFocus: string;
    filterSize: string;
    construction: string;
    weight: string;
  };
}

export enum SceneCategory {
  Outdoor = "Esterni",
  Indoor = "Interni",
  Studio = "Studio",
}

export enum LightingCondition {
  // Outdoor
  GoldenHour = "Golden Hour",
  BlueHour = "Blue Hour",
  HardLight = "Luce Dura (Mezzogiorno)",
  Overcast = "Cielo Coperto",
  Foggy = "Nebbia/Foschia",
  Night = "Notte Urbana",
  // Indoor
  WindowLight = "Luce da Finestra",
  Tungsten = "Luce Calda (Tungsteno)",
  Fluorescent = "Luce Fredda (Ufficio)",
  Mixed = "Luce Mista",
  Candlelight = "Luce di Candela",
}

export interface Scene {
  id: string;
  name: string;
  category: SceneCategory;
  condition: LightingCondition;
  baseBrightness: number; // 0-100
  image: string;
  description: string;
  tips: string;
  idealSettings?: {
    aperture: number;
    shutterSpeed: number;
    iso: number;
  };
}

export enum ShootingMode {
  Manual = "M",
  AperturePriority = "A",
  ShutterPriority = "S",
  Program = "P",
  Auto = "AUTO",
  AutoFlashOff = "Auto (Flash Off)",
  Scene = "SCENE",
  U1 = "U1",
  U2 = "U2",
}

export enum WhiteBalance {
  Auto = "Auto",
  Daylight = "Daylight",
  Cloudy = "Cloudy",
  Shade = "Shade",
  Tungsten = "Tungsten",
  Fluorescent = "Fluorescent",
  Flash = "Flash",
}

export enum MeteringMode {
  Matrix = "Matrix",
  CenterWeighted = "Center-Weighted",
  Spot = "Spot",
}

export enum FocusMode {
  AFS = "AF-S (Singolo)",
  AFC = "AF-C (Continuo)",
  MF = "Manuale",
}

export enum AFAreaMode {
  SinglePoint = "Punto Singolo",
  DynamicArea = "Area Dinamica / Gruppo",
  AutoArea = "Area Automatica",
}

export enum PictureControl {
  Standard = "Standard",
  Neutral = "Neutral",
  Vivid = "Vivid",
  Monochrome = "Monochrome",
  Portrait = "Portrait",
  Landscape = "Landscape",
}

export enum StudioBackdrop {
  White = "White",
  Black = "Black",
  Grey = "Grey",
  Blue = "Blue",
  Textured = "Textured",
}

export enum AppMode {
  Environment = "Environment",
  Studio = "Studio",
}

export enum StudioCategory {
  Fashion = "Fashion",
  StillLife = "Still Life",
}

export interface StudioScene {
  id: string;
  category: StudioCategory;
  name: string;
  image: string;
  description: string;
  tips: string;
  baseBrightness: number;
}

export interface StudioLight {
  id: string;
  brand: string;
  model: string;
  power: number; // in Joules/Ws
  guideNumber: number;
  description: string;
}

export interface StudioSettings {
  category: StudioCategory;
  selectedSceneId: string;
  selectedLightId: string;
  backdrop: StudioBackdrop;
  mainLightPower: number;
  rimLightPower: number;
  reflectorActive: boolean;
  reflectorType: "Silver" | "Gold" | "White";
}

export enum ReleaseMode {
  Single = "S",
  ContinuousLow = "CL",
  ContinuousHigh = "CH",
  Quiet = "Q",
  SelfTimer = "Self-Timer",
  Remote = "Remote",
  MirrorUp = "MUP",
}

export interface CameraSettings {
  aperture: number;
  shutterSpeed: number; // as fraction, e.g., 1/100 = 0.01
  iso: number;
  focalLength: number;
  whiteBalance: WhiteBalance;
  meteringMode: MeteringMode;
  focusMode: FocusMode;
  afAreaMode: AFAreaMode;
  pictureControl: PictureControl;
  exposureCompensation: number; // -3 to +3
  flashActive: boolean;
  flashPower: number; // 1 to 128 (as in 1/1 to 1/128)
  shootingMode: ShootingMode;
  releaseMode: ReleaseMode;
  scenePreset?: string;
}

export interface Photo {
  id: string;
  url: string;
  timestamp: string;
  settings: CameraSettings;
  camera: string;
  lens: string;
  scene: string;
  exif?: {
    resolution: string;
    firmware: string;
    serialNumber: string;
    location: string;
    fileSize: string;
    colorSpace: string;
  };
  analysis?: {
    composition: string;
    subject: string;
    lighting: string;
    style: string;
    technicalFeedback: string;
  };
}
