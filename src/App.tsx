/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Camera, 
  Settings2, 
  Image as ImageIcon, 
  Layers, 
  Maximize2, 
  Info,
  ChevronRight,
  ChevronLeft,
  Aperture,
  Clock,
  Zap,
  RotateCcw,
  Grid3X3,
  Focus,
  Plus,
  X,
  Upload,
  History,
  Sparkles,
  Trash2,
  Download,
  GraduationCap,
  Lock,
  Unlock,
  Square,
  VolumeX,
  Wifi,
  ArrowUpSquare,
  FileText
} from "lucide-react";
import { GoogleGenAI, Type } from "@google/genai";
import { generateManualPDF } from "./utils/pdfGenerator";
import { CAMERAS, LENSES, SCENES, STUDIO_SCENES, STUDIO_LIGHTS, APERTURES, SHUTTER_SPEEDS, ISOS, SCENE_PRESETS, RELEASE_MODES } from "./constants";
import { CameraModel, LensModel, Scene, CameraSettings, SensorType, ShootingMode, WhiteBalance, MeteringMode, FocusMode, AFAreaMode, PictureControl, AppMode, StudioBackdrop, StudioSettings, StudioCategory, StudioScene, StudioLight, SceneCategory, LightingCondition, Photo, ReleaseMode } from "./types";

