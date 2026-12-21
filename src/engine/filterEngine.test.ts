import test from 'node:test';
import assert from 'node:assert/strict';
import { FILTER_CATEGORIES } from './filterTypes.ts';
import {
  FILTER_PRESETS,
  PUBLIC_FILTER_PRESETS,
  getFilterPresetById,
} from './filterCatalog.ts';
import {
  clearBakedLutCache,
  parseCubeLut,
  processFilterPixels,
  queryFilters,
  sampleLut3D,
} from './filterEngine.ts';

function buildTestPattern(width = 16, height = 16): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const u = x / (width - 1);
      const v = y / (height - 1);
      // Rich mix of shadows, skin tones, foliage greens, sky blues, and bright highlights
      buf[i] = Math.round(255 * Math.min(1, u * 0.9 + v * 0.25));
      buf[i + 1] = Math.round(255 * Math.min(1, (1 - Math.abs(u - 0.5)) * 0.85 + v * 0.2));
      buf[i + 2] = Math.round(255 * Math.min(1, (1 - u) * 0.75 + (1 - v) * 0.35));
      buf[i + 3] = 255;
    }
  }
  return buf;
}

function meanAbsDiff(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < a.length; i += 4) {
    sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    count += 3;
  }
  return sum / Math.max(1, count);
}

test('All 20 filter categories exist and are populated with presets', () => {
  assert.equal(FILTER_CATEGORIES.length, 20);
  const expectedCategories = [
    'Featured', 'New', 'Hits', 'Life', 'Movies', 'Portrait', 'Mono', 'Retro',
    'Scenery', 'Night', 'Food', 'Photo Booth', 'Style', 'Pro', 'Vintage',
    'Cinematic', 'Film', 'Camera', 'Social Media', 'Creative',
  ];
  for (const cat of expectedCategories) {
    assert.ok((FILTER_CATEGORIES as readonly string[]).includes(cat), `Missing category: ${cat}`);
    const matches = PUBLIC_FILTER_PRESETS.filter((f) => f.categories.includes(cat as never));
    assert.ok(matches.length >= 2, `Category "${cat}" should have at least 2 filters, got ${matches.length}`);
  }
});

test('All requested filter names exist with unique IDs and descriptions', () => {
  const requiredNames = [
    // Featured
    'Enhance', '4K', 'Vivid Verse', 'Fresh Lime', 'Radiant', 'Clear II', 'Focus', 'Vivid 2', 'Calm',
    // Life / Portrait / Scenery / Food
    'Peach Glow', 'Sunkissed', 'Matte Wheat 2', 'Low-key', 'Vivid',
    // Movies / Cinematic / Night
    'Oppenheimer', 'Orange Blue', 'Black Gold', 'Cyan Red', '2077',
    // Mono
    'BW 3', 'Black & White', 'Matte Mono', 'High Contrast Mono',
    // Retro
    '90s', '1980', 'VHS III', 'Lofi II', 'Vintage', 'Old Film', 'Matte', 'Film Grain', 'Faded', 'Warm Vintage',
    // Additional Creative
    '160C', '400H', '800Z', 'EOS3', 'PENTAX', 'KONICA', 'Pocket3', 'iPhone6s',
    'City Walk', 'Ditto', 'Y3K', 'ABG', 'FXN', 'KU4', 'KV5D', 'KE1',
    'GR正片', 'GR绿', 'GR蓝', 'IG白', 'INS暗', 'INS暗调',
  ];

  const ids = new Set<string>();
  for (const f of FILTER_PRESETS) {
    assert.ok(f.id && f.id.length > 0, 'Filter ID must be non-empty');
    assert.ok(!ids.has(f.id), `Duplicate filter ID detected: ${f.id}`);
    ids.add(f.id);
    assert.ok(f.description && f.description.length > 8, `Missing description for ${f.id}`);
  }

  const publicNames = new Set(PUBLIC_FILTER_PRESETS.map((f) => f.name));
  for (const name of requiredNames) {
    assert.ok(publicNames.has(name), `Missing required filter preset: ${name}`);
  }
});

test('Every public filter produces a unique, measurably distinguishable pixel output', () => {
  clearBakedLutCache();
  const base = buildTestPattern(16, 16);
  const signatures = new Map<string, string>();

  for (const preset of PUBLIC_FILTER_PRESETS) {
    const out = new Uint8ClampedArray(base);
    processFilterPixels(out, 16, 16, preset, 1, 7);
    const diff = meanAbsDiff(base, out);
    assert.ok(diff > 1.5, `Filter "${preset.name}" barely changed pixels (diff=${diff.toFixed(2)})`);

    // Build compact deterministic fingerprint across the processed image
    let sig = '';
    for (let i = 0; i < out.length; i += 24) {
      sig += `${out[i]},${out[i + 1]},${out[i + 2]}|`;
    }
    const existing = signatures.get(sig);
    assert.ok(!existing, `Filter "${preset.name}" produced identical output to "${existing}"`);
    signatures.set(sig, preset.name);
  }
});

