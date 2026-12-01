/**
 * animationEngine.js
 * Computes organic fluid wave displacement, mouse-reactive ripple fields,
 * optical-flow motion displacement, breathing scale, and cinematic reveal sweeps.
 */

export class AnimationEngine {
  constructor() {
    this.revealStart = performance.now();
    this.revealDurationMs = 1750;
    this.ripples = [];
    this.lastPointerMove = 0;
  }

  /**
   * Triggers a fresh cinematic reveal animation (radial + scanline emergence).
   */
  triggerReveal() {
    this.revealStart = performance.now();
  }

  /**
   * Adds an interactive ripple wave at normalized canvas coordinates (0..1).
   */
  addRipple(nx, ny, strength = 1.0) {
    this.ripples.push({
      nx,
      ny,
      bornAt: performance.now(),
      strength,
    });
    if (this.ripples.length > 6) {
      this.ripples.shift();
    }
  }

  /**
   * Cleans up expired ripples.
   */
  pruneRipples(nowMs) {
    this.ripples = this.ripples.filter((r) => nowMs - r.bornAt < 1800);
  }

  /**
   * Returns cinematic reveal factor [0..1] for a given cell.
   */
  getRevealFactor(colNorm, rowNorm, nowMs) {
    const elapsed = nowMs - this.revealStart;
    if (elapsed >= this.revealDurationMs) return 1;
    const progress = elapsed / this.revealDurationMs;

    // Combine center-out radial reveal with subtle row stagger
    const dx = colNorm - 0.5;
    const dy = rowNorm - 0.45;
    const radialDist = Math.sqrt(dx * dx + dy * dy) * 1.15;
    const threshold = progress * 1.45 - radialDist * 0.55 - rowNorm * 0.12;
    return Math.max(0, Math.min(1, threshold * 2.5));
  }

  /**
   * Computes per-character spatial displacement, brightness modulation, and glitch shift.
   */
  sampleField({
    colNorm,
    rowNorm,
    timeSec,
    animSpeed,
    motionIntensity,
    pointer,
    frameDelta,
    nowMs,
  }) {
    const speed = Math.max(0, animSpeed);
    const intensity = Math.max(0, motionIntensity);

    // 1. Organic fluid wave & subtle breathing
    const t = timeSec * speed;
    const waveX =
      Math.sin(rowNorm * 9.0 + t * 1.8) * 1.35 +
      Math.cos(colNorm * 6.0 - t * 1.2) * 0.7;
    const waveY =
      Math.cos(colNorm * 8.0 + t * 1.5) * 1.0 +
      Math.sin((colNorm + rowNorm) * 7.0 - t * 2.0) * 0.5;

    // Subtle shimmer in character brightness
    const shimmer =
      Math.sin(colNorm * 14.0 + rowNorm * 11.0 - t * 2.7) * 0.08 * intensity;

    let dx = waveX * intensity;
    let dy = waveY * intensity;
    let brightnessBoost = shimmer;
    let charJitter = 0;

    // 2. Real-time frame motion displacement (reactive to webcam/video changes)
    if (frameDelta > 0.06 && intensity > 0) {
      const motionPower = Math.min(1.0, frameDelta * 2.4) * intensity;
      dx += Math.sin(timeSec * 28 + rowNorm * 40) * 3.8 * motionPower;
      dy += Math.cos(timeSec * 24 + colNorm * 35) * 2.6 * motionPower;
      brightnessBoost += motionPower * 0.25;
      charJitter += Math.round(motionPower * 4);
    }

    // 3. Mouse-reactive radial displacement + energy halo
    if (pointer && pointer.active) {
      const mdx = colNorm - pointer.x;
      const mdy = rowNorm - pointer.y;
      const dist = Math.sqrt(mdx * mdx + mdy * mdy);
      const radius = 0.22;

      if (dist < radius && dist > 0.0001) {
        const falloff = 1 - dist / radius;
        const smooth = falloff * falloff;
        const angle = Math.atan2(mdy, mdx);
        const push = (10.5 + pointer.speed * 18) * smooth * Math.max(0.35, intensity);

        // Tangential swirl + radial push
        dx += (Math.cos(angle) * 0.72 - Math.sin(angle) * 0.55) * push;
        dy += (Math.sin(angle) * 0.72 + Math.cos(angle) * 0.55) * push;
        brightnessBoost += smooth * 0.28;
        charJitter += Math.round(smooth * 5);
      }
    }

    // 4. Interactive click ripples
    for (let i = 0; i < this.ripples.length; i++) {
      const ripple = this.ripples[i];
      const age = (nowMs - ripple.bornAt) / 1000;
      const rdx = colNorm - ripple.nx;
      const rdy = rowNorm - ripple.ny;
      const rdist = Math.sqrt(rdx * rdx + rdy * rdy);
      const ringRadius = age * 0.58;
      const ringDist = Math.abs(rdist - ringRadius);

      if (ringDist < 0.085) {
        const env = (1 - ringDist / 0.085) * Math.max(0, 1 - age / 1.8);
        const wave = Math.sin((rdist - ringRadius) * 65) * env * ripple.strength;
        const ang = Math.atan2(rdy, rdx);
        dx += Math.cos(ang) * wave * 12;
        dy += Math.sin(ang) * wave * 12;
        brightnessBoost += env * 0.34;
      }
    }

    return { dx, dy, brightnessBoost, charJitter };
  }
}
