import { getExportDimensions } from '../constants/themes';
import { RenderSlide, StudioProjectState } from '../types/studio';
import { audioEngine } from './audioEngine';
import { renderStudioFrame } from './canvasRenderer';

export interface ExportProgress {
  percent: number;
  currentTime: number;
  totalDuration: number;
  currentSlideLabel: string;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: string;
  filename: string;
}

function getBestSupportedMimeType(): { mimeType: string; extension: string } {
  const candidates = [
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
    { mimeType: 'video/mp4', extension: 'mp4' },
  ];

  for (const c of candidates) {
    if (
      typeof MediaRecorder !== 'undefined' &&
      MediaRecorder.isTypeSupported(c.mimeType)
    ) {
      return c;
    }
  }
  return { mimeType: '', extension: 'webm' };
}

export async function exportStudioVideo(params: {
  project: StudioProjectState;
  slides: RenderSlide[];
  logoImage: HTMLImageElement | null;
  speakDuringExport: boolean;
  onProgress: (progress: ExportProgress) => void;
  signal: AbortSignal;
}): Promise<ExportResult> {
  const {
    project,
    slides,
    logoImage,
    speakDuringExport,
    onProgress,
    signal,
  } = params;

  const totalDuration =
    slides.length > 0 ? slides[slides.length - 1].endTime : 0;
  if (totalDuration <= 0 || slides.length === 0) {
    throw new Error('ভিডিও এক্সপোর্ট করার জন্য অন্তত একটি সিন প্রয়োজন।');
  }

  const { width, height } = getExportDimensions(
    project.aspectRatio,
    project.quality
  );
  const fps = project.fps;

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D কনটেক্সট তৈরি করা যায়নি।');
  }

  const canvasStream = offscreen.captureStream(fps);
  const audioStream = audioEngine.getExportAudioStream();

  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
  if (audioStream) {
    tracks.push(...audioStream.getAudioTracks());
  }
  const combinedStream = new MediaStream(tracks);

  const { mimeType, extension } = getBestSupportedMimeType();
  const options: MediaRecorderOptions = {
    videoBitsPerSecond: project.quality === '1080p' ? 6_000_000 : 3_200_000,
  };
  if (mimeType) options.mimeType = mimeType;

  const recorder = new MediaRecorder(combinedStream, options);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const stoppedPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
    };
    recorder.onerror = () => {
      reject(new Error('ভিডিও রেকর্ডিংয়ের সময় সমস্যা হয়েছে।'));
    };
  });

  // Start Web Audio ambience & embedded voiceover track if loaded
  audioEngine.startAmbient(project.audio.ambientPreset, project.audio.ambientVolume);
  if (audioEngine.hasVoiceoverBuffer()) {
    audioEngine.startVoiceoverBuffer(0, project.voice.recordedAudioVolume);
  }

  return new Promise<ExportResult>((resolve, reject) => {
    let rafId = 0;
    let lastSlideId = '';
    const startPerf = performance.now();

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      audioEngine.stopAmbient();
      audioEngine.stopVoiceoverBuffer();
      audioEngine.stopSpeech();
    };

    const onAbort = () => {
      cleanup();
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      reject(new Error('Export cancelled'));
    };

    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });

    recorder.start(250);

    const tick = () => {
      if (signal.aborted) return;

      const elapsed = (performance.now() - startPerf) / 1000;
      if (elapsed >= totalDuration) {
        // Render final frame cleanly before stopping
        const lastSlide = slides[slides.length - 1];
        renderStudioFrame({
          ctx,
          width,
          height,
          globalTime: totalDuration,
          totalDuration,
          slide: lastSlide,
          slideElapsed: lastSlide.duration,
          motionStyle: project.motionStyle,
          backgroundMode: project.backgroundMode,
          colorTheme: project.colorTheme,
          watermark: project.watermark,
          logoImage,
          frequencyData: audioEngine.getFrequencyData(),
        });

        onProgress({
          percent: 100,
          currentTime: totalDuration,
          totalDuration,
          currentSlideLabel: lastSlide.indexLabel,
        });

        cleanup();
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        stoppedPromise
          .then((blob) => {
            signal.removeEventListener('abort', onAbort);
            const url = URL.createObjectURL(blob);
            const safeSlug = project.name
              .toLowerCase()
              .replace(/[^a-z0-9\u0980-\u09FF]+/gi, '-')
              .replace(/^-|-$/g, '')
              .slice(0, 36);
            const filename = `${safeSlug || 'rachib-tech-motion'}-${project.aspectRatio.replace(':', 'x')}.${extension}`;
            resolve({
              blob,
              url,
              mimeType: mimeType || 'video/webm',
              extension,
              filename,
            });
          })
          .catch((err) => {
            signal.removeEventListener('abort', onAbort);
            reject(err);
          });
        return;
      }

      const activeSlide =
        slides.find((s) => elapsed >= s.startTime && elapsed < s.endTime) ||
        slides[slides.length - 1];

      if (activeSlide.id !== lastSlideId) {
        lastSlideId = activeSlide.id;
        audioEngine.playTransitionSfx(
          project.audio.sfxPreset,
          project.audio.sfxVolume
        );
        if (speakDuringExport && project.voice.enabled) {
          const textToSpeak = activeSlide.subtitle
            ? `${activeSlide.title}. ${activeSlide.subtitle}`
            : activeSlide.title;
          audioEngine.speakText(textToSpeak, project.voice);
        }
      }

      renderStudioFrame({
        ctx,
        width,
        height,
        globalTime: elapsed,
        totalDuration,
        slide: activeSlide,
        slideElapsed: Math.max(0, elapsed - activeSlide.startTime),
        motionStyle: project.motionStyle,
        backgroundMode: project.backgroundMode,
        colorTheme: project.colorTheme,
        watermark: project.watermark,
        logoImage,
        frequencyData: audioEngine.getFrequencyData(),
      });

      onProgress({
        percent: Math.min(99, Math.round((elapsed / totalDuration) * 100)),
        currentTime: elapsed,
        totalDuration,
        currentSlideLabel: activeSlide.indexLabel,
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}
