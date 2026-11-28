/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GuideModal } from './components/GuideModal';
import { ActiveModal, Header } from './components/Header';
import { InspectorPanel, InspectorTab } from './components/InspectorPanel';
import { MobileInstallModal } from './components/MobileInstallModal';
import { PreviewStage } from './components/PreviewStage';
import { ProjectsModal } from './components/ProjectsModal';
import { ScriptScenePanel } from './components/ScriptScenePanel';
import { TemplatesModal } from './components/TemplatesModal';
import { getExportDimensions } from './constants/themes';
import { usePWAInstall } from './hooks/usePWAInstall';
import { audioEngine } from './engine/audioEngine';
import { renderStudioFrame } from './engine/canvasRenderer';
import {
  ExportProgress,
  ExportResult,
  exportStudioVideo,
} from './engine/videoExporter';
import {
  AspectRatio,
  AudioConfig,
  HookOutroConfig,
  SceneItem,
  ScriptTemplate,
  StudioProjectState,
  VoiceConfig,
  WatermarkConfig,
} from './types/studio';
import {
  buildAutoHookOutroFromPrompt,
  buildTimelineSlides,
  calculateSmartDuration,
  detectBestVisualSettings,
  parseScriptToScenes,
} from './utils/sceneParser';
import {
  createDefaultProject,
  deleteProjectFromLibrary,
  listSavedProjects,
  loadDraftProject,
  saveDraftProject,
  saveProjectToLibrary,
} from './utils/storage';

