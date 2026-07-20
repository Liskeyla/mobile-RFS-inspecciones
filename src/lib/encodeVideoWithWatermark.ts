export type WatermarkInfo = {
  contenedor: string;
  fechaHora?: string;
};

export function formatWatermarkDateTime(date = new Date()) {
  return date.toLocaleString('es-EC', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function watermarkStampFromIso(iso?: string) {
  if (!iso) return formatWatermarkDateTime();
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return formatWatermarkDateTime();
  return formatWatermarkDateTime(d);
}

function fitVideoInRect(
  videoW: number,
  videoH: number,
  boxW: number,
  boxH: number,
): { x: number; y: number; w: number; h: number } {
  if (videoW <= 0 || videoH <= 0) return { x: 0, y: 0, w: boxW, h: boxH };
  const videoAspect = videoW / videoH;
  const boxAspect = boxW / boxH;
  if (videoAspect > boxAspect) {
    const w = boxW;
    const h = boxW / videoAspect;
    return { x: 0, y: (boxH - h) / 2, w, h };
  }
  const h = boxH;
  const w = boxH * videoAspect;
  return { x: (boxW - w) / 2, y: 0, w, h };
}

function drawVideoWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  wm: WatermarkInfo,
) {
  const stamp = wm.fechaHora ?? formatWatermarkDateTime();
  const text = `${wm.contenedor}  ·  ${stamp}`;
  ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  const paddingX = 14;
  const barHeight = 32;
  const textWidth = ctx.measureText(text).width;
  const barWidth = Math.min(width - 16, textWidth + paddingX * 2);
  const x = (width - barWidth) / 2;
  const y = height - barHeight - 10;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
  ctx.beginPath();
  ctx.roundRect(x, y, barWidth, barHeight, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + barWidth / 2, y + barHeight / 2);
}

function drawSingleVideoFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  video: HTMLVideoElement,
  wm: WatermarkInfo,
) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  if (video.readyState >= 2) {
    const vw = video.videoWidth || width;
    const vh = video.videoHeight || height;
    const fit = fitVideoInRect(vw, vh, width, height);
    ctx.drawImage(video, fit.x, fit.y, fit.w, fit.h);
  }
  drawVideoWatermark(ctx, width, height, wm);
}

function computeSingleVideoExportSize(video: HTMLVideoElement, maxWidth = 1280) {
  const vw = video.videoWidth || 1280;
  const vh = video.videoHeight || 720;
  const scale = vw > maxWidth ? maxWidth / vw : 1;
  return {
    width: Math.max(1, Math.floor(vw * scale)),
    height: Math.max(1, Math.floor(vh * scale)),
  };
}

export type EncodeVideoWithWatermarkOptions = {
  videoUrl: string;
  contenedor: string;
  fechaRegistro?: string;
};

function pickRecorderMime() {
  const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return 'video/webm';
}

async function prepareVideoElement(src: string): Promise<HTMLVideoElement> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = src;
  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('No se pudo cargar el video.'));
  });
  document.body.appendChild(video);
  video.style.cssText =
    'position:fixed;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none';
  return video;
}

async function seekVideo(video: HTMLVideoElement, time: number) {
  if (Math.abs(video.currentTime - time) < 0.05) return;
  await new Promise<void>((resolve, reject) => {
    video.onseeked = () => resolve();
    video.onerror = () => reject(new Error('No se pudo posicionar el video.'));
    video.currentTime = time;
  });
}

function isPlaybackComplete(video: HTMLVideoElement) {
  if (video.ended) return true;
  const duration = video.duration;
  return Number.isFinite(duration) && duration > 0 && video.currentTime >= duration - 0.08;
}

/** Aplica marca de agua al registrar (solo web). */
export async function encodeVideoWithWatermark({
  videoUrl,
  contenedor,
  fechaRegistro,
}: EncodeVideoWithWatermarkOptions): Promise<Blob> {
  const video = await prepareVideoElement(videoUrl);
  const { width, height } = computeSingleVideoExportSize(video);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo preparar el video.');

  const wm = { contenedor, fechaHora: watermarkStampFromIso(fechaRegistro) };
  const mime = pickRecorderMime();
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: mime });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const blobReady = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      if (blob.size === 0) reject(new Error('Video vacío'));
      else resolve(blob);
    };
    recorder.onerror = () => reject(new Error('Error al aplicar marca de agua.'));
  });

  await seekVideo(video, 0);
  drawSingleVideoFrame(ctx, width, height, video, wm);
  recorder.start(250);

  const durationSec = Number.isFinite(video.duration) ? video.duration : 120;
  const maxWaitMs = Math.min(Math.max(durationSec * 1000 + 3000, 5000), 180_000);

  try {
    await video.play();
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        if (isPlaybackComplete(video)) resolve();
        else reject(new Error('Tiempo de espera agotado.'));
      }, maxWaitMs);
      const tick = () => {
        drawSingleVideoFrame(ctx, width, height, video, wm);
        if (isPlaybackComplete(video)) {
          window.clearTimeout(timeout);
          resolve();
        } else if (video.error) {
          window.clearTimeout(timeout);
          reject(new Error('Error al reproducir el video.'));
        } else {
          requestAnimationFrame(tick);
        }
      };
      tick();
    });
  } finally {
    if (recorder.state !== 'inactive') {
      recorder.requestData();
      recorder.stop();
    }
    video.remove();
  }

  return blobReady;
}