test('Filter strength supports 0% (identity), 100% (intended), and 200% (stronger)', () => {
  const base = buildTestPattern(12, 12);
  const sampleIds = ['enhance', 'oppenheimer', 'orange-blue', 'warm-vintage', '2077', 'gr-green', 'bw-3'];

  for (const id of sampleIds) {
    const preset = getFilterPresetById(id);

    const out0 = new Uint8ClampedArray(base);
    processFilterPixels(out0, 12, 12, preset, 0, 3);
    assert.equal(meanAbsDiff(base, out0), 0, `${id} at 0% must equal original exactly`);

    const out100 = new Uint8ClampedArray(base);
    processFilterPixels(out100, 12, 12, preset, 1, 3);
    const diff100 = meanAbsDiff(base, out100);
    assert.ok(diff100 > 2, `${id} at 100% must transform image`);

    const out200 = new Uint8ClampedArray(base);
    processFilterPixels(out200, 12, 12, preset, 2, 3);
    const diff200 = meanAbsDiff(base, out200);
    assert.ok(
      diff200 >= diff100,
      `${id} at 200% (diff=${diff200.toFixed(2)}) must be stronger than 100% (diff=${diff100.toFixed(2)})`
    );

    // Every channel remains valid byte [0..255]
    for (let i = 0; i < out200.length; i++) {
      assert.ok(out200[i] >= 0 && out200[i] <= 255);
    }
  }
});

test('Mono presets fully desaturate RGB channels', () => {
  const base = buildTestPattern(8, 8);
  for (const id of ['bw-3', 'black-white', 'matte-mono', 'high-contrast-mono']) {
    const out = new Uint8ClampedArray(base);
    processFilterPixels(out, 8, 8, getFilterPresetById(id), 1, 1);
    for (let i = 0; i < out.length; i += 4) {
      assert.ok(
        Math.abs(out[i] - out[i + 1]) <= 2 && Math.abs(out[i + 1] - out[i + 2]) <= 2,
        `${id} pixel ${i / 4} not grayscale: (${out[i]},${out[i + 1]},${out[i + 2]})`
      );
    }
  }
});

test('parseCubeLut parses a valid 3D .cube LUT and interpolates accurately', () => {
  const cube = [
    'TITLE "Warm Test LUT"',
    'LUT_3D_SIZE 2',
    '0.0 0.0 0.0',
    '1.0 0.1 0.0',
    '0.0 1.0 0.0',
    '1.0 1.0 0.0',
    '0.0 0.0 0.8',
    '1.0 0.0 0.8',
    '0.0 1.0 0.8',
    '1.0 0.95 0.8',
  ].join('\n');

  const lut = parseCubeLut(cube);
  assert.equal(lut.name, 'Warm Test LUT');
  assert.equal(lut.size, 2);
  const [r, g, b] = sampleLut3D(lut, 1, 1, 1);
  assert.ok(Math.abs(r - 1.0) < 0.001);
  assert.ok(Math.abs(g - 0.95) < 0.001);
  assert.ok(Math.abs(b - 0.8) < 0.001);
});

test('Search, category filter, favorites, recents, and sorting work properly', () => {
  const cjkRes = queryFilters(PUBLIC_FILTER_PRESETS, {
    category: 'Movies',
    search: 'GR绿',
    sort: 'featured',
    favorites: [],
    recents: [],
  });
  assert.equal(cjkRes.length, 1);
  assert.equal(cjkRes[0].id, 'gr-green');

  const favRes = queryFilters(PUBLIC_FILTER_PRESETS, {
    category: 'Favorites',
    search: '',
    sort: 'name-asc',
    favorites: ['oppenheimer', '4k-crisp'],
    recents: [],
  });
  assert.deepEqual(
    favRes.map((f) => f.id),
    ['4k-crisp', 'oppenheimer']
  );

  const recentRes = queryFilters(PUBLIC_FILTER_PRESETS, {
    category: 'Recent',
    search: '',
    sort: 'featured',
    favorites: [],
    recents: ['y3k', 'enhance'],
  });
  assert.deepEqual(
    recentRes.map((f) => f.id),
    ['y3k', 'enhance']
  );

  // Legacy filter aliases remain resolvable for existing projects
  for (const legacyId of ['cyber-teal', 'cinematic-warm', 'teal-orange', 'noir-bw', 'vintage-film', 'vivid-pop']) {
    const found = getFilterPresetById(legacyId);
    assert.equal(found.id, legacyId);
  }
});