export default function App() {
  const [project, setProject] = useState<StudioProjectState>(() =>
    loadDraftProject()
  );
  const [savedProjects, setSavedProjects] = useState<StudioProjectState[]>(() =>
    listSavedProjects()
  );
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('visuals');
  const [savedNotice, setSavedNotice] = useState(false);
  const pwaInstall = usePWAInstall();

  // Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isAmbientPreviewing, setIsAmbientPreviewing] = useState(false);

  // Voices State
  const [availableVoices, setAvailableVoices] = useState<
    SpeechSynthesisVoice[]
  >([]);
  const [isRecordingVoiceover, setIsRecordingVoiceover] = useState(false);
  const [syncToVoiceoverAudio, setSyncToVoiceoverAudio] = useState(true);

  // Export State
  const [isExporting, setIsExporting] = useState(false);
  const [speakDuringExport, setSpeakDuringExport] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(
    null
  );
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const lastSpokenSlideIdRef = useRef<string>('');
  const currentTimeRef = useRef<number>(0);
  const micRecorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  // Keep ref synced for RAF loop
  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  // Derived timeline slides (unlimited automatic timing synced to speech rate or voiceover audio)
  const slides = useMemo(
    () =>
      buildTimelineSlides(
        project.scenes,
        project.hookOutro,
        project.voice.rate,
        syncToVoiceoverAudio && audioEngine.hasVoiceoverBuffer()
          ? project.voice.recordedAudioDuration
          : null
      ),
    [
      project.scenes,
      project.hookOutro,
      project.voice.rate,
      project.voice.recordedAudioDuration,
      syncToVoiceoverAudio,
    ]
  );

  const totalDuration = useMemo(
    () => (slides.length > 0 ? slides[slides.length - 1].endTime : 0),
    [slides]
  );

  const activeSlideIndex = useMemo(() => {
    if (slides.length === 0) return -1;
    const idx = slides.findIndex(
      (s) => currentTime >= s.startTime && currentTime < s.endTime
    );
    return idx >= 0 ? idx : slides.length - 1;
  }, [slides, currentTime]);

  const activeSlide =
    activeSlideIndex >= 0 ? slides[activeSlideIndex] : null;

  // Auto-save draft to LocalStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveDraftProject(project);
    }, 350);
    return () => clearTimeout(timer);
  }, [project]);

  // Load SpeechSynthesis voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const updateVoices = () => {
      const list = window.speechSynthesis.getVoices();
      // Put Bengali voices first, then English, then others
      const sorted = [...list].sort((a, b) => {
        const aScore = a.lang.toLowerCase().startsWith('bn')
          ? 0
          : a.lang.toLowerCase().startsWith('en')
            ? 1
            : 2;
        const bScore = b.lang.toLowerCase().startsWith('bn')
          ? 0
          : b.lang.toLowerCase().startsWith('en')
            ? 1
            : 2;
        return aScore - bScore || a.name.localeCompare(b.name);
      });
      setAvailableVoices(sorted);
    };
    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Load custom watermark image when logoDataUrl changes
  useEffect(() => {
    if (!project.watermark.logoDataUrl) {
      logoImgRef.current = null;
      return;
    }
    const img = new Image();
    img.src = project.watermark.logoDataUrl;
    img.onload = () => {
      logoImgRef.current = img;
    };
  }, [project.watermark.logoDataUrl]);

  // Cleanup export blob URL on replace or unmount
  useEffect(() => {
    return () => {
      if (exportResult?.url) {
        URL.revokeObjectURL(exportResult.url);
      }
    };
  }, [exportResult]);

  // Helper to update project
  const updateProject = useCallback((patch: Partial<StudioProjectState>) => {
    setProject((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateHookOutro = useCallback((patch: Partial<HookOutroConfig>) => {
    setProject((prev) => ({
      ...prev,
      hookOutro: { ...prev.hookOutro, ...patch },
    }));
  }, []);

  const updateVoice = useCallback((patch: Partial<VoiceConfig>) => {
    setProject((prev) => ({
      ...prev,
      voice: { ...prev.voice, ...patch },
    }));
  }, []);

  const updateAudio = useCallback(
    (patch: Partial<AudioConfig>) => {
      setProject((prev) => {
        const nextAudio = { ...prev.audio, ...patch };
        if (isPlaying || isAmbientPreviewing) {
          audioEngine.startAmbient(
            nextAudio.ambientPreset,
            nextAudio.ambientVolume
          );
        }
        return { ...prev, audio: nextAudio };
      });
    },
    [isPlaying, isAmbientPreviewing]
  );

  const updateWatermark = useCallback((patch: Partial<WatermarkConfig>) => {
    setProject((prev) => ({
      ...prev,
      watermark: { ...prev.watermark, ...patch },
    }));
  }, []);

  // Playback Audio & Speech triggers on slide change while playing
  useEffect(() => {
    if (!isPlaying || !activeSlide) return;

    if (lastSpokenSlideIdRef.current !== activeSlide.id) {
      lastSpokenSlideIdRef.current = activeSlide.id;
      audioEngine.playTransitionSfx(
        project.audio.sfxPreset,
        project.audio.sfxVolume
      );
      if (project.voice.enabled) {
        const line = activeSlide.subtitle
          ? `${activeSlide.title}. ${activeSlide.subtitle}`
          : activeSlide.title;
        audioEngine.speakText(line, project.voice);
      }
    }
  }, [
    isPlaying,
    activeSlide,
    project.audio.sfxPreset,
    project.audio.sfxVolume,
    project.voice,
  ]);

  // Stop speech, voiceover buffer & ambient when playback stops
  useEffect(() => {
    if (isPlaying) {
      audioEngine.startAmbient(
        project.audio.ambientPreset,
        project.audio.ambientVolume
      );
      if (audioEngine.hasVoiceoverBuffer()) {
        audioEngine.startVoiceoverBuffer(
          currentTimeRef.current,
          project.voice.recordedAudioVolume
        );
      }
    } else {
      lastSpokenSlideIdRef.current = '';
      audioEngine.stopSpeech();
      audioEngine.stopVoiceoverBuffer();
      if (!isAmbientPreviewing) {
        audioEngine.stopAmbient();
      }
    }
  }, [
    isPlaying,
    isAmbientPreviewing,
    project.audio.ambientPreset,
    project.audio.ambientVolume,
    project.voice.recordedAudioVolume,
  ]);

  // Main Canvas 2D Render & Playback Loop
  useEffect(() => {
    let rafId = 0;
    let lastPerf = performance.now();

    const drawLoop = (now: number) => {
      const dt = Math.min(0.1, (now - lastPerf) / 1000);
      lastPerf = now;

      let nextTime = currentTimeRef.current;
      if (isPlaying && totalDuration > 0) {
        nextTime += dt;
        if (nextTime >= totalDuration) {
          nextTime = 0;
          setIsPlaying(false);
          setCurrentTime(0);
          currentTimeRef.current = 0;
        } else {
          currentTimeRef.current = nextTime;
          setCurrentTime(nextTime);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const { width, height } = getExportDimensions(
          project.aspectRatio,
          '720p'
        );
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const slideForFrame =
            slides.find(
              (s) => nextTime >= s.startTime && nextTime < s.endTime
            ) ||
            slides[slides.length - 1] ||
            null;

          // Subtle idle ambient time for background particles when paused
          const bgClock = isPlaying ? nextTime : now / 1000;
          const slideElapsed = slideForFrame
            ? isPlaying
              ? Math.max(0, nextTime - slideForFrame.startTime)
              : Math.max(0.55, nextTime - slideForFrame.startTime)
            : 0;

          renderStudioFrame({
            ctx,
            width,
            height,
            globalTime: bgClock,
            totalDuration,
            slide: slideForFrame,
            slideElapsed,
            motionStyle: project.motionStyle,
            backgroundMode: project.backgroundMode,
            colorTheme: project.colorTheme,
            watermark: project.watermark,
            logoImage: logoImgRef.current,
            frequencyData: audioEngine.getFrequencyData(),
          });
        }
      }

      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    slides,
    totalDuration,
    project.aspectRatio,
    project.motionStyle,
    project.backgroundMode,
    project.colorTheme,
    project.watermark,
  ]);

  // Scene handlers
  const handleGenerateVideoFromPrompt = () => {
    const generated = parseScriptToScenes(
      project.scriptText,
      project.voice.rate,
      { expandShortPrompt: true }
    );
    if (generated.length === 0) return;

    const nextHookOutro = buildAutoHookOutroFromPrompt(
      project.scriptText,
      project.hookOutro
    );

    const matchedVisuals = project.autoMatchStyle
      ? detectBestVisualSettings(
          `${project.scriptText}\n${generated.map((s) => s.text).join(' ')}`
        )
      : null;

    setProject((prev) => ({
      ...prev,
      scenes: generated,
      hookOutro: nextHookOutro,
      ...(matchedVisuals
        ? {
            colorTheme: matchedVisuals.colorTheme,
            motionStyle: matchedVisuals.motionStyle,
            backgroundMode: matchedVisuals.backgroundMode,
            audio: {
              ...prev.audio,
              ambientPreset: matchedVisuals.ambientPreset,
            },
          }
        : {}),
    }));
    setCurrentTime(0);
    currentTimeRef.current = 0;
    setIsPlaying(false);
  };

  const handleUpdateScene = (id: string, patch: Partial<SceneItem>) => {
    updateProject({
      scenes: project.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const handleDeleteScene = (id: string) => {
    if (project.scenes.length <= 1) return;
    updateProject({
      scenes: project.scenes.filter((s) => s.id !== id),
    });
  };

  const handleMoveScene = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= project.scenes.length) return;
    const copy = [...project.scenes];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    updateProject({ scenes: copy });
  };

  const handleAddScene = () => {
    const defaultText = 'আপনার নতুন সিনের *মূল* বার্তা এখানে লিখুন।';
    const newScene: SceneItem = {
      id: `scene-${Date.now()}`,
      text: defaultText,
      duration: calculateSmartDuration(defaultText, project.voice.rate),
      keywords: ['মূল'],
    };
    updateProject({ scenes: [...project.scenes, newScene] });
  };

  const handleJumpToSlide = (slideId: string) => {
    const target = slides.find((s) => s.id === slideId);
    if (target) {
      setCurrentTime(target.startTime + 0.05);
      currentTimeRef.current = target.startTime + 0.05;
    }
  };

  const handleSeek = (time: number) => {
    const clamped = Math.max(0, Math.min(totalDuration, time));
    lastSpokenSlideIdRef.current = '';
    audioEngine.stopSpeech();
    if (isPlaying && audioEngine.hasVoiceoverBuffer()) {
      audioEngine.startVoiceoverBuffer(
        clamped,
        project.voice.recordedAudioVolume
      );
    }
    setCurrentTime(clamped);
    currentTimeRef.current = clamped;
  };

  const handlePrevScene = () => {
    if (slides.length === 0) return;
    const prevIdx = Math.max(0, activeSlideIndex - 1);
    handleSeek(slides[prevIdx].startTime + 0.01);
  };

  const handleNextScene = () => {
    if (slides.length === 0) return;
    const nextIdx = Math.min(slides.length - 1, activeSlideIndex + 1);
    handleSeek(slides[nextIdx].startTime + 0.01);
  };

  const handleApplyTemplate = (tpl: ScriptTemplate) => {
    setIsPlaying(false);
    setCurrentTime(0);
    currentTimeRef.current = 0;
    setProject((prev) => ({
      ...prev,
      name: tpl.title,
      scriptText: tpl.script,
      scenes: parseScriptToScenes(tpl.script, prev.voice.rate),
      aspectRatio: tpl.recommendedAspect,
      colorTheme: tpl.recommendedTheme,
      motionStyle: tpl.recommendedMotion,
      hookOutro: {
        ...prev.hookOutro,
        enableHook: true,
        hookTitle: tpl.hookTitle,
        hookSubtitle: tpl.hookSubtitle,
        enableOutro: true,
        outroTitle: tpl.outroTitle,
        outroSubtitle: tpl.outroSubtitle,
      },
    }));
  };

  const handleQuickSave = () => {
    const updated = saveProjectToLibrary(project);
    setSavedProjects(updated);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleStartExport = async () => {
    setIsPlaying(false);
    setIsAmbientPreviewing(false);
    setInspectorTab('export');
    setExportError(null);

    if (exportResult?.url) {
      URL.revokeObjectURL(exportResult.url);
      setExportResult(null);
    }

    const controller = new AbortController();
    exportAbortRef.current = controller;
    setIsExporting(true);
    setExportProgress({
      percent: 0,
      currentTime: 0,
      totalDuration,
      currentSlideLabel: slides[0]?.indexLabel || '01',
    });

    try {
      const result = await exportStudioVideo({
        project,
        slides,
        logoImage: logoImgRef.current,
        speakDuringExport,
        onProgress: setExportProgress,
        signal: controller.signal,
      });
      setExportResult(result);

      // Automatically trigger download
      const link = document.createElement('a');
      link.href = result.url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      if ((err as Error).message !== 'Export cancelled') {
        setExportError(
          (err as Error).message ||
            'ভিডিও এক্সপোর্ট করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
        );
      }
    } finally {
      setIsExporting(false);
      exportAbortRef.current = null;
    }
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080C14] text-slate-100">
      <Header
        onOpenModal={setActiveModal}
        onTriggerExport={handleStartExport}
        isExporting={isExporting}
      />

      {/* 3-Pane Studio Workspace */}
      <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 lg:h-[calc(100vh-61px)] lg:grid-cols-[360px_minmax(0,1fr)_350px] xl:grid-cols-[390px_minmax(0,1fr)_370px] lg:overflow-hidden">
        <ScriptScenePanel
          projectName={project.name}
          onChangeProjectName={(name) => updateProject({ name })}
          scriptText={project.scriptText}
          onChangeScriptText={(scriptText) => updateProject({ scriptText })}
          autoMatchStyle={project.autoMatchStyle}
          onChangeAutoMatchStyle={(autoMatchStyle) =>
            updateProject({ autoMatchStyle })
          }
          onGenerateVideoFromPrompt={handleGenerateVideoFromPrompt}
          scenes={project.scenes}
          speechRate={project.voice.rate}
          totalDurationSeconds={totalDuration}
          onUpdateScene={handleUpdateScene}
          onDeleteScene={handleDeleteScene}
          onMoveScene={handleMoveScene}
          onAddScene={handleAddScene}
          hookOutro={project.hookOutro}
          onChangeHookOutro={updateHookOutro}
          activeSlideId={activeSlide?.id || ''}
          onJumpToSlide={handleJumpToSlide}
          onOpenTemplates={() => setActiveModal('templates')}
          onQuickSave={handleQuickSave}
          savedNotice={savedNotice}
        />

        <PreviewStage
          canvasRef={canvasRef}
          aspectRatio={project.aspectRatio}
          quality={project.quality}
          fps={project.fps}
          onChangeAspectRatio={(aspectRatio: AspectRatio) =>
            updateProject({ aspectRatio })
          }
          slides={slides}
          activeSlideIndex={activeSlideIndex}
          currentTime={currentTime}
          totalDuration={totalDuration}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onRestart={() => {
            handleSeek(0);
            setIsPlaying(true);
          }}
          onPrevScene={handlePrevScene}
          onNextScene={handleNextScene}
          onSeek={handleSeek}
          voiceEnabled={project.voice.enabled}
          onToggleVoice={() =>
            updateVoice({ enabled: !project.voice.enabled })
          }
          ambientEnabled={project.audio.ambientPreset !== 'off'}
          onToggleAmbient={() =>
            updateAudio({
              ambientPreset:
                project.audio.ambientPreset === 'off' ? 'dark-tech' : 'off',
            })
          }
        />

        <InspectorPanel
          activeTab={inspectorTab}
          onChangeTab={setInspectorTab}
          project={project}
          onUpdateProject={updateProject}
          onUpdateVoice={updateVoice}
          onUpdateAudio={updateAudio}
          onUpdateWatermark={updateWatermark}
          availableVoices={availableVoices}
          onTestVoice={() =>
            audioEngine.speakText(
              activeSlide?.title ||
                'Rachib Tech Motion ভয়েসওভার টেস্ট সফল হয়েছে।',
              { ...project.voice, enabled: true }
            )
          }
          onTestSfx={() =>
            audioEngine.playTransitionSfx(
              project.audio.sfxPreset === 'off'
                ? 'whoosh'
                : project.audio.sfxPreset,
              project.audio.sfxVolume
            )
          }
          onToggleAmbientPreview={() => {
            if (isAmbientPreviewing) {
              setIsAmbientPreviewing(false);
              if (!isPlaying) audioEngine.stopAmbient();
            } else {
              const preset =
                project.audio.ambientPreset === 'off'
                  ? 'dark-tech'
                  : project.audio.ambientPreset;
              if (project.audio.ambientPreset === 'off') {
                updateAudio({ ambientPreset: preset });
              }
              setIsAmbientPreviewing(true);
              audioEngine.startAmbient(preset, project.audio.ambientVolume);
            }
          }}
          isAmbientPreviewing={isAmbientPreviewing}
          isExporting={isExporting}
          exportProgress={exportProgress}
          exportResult={exportResult}
          exportError={exportError}
          speakDuringExport={speakDuringExport}
          onChangeSpeakDuringExport={setSpeakDuringExport}
          onStartExport={handleStartExport}
          onCancelExport={handleCancelExport}
          isRecordingVoiceover={isRecordingVoiceover}
          onToggleRecordVoiceover={async () => {
            if (isRecordingVoiceover) {
              micRecorderRef.current?.stop();
              setIsRecordingVoiceover(false);
              return;
            }
            try {
              const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
              });
              micStreamRef.current = stream;
              const chunks: BlobPart[] = [];
              const rec = new MediaRecorder(stream);
              micRecorderRef.current = rec;
              rec.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
              };
              rec.onstop = async () => {
                stream.getTracks().forEach((t) => t.stop());
                micStreamRef.current = null;
                const blob = new Blob(chunks, {
                  type: rec.mimeType || 'audio/webm',
                });
                const dur = await audioEngine.loadVoiceoverFromBlob(blob);
                updateVoice({
                  recordedAudioName: 'Mic Voiceover Recording',
                  recordedAudioDuration: dur,
                });
                setSyncToVoiceoverAudio(true);
              };
              rec.start();
              setIsRecordingVoiceover(true);
            } catch {
              setExportError(
                'মাইক্রোফোন অ্যাক্সেস পাওয়া যায়নি। ব্রাউজার পারমিশন চেক করুন।'
              );
            }
          }}
          onUploadVoiceoverFile={async (file) => {
            try {
              const dur = await audioEngine.loadVoiceoverFromBlob(file);
              updateVoice({
                recordedAudioName: file.name,
                recordedAudioDuration: dur,
              });
              setSyncToVoiceoverAudio(true);
            } catch {
              setExportError(
                'অডিও ফাইলটি পড়া যায়নি। অনুগ্রহ করে MP3, WAV বা M4A ফাইল দিন।'
              );
            }
          }}
          onClearVoiceoverFile={() => {
            audioEngine.clearVoiceoverBuffer();
            updateVoice({
              recordedAudioName: null,
              recordedAudioDuration: null,
            });
          }}
          syncToVoiceoverAudio={syncToVoiceoverAudio}
          onToggleSyncToVoiceoverAudio={setSyncToVoiceoverAudio}
        />
      </div>

      {/* Studio Modals */}
      <TemplatesModal
        open={activeModal === 'templates'}
        onClose={() => setActiveModal('none')}
        onApplyTemplate={handleApplyTemplate}
      />

      <ProjectsModal
        open={activeModal === 'projects'}
        onClose={() => setActiveModal('none')}
        currentProject={project}
        savedProjects={savedProjects}
        onSaveCurrent={(customName) => {
          const updated = saveProjectToLibrary(project, customName);
          setSavedProjects(updated);
          updateProject({ name: customName });
        }}
        onLoadProject={(loaded) => {
          setIsPlaying(false);
          setCurrentTime(0);
          currentTimeRef.current = 0;
          setProject(loaded);
        }}
        onDeleteProject={(id) => {
          setSavedProjects(deleteProjectFromLibrary(id));
        }}
        onCreateNew={() => {
          setIsPlaying(false);
          setCurrentTime(0);
          currentTimeRef.current = 0;
          setProject(createDefaultProject());
        }}
      />

      <GuideModal
        open={activeModal === 'guide'}
        onClose={() => setActiveModal('none')}
      />

      <MobileInstallModal
        open={activeModal === 'install'}
        onClose={() => setActiveModal('none')}
        isInstallable={pwaInstall.isInstallable}
        isInstalled={pwaInstall.isInstalled}
        isIOS={pwaInstall.isIOS}
        onTriggerNativeInstall={pwaInstall.install}
      />
    </div>
  );
}
