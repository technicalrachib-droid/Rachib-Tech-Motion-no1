import { SCRIPT_TEMPLATES } from '../constants/themes';
import { StudioProjectState } from '../types/studio';
import { parseScriptToScenes } from './sceneParser';

const PROJECTS_STORAGE_KEY = 'rachib_tech_motion_projects_v1';
const DRAFT_STORAGE_KEY = 'rachib_tech_motion_draft_v1';

export function createDefaultProject(): StudioProjectState {
  const starter = SCRIPT_TEMPLATES[0];
  return {
    id: `proj-${Date.now()}`,
    name: starter.title,
    updatedAt: Date.now(),
    scriptText: starter.script,
    scenes: parseScriptToScenes(starter.script, 0.95),
    autoMatchStyle: true,
    aspectRatio: starter.recommendedAspect,
    quality: '720p',
    fps: 30,
    motionStyle: starter.recommendedMotion,
    backgroundMode: 'cyber-grid',
    colorTheme: starter.recommendedTheme,
    hookOutro: {
      enableHook: true,
      hookTitle: starter.hookTitle,
      hookSubtitle: starter.hookSubtitle,
      enableOutro: true,
      outroTitle: starter.outroTitle,
      outroSubtitle: starter.outroSubtitle,
    },
    voice: {
      enabled: true,
      voiceURI: '',
      rate: 0.95,
      pitch: 1.0,
      recordedAudioName: null,
      recordedAudioDuration: null,
      recordedAudioVolume: 1.0,
    },
    audio: {
      ambientPreset: 'dark-tech',
      ambientVolume: 0.32,
      sfxPreset: 'whoosh',
      sfxVolume: 0.45,
    },
    watermark: {
      enabled: true,
      brandText: 'Rachib Tech Motion',
      logoDataUrl: null,
      position: 'top-right',
      opacity: 0.72,
      showProgressBar: true,
    },
  };
}

export function loadDraftProject(): StudioProjectState {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return createDefaultProject();
    const parsed = JSON.parse(raw) as Partial<StudioProjectState>;
    const fallback = createDefaultProject();
    return {
      ...fallback,
      ...parsed,
      hookOutro: { ...fallback.hookOutro, ...(parsed.hookOutro || {}) },
      voice: { ...fallback.voice, ...(parsed.voice || {}) },
      audio: { ...fallback.audio, ...(parsed.audio || {}) },
      watermark: { ...fallback.watermark, ...(parsed.watermark || {}) },
      scenes:
        Array.isArray(parsed.scenes) && parsed.scenes.length > 0
          ? parsed.scenes
          : fallback.scenes,
    };
  } catch {
    return createDefaultProject();
  }
}

export function saveDraftProject(project: StudioProjectState): void {
  try {
    localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({ ...project, updatedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota errors silently
  }
}

export function listSavedProjects(): StudioProjectState[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as StudioProjectState[]).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
  } catch {
    return [];
  }
}

export function saveProjectToLibrary(
  project: StudioProjectState,
  customName?: string
): StudioProjectState[] {
  const existing = listSavedProjects();
  const projectToSave: StudioProjectState = {
    ...project,
    name: (customName ?? project.name).trim() || 'Untitled Motion Project',
    updatedAt: Date.now(),
  };

  const index = existing.findIndex((p) => p.id === projectToSave.id);
  const next =
    index >= 0
      ? existing.map((p, i) => (i === index ? projectToSave : p))
      : [projectToSave, ...existing];

  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota error
  }
  return next.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function deleteProjectFromLibrary(id: string): StudioProjectState[] {
  const existing = listSavedProjects();
  const next = existing.filter((p) => p.id !== id);
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota error
  }
  return next;
}