export default function App() {
  // State
  const [appMode, setAppMode] = useState<AppMode>(AppMode.Environment);
  const [studioSettings, setStudioSettings] = useState<StudioSettings>({
    category: StudioCategory.Fashion,
    selectedSceneId: STUDIO_SCENES[0].id,
    selectedLightId: STUDIO_LIGHTS[0].id,
    backdrop: StudioBackdrop.White,
    mainLightPower: 80,
    rimLightPower: 40,
    reflectorActive: false,
    reflectorType: "Silver",
  });
  const [selectedCamera, setSelectedCamera] = useState<CameraModel>(CAMERAS[0]);
  const [selectedLens, setSelectedLens] = useState<LensModel>(LENSES[0]);
  const [selectedScene, setSelectedScene] = useState<Scene>(SCENES[0]);
  const [shootingMode, setShootingMode] = useState<ShootingMode>(ShootingMode.Manual);
  const [u1Settings, setU1Settings] = useState<CameraSettings | null>(null);
  const [u2Settings, setU2Settings] = useState<CameraSettings | null>(null);
  const [settings, setSettings] = useState<CameraSettings>({
    aperture: LENSES[0].maxAperture,
    shutterSpeed: 1/125,
    iso: 100,
    focalLength: typeof LENSES[0].focalLength === "number" ? LENSES[0].focalLength : LENSES[0].focalLength[0],
    whiteBalance: WhiteBalance.Auto,
    meteringMode: MeteringMode.Matrix,
    focusMode: FocusMode.AFS,
    afAreaMode: AFAreaMode.SinglePoint,
    pictureControl: PictureControl.Standard,
    exposureCompensation: 0,
    flashActive: false,
    flashPower: 1,
    shootingMode: ShootingMode.Manual,
    releaseMode: ReleaseMode.Single,
    scenePreset: "portrait",
  });
  const [showSettings, setShowSettings] = useState(true);
  const [isCapturing, setIsCapturing] = useState(false);
  const [focusDistance, setFocusDistance] = useState(1.0); // For Manual Focus
  const [exposureSimulation, setExposureSimulation] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [showLeftIndications, setShowLeftIndications] = useState(true);
  const [subjectDistance, setSubjectDistance] = useState(1.0); // 1.0 is default, < 1 is closer, > 1 is further
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const [activeFocusPoint, setActiveFocusPoint] = useState<{x: number, y: number}>({x: 2, y: 1}); // Default center for a 5x3 grid
  const [expandedInfo, setExpandedInfo] = useState<"camera" | "lens" | null>(null);
  const [customScenes, setCustomScenes] = useState<Scene[]>([]);
  const [customStudioScenes, setCustomStudioScenes] = useState<StudioScene[]>([]);
  const [showCustomSceneModal, setShowCustomSceneModal] = useState(false);
  const [newSceneForm, setNewSceneForm] = useState({ name: "", image: "" });
  const [aiAssistantEnabled, setAiAssistantEnabled] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<SceneCategory>(SceneCategory.Outdoor);
  const [viewfinderModeEnabled, setViewfinderModeEnabled] = useState(false);
  const [viewfinderFit, setViewfinderFit] = useState(false);
  const [galleryFit, setGalleryFit] = useState(false);
  const [showProFrame, setShowProFrame] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [showGallery, setShowGallery] = useState(false);
  const [showExposureGuide, setShowExposureGuide] = useState(false);
  const [showLiveHistogram, setShowLiveHistogram] = useState(false);
  const [masterclassTab, setMasterclassTab] = useState<"theory" | "ai-advice" | "challenges">("theory");
  const [adviceImage, setAdviceImage] = useState<string | null>(null);
  const [adviceSubject, setAdviceSubject] = useState<"people" | "objects" | "animals">("people");
  const [adviceTime, setAdviceTime] = useState("12:00");
  const [adviceScenario, setAdviceScenario] = useState<"outdoor" | "indoor">("outdoor");
  const [adviceResult, setAdviceResult] = useState<string | null>(null);
  const [isAdviceLoading, setIsAdviceLoading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isMirrorUp, setIsMirrorUp] = useState(false);
  const [timerCountdown, setTimerCountdown] = useState<number | null>(null);
  const [isReleaseDialLocked, setIsReleaseDialLocked] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [lastPhoto, setLastPhoto] = useState<Photo | null>(null);
  const [showFlash, setShowFlash] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const prevSettingsRef = React.useRef<CameraSettings>(settings);
  const prevShootingModeRef = React.useRef<ShootingMode>(shootingMode);
  const shutterSoundRef = React.useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    shutterSoundRef.current = new Audio("https://www.soundjay.com/buttons/sounds/button-10.mp3");
    shutterSoundRef.current.load();
  }, []);

  const allScenes = useMemo(() => [...SCENES, ...customScenes], [customScenes]);
  const allStudioScenes = useMemo(() => [...STUDIO_SCENES, ...customStudioScenes], [customStudioScenes]);

  const filteredScenes = useMemo(() => {
    return allScenes.filter(s => s.category === selectedCategory || !s.category); // !s.category for custom scenes
  }, [allScenes, selectedCategory]);

  const handleAddCustomScene = () => {
    if (!newSceneForm.name || !newSceneForm.image) return;
    
    if (appMode === AppMode.Studio) {
      const newStudioScene: StudioScene = {
        id: `custom-studio-${Date.now()}`,
        name: newSceneForm.name,
        image: newSceneForm.image,
        category: studioSettings.category,
        description: "Soggetto personalizzato caricato dall'utente.",
        tips: "Questo è un tuo soggetto personalizzato. Sperimenta con le luci dello studio!",
        baseBrightness: 12,
      };
      setCustomStudioScenes(prev => [...prev, newStudioScene]);
      setStudioSettings(prev => ({ ...prev, selectedSceneId: newStudioScene.id }));
    } else {
      const newScene: Scene = {
        id: `custom-${Date.now()}`,
        name: newSceneForm.name,
        image: newSceneForm.image,
        category: selectedCategory,
        condition: LightingCondition.WindowLight, // Default for custom
        baseBrightness: 12, // Default brightness for custom scenes
        description: "Scena personalizzata caricata dall'utente.",
        tips: "Questa è una tua scena personalizzata. Sperimenta con i parametri per trovare l'esposizione perfetta!",
        idealSettings: { aperture: 4.0, shutterSpeed: 1/125, iso: 400 } // Default ideal
      };
      setCustomScenes(prev => [...prev, newScene]);
      setSelectedScene(newScene);
    }
    
    setNewSceneForm({ name: "", image: "" });
    setShowCustomSceneModal(false);
  };

  const handleDeleteCustomScene = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomScenes(prev => {
      const updated = prev.filter(s => s.id !== id);
      if (selectedScene.id === id) {
        setSelectedScene(SCENES[0]);
      }
      return updated;
    });
  };

  const handleDeleteCustomStudioScene = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomStudioScenes(prev => {
      const updated = prev.filter(s => s.id !== id);
      if (studioSettings.selectedSceneId === id) {
        const firstDefault = STUDIO_SCENES.find(s => s.category === studioSettings.category) || STUDIO_SCENES[0];
        setStudioSettings(prevSettings => ({ ...prevSettings, selectedSceneId: firstDefault.id }));
      }
      return updated;
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setNewSceneForm(prev => ({ ...prev, image: result, name: prev.name || file.name.split('.')[0] }));
    };
    reader.readAsDataURL(file);
  };

  // Auto-Exposure Logic for A, S, P, AUTO, SCENE modes
  useEffect(() => {
    const prevSettings = prevSettingsRef.current;
    const prevShootingMode = prevShootingModeRef.current;
    
    // Update refs for next run
    prevSettingsRef.current = settings;
    prevShootingModeRef.current = shootingMode;

    if (shootingMode === ShootingMode.Manual) return;

    // Handle U1/U2 loading - only when mode changes
    if (shootingMode !== prevShootingMode) {
      if (shootingMode === ShootingMode.U1 && u1Settings) {
        setSettings(u1Settings);
        return;
      }
      if (shootingMode === ShootingMode.U2 && u2Settings) {
        setSettings(u2Settings);
        return;
      }
    }

    const targetEV = selectedScene.baseBrightness - settings.exposureCompensation;
    
    setSettings(prev => {
      let newSettings = { ...prev, shootingMode };
      const isoFactor = Math.log2(prev.iso / 100);

      // Detect what changed to handle "Shift" or "Priority"
      const apertureChanged = prev.aperture !== prevSettings.aperture;
      const shutterChanged = prev.shutterSpeed !== prevSettings.shutterSpeed;
      const isoChanged = prev.iso !== prevSettings.iso;
      const sceneChanged = selectedScene.id !== SCENES.find(s => s.id === prevSettings.shootingMode)?.id; // Simplified check

      if (shootingMode === ShootingMode.AperturePriority) {
        // Calculate shutter speed based on aperture and ISO
        const t = (prev.aperture ** 2) / Math.pow(2, targetEV + isoFactor);
        const closest = SHUTTER_SPEEDS.reduce((prevS, currS) => 
          Math.abs(currS.value - t) < Math.abs(prevS.value - t) ? currS : prevS
        );
        newSettings.shutterSpeed = closest.value;
      } 
      else if (shootingMode === ShootingMode.ShutterPriority) {
        // Calculate aperture based on shutter speed and ISO
        const n = Math.sqrt(prev.shutterSpeed * Math.pow(2, targetEV + isoFactor));
        const closest = APERTURES.filter(a => a >= selectedLens.maxAperture && a <= selectedLens.minAperture)
          .reduce((prevA, currA) => Math.abs(currA - n) < Math.abs(prevA - n) ? currA : prevA);
        newSettings.aperture = closest;
      }
      else if (shootingMode === ShootingMode.Program) {
        // Program Shift logic
        if (apertureChanged) {
          // User shifted aperture, adjust shutter
          const t = (prev.aperture ** 2) / Math.pow(2, targetEV + isoFactor);
          const closest = SHUTTER_SPEEDS.reduce((prevS, currS) => 
            Math.abs(currS.value - t) < Math.abs(prevS.value - t) ? currS : prevS
          );
          newSettings.shutterSpeed = closest.value;
        } else if (shutterChanged) {
          // User shifted shutter, adjust aperture
          const n = Math.sqrt(prev.shutterSpeed * Math.pow(2, targetEV + isoFactor));
          const closest = APERTURES.filter(a => a >= selectedLens.maxAperture && a <= selectedLens.minAperture)
            .reduce((prevA, currA) => Math.abs(currA - n) < Math.abs(prevA - n) ? currA : prevA);
          newSettings.aperture = closest;
        } else if (shootingMode !== prevShootingMode || isoChanged) {
          // Initial entry or ISO change: reset to balanced pair
          const balancedAperture = 5.6;
          const t = (balancedAperture ** 2) / Math.pow(2, targetEV + isoFactor);
          const closestShutter = SHUTTER_SPEEDS.reduce((prevS, currS) => 
            Math.abs(currS.value - t) < Math.abs(prevS.value - t) ? currS : prevS
          );
          newSettings.aperture = Math.max(selectedLens.maxAperture, balancedAperture);
          newSettings.shutterSpeed = closestShutter.value;
        }
      }
      else if (shootingMode === ShootingMode.Auto || shootingMode === ShootingMode.AutoFlashOff) {
        const autoIso = targetEV < 8 ? 800 : 100;
        const autoAperture = targetEV < 8 ? selectedLens.maxAperture : 8.0;
        const currentIsoFactor = Math.log2(autoIso / 100);
        const t = (autoAperture ** 2) / Math.pow(2, targetEV + currentIsoFactor);
        const closestShutter = SHUTTER_SPEEDS.reduce((prevS, currS) => 
          Math.abs(currS.value - t) < Math.abs(prevS.value - t) ? currS : prevS
        );
        
        newSettings.iso = autoIso;
        newSettings.aperture = autoAperture;
        newSettings.shutterSpeed = closestShutter.value;
        newSettings.whiteBalance = WhiteBalance.Auto;
        newSettings.focusMode = FocusMode.AFC;
        newSettings.afAreaMode = AFAreaMode.AutoArea;
        newSettings.flashActive = shootingMode === ShootingMode.Auto && targetEV < 6;
      }
      else if (shootingMode === ShootingMode.Scene && settings.scenePreset) {
        const preset = SCENE_PRESETS.find(p => p.id === settings.scenePreset);
        if (preset) {
          newSettings.aperture = Math.max(selectedLens.maxAperture, preset.aperture);
          newSettings.shutterSpeed = preset.shutterSpeed;
          newSettings.iso = preset.iso;
          newSettings.focusMode = preset.focusMode;
          newSettings.afAreaMode = preset.afAreaMode;
        }
      }

      return newSettings;
    });
  }, [shootingMode, selectedScene.id, settings.exposureCompensation, settings.aperture, settings.shutterSpeed, settings.iso, u1Settings, u2Settings, settings.scenePreset]);

  // Simulation Logic
  useEffect(() => {
    const minAperture = selectedLens.maxAperture;
    setSettings(prev => ({
      ...prev,
      aperture: Math.max(prev.aperture, minAperture),
      focalLength: typeof selectedLens.focalLength === "number" ? selectedLens.focalLength : selectedLens.focalLength[0],
    }));
  }, [selectedCamera, selectedLens]);

  // Simulation Logic
  const selectedStudioScene = useMemo(() => {
    return allStudioScenes.find(s => s.id === studioSettings.selectedSceneId) || allStudioScenes[0];
  }, [studioSettings.selectedSceneId, allStudioScenes]);

  const selectedStudioLight = useMemo(() => {
    return STUDIO_LIGHTS.find(l => l.id === studioSettings.selectedLightId) || STUDIO_LIGHTS[0];
  }, [studioSettings.selectedLightId]);

  const exposureValue = useMemo(() => {
    // EV = log2(N^2 / t) where N is aperture, t is shutter speed
    // We also factor in ISO: EV_iso = EV_100 + log2(ISO / 100)
    const ev = Math.log2((settings.aperture ** 2) / settings.shutterSpeed);
    const isoFactor = Math.log2(settings.iso / 100);
    return ev - isoFactor;
  }, [settings]);

  const exposureTriangleStatus = useMemo(() => {
    if (!selectedScene.idealSettings) return null;
    
    const ideal = selectedScene.idealSettings;
    const current = {
      aperture: settings.aperture,
      shutterSpeed: settings.shutterSpeed,
      iso: settings.iso
    };

    // Calculate "perfection" score (0-100)
    // We compare stops difference
    const apertureStops = Math.abs(Math.log2(current.aperture / ideal.aperture)) * 2; // Aperture stops are squared in EV
    const shutterStops = Math.abs(Math.log2(current.shutterSpeed / ideal.shutterSpeed));
    const isoStops = Math.abs(Math.log2(current.iso / ideal.iso));

    const totalDiff = apertureStops + shutterStops + isoStops;
    const score = Math.max(0, 100 - (totalDiff * 15));

    let status = "Incompleto";
    let color = "text-gray-400";
    let suggestion = "";

    if (score > 90) {
      status = "Perfetto";
      color = "text-emerald-500";
      suggestion = "Il triangolo dell'esposizione è bilanciato correttamente per questa scena.";
    } else if (score > 70) {
      status = "Buono";
      color = "text-blue-500";
      suggestion = "Sei vicino all'esposizione ideale. Piccoli aggiustamenti potrebbero migliorare la nitidezza o il rumore.";
    } else if (score > 40) {
      status = "Migliorabile";
      color = "text-amber-500";
      suggestion = "L'esposizione è accettabile ma non ottimale per le caratteristiche di questa scena.";
    } else {
      status = "Sbilanciato";
      color = "text-rose-500";
      suggestion = "I settaggi sono molto distanti da quelli consigliati per questo tipo di luce.";
    }

    // Specific suggestions
    const specificSuggestions: string[] = [];
    if (Math.abs(apertureStops) > 1) {
      specificSuggestions.push(current.aperture > ideal.aperture ? "Chiudi il diaframma per più profondità" : "Apri il diaframma per più luce/sfocato");
    }
    if (Math.abs(shutterStops) > 1) {
      specificSuggestions.push(current.shutterSpeed > ideal.shutterSpeed ? "Usa un tempo più lento per catturare più luce" : "Usa un tempo più rapido per evitare il mosso");
    }
    if (Math.abs(isoStops) > 1) {
      specificSuggestions.push(current.iso > ideal.iso ? "Abbassa gli ISO per ridurre il rumore" : "Alza gli ISO per compensare la scarsa luce");
    }

    return { score, status, color, suggestion, specificSuggestions };
  }, [settings, selectedScene]);

  // Brightness calculation relative to scene
  const cropFactor = useMemo(() => {
    return selectedCamera.sensor === SensorType.APSC ? 1.5 : 1.0;
  }, [selectedCamera]);

  const effectiveFocalLength = useMemo(() => {
    return settings.focalLength * cropFactor;
  }, [settings.focalLength, cropFactor]);

  const zoomFactor = useMemo(() => {
    if (!viewfinderModeEnabled) {
      return (1 + (settings.focalLength / 1000)) * (1 / subjectDistance);
    }
    // Realistic FOV simulation: 50mm is baseline (1.0x)
    // We add a base scale of 1.2 to ensure the image covers the container at wide angles
    return (effectiveFocalLength / 50) * (1 / subjectDistance) * 1.2;
  }, [viewfinderModeEnabled, effectiveFocalLength, settings.focalLength, subjectDistance]);

  const exposureStatus = useMemo(() => {
    let visualBrightness = 0;
    let meterBrightness = 0;

    if (appMode === AppMode.Studio) {
      // In studio, the base brightness is determined by the lights
      const lightPowerFactor = Math.log2(selectedStudioLight.power / 500); // Normalized to 500Ws
      const studioBaseEV = Math.log2(studioSettings.mainLightPower / 100) + selectedStudioScene.baseBrightness + lightPowerFactor;
      const reflectorBonus = studioSettings.reflectorActive ? 0.5 : 0;
      const diff = (studioBaseEV + reflectorBonus) - exposureValue;
      visualBrightness = Math.pow(2, diff);
      meterBrightness = visualBrightness; // In studio, meter matches visual for now
    } else {
      // Environment mode
      const visualDiff = selectedScene.baseBrightness - exposureValue;
      const meterDiff = (selectedScene.baseBrightness - settings.exposureCompensation) - exposureValue;
      
      visualBrightness = Math.pow(2, visualDiff);
      meterBrightness = Math.pow(2, meterDiff);
    }

    // Flash Logic (affects both)
    if (settings.flashActive) {
      const flashEVBonus = Math.log2(1 / settings.flashPower) + 3; 
      const apertureFactor = Math.log2(8 / settings.aperture); 
      const totalFlashBonus = Math.max(0, flashEVBonus + apertureFactor);
      const flashVisualBonus = (totalFlashBonus * 0.2);
      visualBrightness += flashVisualBonus;
      meterBrightness += flashVisualBonus;
    }

    return { visualBrightness, meterBrightness };
  }, [exposureValue, selectedScene, appMode, studioSettings, selectedStudioScene, selectedStudioLight, settings.flashActive, settings.flashPower, settings.aperture, settings.exposureCompensation]);

  const brightness = exposureStatus.visualBrightness;
  const meterBrightness = exposureStatus.meterBrightness;

  const Histogram = ({ brightness, meterBrightness }: { brightness: number, meterBrightness: number }) => {
    const points = useMemo(() => {
      const p = [];
      const peak = Math.min(100, Math.max(0, (Math.log2(brightness) + 2) * 25)); // Map brightness to 0-100
      for (let i = 0; i <= 100; i += 4) {
        const dist = Math.abs(i - peak);
        const height = Math.max(10, 80 - dist * 1.5 + Math.random() * 10);
        p.push(height);
      }
      return p;
    }, [brightness]);

    return (
      <div className="space-y-1">
        <div className="flex justify-between text-[8px] text-zinc-600 uppercase font-bold px-1">
          <span>Shadows</span>
          <span>Midtones</span>
          <span>Highlights</span>
        </div>
        <div className="h-10 w-full bg-black/60 rounded-lg border border-white/10 flex items-end gap-[1px] px-1 overflow-hidden">
          {points.map((h, i) => (
            <div 
              key={i} 
              className={`flex-1 rounded-t-[1px] transition-all duration-500 ${
                brightness > 2 ? 'bg-red-500/40' : brightness < 0.2 ? 'bg-blue-500/40' : 'bg-yellow-500/40'
              }`} 
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
        <ExposureMeter meterBrightness={meterBrightness} />
      </div>
    );
  };

  const ExposureMeter = ({ meterBrightness }: { meterBrightness: number }) => {
    const evDiff = Math.log2(meterBrightness);
    const clampedDiff = Math.min(3, Math.max(-3, evDiff));
    
    return (
      <div className="flex flex-col items-center gap-1 py-1">
        <div className="flex items-center gap-0 w-full px-1">
          {Array.from({ length: 25 }).map((_, i) => {
            const val = (i - 12) / 4; // -3 to 3 in 0.25 steps
            const isMain = val % 1 === 0;
            return (
              <div key={i} className="flex-1 flex flex-col items-center">
                <div className={`w-[1px] ${isMain ? 'bg-zinc-400 h-2' : 'bg-zinc-700 h-1'}`} />
              </div>
            );
          })}
        </div>
        <div className="relative w-full h-0 px-1">
          <motion.div 
            animate={{ left: `${50 + (clampedDiff * 16.6)}%` }}
            className="absolute top-[-10px] w-1 h-2 bg-yellow-500 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.5)] -translate-x-1/2"
          />
        </div>
      </div>
    );
  };

  const TopLCD = ({ settings, camera, exposureValue, selectedScene }: { settings: CameraSettings, camera: CameraModel, exposureValue: number, selectedScene: Scene }) => {
    if (!camera.hasTopLCD) return null;
    
    return (
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-900/90 backdrop-blur border border-zinc-800 rounded-md p-2 shadow-2xl font-mono text-zinc-400 flex flex-col gap-1 w-44 select-none pointer-events-auto"
      >
        <div className="flex justify-between items-center border-b border-zinc-800 pb-1">
          <span className="text-[7px] uppercase font-bold tracking-widest text-zinc-500">Nikon Status LCD</span>
          <div className="flex gap-1">
            <div className={`w-1 h-1 rounded-full ${settings.flashActive ? 'bg-yellow-500' : 'bg-zinc-800'}`} />
            <div className="w-1 h-1 rounded-full bg-green-500" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <div className="flex flex-col">
            <span className="text-[8px] text-zinc-600">SS</span>
            <span className="text-xs font-bold text-zinc-200">
              {settings.shutterSpeed < 1 ? `1/${Math.round(1/settings.shutterSpeed)}` : `${settings.shutterSpeed}"`}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[8px] text-zinc-600">F</span>
            <span className="text-xs font-bold text-zinc-200">{settings.aperture}</span>
          </div>
        </div>
        <div className="flex justify-between items-end mt-0.5">
          <div className="flex flex-col">
            <span className="text-[7px] text-zinc-600">ISO</span>
            <span className="text-[10px] font-bold text-zinc-300">{settings.iso}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[7px] text-zinc-600">WB</span>
            <span className="text-[9px] font-bold text-zinc-300 uppercase">{settings.whiteBalance}</span>
          </div>
        </div>
        <div className="mt-0.5 pt-0.5 border-t border-zinc-800 flex justify-between items-center">
          <span className="text-[7px] text-zinc-600">+/-</span>
          <span className={`text-[9px] font-bold ${settings.exposureCompensation !== 0 ? 'text-yellow-500' : 'text-zinc-500'}`}>
            {settings.exposureCompensation > 0 ? '+' : ''}{settings.exposureCompensation.toFixed(1)}
          </span>
        </div>
      </motion.div>
    );
  };

  // Depth of Field (Blur) calculation
  const blurAmount = useMemo(() => {
    // DOF is affected by:
    // 1. Aperture (wider = shallower DOF = more blur)
    // 2. Focal length (longer = shallower DOF = more blur)
    // 3. Sensor size (Full frame has shallower DOF than APS-C at same effective focal length)
    
    // Advanced DOF calculation:
    // 1. Distance factor: closer subjects = shallower DOF
    const distanceFactor = Math.max(0.1, subjectDistance);
    const focalLengthFactor = Math.pow(settings.focalLength / 50, 2); // Squared relationship
    const sensorFactor = selectedCamera.sensor === SensorType.FullFrame ? 1.5 : 1.0;
    const apertureFactor = (selectedLens.minAperture - settings.aperture) / selectedLens.minAperture;
    
    // Base blur for the background
    const baseBlur = Math.max(0, (apertureFactor * 30 * focalLengthFactor * sensorFactor * (1 / distanceFactor)));
    
    // Manual Focus Error
    let focusError = 0;
    if (settings.focusMode === FocusMode.MF) {
      // If MF, the blur depends on how far the focusDistance is from the subjectDistance
      focusError = Math.abs(focusDistance - subjectDistance) * 50; // Scaled for visual effect
    }
    
    return baseBlur + focusError;
  }, [settings, selectedLens, selectedCamera, focusDistance, subjectDistance]);

  // Vignetting simulation
  const vignettingAmount = useMemo(() => {
    // Vignetting is stronger at wide apertures
    const apertureFactor = (selectedLens.minAperture - settings.aperture) / selectedLens.minAperture;
    return Math.max(0, apertureFactor * 0.4);
  }, [settings.aperture, selectedLens]);

  // ISO Noise simulation
  const noiseOpacity = useMemo(() => {
    const isBoost = settings.iso > selectedCamera.isoRange.max;
    const baseNoise = (settings.iso / selectedCamera.isoRange.max) * 0.4;
    return Math.min(0.8, isBoost ? baseNoise * 1.5 : baseNoise);
  }, [settings, selectedCamera]);

  // Dynamic ISO list for the current camera
  const availableIsos = useMemo(() => {
    const baseIsos = ISOS.filter(iso => iso >= selectedCamera.isoRange.min && iso <= selectedCamera.isoRange.max);
    
    // Add boost values if they exist
    const boostIsos: number[] = [];
    if (selectedCamera.isoRange.boostMax) {
      let currentBoost = selectedCamera.isoRange.max;
      while (currentBoost < selectedCamera.isoRange.boostMax) {
        currentBoost *= 2;
        if (currentBoost <= selectedCamera.isoRange.boostMax) {
          boostIsos.push(currentBoost);
        }
      }
    }
    
    return [...baseIsos, ...boostIsos];
  }, [selectedCamera]);

  const analyzePhoto = async (photoId: string, imageUrl: string, currentSettings: CameraSettings) => {
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Fetch image and convert to base64
      const imageResp = await fetch(imageUrl);
      const blob = await imageResp.blob();
      const base64Data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(blob);
      });

      const prompt = `Analizza questa fotografia scattata con un simulatore Nikon. 
      Parametri tecnici usati: Apertura f/${currentSettings.aperture}, Tempo ${currentSettings.shutterSpeed}s, ISO ${currentSettings.iso}, Focale ${currentSettings.focalLength}mm.
      
      Fornisci un'analisi dettagliata in formato JSON con i seguenti campi:
      - composition: Descrivi la composizione (es. regola dei terzi, linee guida, panorama, ritratto).
      - subject: Identifica il soggetto principale (es. donna singola, gruppo in un prato, paesaggio montano).
      - lighting: Descrivi la qualità della luce (es. morbida, dura, naturale, artificiale).
      - style: Definisci lo stile fotografico (es. editoriale, street, naturalistico).
      - technicalFeedback: Fornisci un feedback tecnico basato sui parametri usati (es. "L'apertura f/1.8 ha creato un ottimo bokeh sul soggetto").
      
      Rispondi solo in italiano.`;

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: prompt },
              { inlineData: { mimeType: "image/jpeg", data: base64Data } }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              composition: { type: Type.STRING },
              subject: { type: Type.STRING },
              lighting: { type: Type.STRING },
              style: { type: Type.STRING },
              technicalFeedback: { type: Type.STRING }
            },
            required: ["composition", "subject", "lighting", "style", "technicalFeedback"]
          }
        }
      });

      const analysis = JSON.parse(result.text);
      
      setPhotos(prev => prev.map(p => 
        p.id === photoId ? { ...p, analysis } : p
      ));
      
      if (selectedPhoto?.id === photoId) {
        setSelectedPhoto(prev => prev ? { ...prev, analysis } : null);
      }
    } catch (error) {
      console.error("AI Analysis failed:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGetAdvice = async () => {
    if (!adviceImage) return;
    setIsAdviceLoading(true);
    setAdviceResult(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const model = "gemini-3-flash-preview";

      const prompt = `Agisci come un Master Photographer Nikon. 
      Analizza questa foto reale caricata dall'utente che rappresenta lo scenario in cui andrà a scattare.
      
      Dati forniti dall'utente:
      - Soggetto: ${adviceSubject}
      - Orario previsto: ${adviceTime}
      - Ambiente: ${adviceScenario}
      - Attrezzatura: Nikon ${selectedCamera.name} con obiettivo ${selectedLens.name}
      
      In base alla luce, ai colori e alla composizione della foto caricata, fornisci:
      1. Valutazione della luce (es. dura, morbida, controluce).
      2. Impostazioni consigliate (Apertura, Otturatore, ISO, Bilanciamento del Bianco).
      3. Consigli creativi specifici per il soggetto scelto (${adviceSubject}).
      4. Un consiglio specifico per l'attrezzatura utilizzata (${selectedCamera.name} + ${selectedLens.name}).
      
      Rispondi in modo professionale ma accessibile, usando un tono da Academy Nikon. Usa il grassetto per i parametri chiave.`;

      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: adviceImage.split(",")[1],
                },
              },
            ],
          },
        ],
      });

      setAdviceResult(response.text || "Spiacente, non sono riuscito a generare un consiglio.");
    } catch (error) {
      console.error("AI Advice Error:", error);
      setAdviceResult("Errore durante l'analisi. Riprova più tardi.");
    } finally {
      setIsAdviceLoading(false);
    }
  };

  const handleAdviceImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAdviceImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCapture = () => {
    if (isCapturing) return;

    const playShutterSound = () => {
      if (shutterSoundRef.current) {
        shutterSoundRef.current.currentTime = 0;
        shutterSoundRef.current.play().catch(e => console.log("Audio play failed:", e));
      }
    };

    const executeCapture = () => {
      setIsCapturing(true);
      setShowFlash(true);
      setShowToast(true);
      playShutterSound();
      
      const newPhoto: Photo = {
        id: Math.random().toString(36).substr(2, 9),
        url: appMode === AppMode.Studio ? selectedStudioScene.image : selectedScene.image,
        timestamp: new Date().toLocaleString('it-IT'),
        settings: { ...settings },
        camera: selectedCamera.name,
        lens: selectedLens.name,
        scene: appMode === AppMode.Studio ? selectedStudioScene.name : selectedScene.name,
        exif: {
          resolution: selectedCamera.specs?.resolution || "24.2 MP",
          firmware: "v1.02",
          serialNumber: "6008421",
          location: appMode === AppMode.Studio ? "Studio Nikon Academy" : `Outdoor: ${selectedScene.name}`,
          fileSize: `${(Math.random() * 5 + 15).toFixed(1)} MB`,
          colorSpace: "sRGB"
        }
      };

      setPhotos(prev => [newPhoto, ...prev]);
      setLastPhoto(newPhoto);
      
      // Auto-download if requested (simulating 'saving to local')
      const link = document.createElement('a');
      link.href = newPhoto.url;
      link.download = `nikon-pro-sim-${newPhoto.id}.jpg`;
      // link.click(); // We won't auto-download every shot to avoid spam, but we'll show the thumbnail

      // Trigger AI analysis
      analyzePhoto(newPhoto.id, newPhoto.url, newPhoto.settings);

      setTimeout(() => {
        setIsCapturing(false);
        setShowFlash(false);
      }, 150);

      setTimeout(() => {
        setShowToast(false);
      }, 2000);
    };

    // Handle Release Modes
    if (settings.releaseMode === ReleaseMode.Single || !settings.releaseMode) {
      executeCapture();
      return;
    }

    if (settings.releaseMode === ReleaseMode.SelfTimer) {
      if (timerCountdown !== null) return; // Already counting
      setTimerCountdown(10);
      const interval = setInterval(() => {
        setTimerCountdown(prev => {
          if (prev === 1) {
            clearInterval(interval);
            executeCapture();
            return null;
          }
          return prev ? prev - 1 : null;
        });
      }, 1000);
      return;
    }

    if (settings.releaseMode === ReleaseMode.MirrorUp) {
      if (!isMirrorUp) {
        setIsMirrorUp(true);
        // Visual feedback for mirror up (maybe a slight dimming or sound)
        return;
      } else {
        setIsMirrorUp(false);
        executeCapture();
        return;
      }
    }

    if (settings.releaseMode === ReleaseMode.ContinuousHigh || settings.releaseMode === ReleaseMode.ContinuousLow) {
      const burstCount = settings.releaseMode === ReleaseMode.ContinuousHigh ? 6 : 3;
      const interval = settings.releaseMode === ReleaseMode.ContinuousHigh ? 150 : 300;
      
      let count = 0;
      const burstInterval = setInterval(() => {
        executeCapture();
        count++;
        if (count >= burstCount) clearInterval(burstInterval);
      }, interval);
      return;
    }

    // Default: Single, Quiet, Remote
    executeCapture();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && hasStarted && !showGallery) {
        e.preventDefault();
        handleCapture();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasStarted, showGallery, handleCapture]);

  const resetSettings = () => {
    setSettings({
      aperture: selectedLens.maxAperture,
      shutterSpeed: 1/125,
      iso: 100,
      focalLength: typeof selectedLens.focalLength === "number" ? selectedLens.focalLength : selectedLens.focalLength[0],
      whiteBalance: WhiteBalance.Auto,
      meteringMode: MeteringMode.Matrix,
      focusMode: FocusMode.AFS,
      afAreaMode: AFAreaMode.SinglePoint,
      pictureControl: PictureControl.Standard,
      exposureCompensation: 0,
      flashActive: false,
      flashPower: 1,
      shootingMode: ShootingMode.Manual,
      releaseMode: ReleaseMode.Single,
    });
  };

  // Visual Filters Logic
  const visualFilters = useMemo(() => {
    let tint = "";
    let saturation = 1;
    let contrast = 1;
    let brightnessReflector = 1;

    // White Balance
    switch (settings.whiteBalance) {
      case WhiteBalance.Tungsten: tint = "sepia(0.3) hue-rotate(180deg)"; break; // Blue tint
      case WhiteBalance.Daylight: tint = "sepia(0.1) hue-rotate(10deg)"; break; // Warm tint
      case WhiteBalance.Cloudy: tint = "sepia(0.2) hue-rotate(20deg)"; break; // Warmer
      case WhiteBalance.Fluorescent: tint = "hue-rotate(90deg) saturate(1.2)"; break; // Purple/Green tint
      case WhiteBalance.Shade: tint = "sepia(0.3) hue-rotate(30deg)"; break; // Very warm
    }

    // Picture Control
    switch (settings.pictureControl) {
      case PictureControl.Vivid: saturation = 1.5; contrast = 1.2; break;
      case PictureControl.Monochrome: saturation = 0; contrast = 1.1; break;
      case PictureControl.Portrait: saturation = 1.1; contrast = 0.9; break;
      case PictureControl.Landscape: saturation = 1.3; contrast = 1.1; break;
      case PictureControl.Neutral: saturation = 0.8; contrast = 0.9; break;
    }

    // Studio Reflector Effect
    if (appMode === AppMode.Studio && studioSettings.reflectorActive) {
      if (studioSettings.reflectorType === "Gold") {
        tint += " sepia(0.15)";
        brightnessReflector = 1.1;
      }
      if (studioSettings.reflectorType === "Silver") {
        brightnessReflector = 1.15;
        contrast *= 1.05;
      }
      if (studioSettings.reflectorType === "White") {
        brightnessReflector = 1.05;
      }
    }

    return `${tint} saturate(${saturation}) contrast(${contrast}) brightness(${brightnessReflector})`;
  }, [settings.whiteBalance, settings.pictureControl, appMode, studioSettings]);

  if (!hasStarted) {
    return (
      <div className="fixed inset-0 bg-black z-[100] flex flex-col items-center justify-center overflow-hidden">
        {/* Background Atmosphere */}
        <div className="absolute inset-0 opacity-40">
          <img 
            src="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?q=80&w=1920&auto=format&fit=crop" 
            alt="Camera Background"
            className="w-full h-full object-cover scale-110 blur-sm"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
        </div>

        {/* Content */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="relative z-10 text-center px-6 max-w-4xl"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="mb-4 inline-block"
          >
            <div className="flex items-center gap-3 px-4 py-1.5 bg-yellow-500/10 border border-yellow-500/20 rounded-full mb-8">
              <Sparkles className="w-4 h-4 text-yellow-500" />
              <span className="text-yellow-500 text-[10px] font-bold uppercase tracking-[0.2em]">Professional Training Platform</span>
            </div>
          </motion.div>

          <h1 className="text-6xl md:text-8xl font-bold text-white tracking-tighter mb-6 leading-[0.9]">
            NIKON PRO<br />
            <span className="text-yellow-500">SIMULATOR</span><br />
            ACADEMY
          </h1>

          <p className="text-zinc-400 text-lg md:text-xl max-w-2xl mx-auto mb-12 font-light leading-relaxed">
            L'esperienza definitiva per padroneggiare la fotografia professionale. 
            Simulazioni high-end, ottiche leggendarie e consigli guidati dall'intelligenza artificiale.
          </p>

          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <button
              onClick={() => {
                setHasStarted(true);
                // Unlock audio for Mac/Safari
                if (shutterSoundRef.current) {
                  shutterSoundRef.current.play().then(() => {
                    shutterSoundRef.current!.pause();
                    shutterSoundRef.current!.currentTime = 0;
                  }).catch(() => {});
                }
              }}
              className="group relative px-12 py-5 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-2xl transition-all flex items-center gap-3 overflow-hidden shadow-[0_0_40px_rgba(234,179,8,0.3)]"
            >
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 skew-x-12" />
              <span className="relative uppercase tracking-widest text-sm">Inizia l'Esperienza</span>
              <ChevronRight className="w-5 h-5 relative group-hover:translate-x-1 transition-transform" />
            </button>

            <div className="flex items-center gap-8 text-zinc-500">
              <div className="flex flex-col items-center">
                <span className="text-white font-bold text-xl">100%</span>
                <span className="text-[10px] uppercase tracking-wider">Realismo</span>
              </div>
              <div className="w-px h-8 bg-zinc-800" />
              <div className="flex flex-col items-center">
                <span className="text-white font-bold text-xl">AI</span>
                <span className="text-[10px] uppercase tracking-wider">Powered</span>
              </div>
              <div className="w-px h-8 bg-zinc-800" />
              <div className="flex flex-col items-center">
                <span className="text-white font-bold text-xl">4K</span>
                <span className="text-[10px] uppercase tracking-wider">Visuals</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Footer info */}
        <div className="absolute bottom-12 left-12 right-12 flex flex-col md:flex-row justify-between items-center md:items-end border-t border-white/10 pt-8 gap-6 md:gap-0">
          <div className="flex flex-col gap-1 items-center md:items-start">
            <span className="text-white/40 text-[10px] uppercase tracking-widest font-bold">Developed for</span>
            <span className="text-white text-sm font-bold tracking-tighter italic">Professional Photographers</span>
          </div>
          
          <div className="flex flex-col gap-1 items-center">
            <span className="text-white/40 text-[10px] uppercase tracking-widest font-bold">Credits</span>
            <div className="flex flex-col items-center">
              <span className="text-white text-[11px] font-medium tracking-tight">created by cosmopolitangancy</span>
              <a href="https://www.cosmopolitanagency.it" target="_blank" rel="noopener noreferrer" className="text-yellow-500 text-[10px] hover:underline">www.cosmopolitanagency.it</a>
              <span className="text-white/60 text-[10px]">+ 39 333 5964 357</span>
            </div>
          </div>

          <div className="text-center md:text-right flex flex-col gap-1 items-center md:items-end">
            <span className="text-white/40 text-[10px] uppercase tracking-widest font-bold">Version</span>
            <span className="text-white text-sm font-mono tracking-tighter">2.5.0-PRO</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-yellow-500/30">
      {/* Top Header */}
      <header className="h-16 border-b border-white/5 flex items-center justify-between px-6 bg-black/40 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center shadow-lg shadow-yellow-500/20">
            <Camera className="text-black w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">NIKON PRO SIMULATOR ACADEMY</h1>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">Master the Art of Light</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-6 px-4 py-2 bg-white/5 rounded-full border border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-500 font-bold uppercase">Body</span>
              <span className="text-xs font-medium text-yellow-500">{selectedCamera.name}</span>
            </div>
            <div className="w-px h-4 bg-white/10" />
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-zinc-500 font-bold uppercase">Lens</span>
              <span className="text-xs font-medium text-yellow-500">{selectedLens.name}</span>
            </div>
          </div>
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <Settings2 className={`w-5 h-5 ${showSettings ? 'text-yellow-500' : 'text-zinc-400'}`} />
          </button>
        </div>
      </header>

      <main className="flex flex-col lg:flex-row h-[calc(100vh-64px)] overflow-hidden">
        {/* Viewfinder Area */}
        <div className="flex-1 relative bg-black flex items-center justify-center p-4 lg:p-8">
          <div className="relative w-full max-w-5xl aspect-[3/2] rounded-2xl overflow-hidden shadow-2xl border border-white/10 group">
            {/* The "Sensor" / Image */}
            <div className="absolute inset-0 bg-zinc-900">
                {/* Visual Flash Effect */}
                <AnimatePresence>
                  {showFlash && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-white z-[60]"
                    />
                  )}
                </AnimatePresence>
                {/* Studio Backdrop */}
                {appMode === AppMode.Studio && (
                  <div 
                    className="absolute inset-0 transition-colors duration-500"
                    style={{ 
                      backgroundColor: studioSettings.backdrop === StudioBackdrop.White ? '#f0f0f0' : 
                                       studioSettings.backdrop === StudioBackdrop.Black ? '#050505' :
                                       studioSettings.backdrop === StudioBackdrop.Grey ? '#444' :
                                       studioSettings.backdrop === StudioBackdrop.Blue ? '#1a2a4a' : '#222'
                    }}
                  />
                )}

                <div 
                  className={`absolute inset-0 ${viewfinderFit ? 'bg-contain' : 'bg-cover'} bg-no-repeat bg-center transition-all duration-500`}
                  style={{ 
                    backgroundImage: `url(${appMode === AppMode.Studio ? selectedStudioScene.image : selectedScene.image})`,
                    filter: `brightness(${exposureSimulation ? brightness : 1}) blur(${blurAmount}px) ${visualFilters}`,
                    transform: `scale(${zoomFactor})`,
                    opacity: appMode === AppMode.Studio ? 0.3 : 1, // Background is more subtle in studio
                    boxShadow: `inset 0 0 ${vignettingAmount * 200}px rgba(0,0,0,${vignettingAmount})`
                  }}
                />
              
                <div 
                  className={`absolute inset-0 ${viewfinderFit ? 'bg-contain' : 'bg-cover'} bg-no-repeat bg-center transition-all duration-500 mix-blend-normal`}
                  style={{ 
                    backgroundImage: `url(${appMode === AppMode.Studio ? selectedStudioScene.image : selectedScene.image})`,
                    filter: `brightness(${exposureSimulation ? brightness : 1}) ${visualFilters}`,
                    clipPath: settings.afAreaMode === AFAreaMode.AutoArea 
                      ? 'none' 
                      : `circle(${
                          settings.afAreaMode === AFAreaMode.DynamicArea 
                            ? Math.max(25, 50 - blurAmount) 
                            : Math.max(15, 40 - blurAmount)
                        }% at ${10 + activeFocusPoint.x * 20}% ${20 + activeFocusPoint.y * 30}%)`,
                    transform: `scale(${zoomFactor})`,
                    boxShadow: `inset 0 0 ${vignettingAmount * 200}px rgba(0,0,0,${vignettingAmount})`
                  }}
                />

              {/* Viewfinder Controls Overlay */}
              <div className="absolute top-4 right-4 flex flex-col gap-2 z-50 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => setShowLiveHistogram(!showLiveHistogram)}
                  className={`p-2 backdrop-blur-md border border-white/10 rounded-full transition-all ${showLiveHistogram ? 'bg-yellow-500 text-black' : 'bg-black/50 text-white hover:bg-white/10'}`}
                  title="Live Histogram"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setViewfinderFit(!viewfinderFit)}
                  className={`p-2 backdrop-blur-md border border-white/10 rounded-full transition-all ${viewfinderFit ? 'bg-yellow-500 text-black' : 'bg-black/50 text-white hover:bg-white/10'}`}
                  title={viewfinderFit ? "Fill Screen (Crop)" : "Fit Screen (Full Image)"}
                >
                  {viewfinderFit ? <Maximize2 className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
                </button>
                <button 
                  onClick={() => setShowGrid(!showGrid)}
                  className={`p-2 backdrop-blur-md border border-white/10 rounded-full transition-all ${showGrid ? 'bg-yellow-500 text-black' : 'bg-black/50 text-white hover:bg-white/10'}`}
                  title="Toggle Grid"
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
              </div>

              {/* Live Histogram Overlay */}
              {showLiveHistogram && (
                <div className="absolute bottom-20 right-4 w-48 p-2 bg-black/40 backdrop-blur-md rounded-xl border border-white/10 pointer-events-none">
                  <Histogram brightness={brightness} meterBrightness={meterBrightness} />
                </div>
              )}

              {/* Focus Points Grid */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="grid grid-cols-5 grid-rows-3 gap-24">
                  {[...Array(15)].map((_, i) => {
                    const x = i % 5;
                    const y = Math.floor(i / 5);
                    const isActive = activeFocusPoint.x === x && activeFocusPoint.y === y;
                    
                    // Logic for showing points based on AF Area Mode
                    let isVisible = false;
                    let isHighlighted = false;
                    let opacity = "opacity-20";
                    
                    if (settings.afAreaMode === AFAreaMode.SinglePoint) {
                      isVisible = true; 
                      isHighlighted = isActive;
                      opacity = isActive ? "opacity-100" : "opacity-20";
                    } else if (settings.afAreaMode === AFAreaMode.DynamicArea) {
                      const dx = Math.abs(x - activeFocusPoint.x);
                      const dy = Math.abs(y - activeFocusPoint.y);
                      isVisible = dx <= 1 && dy <= 1;
                      isHighlighted = isActive;
                      opacity = isVisible ? "opacity-60" : "opacity-0";
                      if (isActive) opacity = "opacity-100";
                    } else if (settings.afAreaMode === AFAreaMode.AutoArea) {
                      isVisible = true;
                      // In auto area, multiple points light up (simulating subject detection)
                      isHighlighted = (i % 3 === 0); 
                      opacity = isHighlighted ? "opacity-80" : "opacity-10";
                    }

                    return (
                      <div 
                        key={i}
                        className={`w-4 h-4 border transition-all duration-300 ${isVisible ? 'block' : 'hidden'} ${
                          isHighlighted 
                            ? 'border-red-500 bg-red-500/20 scale-125' 
                            : 'border-white/40'
                        } ${opacity}`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Clickable Focus Area */}
              <div className="absolute inset-0 grid grid-cols-5 grid-rows-3 z-10">
                {[...Array(15)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveFocusPoint({ x: i % 5, y: Math.floor(i / 5) })}
                    className="w-full h-full hover:bg-white/5 transition-colors cursor-crosshair"
                    title="Seleziona punto di messa a fuoco"
                  />
                ))}
              </div>

              {/* Rule of Thirds Grid */}
              {showGrid && (
                <div className="absolute inset-0 pointer-events-none z-40">
                  <div className="absolute top-1/3 w-full h-px bg-white/40 shadow-[0_0_2px_rgba(0,0,0,0.5)]" />
                  <div className="absolute top-2/3 w-full h-px bg-white/40 shadow-[0_0_2px_rgba(0,0,0,0.5)]" />
                  <div className="absolute left-1/3 h-full w-px bg-white/40 shadow-[0_0_2px_rgba(0,0,0,0.5)]" />
                  <div className="absolute left-2/3 h-full w-px bg-white/40 shadow-[0_0_2px_rgba(0,0,0,0.5)]" />
                </div>
              )}

              {/* Viewfinder Indicators (Self-Timer, Mirror Up) */}
              <AnimatePresence>
                {timerCountdown !== null && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"
                  >
                    <div className="bg-black/60 backdrop-blur-md rounded-full w-32 h-32 flex items-center justify-center border-4 border-yellow-500 shadow-[0_0_30px_rgba(234,179,8,0.3)]">
                      <span className="text-6xl font-bold text-yellow-500">{timerCountdown}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {isMirrorUp && (
                <div className="absolute inset-0 bg-black/40 z-20 flex items-center justify-center pointer-events-none">
                  <div className="bg-black/80 px-4 py-2 rounded-full border border-yellow-500/50 flex items-center gap-2">
                    <ArrowUpSquare className="w-4 h-4 text-yellow-500 animate-bounce" />
                    <span className="text-[10px] font-bold text-yellow-500 uppercase tracking-widest">Mirror Up - Press Shutter to Shoot</span>
                  </div>
                </div>
              )}

              {/* ISO Noise Overlay */}
              <div 
                className="absolute inset-0 pointer-events-none mix-blend-overlay"
                style={{ 
                  opacity: noiseOpacity
                }}
              >
                <svg className="w-full h-full opacity-50">
                  <filter id="dynamicNoise">
                    <feTurbulence 
                      type="fractalNoise" 
                      baseFrequency={0.6 + (settings.iso / 100000)} 
                      numOctaves="3" 
                      stitchTiles="stitch"
                    >
                      <animate 
                        attributeName="seed" 
                        from="1" 
                        to="100" 
                        dur="1s" 
                        repeatCount="indefinite" 
                      />
                    </feTurbulence>
                    <feColorMatrix type="saturate" values="0" />
                  </filter>
                  <rect width="100%" height="100%" filter="url(#dynamicNoise)" />
                </svg>
              </div>

              {/* Shutter Flash */}
              <AnimatePresence>
                {isCapturing && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black z-50"
                  />
                )}
              </AnimatePresence>
            </div>

            {/* Viewfinder Overlay */}
            <div className={`absolute inset-0 pointer-events-none flex flex-col justify-between p-2 pb-1 transition-all duration-500 z-30 ${
              viewfinderModeEnabled ? 'border-[40px] border-black' : 'border-[20px] border-black/20'
            }`}>
              {/* Viewfinder Mask Corners (DSLR Style) */}
              {viewfinderModeEnabled && (
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-white/30" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/30" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/30" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-white/30" />
                  
                  {/* Center Circle (DSLR Viewfinder style) */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-48 h-48 border border-white/10 rounded-full" />
                  </div>
                </div>
              )}

              <div className="flex justify-between items-start">
                <div className="flex flex-col gap-2">
                  <button 
                    onClick={() => setShowLeftIndications(!showLeftIndications)}
                    className={`pointer-events-auto backdrop-blur-sm p-1.5 rounded-full border transition-all flex items-center justify-center shadow-lg z-50 ${
                      showLeftIndications 
                        ? 'bg-black/60 border-white/10 hover:bg-white/10' 
                        : 'bg-black/30 border-white/5 text-white/40 hover:bg-black/60 hover:text-white'
                    }`}
                    style={{ 
                      position: showLeftIndications ? 'relative' : 'absolute',
                      top: showLeftIndications ? '0' : '-10px',
                      left: showLeftIndications ? '0' : '-10px'
                    }}
                    title={showLeftIndications ? "Nascondi tutte le info" : "Mostra info"}
                  >
                    <Info className={`${showLeftIndications ? 'w-4 h-4 text-yellow-500' : 'w-3 h-3'}`} />
                    {showLeftIndications && (
                      <span className="text-[9px] font-bold uppercase tracking-tighter text-white ml-2 pr-1">
                        Nascondi Info
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {showLeftIndications && (
                      <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="flex flex-col gap-2"
                      >
                        <div className="bg-black/60 backdrop-blur-sm px-3 py-1 rounded border border-white/10 flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                          <span className="text-[10px] font-mono font-bold tracking-widest uppercase">Live View</span>
                        </div>
                        
                        <button 
                          onClick={() => setShowGallery(true)}
                          className="pointer-events-auto bg-black/60 backdrop-blur-sm px-3 py-1 rounded border border-white/10 hover:bg-white/10 transition-colors flex items-center gap-2 self-start"
                        >
                          <History className="w-3 h-3 text-yellow-500" />
                          <span className="text-[8px] font-bold uppercase tracking-tighter text-white">Gallery</span>
                          {photos.length > 0 && (
                            <span className="bg-yellow-500 text-black text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                              {photos.length}
                            </span>
                          )}
                        </button>

                        {exposureSimulation && (
                          <div className="bg-yellow-500/80 backdrop-blur-sm px-2 py-0.5 rounded border border-yellow-600/50 flex items-center gap-1.5 self-start">
                            <Zap className="w-2.5 h-2.5 text-black" />
                            <span className="text-[8px] font-bold text-black uppercase tracking-tighter">Exp. Sim</span>
                          </div>
                        )}
                        
                        <button 
                          onClick={() => setViewfinderModeEnabled(!viewfinderModeEnabled)}
                          className={`px-2 py-0.5 rounded border flex items-center gap-1.5 self-start transition-all pointer-events-auto ${
                            viewfinderModeEnabled ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-black/60 border-white/10 text-white'
                          }`}
                          title="Simula Campo Visivo Reale (FOV)"
                        >
                          <Maximize2 className="w-2.5 h-2.5" />
                          <span className="text-[8px] font-bold uppercase tracking-tighter">Real FOV</span>
                        </button>

                        <button 
                          onClick={() => setShowGrid(!showGrid)}
                          className={`px-2 py-0.5 rounded border flex items-center gap-1.5 self-start transition-all pointer-events-auto ${
                            showGrid ? 'bg-white/80 border-white text-black' : 'bg-black/60 border-white/10 text-white'
                          }`}
                        >
                          <Grid3X3 className="w-2.5 h-2.5" />
                          <span className="text-[8px] font-bold uppercase tracking-tighter">Grid</span>
                        </button>

                        <button 
                          onClick={() => setShowQuickMenu(!showQuickMenu)}
                          className={`px-3 py-1 rounded border flex items-center gap-2 self-start transition-all pointer-events-auto shadow-lg ${
                            showQuickMenu ? 'bg-yellow-500 border-yellow-500 text-black' : 'bg-black/80 border-white/20 text-white hover:bg-black'
                          }`}
                        >
                          <span className="text-xs font-bold font-serif italic">i</span>
                          <span className="text-[9px] font-bold uppercase tracking-widest">i-Menu</span>
                        </button>

                        <TopLCD 
                          settings={settings} 
                          camera={selectedCamera} 
                          exposureValue={exposureValue} 
                          selectedScene={selectedScene} 
                        />

                        <div className="bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded border border-white/10 flex items-center gap-1.5 self-start">
                          <Layers className="w-2.5 h-2.5 text-yellow-500" />
                          <span className="text-[8px] font-bold text-white uppercase tracking-tighter">Release: {settings.releaseMode}</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                
                {showLeftIndications && (
                  <div className="bg-black/60 backdrop-blur-sm px-3 py-1 rounded border border-white/10">
                    <span className="text-[10px] font-mono font-bold">{selectedCamera.sensor}</span>
                    {viewfinderModeEnabled && (
                      <div className="mt-1 pt-1 border-t border-white/5 flex flex-col items-end">
                        <span className="text-[8px] text-zinc-400 uppercase font-bold">Eq. 35mm</span>
                        <span className="text-[12px] font-mono font-bold text-emerald-400">{effectiveFocalLength}mm</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Menu Overlay (Nikon style) */}
              <AnimatePresence>
                {showQuickMenu && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="absolute bottom-4 left-4 right-4 bg-zinc-900/95 backdrop-blur-xl border border-white/10 rounded-xl p-4 z-50 pointer-events-auto"
                  >
                    <div className="grid grid-cols-6 gap-2">
                      {/* White Balance */}
                      <div className="space-y-1">
                        <span className="text-[8px] text-zinc-500 uppercase font-bold block">WB</span>
                        <select 
                          value={settings.whiteBalance}
                          onChange={(e) => setSettings({...settings, whiteBalance: e.target.value as WhiteBalance})}
                          className="w-full bg-black/40 border border-white/10 rounded px-1 py-1 text-[10px] focus:outline-none focus:border-yellow-500"
                        >
                          {Object.values(WhiteBalance).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      {/* Metering */}
                      <div className="space-y-1">
                        <span className="text-[8px] text-zinc-500 uppercase font-bold block">Metering</span>
                        <select 
                          value={settings.meteringMode}
                          onChange={(e) => setSettings({...settings, meteringMode: e.target.value as MeteringMode})}
                          className="w-full bg-black/40 border border-white/10 rounded px-1 py-1 text-[10px] focus:outline-none focus:border-yellow-500"
                        >
                          {Object.values(MeteringMode).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      {/* Focus Mode */}
                      <div className="space-y-1">
                        <span className="text-[8px] text-zinc-500 uppercase font-bold block">Focus Mode</span>
                        <select 
                          value={settings.focusMode}
                          onChange={(e) => setSettings({...settings, focusMode: e.target.value as FocusMode})}
                          className="w-full bg-black/40 border border-white/10 rounded px-1 py-1 text-[10px] focus:outline-none focus:border-yellow-500"
                        >
                          {Object.values(FocusMode).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      {/* AF Area Mode */}
                      <div className="space-y-1">
                        <span className="text-[8px] text-zinc-500 uppercase font-bold block">AF Area</span>
                        <select 
                          value={settings.afAreaMode}
                          onChange={(e) => setSettings({...settings, afAreaMode: e.target.value as AFAreaMode})}
                          className="w-full bg-black/40 border border-white/10 rounded px-1 py-1 text-[10px] focus:outline-none focus:border-yellow-500"
                          disabled={settings.focusMode === FocusMode.MF}
                        >
                          {Object.values(AFAreaMode).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      {/* Picture Control */}
                      <div className="space-y-1">
                        <span className="text-[8px] text-zinc-500 uppercase font-bold block">Picture</span>
                        <select 
                          value={settings.pictureControl}
                          onChange={(e) => setSettings({...settings, pictureControl: e.target.value as PictureControl})}
                          className="w-full bg-black/40 border border-white/10 rounded px-1 py-1 text-[10px] focus:outline-none focus:border-yellow-500"
                        >
                          {Object.values(PictureControl).map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      {/* Exposure Compensation */}
                      <div className="space-y-1 col-span-2">
                        <div className="flex justify-between">
                          <span className="text-[8px] text-zinc-500 uppercase font-bold">Esposizione (+/-)</span>
                          <span className="text-[10px] font-bold text-yellow-500">{settings.exposureCompensation > 0 ? "+" : ""}{settings.exposureCompensation.toFixed(1)}</span>
                        </div>
                        <input 
                          type="range"
                          min="-3"
                          max="3"
                          step="0.3"
                          value={settings.exposureCompensation}
                          onChange={(e) => setSettings({...settings, exposureCompensation: parseFloat(e.target.value)})}
                          className="w-full accent-yellow-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-white/5 flex justify-between items-center">
                      <p className="text-[9px] text-zinc-400 italic">
                        {settings.whiteBalance === WhiteBalance.Auto && "WB Auto: La Nikon bilancia i colori automaticamente."}
                        {settings.whiteBalance === WhiteBalance.Tungsten && "WB Tungsteno: Corregge le luci gialle degli interni."}
                        {settings.pictureControl === PictureControl.Vivid && "Vivid: Colori più saturi e contrasto elevato."}
                        {settings.pictureControl === PictureControl.Monochrome && "Monochrome: Scatto artistico in bianco e nero."}
                        {settings.exposureCompensation !== 0 && `Compensazione: Stai forzando l'esposizione di ${settings.exposureCompensation} stop. `}
                        {settings.focusMode === FocusMode.MF && "Focus Manuale: Regola la distanza con lo slider nella barra laterale. "}
                        {settings.afAreaMode === AFAreaMode.SinglePoint && settings.focusMode !== FocusMode.MF && "Area Punto Singolo: Massima precisione sul punto scelto. "}
                        {settings.afAreaMode === AFAreaMode.AutoArea && settings.focusMode !== FocusMode.MF && "Area Auto: La fotocamera cerca il soggetto più vicino. "}
                      </p>
                      <button 
                        onClick={() => setShowQuickMenu(false)}
                        className="text-[10px] font-bold text-yellow-500 uppercase hover:text-yellow-400"
                      >
                        Close Menu
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Focus Points Grid */}
              <AnimatePresence>
                {showLeftIndications && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.2 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  >
                    <div className="grid grid-cols-5 grid-rows-3 gap-24">
                      {Array.from({ length: 15 }).map((_, i) => (
                        <div key={i} className="w-4 h-4 border border-white/40 rounded-sm" />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Toast Notification */}
              <AnimatePresence>
                {showToast && (
                  <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="absolute top-8 left-1/2 -translate-x-1/2 bg-yellow-500 text-black px-6 py-2 rounded-full font-bold shadow-2xl z-[100] flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    <span>FOTO ACQUISITA</span>
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {lastPhoto && (
                  <div className="absolute bottom-4 left-4 flex flex-col gap-1 z-50">
                    <span className="text-[7px] font-bold text-white/50 uppercase tracking-widest ml-1">Ultimo Scatto</span>
                    <motion.button
                      initial={{ scale: 0, opacity: 0, y: 20 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      onClick={() => {
                        setSelectedPhoto(lastPhoto);
                        setShowGallery(true);
                      }}
                      className="w-16 h-16 rounded-lg border-2 border-white/50 overflow-hidden shadow-2xl group"
                    >
                      <img src={lastPhoto.url} alt="Last captured" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <History className="w-4 h-4 text-white" />
                      </div>
                    </motion.button>
                  </div>
                )}
              </AnimatePresence>
                <div className="flex flex-col items-center gap-1">
                  {/* Exposure Meter Scale */}
                  <div className="bg-black/80 backdrop-blur-md px-3 py-0.5 rounded-lg border border-white/20 flex flex-col items-center shadow-2xl">
                    <div className="flex items-center gap-1 mb-0.5">
                      {Array.from({ length: 13 }).map((_, i) => {
                        const value = (i - 6) / 2;
                        const evDiff = Math.log2(meterBrightness);
                        const isActive = Math.abs(evDiff - value) < 0.25;
                        return (
                          <div key={i} className="flex flex-col items-center w-2">
                            <div className={`w-0.5 h-1 ${i % 2 === 0 ? 'bg-white/40' : 'bg-white/20'}`} />
                            {isActive && <div className="w-1 h-1 bg-yellow-500 rounded-full mt-0.5" />}
                            {i === 6 && <span className="text-[4px] text-white/60 mt-0.5">0</span>}
                            {i === 0 && <span className="text-[4px] text-white/60 mt-0.5">-3</span>}
                            {i === 12 && <span className="text-[4px] text-white/60 mt-0.5">+3</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-black/80 backdrop-blur-md px-4 py-1 rounded-full border border-white/20 flex items-center gap-4 shadow-2xl">
                    <div className="flex flex-col items-center">
                      <span className="text-[6px] text-zinc-500 uppercase font-bold mb-0.5">Mode</span>
                      <span className="text-sm font-mono font-bold text-white leading-none">
                        {shootingMode === ShootingMode.Program && (settings.aperture !== 5.6 || settings.shutterSpeed !== 1/125) ? "P*" : shootingMode}
                      </span>
                    </div>
                    <div className="w-px h-4 bg-white/10" />
                    <div className="flex flex-col items-center">
                      <span className="text-[6px] text-zinc-500 uppercase font-bold mb-0.5">Aperture</span>
                      <span className="text-sm font-mono font-bold text-yellow-500 leading-none">f/{settings.aperture.toFixed(1)}</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-[6px] text-zinc-500 uppercase font-bold mb-0.5">Shutter</span>
                      <span className="text-sm font-mono font-bold text-yellow-500 leading-none">
                        {SHUTTER_SPEEDS.find(s => Math.abs(s.value - settings.shutterSpeed) < 0.0001)?.label || settings.shutterSpeed}
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-[6px] text-zinc-500 uppercase font-bold mb-0.5">ISO</span>
                      <div className="flex flex-col items-center">
                        <span className={`text-sm font-mono font-bold leading-none ${settings.iso > selectedCamera.isoRange.max ? 'text-red-500' : 'text-yellow-500'}`}>
                          {settings.iso > selectedCamera.isoRange.max ? `Hi ${Math.log2(settings.iso / selectedCamera.isoRange.max)}` : settings.iso}
                        </span>
                        {settings.iso > selectedCamera.isoRange.max && (
                          <span className="text-[6px] text-red-500 font-bold uppercase -mt-0.5">Boost</span>
                        )}
                      </div>
                    </div>
                    <div className="w-px h-4 bg-white/10" />
                    <div className="flex flex-col items-center">
                      <span className="text-[6px] text-zinc-500 uppercase font-bold mb-0.5">Exposure</span>
                      <div className="flex flex-col items-center gap-0.5">
                        <div className="flex items-center gap-0.5 mb-0.5">
                          {[...Array(11)].map((_, i) => {
                            const val = i - 5;
                            const isActive = Math.round(Math.log2(meterBrightness) * 2) === val;
                            return (
                              <div 
                                key={i} 
                                className={`w-0.5 h-1.5 rounded-full transition-all ${
                                  isActive 
                                    ? (val > 0 ? 'bg-red-500 h-2' : val < 0 ? 'bg-blue-500 h-2' : 'bg-green-500 h-3 w-1') 
                                    : 'bg-white/10'
                                }`} 
                              />
                            );
                          })}
                        </div>
                        <div className="flex items-center gap-1">
                          <div className={`w-1 h-1 rounded-full ${meterBrightness > 1.5 ? 'bg-red-500' : meterBrightness < 0.5 ? 'bg-blue-500' : 'bg-green-500'}`} />
                          <span className="text-[7px] font-mono font-bold">
                            {meterBrightness > 1.5 ? '+ OVER' : meterBrightness < 0.5 ? '- UNDER' : 'OPTIMAL'}
                          </span>
                          {settings.exposureCompensation !== 0 && (
                            <div className="flex items-center gap-0.5 ml-1 bg-yellow-500/20 px-1 rounded text-yellow-500">
                              <span className="text-[6px] font-bold">+/-</span>
                              <span className="text-[7px] font-bold">{settings.exposureCompensation > 0 ? '+' : ''}{settings.exposureCompensation.toFixed(1)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {aiAssistantEnabled && exposureTriangleStatus && (
                      <>
                        <div className="w-px h-4 bg-white/10" />
                        <div className="flex flex-col items-center">
                          <span className="text-[6px] text-zinc-500 uppercase font-bold mb-0.5">AI Triangle</span>
                          <div className="flex items-center gap-1">
                            <div className={`p-0.5 rounded-full ${exposureTriangleStatus.score > 70 ? 'bg-emerald-500/20 text-emerald-500' : exposureTriangleStatus.score > 40 ? 'bg-amber-500/20 text-amber-500' : 'bg-rose-500/20 text-rose-500'}`}>
                              <Zap className="w-2 h-2" />
                            </div>
                            <span className={`text-[7px] font-bold uppercase tracking-tighter ${exposureTriangleStatus.color}`}>
                              {exposureTriangleStatus.status}
                            </span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Capture Button Overlay */}
            <button 
              onClick={handleCapture}
              disabled={timerCountdown !== null}
              className={`absolute bottom-8 right-8 w-16 h-16 bg-white rounded-full border-4 border-zinc-400 shadow-xl active:scale-95 transition-transform flex items-center justify-center group/btn ${timerCountdown !== null ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {timerCountdown !== null ? (
                <span className="text-xl font-bold text-black">{timerCountdown}</span>
              ) : (
                <div className="w-12 h-12 rounded-full border-2 border-zinc-200 group-active/btn:bg-zinc-100 transition-colors" />
              )}
            </button>
          </div>

        {/* Sidebar Controls */}
        <AnimatePresence>
          {showSettings && (
            <motion.aside 
              initial={{ x: 400, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 400, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="w-full lg:w-[400px] bg-zinc-900/50 border-l border-white/5 backdrop-blur-xl overflow-y-auto custom-scrollbar"
            >
              <div className="p-6 space-y-8">
                {/* Mode Switcher */}
                <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
                  <button 
                    onClick={() => setAppMode(AppMode.Environment)}
                    className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                      appMode === AppMode.Environment ? 'bg-yellow-500 text-black' : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    <ImageIcon className="w-3 h-3" /> Environment
                  </button>
                  <button 
                    onClick={() => setAppMode(AppMode.Studio)}
                    className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                      appMode === AppMode.Studio ? 'bg-yellow-500 text-black' : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    <Zap className="w-3 h-3" /> In Studio
                  </button>
                </div>

                {/* Gallery Button in Sidebar */}
                <button
                  onClick={() => setShowGallery(true)}
                  className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl transition-all uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 border border-white/10 group"
                >
                  <History className="w-4 h-4 text-yellow-500 group-hover:rotate-[-10deg] transition-transform" />
                  Gallery ({photos.length})
                </button>

                {/* Prominent Masterclass Button */}
                <button
                  onClick={() => {
                    setMasterclassTab("ai-advice");
                    setShowExposureGuide(true);
                  }}
                  className="w-full py-4 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-black font-bold rounded-xl transition-all uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(234,179,8,0.2)] group"
                >
                  <GraduationCap className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  Nikon Academy & AI Advice
                </button>

                {appMode === AppMode.Studio && (
                  <section className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                    {/* Studio Category Switcher */}
                    <div className="grid grid-cols-2 gap-2">
                      {Object.values(StudioCategory).map(cat => (
                        <button
                          key={cat}
                          onClick={() => {
                            const firstSceneInCat = allStudioScenes.find(s => s.category === cat);
                            setStudioSettings({
                              ...studioSettings, 
                              category: cat,
                              selectedSceneId: firstSceneInCat?.id || studioSettings.selectedSceneId
                            });
                          }}
                          className={`py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all ${
                            studioSettings.category === cat ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500' : 'border-white/5 bg-white/5 text-zinc-500'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Studio Scene Selection */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] text-zinc-500 uppercase font-bold block">Select Subject</label>
                        <button 
                          onClick={() => setShowCustomSceneModal(true)}
                          className="p-1 bg-yellow-500/10 text-yellow-500 rounded hover:bg-yellow-500/20 transition-colors flex items-center gap-1 text-[8px] font-bold uppercase"
                        >
                          <Plus className="w-2 h-2" /> Aggiungi
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {allStudioScenes.filter(s => s.category === studioSettings.category).map(scene => (
                          <button
                            key={scene.id}
                            onClick={() => setStudioSettings({...studioSettings, selectedSceneId: scene.id})}
                            className={`relative aspect-video rounded-lg overflow-hidden border-2 transition-all group/item ${
                              studioSettings.selectedSceneId === scene.id ? 'border-yellow-500 scale-[1.02]' : 'border-transparent opacity-60 hover:opacity-100'
                            }`}
                          >
                            <img src={scene.image} alt={scene.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-2">
                              <span className="text-[9px] font-bold leading-tight">{scene.name}</span>
                            </div>
                            {scene.id.startsWith('custom-') && (
                              <button
                                onClick={(e) => handleDeleteCustomStudioScene(scene.id, e)}
                                className="absolute top-1 right-1 p-1 bg-red-500/80 hover:bg-red-500 text-white rounded opacity-0 group-hover/item:opacity-100 transition-opacity"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Studio Tips & Skills */}
                    <div className="p-3 bg-yellow-500/5 border border-yellow-500/20 rounded-lg">
                      <h4 className="text-[10px] font-bold text-yellow-500 uppercase mb-1 flex items-center gap-1">
                        <Info className="w-3 h-3" /> Studio Skills
                      </h4>
                      <p className="text-[10px] text-zinc-400 leading-relaxed italic">
                        {selectedStudioScene.tips}
                      </p>
                    </div>

                    <div className="p-4 bg-zinc-900/50 rounded-xl border border-white/5 space-y-6">
                      <h3 className="text-xs font-bold uppercase tracking-widest text-yellow-500 flex items-center gap-2">
                        <Zap className="w-3 h-3" /> Studio Lighting
                      </h3>

                      {/* Studio Light Selection */}
                      <div className="space-y-3">
                        <label className="text-[10px] text-zinc-500 uppercase font-bold block">Apparecchiatura Luci</label>
                        <select 
                          value={studioSettings.selectedLightId}
                          onChange={(e) => setStudioSettings({...studioSettings, selectedLightId: e.target.value})}
                          className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-[10px] font-bold uppercase text-zinc-300 focus:outline-none focus:border-yellow-500 transition-colors"
                        >
                          {STUDIO_LIGHTS.map(light => (
                            <option key={light.id} value={light.id}>
                              {light.brand} {light.model} ({light.power}Ws)
                            </option>
                          ))}
                        </select>
                        <p className="text-[9px] text-zinc-500 italic leading-tight">
                          {selectedStudioLight.description}
                        </p>
                      </div>
                      
                      {/* Main Light */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] text-zinc-500 uppercase font-bold">Main Light Power</label>
                          <span className="text-[10px] font-mono text-yellow-500">{studioSettings.mainLightPower}%</span>
                        </div>
                        <input 
                          type="range"
                          min="10"
                          max="100"
                          value={studioSettings.mainLightPower}
                          onChange={(e) => setStudioSettings({...studioSettings, mainLightPower: parseInt(e.target.value)})}
                          className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-yellow-500"
                        />
                      </div>

                      {/* Rim Light */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] text-zinc-500 uppercase font-bold">Rim Light Power</label>
                          <span className="text-[10px] font-mono text-yellow-500">{studioSettings.rimLightPower}%</span>
                        </div>
                        <input 
                          type="range"
                          min="0"
                          max="100"
                          value={studioSettings.rimLightPower}
                          onChange={(e) => setStudioSettings({...studioSettings, rimLightPower: parseInt(e.target.value)})}
                          className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-yellow-500"
                        />
                      </div>

                      {/* Reflector */}
                      <div className="space-y-3 pt-2 border-t border-white/5">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] text-zinc-500 uppercase font-bold">Reflector Panel</label>
                          <button 
                            onClick={() => setStudioSettings({...studioSettings, reflectorActive: !studioSettings.reflectorActive})}
                            className={`w-8 h-4 rounded-full relative transition-colors ${studioSettings.reflectorActive ? 'bg-yellow-500' : 'bg-zinc-700'}`}
                          >
                            <div className={`absolute top-0.5 w-3 h-3 bg-zinc-900 rounded-full transition-all ${studioSettings.reflectorActive ? 'left-4.5' : 'left-0.5'}`} />
                          </button>
                        </div>
                        {studioSettings.reflectorActive && (
                          <div className="grid grid-cols-3 gap-2">
                            {(["Silver", "Gold", "White"] as const).map(type => (
                              <button
                                key={type}
                                onClick={() => setStudioSettings({...studioSettings, reflectorType: type})}
                                className={`py-1 rounded text-[8px] font-bold uppercase border transition-all ${
                                  studioSettings.reflectorType === type ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500' : 'border-white/5 bg-white/5 text-zinc-500'
                                }`}
                              >
                                {type}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Backdrop */}
                      <div className="space-y-3 pt-2 border-t border-white/5">
                        <label className="text-[10px] text-zinc-500 uppercase font-bold block">Studio Backdrop</label>
                        <div className="grid grid-cols-3 gap-2">
                          {Object.values(StudioBackdrop).map(b => (
                            <button
                              key={b}
                              onClick={() => setStudioSettings({...studioSettings, backdrop: b})}
                              className={`py-2 rounded text-[8px] font-bold uppercase border transition-all ${
                                studioSettings.backdrop === b ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500' : 'border-white/5 bg-white/5 text-zinc-500'
                              }`}
                            >
                              {b}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* Shooting Mode */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                      <Settings2 className="w-3 h-3" /> Ghiera delle Modalità
                    </h3>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[ShootingMode.Manual, ShootingMode.AperturePriority, ShootingMode.ShutterPriority, ShootingMode.Program, ShootingMode.Auto].map(mode => (
                      <button
                        key={mode}
                        onClick={() => setShootingMode(mode)}
                        className={`py-2 rounded-lg border-2 font-mono font-bold text-sm transition-all ${
                          shootingMode === mode ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.2)]' : 'border-white/5 bg-white/5 text-zinc-500 hover:text-white'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                    {[ShootingMode.AutoFlashOff, ShootingMode.Scene, ShootingMode.U1, ShootingMode.U2].map(mode => (
                      <button
                        key={mode}
                        onClick={() => setShootingMode(mode)}
                        className={`py-2 rounded-lg border-2 font-mono font-bold text-[10px] transition-all ${
                          shootingMode === mode ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.2)]' : 'border-white/5 bg-white/5 text-zinc-500 hover:text-white'
                        }`}
                      >
                        {mode === ShootingMode.AutoFlashOff ? "OFF" : mode}
                      </button>
                    ))}
                  </div>
                  
                  <div className="p-3 bg-zinc-900/50 border border-white/5 rounded-lg">
                    <p className="text-[10px] text-zinc-400 leading-tight">
                      {shootingMode === ShootingMode.Manual && "M (Manuale): Controllo totale su tempi e diaframmi."}
                      {shootingMode === ShootingMode.AperturePriority && "A (Priorità Diaframmi): Tu scegli l'apertura (sfocato), la Nikon calcola il tempo."}
                      {shootingMode === ShootingMode.ShutterPriority && "S (Priorità Tempi): Tu scegli il tempo (movimento), la Nikon calcola il diaframma."}
                      {shootingMode === ShootingMode.Program && "P (Programmata): La Nikon sceglie la coppia tempo/diaframma ottimale."}
                      {shootingMode === ShootingMode.Auto && "AUTO: Modalità completamente automatica con flash intelligente."}
                      {shootingMode === ShootingMode.AutoFlashOff && "AUTO (Flash Off): Automatica senza attivazione del flash."}
                      {shootingMode === ShootingMode.Scene && "SCENE: Scegli un preset ottimizzato per il tipo di scatto."}
                      {shootingMode === ShootingMode.U1 && "U1: Impostazioni utente personalizzate 1."}
                      {shootingMode === ShootingMode.U2 && "U2: Impostazioni utente personalizzate 2."}
                    </p>
                  </div>

                  {/* U1/U2 Save Buttons */}
                  {(shootingMode === ShootingMode.U1 || shootingMode === ShootingMode.U2) && (
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          if (shootingMode === ShootingMode.U1) setU1Settings({...settings});
                          else setU2Settings({...settings});
                          alert(`Impostazioni salvate in ${shootingMode}!`);
                        }}
                        className="flex-1 py-2 bg-yellow-500 text-black font-bold rounded-lg text-xs uppercase hover:bg-yellow-400 transition-colors"
                      >
                        Salva impostazioni correnti in {shootingMode}
                      </button>
                    </div>
                  )}

                  {/* Scene Preset Selection */}
                  {shootingMode === ShootingMode.Scene && (
                    <div className="space-y-3">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold">Seleziona Scena</label>
                      <div className="grid grid-cols-5 gap-2">
                        {SCENE_PRESETS.map(preset => (
                          <button
                            key={preset.id}
                            onClick={() => setSettings(prev => ({ ...prev, scenePreset: preset.id }))}
                            className={`p-2 rounded-lg border transition-all flex flex-col items-center gap-1 ${
                              settings.scenePreset === preset.id ? 'border-yellow-500 bg-yellow-500/10' : 'border-white/5 bg-white/5'
                            }`}
                            title={preset.description}
                          >
                            <span className="text-[10px] font-bold text-center leading-tight">{preset.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                {/* Histogram Simulation */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                      <Maximize2 className="w-3 h-3" /> Istogramma Real-Time
                    </h3>
                  </div>
                  <div className="h-24 bg-black/40 rounded-lg border border-white/10 p-2 flex items-end gap-[1px]">
                    {Array.from({ length: 40 }).map((_, i) => {
                      // Simulate histogram based on brightness
                      // Center of histogram moves with brightness
                      const center = brightness * 20;
                      const height = Math.max(10, 80 * Math.exp(-Math.pow(i - center, 2) / 50));
                      return (
                        <div 
                          key={i} 
                          className={`flex-1 rounded-t-sm transition-all duration-300 ${
                            center < 5 ? 'bg-blue-500/40' : center > 35 ? 'bg-red-500/40' : 'bg-green-500/40'
                          }`}
                          style={{ height: `${height}%` }}
                        />
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[8px] text-zinc-600 font-bold uppercase">
                    <span>Ombre</span>
                    <span>Esposizione</span>
                    <span>Luci</span>
                  </div>
                </section>

                {/* Scene Selection */}
                <section>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                      <ImageIcon className="w-3 h-3" /> Scene Environment
                    </h3>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setShowCustomSceneModal(true)}
                        className="p-1.5 bg-yellow-500/10 text-yellow-500 rounded-lg hover:bg-yellow-500/20 transition-colors flex items-center gap-1 text-[10px] font-bold uppercase"
                      >
                        <Plus className="w-3 h-3" /> Aggiungi
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
                    {Object.values(SceneCategory).map(cat => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase transition-all whitespace-nowrap ${
                          selectedCategory === cat 
                            ? 'bg-yellow-500 text-zinc-900' 
                            : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  
                  <div className="flex items-center gap-4 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase">Grid</span>
                      <button 
                        onClick={() => setShowGrid(!showGrid)}
                        className={`w-8 h-4 rounded-full relative transition-colors ${showGrid ? 'bg-white' : 'bg-zinc-700'}`}
                      >
                        <div className={`absolute top-0.5 w-3 h-3 bg-zinc-900 rounded-full transition-all ${showGrid ? 'left-4.5' : 'left-0.5'}`} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase">Exp. Sim</span>
                      <button 
                        onClick={() => setExposureSimulation(!exposureSimulation)}
                        className={`w-8 h-4 rounded-full relative transition-colors ${exposureSimulation ? 'bg-yellow-500' : 'bg-zinc-700'}`}
                      >
                        <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${exposureSimulation ? 'left-4.5' : 'left-0.5'}`} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {filteredScenes.map(scene => (
                      <button
                        key={scene.id}
                        onClick={() => setSelectedScene(scene)}
                        className={`relative aspect-video rounded-lg overflow-hidden border-2 transition-all group/item ${
                          selectedScene.id === scene.id ? 'border-yellow-500 scale-[1.02]' : 'border-transparent opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={scene.image} alt={scene.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-2">
                          <span className="text-[10px] font-bold">{scene.name}</span>
                        </div>
                        {scene.condition && (
                          <div className="absolute top-1 right-1 px-1.5 py-0.5 bg-black/60 backdrop-blur-sm rounded text-[8px] font-bold text-yellow-500 uppercase">
                            {scene.condition}
                          </div>
                        )}
                        {scene.id.startsWith('custom-') && (
                          <button
                            onClick={(e) => handleDeleteCustomScene(scene.id, e)}
                            className="absolute top-1 left-1 p-1 bg-red-500/80 hover:bg-red-500 text-white rounded opacity-0 group-hover/item:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* AI Smart Assistant Section */}
                  <div className="mt-6 p-4 bg-zinc-900/50 rounded-xl border border-yellow-500/20">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-[10px] font-bold text-yellow-500 uppercase tracking-widest flex items-center gap-2">
                        <Zap className="w-3 h-3" /> AI Smart Assistant
                      </h3>
                      <button 
                        onClick={() => setAiAssistantEnabled(!aiAssistantEnabled)}
                        className={`px-2 py-1 rounded text-[8px] font-bold uppercase transition-all ${
                          aiAssistantEnabled ? 'bg-yellow-500 text-zinc-900' : 'bg-zinc-800 text-zinc-500'
                        }`}
                      >
                        {aiAssistantEnabled ? 'Attivo' : 'Disattivo'}
                      </button>
                    </div>

                    {aiAssistantEnabled && exposureTriangleStatus && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-zinc-400">Triangolo Esposizione</span>
                          <span className={`text-[10px] font-bold ${exposureTriangleStatus.color}`}>
                            {exposureTriangleStatus.status} ({Math.round(exposureTriangleStatus.score)}%)
                          </span>
                        </div>
                        
                        <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${exposureTriangleStatus.score}%` }}
                            className={`h-full ${
                              exposureTriangleStatus.score > 70 ? 'bg-emerald-500' : 
                              exposureTriangleStatus.score > 40 ? 'bg-amber-500' : 'bg-rose-500'
                            }`}
                          />
                        </div>

                        <div className="p-3 bg-zinc-800/50 rounded-lg border border-white/5">
                          <p className="text-[10px] text-zinc-300 leading-relaxed italic">
                            "{exposureTriangleStatus.suggestion}"
                          </p>
                        </div>

                        {exposureTriangleStatus.specificSuggestions.length > 0 && (
                          <div className="space-y-2">
                            <span className="text-[9px] font-bold text-zinc-500 uppercase">Suggerimenti AI:</span>
                            {exposureTriangleStatus.specificSuggestions.map((s, i) => (
                              <div key={i} className="flex items-start gap-2">
                                <ChevronRight className="w-3 h-3 text-yellow-500 mt-0.5" />
                                <span className="text-[10px] text-zinc-400">{s}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="pt-2 border-t border-white/5">
                          <div className="flex items-center gap-2 mb-2">
                            <Info className="w-3 h-3 text-zinc-500" />
                            <span className="text-[9px] font-bold text-zinc-500 uppercase">Analisi Scena:</span>
                          </div>
                          <p className="text-[10px] text-zinc-500 leading-relaxed">
                            L'IA ha rilevato una condizione di <span className="text-yellow-500/80 font-bold">{selectedScene.condition}</span>. 
                            {selectedScene.category === SceneCategory.Outdoor ? 
                              " In esterni, la luce naturale è la tua risorsa principale. Impara a leggerne la direzione e l'intensità." : 
                              " Negli interni, la luce è spesso frammentata. Gestisci con cura il bilanciamento del bianco."}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Focus Management Section */}
                <section className="space-y-4 pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Focus className="w-3 h-3 text-zinc-400" />
                      <span className="text-[10px] text-zinc-500 uppercase font-bold">Gestione Messa a Fuoco</span>
                    </div>
                    <div className="flex items-center gap-1 bg-zinc-900 rounded-lg p-0.5 border border-white/5">
                      <button
                        onClick={() => setSettings(prev => ({ ...prev, focusMode: FocusMode.AFS }))}
                        className={`px-3 py-1 rounded-md text-[9px] font-bold transition-all ${
                          settings.focusMode !== FocusMode.MF ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-400'
                        }`}
                      >
                        AF
                      </button>
                      <button
                        onClick={() => setSettings(prev => ({ ...prev, focusMode: FocusMode.MF }))}
                        className={`px-3 py-1 rounded-md text-[9px] font-bold transition-all ${
                          settings.focusMode === FocusMode.MF ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-400'
                        }`}
                      >
                        M
                      </button>
                    </div>
                  </div>

                  {settings.focusMode !== FocusMode.MF ? (
                    <div className="space-y-4">
                      {/* AF Area Mode Selection */}
                      <div className="grid grid-cols-3 gap-1">
                        {Object.values(AFAreaMode).map(mode => (
                          <button
                            key={mode}
                            onClick={() => setSettings(prev => ({ ...prev, afAreaMode: mode }))}
                            className={`py-2 rounded border transition-all flex flex-col items-center gap-1 ${
                              settings.afAreaMode === mode ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500' : 'border-white/5 bg-white/5 text-zinc-500'
                            }`}
                          >
                            <span className="text-[8px] font-bold uppercase text-center leading-tight">{mode}</span>
                          </button>
                        ))}
                      </div>

                      {/* AF Mode (S vs C) */}
                      <div className="flex gap-1">
                        {[FocusMode.AFS, FocusMode.AFC].map(mode => (
                          <button
                            key={mode}
                            onClick={() => setSettings(prev => ({ ...prev, focusMode: mode }))}
                            className={`flex-1 py-1.5 rounded text-[9px] font-bold border transition-all ${
                              settings.focusMode === mode ? 'border-zinc-400 bg-zinc-800 text-white' : 'border-white/5 bg-white/5 text-zinc-500'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>

                      {/* Focus Point Grid (Only for Single Point) */}
                      {settings.afAreaMode === AFAreaMode.SinglePoint && (
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <label className="text-[9px] text-zinc-500 uppercase font-bold">Punto AF Attivo</label>
                            <button 
                              onClick={() => setActiveFocusPoint({x: 2, y: 1})}
                              className="text-[8px] text-yellow-500 hover:underline uppercase font-bold"
                            >
                              Reset Centro
                            </button>
                          </div>
                          <div className="grid grid-cols-5 gap-1 aspect-[5/3] bg-black/40 rounded-lg p-2 border border-white/5">
                            {Array.from({ length: 15 }).map((_, i) => {
                              const x = i % 5;
                              const y = Math.floor(i / 5);
                              const isActive = activeFocusPoint.x === x && activeFocusPoint.y === y;
                              return (
                                <button
                                  key={i}
                                  onClick={() => setActiveFocusPoint({x, y})}
                                  className={`rounded-sm border transition-all ${
                                    isActive ? 'border-yellow-500 bg-yellow-500/20' : 'border-white/10 hover:border-white/30'
                                  }`}
                                />
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Educational Info for AF Modes */}
                      <div className="p-2 bg-zinc-900/50 border border-white/5 rounded-lg space-y-2">
                        <div className="flex items-start gap-2">
                          <Info className="w-3 h-3 text-yellow-500 mt-0.5 shrink-0" />
                          <div className="space-y-1">
                            <p className="text-[9px] text-zinc-300 font-bold uppercase">
                              {settings.afAreaMode === AFAreaMode.SinglePoint ? "Punto Singolo" : 
                               settings.afAreaMode === AFAreaMode.DynamicArea ? "Area Dinamica / Gruppo" : "Area Automatica"}
                            </p>
                            <p className="text-[9px] text-zinc-400 leading-tight italic">
                              {settings.afAreaMode === AFAreaMode.SinglePoint ? 
                                "Ideale per soggetti statici o ritratti. Permette di scegliere esattamente dove mettere a fuoco (es. l'occhio)." : 
                               settings.afAreaMode === AFAreaMode.DynamicArea ? 
                                "Usa un gruppo di punti. Se il soggetto si sposta leggermente, i punti vicini aiutano a mantenere il fuoco. Ottimo per sport." : 
                                "La fotocamera decide autonomamente il soggetto, solitamente quello più vicino o volti umani."}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2 pt-2 border-t border-white/5">
                          <Zap className="w-3 h-3 text-blue-400 mt-0.5 shrink-0" />
                          <div className="space-y-1">
                            <p className="text-[9px] text-zinc-300 font-bold uppercase">
                              {settings.focusMode === FocusMode.AFS ? "AF-S (Single Servo)" : "AF-C (Continuous Servo)"}
                            </p>
                            <p className="text-[9px] text-zinc-400 leading-tight italic">
                              {settings.focusMode === FocusMode.AFS ? 
                                "Il fuoco si blocca quando premi a metà. Perfetto per paesaggi e still-life." : 
                                "Il fuoco segue il soggetto finché premi. Indispensabile per soggetti in movimento."}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Manual Focus Slider */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] text-zinc-500 uppercase font-bold">Distanza di Messa a Fuoco</label>
                          <span className="text-[10px] font-mono text-yellow-500">{focusDistance.toFixed(2)}m</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => setFocusDistance(prev => Math.max(0.1, prev - 0.05))}
                            className="w-6 h-6 flex items-center justify-center rounded bg-white/5 border border-white/10 text-zinc-400 hover:text-white"
                          >
                            -
                          </button>
                          <input
                            type="range"
                            min="0.1"
                            max="5"
                            step="0.01"
                            value={focusDistance}
                            onChange={(e) => setFocusDistance(parseFloat(e.target.value))}
                            className="flex-1 accent-yellow-500"
                          />
                          <button 
                            onClick={() => setFocusDistance(prev => Math.min(5, prev + 0.05))}
                            className="w-6 h-6 flex items-center justify-center rounded bg-white/5 border border-white/10 text-zinc-400 hover:text-white"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded-lg flex items-start gap-2">
                        <Info className="w-3 h-3 text-blue-400 mt-0.5 shrink-0" />
                        <div className="space-y-1">
                          <p className="text-[9px] text-zinc-300 font-bold uppercase">Messa a Fuoco Manuale (M)</p>
                          <p className="text-[9px] text-zinc-400 leading-tight italic">
                            In modalità manuale, sei tu a ruotare la ghiera. Se la distanza di messa a fuoco non coincide con la distanza del soggetto ({subjectDistance.toFixed(2)}m), l'immagine risulterà sfocata.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Camera & Lens Selection */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                      <Layers className="w-3 h-3" /> Equipment
                    </h3>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] text-zinc-500 uppercase font-bold">Camera Body</label>
                        <button 
                          onClick={() => setExpandedInfo(expandedInfo === "camera" ? null : "camera")}
                          className="text-[10px] text-yellow-500 hover:text-yellow-400 flex items-center gap-1 font-bold uppercase transition-colors"
                        >
                          <Info className="w-3 h-3" /> {expandedInfo === "camera" ? "Hide Info" : "Show Info"}
                        </button>
                      </div>
                      <select 
                        value={selectedCamera.id}
                        onChange={(e) => setSelectedCamera(CAMERAS.find(c => c.id === e.target.value)!)}
                        className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-yellow-500 transition-colors"
                      >
                        {CAMERAS.map(camera => (
                          <option key={camera.id} value={camera.id}>{camera.name} ({camera.type})</option>
                        ))}
                      </select>
                      
                      <AnimatePresence>
                        {expandedInfo === "camera" && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10 space-y-2">
                              <p className="text-[11px] text-zinc-400 leading-relaxed italic">"{selectedCamera.description}"</p>
                              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5">
                                <div className="flex flex-col">
                                  <span className="text-[8px] text-zinc-500 uppercase font-bold">Resolution</span>
                                  <span className="text-[10px] font-medium">{selectedCamera.specs?.resolution}</span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[8px] text-zinc-500 uppercase font-bold">AF Points</span>
                                  <span className="text-[10px] font-medium">{selectedCamera.specs?.afPoints}</span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[8px] text-zinc-500 uppercase font-bold">Native ISO</span>
                                  <span className="text-[10px] font-medium">{selectedCamera.isoRange.min} - {selectedCamera.isoRange.max}</span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[8px] text-zinc-500 uppercase font-bold">Weight</span>
                                  <span className="text-[10px] font-medium">{selectedCamera.specs?.weight}</span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] text-zinc-500 uppercase font-bold">Lens</label>
                        <button 
                          onClick={() => setExpandedInfo(expandedInfo === "lens" ? null : "lens")}
                          className="text-[10px] text-yellow-500 hover:text-yellow-400 flex items-center gap-1 font-bold uppercase transition-colors"
                        >
                          <Info className="w-3 h-3" /> {expandedInfo === "lens" ? "Hide Specs" : "Show Specs"}
                        </button>
                      </div>
                      <select 
                        value={selectedLens.id}
                        onChange={(e) => setSelectedLens(LENSES.find(l => l.id === e.target.value)!)}
                        className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-yellow-500 transition-colors"
                      >
                        {LENSES.map(lens => (
                          <option key={lens.id} value={lens.id}>{lens.name}</option>
                        ))}
                      </select>

                      <AnimatePresence>
                        {expandedInfo === "lens" && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10 space-y-2">
                              <p className="text-[11px] text-zinc-400 leading-relaxed italic">"{selectedLens.description}"</p>
                              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5">
                                <div className="flex flex-col">
                                  <span className="text-[8px] text-zinc-500 uppercase font-bold">Min Focus</span>
                                  <span className="text-[10px] font-medium">{selectedLens.specs?.minFocus}</span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[8px] text-zinc-500 uppercase font-bold">Filter Size</span>
                                  <span className="text-[10px] font-medium">{selectedLens.specs?.filterSize}</span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[8px] text-zinc-500 uppercase font-bold">Weight</span>
                                  <span className="text-[10px] font-medium">{selectedLens.specs?.weight}</span>
                                </div>
                                <div className="flex flex-col col-span-2">
                                  <span className="text-[8px] text-zinc-500 uppercase font-bold">Construction</span>
                                  <span className="text-[10px] font-medium">{selectedLens.specs?.construction}</span>
                                </div>
                                {selectedLens.recommendations && selectedLens.recommendations[selectedCamera.sensor] && (
                                  <div className="flex flex-col col-span-2 pt-2 border-t border-white/5">
                                    <span className="text-[8px] text-yellow-500 uppercase font-bold flex items-center gap-1">
                                      <Sparkles className="w-2 h-2" /> Academy Advice ({selectedCamera.sensor})
                                    </span>
                                    <span className="text-[10px] font-medium text-zinc-300 leading-relaxed">
                                      {selectedLens.recommendations[selectedCamera.sensor]}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </section>

                {/* Release Mode Section */}
                <section className="space-y-4 pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                        <Layers className="w-3 h-3" /> Release Mode
                      </h3>
                      <span className="text-[8px] text-zinc-600 uppercase">Modalità di scatto</span>
                    </div>
                    <button 
                      onClick={() => setIsReleaseDialLocked(!isReleaseDialLocked)}
                      className={`p-1.5 rounded-full transition-all ${isReleaseDialLocked ? 'bg-zinc-800 text-zinc-500' : 'bg-yellow-500/20 text-yellow-500 ring-2 ring-yellow-500/50'}`}
                      title={isReleaseDialLocked ? "Premi per sbloccare la ghiera" : "Ghiera sbloccata"}
                    >
                      {isReleaseDialLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    </button>
                  </div>

                  <div className={`grid grid-cols-4 gap-2 transition-all duration-300 ${isReleaseDialLocked ? 'opacity-40 pointer-events-none grayscale' : 'opacity-100'}`}>
                    {RELEASE_MODES.map((mode) => {
                      const Icon = {
                        Square: Square,
                        Layers: Layers,
                        Zap: Zap,
                        VolumeX: VolumeX,
                        Clock: Clock,
                        Wifi: Wifi,
                        ArrowUpSquare: ArrowUpSquare
                      }[mode.icon] || Square;

                      return (
                        <button
                          key={mode.id}
                          onClick={() => setSettings(prev => ({ ...prev, releaseMode: mode.id as ReleaseMode }))}
                          className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all ${
                            settings.releaseMode === mode.id 
                              ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500' 
                              : 'border-white/5 bg-white/5 text-zinc-500 hover:bg-white/10'
                          }`}
                          title={mode.description}
                        >
                          <Icon className="w-4 h-4 mb-1" />
                          <span className="text-[9px] font-bold">{mode.id}</span>
                        </button>
                      );
                    })}
                  </div>
                  
                  {!isReleaseDialLocked && (
                    <p className="text-[9px] text-yellow-500/70 italic leading-tight animate-pulse">
                      Sbloccato: puoi ruotare la ghiera inferiore.
                    </p>
                  )}
                  
                  <div className="p-3 bg-black/40 rounded-xl border border-white/5">
                    <p className="text-[10px] font-bold text-zinc-300 mb-1">
                      {RELEASE_MODES.find(m => m.id === settings.releaseMode)?.name}
                    </p>
                    <p className="text-[9px] text-zinc-500 leading-tight">
                      {RELEASE_MODES.find(m => m.id === settings.releaseMode)?.description}
                    </p>
                  </div>
                </section>

                {/* Exposure Controls */}
                <section className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                      <Zap className="w-3 h-3" /> Exposure Triangle
                    </h3>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setShowExposureGuide(true)}
                        className="text-[10px] text-yellow-500 hover:text-yellow-400 flex items-center gap-1 font-bold uppercase transition-colors"
                      >
                        <GraduationCap className="w-3 h-3" /> Masterclass
                      </button>
                      <button onClick={resetSettings} className="text-[10px] text-zinc-500 hover:text-white flex items-center gap-1 transition-colors">
                        <RotateCcw className="w-3 h-3" /> Reset
                      </button>
                    </div>
                  </div>

                  <Histogram brightness={brightness} meterBrightness={meterBrightness} />

                  <div className="space-y-6">
                    {/* Aperture */}
                    <div className={`space-y-3 transition-opacity ${[ShootingMode.Auto, ShootingMode.AutoFlashOff, ShootingMode.Scene].includes(shootingMode) ? 'opacity-50 pointer-events-none' : ''}`}>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-medium flex items-center gap-2 text-zinc-400">
                          <Aperture className="w-3 h-3" /> Aperture {[ShootingMode.Auto, ShootingMode.AutoFlashOff, ShootingMode.Scene].includes(shootingMode) && "(Auto)"}
                        </span>
                        <span className="text-sm font-mono font-bold text-yellow-500">f/{settings.aperture}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => {
                            const currentIndex = APERTURES.indexOf(APERTURES.find(a => a >= settings.aperture) || APERTURES[0]);
                            if (currentIndex > 0) {
                              const newVal = APERTURES[currentIndex - 1];
                              if (newVal >= selectedLens.maxAperture) setSettings(prev => ({ ...prev, aperture: newVal }));
                            }
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          -
                        </button>
                        <input 
                          type="range"
                          min={0}
                          max={APERTURES.length - 1}
                          step={1}
                          value={APERTURES.indexOf(APERTURES.find(a => a >= settings.aperture) || APERTURES[0])}
                          onChange={(e) => {
                            const val = APERTURES[parseInt(e.target.value)];
                            if (val >= selectedLens.maxAperture) {
                              setSettings(prev => ({ ...prev, aperture: val }));
                            }
                          }}
                          className="flex-1 accent-yellow-500 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        />
                        <button 
                          onClick={() => {
                            const currentIndex = APERTURES.indexOf(APERTURES.find(a => a >= settings.aperture) || APERTURES[0]);
                            if (currentIndex < APERTURES.length - 1) {
                              const newVal = APERTURES[currentIndex + 1];
                              if (newVal <= selectedLens.minAperture) setSettings(prev => ({ ...prev, aperture: newVal }));
                            }
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          +
                        </button>
                      </div>
                      <div className="flex justify-between text-[8px] text-zinc-600 font-bold uppercase px-9">
                        <span>f/{selectedLens.maxAperture} (Wide)</span>
                        <span>f/{selectedLens.minAperture} (Narrow)</span>
                      </div>
                    </div>

                    {/* Shutter Speed */}
                    <div className={`space-y-3 transition-opacity ${[ShootingMode.Auto, ShootingMode.AutoFlashOff, ShootingMode.Scene].includes(shootingMode) ? 'opacity-50 pointer-events-none' : ''}`}>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-medium flex items-center gap-2 text-zinc-400">
                          <Clock className="w-3 h-3" /> Shutter Speed {[ShootingMode.Auto, ShootingMode.AutoFlashOff, ShootingMode.Scene].includes(shootingMode) && "(Auto)"}
                        </span>
                        <span className="text-sm font-mono font-bold text-yellow-500">
                          {SHUTTER_SPEEDS.find(s => Math.abs(s.value - settings.shutterSpeed) < 0.0001)?.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => {
                            const idx = SHUTTER_SPEEDS.findIndex(s => Math.abs(s.value - settings.shutterSpeed) < 0.0001);
                            if (idx > 0) setSettings(prev => ({ ...prev, shutterSpeed: SHUTTER_SPEEDS[idx - 1].value }));
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          -
                        </button>
                        <input 
                          type="range"
                          min={0}
                          max={SHUTTER_SPEEDS.length - 1}
                          step={1}
                          value={SHUTTER_SPEEDS.findIndex(s => Math.abs(s.value - settings.shutterSpeed) < 0.0001)}
                          onChange={(e) => setSettings(prev => ({ ...prev, shutterSpeed: SHUTTER_SPEEDS[parseInt(e.target.value)].value }))}
                          className="flex-1 accent-yellow-500 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        />
                        <button 
                          onClick={() => {
                            const idx = SHUTTER_SPEEDS.findIndex(s => Math.abs(s.value - settings.shutterSpeed) < 0.0001);
                            if (idx < SHUTTER_SPEEDS.length - 1) setSettings(prev => ({ ...prev, shutterSpeed: SHUTTER_SPEEDS[idx + 1].value }));
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* ISO */}
                    <div className={`space-y-3 transition-opacity ${[ShootingMode.Auto, ShootingMode.AutoFlashOff, ShootingMode.Scene].includes(shootingMode) ? 'opacity-50 pointer-events-none' : ''}`}>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-medium flex items-center gap-2 text-zinc-400">
                          <Maximize2 className="w-3 h-3" /> ISO Sensitivity {[ShootingMode.Auto, ShootingMode.AutoFlashOff, ShootingMode.Scene].includes(shootingMode) && "(Auto)"}
                        </span>
                        <div className="flex items-center gap-2">
                          {settings.iso > selectedCamera.isoRange.max && (
                            <span className="px-1.5 py-0.5 bg-red-500/20 text-red-500 text-[8px] font-bold rounded border border-red-500/30 uppercase">Boost Active</span>
                          )}
                          <span className={`text-sm font-mono font-bold ${settings.iso > selectedCamera.isoRange.max ? 'text-red-500' : 'text-yellow-500'}`}>
                            {settings.iso > selectedCamera.isoRange.max ? `Hi ${Math.log2(settings.iso / selectedCamera.isoRange.max)} (${settings.iso})` : settings.iso}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => {
                            const idx = availableIsos.indexOf(availableIsos.find(i => i >= settings.iso) || availableIsos[0]);
                            if (idx > 0) setSettings(prev => ({ ...prev, iso: availableIsos[idx - 1] }));
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          -
                        </button>
                        <input 
                          type="range"
                          min={0}
                          max={availableIsos.length - 1}
                          step={1}
                          value={availableIsos.indexOf(availableIsos.find(i => i >= settings.iso) || availableIsos[0])}
                          onChange={(e) => {
                            const val = availableIsos[parseInt(e.target.value)];
                            setSettings(prev => ({ ...prev, iso: val }));
                          }}
                          className={`flex-1 h-1.5 rounded-lg appearance-none cursor-pointer transition-colors ${
                            settings.iso > selectedCamera.isoRange.max ? 'accent-red-500 bg-red-500/10' : 'accent-yellow-500 bg-white/10'
                          }`}
                        />
                        <button 
                          onClick={() => {
                            const idx = availableIsos.indexOf(availableIsos.find(i => i >= settings.iso) || availableIsos[0]);
                            if (idx < availableIsos.length - 1) setSettings(prev => ({ ...prev, iso: availableIsos[idx + 1] }));
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          +
                        </button>
                      </div>
                      <div className="flex justify-between text-[8px] text-zinc-600 font-bold uppercase px-9">
                        <span>Min: {selectedCamera.isoRange.min}</span>
                        <span>Max: {selectedCamera.isoRange.boostMax || selectedCamera.isoRange.max}</span>
                      </div>
                    </div>

                    {/* Exposure Compensation (EV) */}
                    <div className="space-y-3 pt-2 border-t border-white/5">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-medium flex items-center gap-2 text-zinc-400">
                          <Sparkles className="w-3 h-3" /> Exp. Compensation
                        </span>
                        <span className={`text-sm font-mono font-bold ${settings.exposureCompensation > 0 ? 'text-yellow-500' : settings.exposureCompensation < 0 ? 'text-blue-500' : 'text-zinc-500'}`}>
                          {settings.exposureCompensation > 0 ? `+${settings.exposureCompensation.toFixed(1)}` : settings.exposureCompensation.toFixed(1)} EV
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => setSettings(prev => ({ ...prev, exposureCompensation: Math.max(-3, prev.exposureCompensation - 0.3) }))}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          -
                        </button>
                        <input 
                          type="range"
                          min={-3}
                          max={3}
                          step={0.3}
                          value={settings.exposureCompensation}
                          onChange={(e) => setSettings(prev => ({ ...prev, exposureCompensation: parseFloat(e.target.value) }))}
                          className="flex-1 accent-yellow-500 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        />
                        <button 
                          onClick={() => setSettings(prev => ({ ...prev, exposureCompensation: Math.min(3, prev.exposureCompensation + 0.3) }))}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          +
                        </button>
                      </div>
                      {shootingMode === ShootingMode.Manual && (
                        <p className="text-[8px] text-zinc-500 italic">In Manuale, la compensazione agisce se l'ISO è in Auto.</p>
                      )}
                    </div>

                    {/* Focal Length (Zoom) */}
                    {Array.isArray(selectedLens.focalLength) && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-medium flex items-center gap-2 text-zinc-400">
                            <Focus className="w-3 h-3" /> Focal Length (Zoom)
                          </span>
                          <span className="text-sm font-mono font-bold text-yellow-500">{settings.focalLength}mm</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button 
                            onClick={() => setSettings(prev => ({ ...prev, focalLength: Math.max(selectedLens.focalLength[0], prev.focalLength - 1) }))}
                            className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                          >
                            -
                          </button>
                          <input 
                            type="range"
                            min={selectedLens.focalLength[0]}
                            max={selectedLens.focalLength[1]}
                            step={1}
                            value={settings.focalLength}
                            onChange={(e) => setSettings(prev => ({ ...prev, focalLength: parseInt(e.target.value) }))}
                            className="flex-1 accent-yellow-500 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                          />
                          <button 
                            onClick={() => setSettings(prev => ({ ...prev, focalLength: Math.min(selectedLens.focalLength[1], prev.focalLength + 1) }))}
                            className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Physical Movement (Zoom with your feet) */}
                    <div className="space-y-3 pt-2 border-t border-white/5">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-medium flex items-center gap-2 text-zinc-400">
                          <Maximize2 className="w-3 h-3" /> Posizione Fotografo
                        </span>
                        <span className="text-[10px] font-bold text-yellow-500 uppercase">
                          {subjectDistance < 1 ? "Più Vicino" : subjectDistance > 1 ? "Più Lontano" : "Standard"}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => setSubjectDistance(prev => Math.max(0.5, prev - 0.05))}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          -
                        </button>
                        <input 
                          type="range"
                          min={0.5}
                          max={2.0}
                          step={0.01}
                          value={subjectDistance}
                          onChange={(e) => setSubjectDistance(parseFloat(e.target.value))}
                          className="flex-1 accent-yellow-500 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        />
                        <button 
                          onClick={() => setSubjectDistance(prev => Math.min(2.0, prev + 0.05))}
                          className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors"
                        >
                          +
                        </button>
                      </div>
                      <div className="flex justify-between text-[8px] text-zinc-600 font-bold uppercase px-9">
                        <span>Avvicinati</span>
                        <span>Allontanati</span>
                      </div>
                    </div>
                    <p className="text-[9px] text-zinc-500 italic leading-tight">
                      Simula il movimento fisico del fotografo. Utile per inquadrare con obiettivi fissi (Prime).
                    </p>
                  </div>
                </section>

                {/* Flash & Lighting Section */}
                <section className="space-y-4 pt-4 border-t border-white/5">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold">Flash Integrato / Speedlight</label>
                      <span className="text-[8px] text-zinc-600 uppercase">Aggiunge luce artificiale</span>
                    </div>
                    <button 
                      onClick={() => setSettings(prev => ({ ...prev, flashActive: !prev.flashActive }))}
                      className={`w-10 h-5 rounded-full relative transition-colors ${settings.flashActive ? 'bg-yellow-500' : 'bg-zinc-700'}`}
                    >
                      <div className={`absolute top-0.5 w-4 h-4 bg-zinc-900 rounded-full transition-all ${settings.flashActive ? 'left-5.5' : 'left-0.5'}`} />
                    </button>
                  </div>

                  {settings.flashActive && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      className="space-y-3 pt-3 border-t border-white/5"
                    >
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] text-zinc-500 uppercase font-bold">Potenza Flash</label>
                        <span className="text-[10px] font-mono text-yellow-500">1/{settings.flashPower}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[1, 2, 4, 8, 16, 32, 64, 128].map(p => (
                          <button
                            key={p}
                            onClick={() => setSettings(prev => ({ ...prev, flashPower: p }))}
                            className={`py-1 rounded text-[8px] font-bold border transition-all ${
                              settings.flashPower === p ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500' : 'border-white/5 bg-white/5 text-zinc-500'
                            }`}
                          >
                            1/{p}
                          </button>
                        ))}
                      </div>
                      <div className="p-2 bg-yellow-500/5 border border-yellow-500/10 rounded text-[9px] text-zinc-400 leading-tight italic">
                        <Info className="w-3 h-3 inline mr-1 text-yellow-500" />
                        {settings.flashPower === 1 ? "Massima potenza: ideale per schiarire ombre in pieno sole (Fill-flash)." : 
                         settings.flashPower >= 64 ? "Potenza minima: utile per piccoli riflessi negli occhi (Catchlight)." :
                         "Potenza media: bilancia la luce ambiente con quella artificiale."}
                      </div>
                    </motion.div>
                  )}
                </section>

                {/* Educational Tip */}
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
                  <div className="flex gap-3">
                    <Info className="w-5 h-5 text-yellow-500 shrink-0" />
                    <div className="space-y-2">
                      <div>
                        <h4 className="text-xs font-bold text-yellow-500 uppercase mb-1">Esposizione</h4>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {brightness > 1.5 ? "Immagine sovraesposta. Usa un tempo più rapido o chiudi il diaframma." : 
                           brightness < 0.5 ? "Immagine troppo scura. Rallenta l'otturatore, apri il diaframma o alza gli ISO." :
                           "Esposizione ottimale! Ottimo bilanciamento tra i parametri."}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-white/5">
                        <h4 className="text-xs font-bold text-zinc-300 uppercase mb-1">Consiglio per lo Scenario</h4>
                        <p className="text-xs text-zinc-400 leading-relaxed italic">
                          {selectedScene.tips}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Status Bar */}
      <footer className="h-8 bg-black border-t border-white/5 flex items-center px-4 justify-between text-[10px] text-zinc-500 font-mono">
        <div className="flex gap-4">
          <span>RAW + FINE</span>
          <span>AF-S</span>
          <span>MATRIX</span>
        </div>
        <div className="flex gap-4">
          <span>{selectedCamera.sensor}</span>
          <span>BATTERY 88%</span>
          <span>REMAINING 1.2k</span>
        </div>
      </footer>

      {/* Exposure Guide Modal */}
      <AnimatePresence>
        {showExposureGuide && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between bg-zinc-800/50">
                <div className="flex items-center gap-3">
                  <GraduationCap className="w-6 h-6 text-yellow-500" />
                  <h2 className="text-xl font-bold uppercase tracking-widest">Nikon Academy: Masterclass</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={generateManualPDF}
                    className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-full transition-all text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-yellow-500 border border-white/5"
                    title="Scarica Manuale PDF"
                  >
                    <FileText className="w-4 h-4" /> Manuale PDF
                  </button>
                  <button 
                    onClick={() => setShowExposureGuide(false)}
                    className="p-2 hover:bg-white/10 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-white/10 bg-zinc-800/30">
                <button
                  onClick={() => setMasterclassTab("theory")}
                  className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest transition-all ${
                    masterclassTab === "theory" ? "text-yellow-500 border-b-2 border-yellow-500 bg-yellow-500/5" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Teoria dell'Esposizione
                </button>
                <button
                  onClick={() => setMasterclassTab("ai-advice")}
                  className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                    masterclassTab === "ai-advice" ? "text-yellow-500 border-b-2 border-yellow-500 bg-yellow-500/5" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Sparkles className="w-4 h-4" /> Consigli AI Personalizzati
                </button>
                <button
                  onClick={() => setMasterclassTab("challenges")}
                  className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                    masterclassTab === "challenges" ? "text-yellow-500 border-b-2 border-yellow-500 bg-yellow-500/5" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Zap className="w-4 h-4" /> Sfide Fotografiche
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
                {masterclassTab === "theory" ? (
                  <>
                    <section className="space-y-4">
                      <h3 className="text-lg font-bold text-yellow-500 flex items-center gap-2">
                        <Zap className="w-5 h-5" /> Cos'è il Triangolo dell'Esposizione?
                      </h3>
                      <p className="text-zinc-400 leading-relaxed">
                        L'esposizione è la quantità di luce che colpisce il sensore della tua Nikon. È determinata da tre parametri fondamentali che lavorano insieme in un equilibrio perfetto. Se ne cambi uno, devi compensare con gli altri per mantenere la stessa luminosità.
                      </p>
                    </section>

                    <div className="grid md:grid-cols-3 gap-6">
                      <div className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-3">
                        <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                          <Aperture className="w-6 h-6 text-yellow-500" />
                        </div>
                        <h4 className="font-bold text-white uppercase text-xs tracking-wider">Apertura (f/)</h4>
                        <p className="text-[11px] text-zinc-500 leading-relaxed">
                          Controlla la <strong>Profondità di Campo</strong>.
                          <br/><br/>
                          • <strong>f/1.8:</strong> Sfondo sfocato (Bokeh), ideale per ritratti.
                          <br/>
                          • <strong>f/11:</strong> Tutto a fuoco, ideale per paesaggi.
                        </p>
                      </div>

                      <div className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                          <Clock className="w-6 h-6 text-blue-500" />
                        </div>
                        <h4 className="font-bold text-white uppercase text-xs tracking-wider">Otturatore</h4>
                        <p className="text-[11px] text-zinc-500 leading-relaxed">
                          Controlla il <strong>Movimento</strong>.
                          <br/><br/>
                          • <strong>1/1000:</strong> Congela l'azione (sport).
                          <br/>
                          • <strong>1/30:</strong> Crea scie di movimento (acqua setosa).
                        </p>
                      </div>

                      <div className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-3">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                          <Maximize2 className="w-6 h-6 text-emerald-500" />
                        </div>
                        <h4 className="font-bold text-white uppercase text-xs tracking-wider">ISO</h4>
                        <p className="text-[11px] text-zinc-500 leading-relaxed">
                          Controlla la <strong>Sensibilità</strong>.
                          <br/><br/>
                          • <strong>100:</strong> Massima qualità, zero rumore.
                          <br/>
                          • <strong>6400:</strong> Per scatti al buio, ma introduce grana.
                        </p>
                      </div>
                    </div>

                    <section className="p-6 bg-yellow-500/10 rounded-2xl border border-yellow-500/20 space-y-4">
                      <h3 className="text-sm font-bold text-yellow-500 uppercase tracking-widest">Consigli per la Perfezione</h3>
                      <ul className="space-y-3 text-xs text-zinc-300">
                        <li className="flex gap-3">
                          <span className="w-5 h-5 rounded-full bg-yellow-500 text-black flex items-center justify-center font-bold shrink-0">1</span>
                          <span><strong>Priorità alla Qualità:</strong> Mantieni sempre gli ISO al valore più basso possibile (100) per evitare il rumore digitale.</span>
                        </li>
                        <li className="flex gap-3">
                          <span className="w-5 h-5 rounded-full bg-yellow-500 text-black flex items-center justify-center font-bold shrink-0">2</span>
                          <span><strong>Regola del Reciproco:</strong> Per evitare foto mosse a mano libera, usa un tempo di otturatore almeno pari a 1/lunghezza focale (es: con 50mm, usa almeno 1/60s).</span>
                        </li>
                        <li className="flex gap-3">
                          <span className="w-5 h-5 rounded-full bg-yellow-500 text-black flex items-center justify-center font-bold shrink-0">3</span>
                          <span><strong>Sweet Spot:</strong> La maggior parte degli obiettivi Nikon è più nitida a f/5.6 o f/8. Evita gli estremi se cerchi la massima risoluzione.</span>
                        </li>
                      </ul>
                    </section>

                    <section className="p-6 bg-blue-500/10 rounded-2xl border border-blue-500/20 space-y-4">
                      <h3 className="text-sm font-bold text-blue-500 uppercase tracking-widest">Controlli Rapidi (i-Menu)</h3>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        In questo simulatore, come sulle vere Nikon, puoi regolare rapidamente i parametri fondamentali:
                        <br/><br/>
                        • <strong>Bianchi (WB):</strong> Clicca sul tasto <strong>i-Menu</strong> per cambiare il bilanciamento del bianco in base alla luce della scena.
                        <br/>
                        • <strong>Esposizione (+/-):</strong> Usa lo slider nella barra laterale o nel <strong>i-Menu</strong> per schiarire o scurire la foto (disponibile in modalità A, S, P).
                        <br/>
                        • <strong>Top LCD:</strong> Se la tua fotocamera lo prevede (es. D850, Z9, D500), vedrai un display di stato dedicato con tutti i dati di scatto riassunti.
                      </p>
                    </section>
                  </>
                ) : masterclassTab === "ai-advice" ? (
                  <div className="space-y-8">
                    <section className="space-y-4">
                      <h3 className="text-lg font-bold text-yellow-500 flex items-center gap-2">
                        <Sparkles className="w-5 h-5" /> Simulatore di Scatto Reale
                      </h3>
                      <p className="text-zinc-400 leading-relaxed text-sm">
                        Carica una foto dello scenario in cui andrai a scattare (es. una sala, un parco, lo stadio). L'IA valuterà la luce e l'ambiente per darti i settaggi perfetti basati sulla tua attrezzatura attuale.
                      </p>
                    </section>

                    <div className="grid md:grid-cols-2 gap-8">
                      {/* Left: Upload & Config */}
                      <div className="space-y-6">
                        <div className="space-y-2">
                          <label className="text-[10px] text-zinc-500 uppercase font-bold">1. Carica Foto Scenario</label>
                          <div 
                            onClick={() => document.getElementById('advice-upload')?.click()}
                            className="aspect-video rounded-xl border-2 border-dashed border-white/10 bg-white/5 hover:bg-white/10 transition-all cursor-pointer flex flex-col items-center justify-center gap-3 overflow-hidden relative group"
                          >
                            {adviceImage ? (
                              <>
                                <img src={adviceImage} className="w-full h-full object-cover" alt="Advice preview" />
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <Upload className="w-8 h-8 text-white" />
                                </div>
                              </>
                            ) : (
                              <>
                                <Upload className="w-8 h-8 text-zinc-600" />
                                <span className="text-[10px] text-zinc-500 font-bold uppercase">Clicca per caricare</span>
                              </>
                            )}
                            <input 
                              id="advice-upload" 
                              type="file" 
                              accept="image/*" 
                              onChange={handleAdviceImageUpload} 
                              className="hidden" 
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-[10px] text-zinc-500 uppercase font-bold">2. Cosa fotograferai?</label>
                            <select 
                              value={adviceSubject}
                              onChange={(e) => setAdviceSubject(e.target.value as any)}
                              className="w-full bg-zinc-800 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-300 outline-none focus:border-yellow-500/50"
                            >
                              <option value="people">Persone (Singole/Gruppo)</option>
                              <option value="objects">Cose / Architettura</option>
                              <option value="animals">Animali / Sport</option>
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] text-zinc-500 uppercase font-bold">3. Orario Previsto</label>
                            <input 
                              type="time"
                              value={adviceTime}
                              onChange={(e) => setAdviceTime(e.target.value)}
                              className="w-full bg-zinc-800 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-300 outline-none focus:border-yellow-500/50"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] text-zinc-500 uppercase font-bold">4. Ambiente</label>
                          <div className="flex gap-2">
                            {["outdoor", "indoor"].map(s => (
                              <button
                                key={s}
                                onClick={() => setAdviceScenario(s as any)}
                                className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase border transition-all ${
                                  adviceScenario === s ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500' : 'border-white/5 bg-white/5 text-zinc-500'
                                }`}
                              >
                                {s === "outdoor" ? "Esterno" : "Interno"}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 bg-zinc-800/50 rounded-xl border border-white/5 space-y-2">
                          <label className="text-[10px] text-zinc-500 uppercase font-bold">Attrezzatura Selezionata</label>
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-yellow-500/10 rounded-lg">
                              <Camera className="w-4 h-4 text-yellow-500" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-zinc-300">Nikon {selectedCamera.name}</p>
                              <p className="text-[10px] text-zinc-500">{selectedLens.name}</p>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={handleGetAdvice}
                          disabled={!adviceImage || isAdviceLoading}
                          className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-3 transition-all ${
                            !adviceImage || isAdviceLoading 
                              ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed' 
                              : 'bg-yellow-500 hover:bg-yellow-400 text-black shadow-[0_0_20px_rgba(234,179,8,0.3)]'
                          }`}
                        >
                          {isAdviceLoading ? (
                            <>
                              <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                              Analisi in corso...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4" /> Ottieni Consigli Master
                            </>
                          )}
                        </button>
                      </div>

                      {/* Right: AI Result */}
                      <div className="bg-black/40 rounded-2xl border border-white/10 p-6 flex flex-col min-h-[400px]">
                        <div className="flex items-center gap-2 mb-4 border-b border-white/5 pb-4">
                          <GraduationCap className="w-5 h-5 text-yellow-500" />
                          <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Responso Academy</h4>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                          {adviceResult ? (
                            <div className="text-zinc-300 text-sm leading-relaxed space-y-4 whitespace-pre-wrap">
                              {adviceResult}
                            </div>
                          ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 px-6">
                              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
                                <Sparkles className="w-8 h-8 text-zinc-700" />
                              </div>
                              <p className="text-zinc-500 text-xs italic">
                                Carica una foto e clicca sul pulsante per ricevere un'analisi dettagliata della luce e dei settaggi consigliati.
                              </p>
                            </div>
                          )}
                        </div>

                        {adviceResult && (
                          <div className="mt-6 pt-4 border-t border-white/5">
                            <p className="text-[10px] text-zinc-500 italic text-center">
                              Questi consigli sono generati dall'IA analizzando lo scenario reale. Sperimenta sempre per trovare il tuo stile!
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8">
                    <section className="space-y-4">
                      <h3 className="text-lg font-bold text-yellow-500 flex items-center gap-2">
                        <Zap className="w-5 h-5" /> Sfide Fotografiche Nikon
                      </h3>
                      <p className="text-zinc-400 leading-relaxed text-sm">
                        Metti alla prova le tue abilità con queste sfide interattive. Completa gli obiettivi per sbloccare nuovi badge e migliorare la tua tecnica.
                      </p>
                    </section>

                    <div className="grid gap-4">
                      {[
                        {
                          title: "Il Ritratto Perfetto",
                          desc: "Ottieni uno sfondo completamente sfocato (Bokeh) mantenendo il soggetto nitido.",
                          goal: "Usa f/1.8 o f/2.8 con una focale di almeno 50mm.",
                          difficulty: "Facile",
                          icon: <Aperture className="w-5 h-5" />
                        },
                        {
                          title: "Azione Congelata",
                          desc: "Cattura un momento in movimento senza alcuna sfocatura.",
                          goal: "Imposta un tempo di otturatore di almeno 1/1000s.",
                          difficulty: "Medio",
                          icon: <Clock className="w-5 h-5" />
                        },
                        {
                          title: "Paesaggio Infinito",
                          desc: "Assicurati che ogni dettaglio, dal primo piano all'infinito, sia perfettamente a fuoco.",
                          goal: "Usa un diaframma chiuso (f/11 o f/16) e ISO 100.",
                          difficulty: "Medio",
                          icon: <Maximize2 className="w-5 h-5" />
                        },
                        {
                          title: "Low Light Master",
                          desc: "Scatta in condizioni di scarsa luce senza usare il flash e senza mosso.",
                          goal: "Bilancia ISO alti e tempi di sicurezza (almeno 1/60s).",
                          difficulty: "Difficile",
                          icon: <Zap className="w-5 h-5" />
                        }
                      ].map((challenge, i) => (
                        <div key={i} className="p-5 bg-white/5 rounded-2xl border border-white/10 hover:border-yellow-500/30 transition-all group">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center text-yellow-500 group-hover:scale-110 transition-transform">
                              {challenge.icon}
                            </div>
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center justify-between">
                                <h4 className="font-bold text-white">{challenge.title}</h4>
                                <span className={`text-[8px] font-bold uppercase px-2 py-1 rounded-full ${
                                  challenge.difficulty === 'Facile' ? 'bg-emerald-500/10 text-emerald-500' :
                                  challenge.difficulty === 'Medio' ? 'bg-blue-500/10 text-blue-500' : 'bg-rose-500/10 text-rose-500'
                                }`}>
                                  {challenge.difficulty}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-400">{challenge.desc}</p>
                              <div className="pt-2 flex items-center gap-2 text-[10px] text-yellow-500/70 font-bold italic">
                                <Sparkles className="w-3 h-3" /> Obiettivo: {challenge.goal}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-white/10 bg-zinc-800/30">
                <button 
                  onClick={() => setShowExposureGuide(false)}
                  className="w-full py-3 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-xl transition-all uppercase tracking-widest text-xs"
                >
                  Ho capito, torniamo a scattare!
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Gallery Modal */}
      <AnimatePresence>
        {showGallery && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col"
          >
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <History className="w-6 h-6 text-yellow-500" />
                <h2 className="text-xl font-bold uppercase tracking-widest">Photo Gallery & AI Analysis</h2>
              </div>
              <button 
                onClick={() => setShowGallery(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-hidden flex">
              {/* Photo Grid */}
              <div className="flex-1 overflow-y-auto p-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 custom-scrollbar">
                {photos.length === 0 ? (
                  <div className="col-span-full flex flex-col items-center justify-center py-20 text-zinc-500">
                    <ImageIcon className="w-16 h-16 mb-4 opacity-20" />
                    <p className="text-sm uppercase font-bold tracking-widest">No photos captured yet</p>
                  </div>
                ) : (
                  photos.map(photo => (
                    <motion.div
                      key={photo.id}
                      layoutId={photo.id}
                      onClick={() => setSelectedPhoto(photo)}
                      className={`group relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                        selectedPhoto?.id === photo.id ? 'border-yellow-500 ring-4 ring-yellow-500/20' : 'border-white/5 hover:border-white/20'
                      }`}
                    >
                      <img src={photo.url} alt={photo.scene} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Maximize2 className="w-6 h-6 text-white" />
                      </div>
                      {!photo.analysis && (
                        <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md p-1.5 rounded-full">
                          <Sparkles className="w-3 h-3 text-yellow-500 animate-pulse" />
                        </div>
                      )}
                    </motion.div>
                  ))
                )}
              </div>

              {/* Photo Detail Sidebar */}
              <AnimatePresence mode="wait">
                {selectedPhoto && (
                  <motion.div
                    key={selectedPhoto.id}
                    initial={{ x: 400, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 400, opacity: 0 }}
                    className="w-[450px] border-l border-white/10 bg-zinc-900/50 overflow-y-auto custom-scrollbar p-8 space-y-8"
                  >
                    <div className="space-y-4">
                      <div 
                        className={`relative aspect-video rounded-xl overflow-hidden border border-white/10 shadow-2xl group cursor-pointer bg-black ${showProFrame ? 'p-6 bg-white' : ''}`}
                        onClick={() => setGalleryFit(!galleryFit)}
                        title="Click to toggle Fit/Fill"
                      >
                        <div className={`w-full h-full relative overflow-hidden ${showProFrame ? 'shadow-lg border border-zinc-200' : ''}`}>
                          <img 
                            src={selectedPhoto.url} 
                            alt={selectedPhoto.scene} 
                            className={`w-full h-full ${galleryFit || showProFrame ? 'object-contain' : 'object-cover'} transition-all duration-300`} 
                            referrerPolicy="no-referrer" 
                          />
                        </div>
                        
                        {!showProFrame && (
                          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="bg-black/60 backdrop-blur-md p-1.5 rounded-lg text-[8px] font-bold uppercase text-white flex items-center gap-1">
                              {galleryFit ? <Maximize2 className="w-3 h-3" /> : <Layers className="w-3 h-3" />}
                              {galleryFit ? 'Fill' : 'Fit'}
                            </div>
                          </div>
                        )}

                        {/* Nikon Style EXIF Overlay (Watermark) */}
                        <div className={`absolute bottom-0 left-0 right-0 ${showProFrame ? 'bg-white text-black py-4 px-6 border-t-0' : 'bg-black/60 backdrop-blur-sm px-3 py-1.5 border-t border-white/10 text-white/90'} flex items-center justify-between text-[7px] font-mono`}>
                          <div className="flex items-center gap-3">
                            <span className={`font-bold ${showProFrame ? 'text-zinc-900' : 'text-yellow-500'} tracking-tighter`}>NIKON PRO SIMULATOR</span>
                            <span className="opacity-60">|</span>
                            <span>{selectedPhoto.camera}</span>
                            <span className="opacity-60">•</span>
                            <span>{selectedPhoto.lens}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={showProFrame ? 'text-zinc-600' : 'text-yellow-500'}>f/{selectedPhoto.settings.aperture.toFixed(1)}</span>
                            <span>{SHUTTER_SPEEDS.find(s => Math.abs(s.value - selectedPhoto.settings.shutterSpeed) < 0.0001)?.label || selectedPhoto.settings.shutterSpeed}</span>
                            <span className={showProFrame ? 'text-zinc-600' : 'text-yellow-500'}>ISO {selectedPhoto.settings.iso}</span>
                            <span>{selectedPhoto.settings.focalLength}mm</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-white">{selectedPhoto.scene}</h3>
                          <p className="text-xs text-zinc-500 font-mono">{selectedPhoto.timestamp}</p>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setShowProFrame(!showProFrame)}
                            className={`p-2 rounded-lg transition-colors flex items-center gap-2 text-[10px] font-bold uppercase ${showProFrame ? 'bg-yellow-500 text-black' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
                            title="Toggle Professional Frame"
                          >
                            <Maximize2 className="w-4 h-4" /> Frame
                          </button>
                          <button 
                            onClick={() => {
                              const link = document.createElement('a');
                              link.href = selectedPhoto.url;
                              link.download = `nikon-sim-${selectedPhoto.id}.jpg`;
                              link.click();
                            }}
                            className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => {
                              setPhotos(prev => prev.filter(p => p.id !== selectedPhoto.id));
                              setSelectedPhoto(null);
                            }}
                            className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <section className="space-y-3">
                        <div className="flex items-center gap-2 text-zinc-400">
                          <Settings2 className="w-4 h-4" />
                          <h4 className="text-[10px] font-bold uppercase tracking-widest">Technical EXIF</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                            <p className="text-[8px] text-zinc-500 uppercase font-bold mb-1">Exposure</p>
                            <p className="text-sm font-mono font-bold text-yellow-500">
                              f/{selectedPhoto.settings.aperture.toFixed(1)} • {SHUTTER_SPEEDS.find(s => Math.abs(s.value - selectedPhoto.settings.shutterSpeed) < 0.0001)?.label || selectedPhoto.settings.shutterSpeed} • ISO {selectedPhoto.settings.iso}
                            </p>
                          </div>
                          <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                            <p className="text-[8px] text-zinc-500 uppercase font-bold mb-1">Focal Length</p>
                            <p className="text-sm font-mono font-bold text-white">{selectedPhoto.settings.focalLength}mm</p>
                          </div>
                          <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                            <p className="text-[8px] text-zinc-500 uppercase font-bold mb-1">Camera Body</p>
                            <p className="text-[10px] font-bold text-white leading-tight">{selectedPhoto.camera}</p>
                            <p className="text-[7px] text-zinc-600 font-mono mt-1">SN: {selectedPhoto.exif?.serialNumber} • FW: {selectedPhoto.exif?.firmware}</p>
                          </div>
                          <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                            <p className="text-[8px] text-zinc-500 uppercase font-bold mb-1">Lens</p>
                            <p className="text-[10px] font-bold text-white leading-tight">{selectedPhoto.lens}</p>
                            <p className="text-[7px] text-zinc-600 font-mono mt-1">{selectedPhoto.exif?.resolution} • {selectedPhoto.exif?.colorSpace}</p>
                          </div>
                          <div className="bg-black/40 p-3 rounded-xl border border-white/5 col-span-2">
                            <p className="text-[8px] text-zinc-500 uppercase font-bold mb-1">Location & File Info</p>
                            <div className="flex justify-between items-center">
                              <p className="text-[10px] font-bold text-white leading-tight">{selectedPhoto.exif?.location}</p>
                              <p className="text-[10px] font-mono text-zinc-400">{selectedPhoto.exif?.fileSize}</p>
                            </div>
                          </div>
                        </div>
                      </section>

                      <section className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-zinc-400">
                            <Sparkles className="w-4 h-4 text-yellow-500" />
                            <h4 className="text-[10px] font-bold uppercase tracking-widest">AI Scene Analysis</h4>
                          </div>
                          {!selectedPhoto.analysis && (
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 bg-yellow-500 rounded-full animate-ping" />
                              <span className="text-[8px] font-bold text-yellow-500 uppercase">Analyzing...</span>
                            </div>
                          )}
                        </div>

                        {selectedPhoto.analysis ? (
                          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <div className="space-y-1">
                              <p className="text-[8px] text-zinc-500 uppercase font-bold">Soggetto & Contenuto</p>
                              <p className="text-sm text-white leading-relaxed">{selectedPhoto.analysis.subject}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-[8px] text-zinc-500 uppercase font-bold">Composizione</p>
                              <p className="text-sm text-white leading-relaxed">{selectedPhoto.analysis.composition}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-[8px] text-zinc-500 uppercase font-bold">Luce & Atmosfera</p>
                              <p className="text-sm text-white leading-relaxed">{selectedPhoto.analysis.lighting}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-[8px] text-zinc-500 uppercase font-bold">Stile</p>
                              <p className="text-sm text-white leading-relaxed">{selectedPhoto.analysis.style}</p>
                            </div>
                            <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                              <p className="text-[8px] text-yellow-500 uppercase font-bold mb-2 flex items-center gap-2">
                                <Info className="w-3 h-3" /> Technical AI Feedback
                              </p>
                              <p className="text-xs text-yellow-100/80 leading-relaxed italic">
                                "{selectedPhoto.analysis.technicalFeedback}"
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="py-12 flex flex-col items-center justify-center text-zinc-600 border-2 border-dashed border-white/5 rounded-2xl">
                            <Sparkles className="w-8 h-8 mb-4 animate-pulse" />
                            <p className="text-[10px] font-bold uppercase tracking-widest">L'intelligenza artificiale sta leggendo la foto...</p>
                          </div>
                        )}
                      </section>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCustomSceneModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-yellow-500" /> {appMode === AppMode.Studio ? 'Aggiungi Soggetto Studio' : 'Aggiungi Scena'}
                </h3>
                <button 
                  onClick={() => setShowCustomSceneModal(false)}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-500 uppercase font-bold">{appMode === AppMode.Studio ? 'Nome del Soggetto' : 'Nome della Scena'}</label>
                  <input 
                    type="text"
                    placeholder={appMode === AppMode.Studio ? "Esempio: Modella Fashion" : "Esempio: Tramonto in Spiaggia"}
                    value={newSceneForm.name}
                    onChange={(e) => setNewSceneForm({...newSceneForm, name: e.target.value})}
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-yellow-500 transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-500 uppercase font-bold">Carica da Memoria Locale</label>
                  <div className="relative group">
                    <input 
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div className="w-full bg-black border-2 border-dashed border-white/10 rounded-xl p-6 flex flex-col items-center justify-center gap-2 group-hover:border-yellow-500/50 transition-colors">
                      <Upload className="w-6 h-6 text-zinc-500 group-hover:text-yellow-500 transition-colors" />
                      <span className="text-[10px] text-zinc-500 font-bold uppercase">Trascina o clicca per caricare</span>
                    </div>
                  </div>
                </div>

                <div className="relative flex items-center py-2">
                  <div className="flex-grow border-t border-white/5"></div>
                  <span className="flex-shrink mx-4 text-[8px] text-zinc-600 font-bold uppercase">Oppure</span>
                  <div className="flex-grow border-t border-white/5"></div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-500 uppercase font-bold">URL Immagine</label>
                  <input 
                    type="text"
                    placeholder="Incolla qui il link dell'immagine..."
                    value={newSceneForm.image}
                    onChange={(e) => setNewSceneForm({...newSceneForm, image: e.target.value})}
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-yellow-500 transition-colors"
                  />
                  {newSceneForm.image.startsWith('data:image') && (
                    <p className="text-[10px] text-green-500 font-bold uppercase mt-1">✓ Immagine caricata correttamente</p>
                  )}
                  <p className="text-[10px] text-zinc-600 italic">
                    Suggerimento: Usa link da Unsplash o siti simili per risultati migliori.
                  </p>
                </div>
              </div>

              <div className="mt-8 flex gap-3">
                <button 
                  onClick={() => setShowCustomSceneModal(false)}
                  className="flex-1 py-3 rounded-xl text-sm font-bold uppercase tracking-wider text-zinc-400 hover:bg-white/5 transition-colors"
                >
                  Annulla
                </button>
                <button 
                  onClick={handleAddCustomScene}
                  disabled={!newSceneForm.name || !newSceneForm.image}
                  className="flex-1 py-3 bg-yellow-500 rounded-xl text-sm font-bold uppercase tracking-wider text-black hover:bg-yellow-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Conferma
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
