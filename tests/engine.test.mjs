import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAR_SETS, COLOR_MODES, DEFAULT_SETTINGS, PRESETS } from '../src/engine/presets.js';
import { AnimationEngine } from '../src/engine/animationEngine.js';
import { AsciiRenderer } from '../src/engine/asciiRenderer.js';

function createMockContext(width, height, fillLuminanceFn) {
  const drawnTexts = [];
  const ctx = {
    fillStyle: '#000000',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: '',
    shadowBlur: 0,
    save() {},
    restore() {},
    translate() {},
    scale() {},
    clearRect() {},
    fillRect() {},
    drawImage() {},
    getImageData(_x, _y, w, h) {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let row = 0; row < h; row++) {
        for (let col = 0; col < w; col++) {
          const i = (row * w + col) * 4;
          const [r, g, b] = fillLuminanceFn
            ? fillLuminanceFn(col, row, w, h)
            : [180, 220, 200];
          data[i] = r;
          data[i + 1] = g;
          data[i + 2] = b;
          data[i + 3] = 255;
        }
      }
      return { data, width: w, height: h };
    },
    fillText(ch, x, y) {
      drawnTexts.push({ ch, x, y, fillStyle: ctx.fillStyle, shadowBlur: ctx.shadowBlur });
    },
  };
  return { ctx, drawnTexts, width, height };
}

function installMockDocument(fillLuminanceFn) {
  const sampleMock = createMockContext(120, 80, fillLuminanceFn);
  globalThis.document = {
    createElement(tag) {
      if (tag === 'canvas') {
        return {
          width: 120,
          height: 80,
          getContext() {
            return sampleMock.ctx;
          },
        };
      }
      return {};
    },
  };
}

test('Presets and character sets are complete and valid', () => {
  const expectedPresetIds = [
    'matrix',
    'classic',
    'minimal',
    'high_density',
    'neon',
    'ghost',
    'cyberpunk',
  ];
  assert.deepEqual(
    PRESETS.map((p) => p.id),
    expectedPresetIds
  );

  for (const preset of PRESETS) {
    assert.ok(CHAR_SETS[preset.settings.charSet], `Missing charSet ${preset.settings.charSet}`);
    assert.ok(
      COLOR_MODES.some((m) => m.id === preset.settings.colorMode),
      `Invalid colorMode ${preset.settings.colorMode}`
    );
    assert.ok(preset.settings.resolution >= 40 && preset.settings.resolution <= 240);
  }

  assert.equal(DEFAULT_SETTINGS.colorMode, 'green');
  assert.ok(CHAR_SETS[DEFAULT_SETTINGS.charSet]);
});

test('AnimationEngine computes reveal, fluid wave, pointer repulsion, and ripples', () => {
  const anim = new AnimationEngine();
  anim.revealStart = 1000;

  // Early reveal at center should be higher than outer corner
  const centerReveal = anim.getRevealFactor(0.5, 0.45, 1350);
  const cornerReveal = anim.getRevealFactor(0.0, 0.0, 1350);
  assert.ok(centerReveal > cornerReveal);

  // Full reveal after duration
  assert.equal(anim.getRevealFactor(0.0, 0.0, 4000), 1);

  // Mouse interaction displaces nearby characters more than idle
  const idleField = anim.sampleField({
    colNorm: 0.5,
    rowNorm: 0.5,
    timeSec: 1.5,
    animSpeed: 1.0,
    motionIntensity: 1.0,
    pointer: { x: 0.5, y: 0.5, speed: 0, active: false },
    frameDelta: 0,
    nowMs: 4000,
  });

  const activeField = anim.sampleField({
    colNorm: 0.52,
    rowNorm: 0.52,
    timeSec: 1.5,
    animSpeed: 1.0,
    motionIntensity: 1.0,
    pointer: { x: 0.5, y: 0.5, speed: 0.8, active: true },
    frameDelta: 0.3,
    nowMs: 4000,
  });

  assert.ok(activeField.brightnessBoost > idleField.brightnessBoost);
  assert.ok(
    Math.hypot(activeField.dx, activeField.dy) !== Math.hypot(idleField.dx, idleField.dy)
  );
});

test('AsciiRenderer maps luminance, invert, density, and all color modes accurately', () => {
  // Gradient from dark (left) to bright (right)
  installMockDocument((col, _row, w) => {
    const val = Math.round((col / (w - 1 || 1)) * 255);
    return [val, Math.min(255, val + 20), Math.max(0, val - 20)];
  });

  const anim = new AnimationEngine();
  anim.revealStart = 0; // Reveal completed
  const renderer = new AsciiRenderer(anim);

  const displayMock = createMockContext(1000, 800);
  const targetCanvas = {
    width: 1000,
    height: 800,
    getContext() {
      return displayMock.ctx;
    },
  };

  for (const mode of ['green', 'white', 'monochrome', 'rgb']) {
    displayMock.drawnTexts.length = 0;
    const stats = renderer.render({
      targetCanvas,
      sourceElement: {},
      sourceWidth: 480,
      sourceHeight: 560,
      settings: { ...DEFAULT_SETTINGS, resolution: 60, colorMode: mode },
      pointer: { x: 0.5, y: 0.5, speed: 0, active: false },
      timeSec: 2.0,
      nowMs: 5000,
    });

    assert.equal(stats.cols, 60);
    assert.ok(stats.rows > 30);
    assert.ok(stats.activeCharsCount > 0);
    assert.ok(displayMock.drawnTexts.length === stats.activeCharsCount);
    assert.match(displayMock.drawnTexts[0].fillStyle, /^rgb\(\d+, \d+, \d+\)$/);

    const text = renderer.getAsciiText();
    const lines = text.split('\n');
    assert.equal(lines.length, stats.rows);
    assert.equal(lines[0].length, stats.cols);
  }

  // Verify invert flips dark left pixels into visible characters
  const normalStats = renderer.render({
    targetCanvas,
    sourceElement: {},
    sourceWidth: 480,
    sourceHeight: 560,
    settings: { ...DEFAULT_SETTINGS, resolution: 50, density: 0.5, invert: false },
    pointer: { active: false },
    timeSec: 1.0,
    nowMs: 5000,
  });
  const normalFirstColChar = renderer.getAsciiText().split('\n')[10][0];

  renderer.render({
    targetCanvas,
    sourceElement: {},
    sourceWidth: 480,
    sourceHeight: 560,
    settings: { ...DEFAULT_SETTINGS, resolution: 50, density: 0.5, invert: true },
    pointer: { active: false },
    timeSec: 1.0,
    nowMs: 5000,
  });
  const invertedFirstColChar = renderer.getAsciiText().split('\n')[10][0];
  assert.notEqual(normalFirstColChar, invertedFirstColChar);
  assert.ok(normalStats.activeCharsCount > 0);
});
