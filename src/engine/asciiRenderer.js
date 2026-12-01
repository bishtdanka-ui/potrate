/**
 * asciiRenderer.js
 * High-performance ASCII Conversion & Canvas Rendering Engine.
 * - Samples webcam video, uploaded images, or demo portrait via a single reusable offscreen canvas
 * - Applies contrast, brightness, invert, density gating, and character set mapping
 * - Computes frame-to-frame luminance delta for live motion displacement
 * - Supports Green, White, Monochrome, and RGB color modes + phosphor glow
 * - Exports clean plain-text ASCII snapshots
 */

import { CHAR_SETS } from './presets.js';

export class AsciiRenderer {
  constructor(animationEngine) {
    this.animationEngine = animationEngine;

    // Single reusable offscreen sampling canvas (prevents memory churn)
    this.sampleCanvas = document.createElement('canvas');
    this.sampleCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });

    // Previous frame luminance buffer for motion detection
    this.prevLuminance = null;
    this.lastGrid = [];
    this.lastCols = 0;
    this.lastRows = 0;
  }

  /**
   * Renders a frame from any draw-compatible source (HTMLVideoElement, HTMLImageElement, HTMLCanvasElement)
   * onto the destination display canvas.
   */
  render({
    targetCanvas,
    sourceElement,
    sourceWidth,
    sourceHeight,
    settings,
    pointer,
    timeSec,
    nowMs,
    mirror = false,
  }) {
    if (!targetCanvas || !sourceElement || !sourceWidth || !sourceHeight) {
      return null;
    }

    const ctx = targetCanvas.getContext('2d');
    const displayW = targetCanvas.width;
    const displayH = targetCanvas.height;
    if (displayW <= 0 || displayH <= 0) return null;

    // 1. Determine ASCII grid resolution preserving aspect ratio
    // Monospace character height is ~1.82x its width, so we scale rows accordingly.
    const cols = Math.max(24, Math.min(240, Math.round(settings.resolution)));
    const charAspect = 0.56;
    const sourceAspect = sourceWidth / sourceHeight;
    const rows = Math.max(16, Math.round((cols / sourceAspect) * charAspect));

    // Resize offscreen sampler only when grid dimensions change
    if (this.sampleCanvas.width !== cols || this.sampleCanvas.height !== rows) {
      this.sampleCanvas.width = cols;
      this.sampleCanvas.height = rows;
      this.prevLuminance = new Float32Array(cols * rows);
    }

    // 2. Draw source into offscreen sampler
    const sCtx = this.sampleCtx;
    sCtx.save();
    sCtx.clearRect(0, 0, cols, rows);
    if (mirror) {
      sCtx.translate(cols, 0);
      sCtx.scale(-1, 1);
    }
    sCtx.drawImage(sourceElement, 0, 0, cols, rows);
    sCtx.restore();

    const frame = sCtx.getImageData(0, 0, cols, rows);
    const pixels = frame.data;

    // 3. Clear target display canvas
    ctx.fillStyle = '#030504';
    ctx.fillRect(0, 0, displayW, displayH);

    // 4. Compute aspect-preserving responsive character geometry centered inside targetCanvas
    const padding = 0.94;
    const maxW = displayW * padding;
    const maxH = displayH * padding;
    let gridPixelW = maxW;
    let gridPixelH = gridPixelW / sourceAspect;
    if (gridPixelH > maxH) {
      gridPixelH = maxH;
      gridPixelW = gridPixelH * sourceAspect;
    }

    const cellW = gridPixelW / cols;
    const cellH = gridPixelH / rows;
    // Monospace advance width is ~0.6 * fontSize, matching cellW when fontSize ≈ cellH
    const sizeMultiplier = settings.charSize / 10;
    const fontSize = Math.max(4, Math.min(34, cellH * 1.04 * sizeMultiplier));

    ctx.font = `600 ${fontSize.toFixed(1)}px "JetBrains Mono", "Fira Code", Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const charSetObj = CHAR_SETS[settings.charSet] || CHAR_SETS.detailed;
    const chars = charSetObj.chars;
    const charLen = chars.length;

    const contrast = settings.contrast;
    const brightness = settings.brightness;
    const density = settings.density;
    const invert = settings.invert;
    const colorMode = settings.colorMode;
    const useGlow = settings.glow;

    this.animationEngine.pruneRipples(nowMs);

    // Prepare text snapshot buffer
    const textRows = new Array(rows);
    let activeCharsCount = 0;

    // Subtle organic global breathing scale
    const breathScale =
      1 + Math.sin(timeSec * 1.3 * Math.max(0.2, settings.animSpeed)) * 0.008 * settings.motionIntensity;
    const motionScale = Math.max(0.6, cellH / 8);

    // Reset shadow before loop
    ctx.shadowBlur = 0;

    for (let y = 0; y < rows; y++) {
      const rowNorm = y / (rows - 1 || 1);
      let rowString = '';

      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const p = idx * 4;

        const r = pixels[p];
        const g = pixels[p + 1];
        const b = pixels[p + 2];

        // Perceptual luminance (Rec. 709) normalized 0..1
        let lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

        // Motion delta against previous frame
        const prevLum = this.prevLuminance ? this.prevLuminance[idx] : lum;
        const frameDelta = Math.abs(lum - prevLum);
        if (this.prevLuminance) {
          this.prevLuminance[idx] = prevLum * 0.65 + lum * 0.35;
        }

        // Apply brightness & contrast curve
        lum = (lum - 0.5) * contrast + 0.5;
        lum *= brightness;
        if (invert) {
          lum = 1 - lum;
        }
        lum = Math.max(0, Math.min(1, lum));

        const colNorm = x / (cols - 1 || 1);

        // Cinematic reveal gate
        const reveal = this.animationEngine.getRevealFactor(colNorm, rowNorm, nowMs);
        if (reveal <= 0.01) {
          rowString += ' ';
          continue;
        }

        // Sample animation displacement & shimmer field
        const field = this.animationEngine.sampleField({
          colNorm,
          rowNorm,
          timeSec,
          animSpeed: settings.animSpeed,
          motionIntensity: settings.motionIntensity,
          pointer,
          frameDelta,
          nowMs,
        });

        // Density threshold: lower density drops faint background pixels cleanly
        const minLumThreshold = (1 - density) * 0.72;
        const modulatedLum = Math.max(0, Math.min(1, (lum + field.brightnessBoost) * reveal));

        if (modulatedLum <= minLumThreshold) {
          rowString += ' ';
          continue;
        }

        // Map luminance to character ramp
        const normRamp = (modulatedLum - minLumThreshold) / Math.max(0.05, 1 - minLumThreshold);
        let charIndex = Math.floor(normRamp * (charLen - 1));
        if (field.charJitter !== 0) {
          charIndex = Math.max(1, Math.min(charLen - 1, charIndex + (field.charJitter % 3)));
        }

        const ch = chars[charIndex];
        rowString += ch;

        if (ch === ' ') continue;
        activeCharsCount++;

        // Compute draw position with breathing scale + animation displacement
        const centeredX = (x + 0.5 - cols * 0.5) * cellW * breathScale + displayW * 0.5;
        const centeredY = (y + 0.5 - rows * 0.5) * cellH * breathScale + displayH * 0.5;
        const drawX = centeredX + field.dx * motionScale;
        const drawY = centeredY + field.dy * motionScale;

        // Color calculation
        ctx.fillStyle = this.#resolveColor(colorMode, modulatedLum, r, g, b, brightness, contrast);

        // Selective phosphor glow only on the brightest peaks to preserve 60fps
        if (useGlow && modulatedLum > 0.76) {
          ctx.shadowColor =
            colorMode === 'rgb'
              ? `rgb(${r}, ${g}, ${b})`
              : colorMode === 'green'
                ? 'rgba(0, 255, 136, 0.75)'
                : 'rgba(255, 255, 255, 0.55)';
          ctx.shadowBlur = 7;
        } else if (ctx.shadowBlur !== 0) {
          ctx.shadowBlur = 0;
        }

        ctx.fillText(ch, drawX, drawY);
      }

      textRows[y] = rowString;
    }

    ctx.shadowBlur = 0;
    this.lastGrid = textRows;
    this.lastCols = cols;
    this.lastRows = rows;

    return {
      cols,
      rows,
      activeCharsCount,
    };
  }

  #resolveColor(mode, lum, r, g, b, brightness, contrast) {
    if (mode === 'rgb') {
      const cr = Math.max(0, Math.min(255, Math.round(((r / 255 - 0.5) * contrast + 0.5) * brightness * 255)));
      const cg = Math.max(0, Math.min(255, Math.round(((g / 255 - 0.5) * contrast + 0.5) * brightness * 255)));
      const cb = Math.max(0, Math.min(255, Math.round(((b / 255 - 0.5) * contrast + 0.5) * brightness * 255)));
      return `rgb(${cr}, ${cg}, ${cb})`;
    }

    if (mode === 'white') {
      const v = Math.round(55 + lum * 200);
      return `rgb(${v}, ${v}, ${v})`;
    }

    if (mode === 'monochrome') {
      const rCol = Math.round(45 + lum * 165);
      const gCol = Math.round(62 + lum * 185);
      const bCol = Math.round(68 + lum * 182);
      return `rgb(${rCol}, ${gCol}, ${bCol})`;
    }

    // Default: Neon Green phosphor ramp (#062616 -> #00ff88 -> #d4ffea)
    if (lum > 0.86) {
      const t = (lum - 0.86) / 0.14;
      const rr = Math.round(t * 215);
      const gg = 255;
      const bb = Math.round(136 + t * 105);
      return `rgb(${rr}, ${gg}, ${bb})`;
    }
    const gVal = Math.round(48 + lum * 207);
    const bVal = Math.round(24 + lum * 116);
    const rVal = Math.round(lum * 22);
    return `rgb(${rVal}, ${gVal}, ${bVal})`;
  }

  /**
   * Returns the latest rendered ASCII frame as a newline-separated string.
   */
  getAsciiText() {
    if (!this.lastGrid || this.lastGrid.length === 0) return '';
    return this.lastGrid.join('\n');
  }
}
