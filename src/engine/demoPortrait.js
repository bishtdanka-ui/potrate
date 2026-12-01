/**
 * demoPortrait.js
 * Procedural Living Portrait synthesizer for Demo Mode.
 * Renders an expressive, sculpted portrait onto an offscreen canvas with:
 * - Organic breathing cadence
 * - Flowing hair strands driven by harmonic waves
 * - Blinking eyes with smooth mouse-reactive gaze tracking
 * - Cinematic rim lighting & subtle facial chiaroscuro
 */

export class DemoPortraitGenerator {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 480;
    this.canvas.height = 560;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

    this.nextBlinkAt = 2.6;
    this.blinkPhase = 0; // 0 = open, >0 = blinking
    this.gazeX = 0;
    this.gazeY = 0;
  }

  /**
   * Renders one frame of the procedural living portrait.
   * @param {number} timeSec - Elapsed animation time in seconds
   * @param {number} speed - Animation speed multiplier
   * @param {{ normX: number, normY: number, active: boolean }} pointer - Normalized pointer (-1..1)
   * @returns {HTMLCanvasElement}
   */
  renderFrame(timeSec, speed = 1.0, pointer = { normX: 0, normY: 0, active: false }) {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.46;

    // Smoothly interpolate eye gaze toward pointer or gentle ambient scan
    const targetGazeX = pointer.active
      ? Math.max(-1, Math.min(1, pointer.normX))
      : Math.sin(timeSec * 0.55) * 0.35;
    const targetGazeY = pointer.active
      ? Math.max(-1, Math.min(1, pointer.normY))
      : Math.cos(timeSec * 0.4) * 0.2;

    this.gazeX += (targetGazeX - this.gazeX) * 0.08;
    this.gazeY += (targetGazeY - this.gazeY) * 0.08;

    // Blink scheduling
    if (timeSec >= this.nextBlinkAt && this.blinkPhase <= 0) {
      this.blinkPhase = 0.001;
    }
    let eyeOpen = 1.0;
    if (this.blinkPhase > 0) {
      this.blinkPhase += 0.095 * Math.max(0.5, speed);
      if (this.blinkPhase >= Math.PI) {
        this.blinkPhase = 0;
        this.nextBlinkAt = timeSec + 2.8 + (Math.sin(timeSec * 12.3) * 0.5 + 0.5) * 2.4;
      } else {
        eyeOpen = Math.max(0.04, 1 - Math.sin(this.blinkPhase));
      }
    }

    // Organic breathing offset
    const breath = Math.sin(timeSec * 1.35 * Math.max(0.25, speed));
    const headBob = breath * 4.5;
    const shoulderBob = breath * 6.0;

    // Clear with deep obsidian backdrop
    ctx.fillStyle = '#020303';
    ctx.fillRect(0, 0, w, h);

    // Subtle atmospheric cyber halo behind portrait
    const bgGlow = ctx.createRadialGradient(cx, cy - 20 + headBob, 30, cx, cy, 260);
    bgGlow.addColorStop(0, 'rgba(55, 165, 115, 0.34)');
    bgGlow.addColorStop(0.55, 'rgba(18, 68, 48, 0.16)');
    bgGlow.addColorStop(1, 'rgba(2, 3, 3, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, w, h);

    // Flowing back hair strands
    this.#drawHairBack(ctx, cx, cy + headBob, timeSec, speed);

    // Neck & Shoulders (breathing silhouette)
    this.#drawShouldersAndNeck(ctx, cx, cy, headBob, shoulderBob);

    // Sculpted Head & Facial Planes
    this.#drawHead(ctx, cx, cy + headBob, timeSec);

    // Eyes (with gaze & blinking), Eyebrows, Nose, Lips
    this.#drawFeatures(ctx, cx, cy + headBob, eyeOpen, timeSec);

    // Front flowing hair locks & rim highlights
    this.#drawHairFront(ctx, cx, cy + headBob, timeSec, speed);

    // Subtle travelling light scan across portrait
    const scanY = ((timeSec * 55) % (h + 140)) - 70;
    const scanGrad = ctx.createLinearGradient(0, scanY - 45, 0, scanY + 45);
    scanGrad.addColorStop(0, 'rgba(0, 255, 136, 0)');
    scanGrad.addColorStop(0.5, 'rgba(120, 255, 195, 0.08)');
    scanGrad.addColorStop(1, 'rgba(0, 255, 136, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, 0, w, h);

    return canvas;
  }

  #drawHairBack(ctx, cx, cy, timeSec, speed) {
    ctx.save();
    const t = timeSec * Math.max(0.2, speed);

    // Base dark silhouette mass behind head
    const hairMass = ctx.createRadialGradient(cx, cy - 20, 40, cx, cy + 40, 200);
    hairMass.addColorStop(0, '#2e493e');
    hairMass.addColorStop(0.65, '#13201b');
    hairMass.addColorStop(1, '#040706');

    ctx.fillStyle = hairMass;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 15, 136, 175, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing strands left & right
    for (let i = -9; i <= 9; i++) {
      if (Math.abs(i) < 2) continue;
      const side = i < 0 ? -1 : 1;
      const dist = Math.abs(i);
      const startX = cx + i * 11;
      const startY = cy - 98 + dist * 4;
      const wave1 = Math.sin(t * 1.4 + i * 0.7) * (10 + dist * 1.6);
      const wave2 = Math.cos(t * 1.1 + i * 0.5) * (14 + dist * 1.8);

      ctx.strokeStyle =
        dist % 2 === 0 ? 'rgba(95, 220, 165, 0.28)' : 'rgba(52, 120, 92, 0.35)';
      ctx.lineWidth = 6 - dist * 0.25;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(
        startX + side * 28 + wave1 * 0.6,
        cy + 10,
        startX + side * 38 + wave2,
        cy + 115,
        startX + side * (22 + dist * 3) + wave1,
        cy + 210 + dist * 4
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  #drawShouldersAndNeck(ctx, cx, cy, headBob, shoulderBob) {
    ctx.save();
    // Shoulders / jacket silhouette
    const torsoGrad = ctx.createLinearGradient(cx - 170, cy + 130, cx + 170, cy + 310);
    torsoGrad.addColorStop(0, '#10241c');
    torsoGrad.addColorStop(0.45, '#467a63');
    torsoGrad.addColorStop(0.7, '#224537');
    torsoGrad.addColorStop(1, '#09120e');

    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 190, cy + 320);
    ctx.quadraticCurveTo(cx - 175, cy + 195 + shoulderBob, cx - 54, cy + 165 + shoulderBob);
    ctx.lineTo(cx + 54, cy + 165 + shoulderBob);
    ctx.quadraticCurveTo(cx + 175, cy + 195 + shoulderBob, cx + 190, cy + 320);
    ctx.closePath();
    ctx.fill();

    // Collarbone / Cyber lapel highlights
    ctx.strokeStyle = 'rgba(180, 255, 220, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 65, cy + 172 + shoulderBob);
    ctx.lineTo(cx, cy + 250 + shoulderBob);
    ctx.lineTo(cx + 65, cy + 172 + shoulderBob);
    ctx.stroke();

    // Neck cylinder shading
    const neckGrad = ctx.createLinearGradient(cx - 42, 0, cx + 42, 0);
    neckGrad.addColorStop(0, '#1e352b');
    neckGrad.addColorStop(0.35, '#86bfa5');
    neckGrad.addColorStop(0.65, '#598d77');
    neckGrad.addColorStop(1, '#12221c');
    ctx.fillStyle = neckGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + 88 + headBob);
    ctx.lineTo(cx - 44, cy + 180 + shoulderBob);
    ctx.quadraticCurveTo(cx, cy + 204 + shoulderBob, cx + 44, cy + 180 + shoulderBob);
    ctx.lineTo(cx + 38, cy + 88 + headBob);
    ctx.closePath();
    ctx.fill();

    // Chin cast shadow on neck
    const chinShadow = ctx.createRadialGradient(cx, cy + 100 + headBob, 8, cx, cy + 115 + headBob, 62);
    chinShadow.addColorStop(0, 'rgba(2, 6, 4, 0.85)');
    chinShadow.addColorStop(1, 'rgba(2, 6, 4, 0)');
    ctx.fillStyle = chinShadow;
    ctx.fillRect(cx - 55, cy + 85 + headBob, 110, 60);

    ctx.restore();
  }

  #drawHead(ctx, cx, cy, timeSec) {
    ctx.save();

    // Sculpted face path
    ctx.beginPath();
    ctx.moveTo(cx, cy - 126);
    ctx.bezierCurveTo(cx + 78, cy - 126, cx + 96, cy - 52, cx + 90, cy + 14);
    ctx.bezierCurveTo(cx + 84, cy + 68, cx + 42, cy + 116, cx, cy + 122);
    ctx.bezierCurveTo(cx - 42, cy + 116, cx - 84, cy + 68, cx - 90, cy + 14);
    ctx.bezierCurveTo(cx - 96, cy - 52, cx - 78, cy - 126, cx, cy - 126);
    ctx.closePath();

    // Key light from top-left + emerald cyber rim light on right
    const faceLightX = cx - 28 + Math.sin(timeSec * 0.5) * 6;
    const faceLightY = cy - 42;
    const skinGrad = ctx.createRadialGradient(faceLightX, faceLightY, 18, cx + 10, cy + 10, 155);
    skinGrad.addColorStop(0, '#f3fff9');
    skinGrad.addColorStop(0.32, '#c8eadb');
    skinGrad.addColorStop(0.68, '#5f947f');
    skinGrad.addColorStop(0.92, '#213f33');
    skinGrad.addColorStop(1, '#0b1712');
    ctx.fillStyle = skinGrad;
    ctx.fill();

    // Rim highlight on right jaw / cheek
    ctx.strokeStyle = 'rgba(130, 255, 200, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Cheekbone & temple sculpting shadows
    const leftCheekShadow = ctx.createRadialGradient(cx - 64, cy + 28, 4, cx - 64, cy + 28, 46);
    leftCheekShadow.addColorStop(0, 'rgba(10, 25, 19, 0.42)');
    leftCheekShadow.addColorStop(1, 'rgba(10, 25, 19, 0)');
    ctx.fillStyle = leftCheekShadow;
    ctx.beginPath();
    ctx.arc(cx - 64, cy + 28, 46, 0, Math.PI * 2);
    ctx.fill();

    const rightCheekShadow = ctx.createRadialGradient(cx + 62, cy + 24, 6, cx + 62, cy + 24, 52);
    rightCheekShadow.addColorStop(0, 'rgba(8, 22, 16, 0.52)');
    rightCheekShadow.addColorStop(1, 'rgba(8, 22, 16, 0)');
    ctx.fillStyle = rightCheekShadow;
    ctx.beginPath();
    ctx.arc(cx + 62, cy + 24, 52, 0, Math.PI * 2);
    ctx.fill();

    // Forehead highlight
    const foreheadGlow = ctx.createRadialGradient(cx - 12, cy - 66, 4, cx - 12, cy - 66, 54);
    foreheadGlow.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    foreheadGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = foreheadGlow;
    ctx.fillRect(cx - 75, cy - 115, 150, 80);

    ctx.restore();
  }

  #drawFeatures(ctx, cx, cy, eyeOpen, timeSec) {
    ctx.save();

    // Eye sockets subtle depth
    [-34, 34].forEach((ox) => {
      const sock = ctx.createRadialGradient(cx + ox, cy - 14, 4, cx + ox, cy - 14, 30);
      sock.addColorStop(0, 'rgba(10, 26, 20, 0.58)');
      sock.addColorStop(1, 'rgba(10, 26, 20, 0)');
      ctx.fillStyle = sock;
      ctx.beginPath();
      ctx.arc(cx + ox, cy - 14, 30, 0, Math.PI * 2);
      ctx.fill();
    });

    // Eyebrows
    ctx.strokeStyle = '#0c1612';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    // Left brow
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy - 31);
    ctx.quadraticCurveTo(cx - 34, cy - 41, cx - 13, cy - 33);
    ctx.stroke();
    // Right brow
    ctx.beginPath();
    ctx.moveTo(cx + 13, cy - 33);
    ctx.quadraticCurveTo(cx + 34, cy - 41, cx + 56, cy - 31);
    ctx.stroke();

    // Eyes (with blink & gaze tracking)
    [-34, 34].forEach((ox) => {
      const ex = cx + ox;
      const ey = cy - 14;
      const rx = 18;
      const ry = Math.max(1.2, 9.5 * eyeOpen);

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();

      // Sclera
      ctx.fillStyle = '#dffcf0';
      ctx.fillRect(ex - rx, ey - 12, rx * 2, 24);

      // Iris tracking pointer gaze
      const ix = ex + this.gazeX * 5.2;
      const iy = ey + this.gazeY * 2.5;
      const irisGrad = ctx.createRadialGradient(ix, iy, 1, ix, iy, 8.5);
      irisGrad.addColorStop(0, '#00ff9d');
      irisGrad.addColorStop(0.55, '#19795a');
      irisGrad.addColorStop(1, '#081d15');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(ix, iy, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Pupil
      ctx.fillStyle = '#020504';
      ctx.beginPath();
      ctx.arc(ix, iy, 4, 0, Math.PI * 2);
      ctx.fill();

      // Crisp specular glint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ix - 2.3, iy - 2.3, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Upper lash line
      ctx.strokeStyle = '#070f0c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex - rx, ey);
      ctx.quadraticCurveTo(ex, ey - ry * 1.45, ex + rx, ey);
      ctx.stroke();
    });

    // Nose bridge highlight & nostrils
    const noseBridge = ctx.createLinearGradient(cx - 8, cy - 18, cx + 10, cy + 36);
    noseBridge.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    noseBridge.addColorStop(1, 'rgba(220, 255, 240, 0.72)');
    ctx.strokeStyle = noseBridge;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 14);
    ctx.lineTo(cx - 1, cy + 28);
    ctx.stroke();

    // Nose tip shadow & nostrils
    ctx.fillStyle = 'rgba(10, 24, 18, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cx - 10, cy + 34, 4.5, 2.5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(cx + 10, cy + 34, 4.5, 2.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted lips
    const subtleSmile = Math.sin(timeSec * 0.7) * 1.2;
    // Upper lip (darker)
    ctx.fillStyle = '#254a3b';
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 64);
    ctx.quadraticCurveTo(cx - 11, cy + 55, cx, cy + 59);
    ctx.quadraticCurveTo(cx + 11, cy + 55, cx + 28, cy + 64);
    ctx.quadraticCurveTo(cx, cy + 67 + subtleSmile, cx - 28, cy + 64);
    ctx.closePath();
    ctx.fill();

    // Lower lip (highlight)
    const lowerLipGrad = ctx.createLinearGradient(0, cy + 64, 0, cy + 79);
    lowerLipGrad.addColorStop(0, '#6aa98e');
    lowerLipGrad.addColorStop(0.5, '#c8f6e2');
    lowerLipGrad.addColorStop(1, '#2d5746');
    ctx.fillStyle = lowerLipGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 65);
    ctx.quadraticCurveTo(cx, cy + 81 + subtleSmile, cx + 24, cy + 65);
    ctx.quadraticCurveTo(cx, cy + 68 + subtleSmile, cx - 24, cy + 65);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  #drawHairFront(ctx, cx, cy, timeSec, speed) {
    ctx.save();
    const t = timeSec * Math.max(0.2, speed);

    // Top hair crown
    const crownGrad = ctx.createLinearGradient(cx - 95, cy - 150, cx + 95, cy - 60);
    crownGrad.addColorStop(0, '#13241d');
    crownGrad.addColorStop(0.4, '#4c826b');
    crownGrad.addColorStop(0.75, '#193127');
    crownGrad.addColorStop(1, '#08120e');
    ctx.fillStyle = crownGrad;

    ctx.beginPath();
    ctx.moveTo(cx - 98, cy - 28);
    ctx.bezierCurveTo(cx - 108, cy - 112, cx - 48, cy - 154, cx + 8, cy - 148);
    ctx.bezierCurveTo(cx + 78, cy - 142, cx + 106, cy - 92, cx + 98, cy - 22);
    ctx.bezierCurveTo(cx + 82, cy - 78, cx + 38, cy - 106, cx - 10, cy - 102);
    ctx.bezierCurveTo(cx - 58, cy - 98, cx - 84, cy - 72, cx - 98, cy - 28);
    ctx.closePath();
    ctx.fill();

    // Sweeping front strands reacting gently to wave & pointer
    const wind = this.gazeX * 8;
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1;
      const idx = i % 3;
      const sway = Math.sin(t * 1.6 + i * 0.9) * (6 + idx * 3) + wind * 0.6;
      const sx = cx + side * (74 + idx * 11);
      const sy = cy - 76 + idx * 14;

      ctx.strokeStyle = idx === 0 ? 'rgba(175, 255, 222, 0.42)' : 'rgba(42, 85, 67, 0.72)';
      ctx.lineWidth = 4.5 - idx * 0.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + side * 14 + sway * 0.5, cy + 20, sx + side * 8 + sway, cy + 125 + idx * 24);
      ctx.stroke();
    }

    ctx.restore();
  }
}
