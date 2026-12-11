import test from 'node:test';
import assert from 'node:assert/strict';
import { loadProjects, saveProjects } from './storage';
import { createBlankProject } from './timelineEngine';

test('deleted projects stay deleted and do not resurrect on reload', () => {
  const mem = new Map<string, string>();
  const origStorage = (globalThis as unknown as { localStorage?: Storage }).localStorage;

  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() {
      return mem.size;
    },
    clear: () => mem.clear(),
    getItem: (k: string) => mem.get(k) ?? null,
    key: (idx: number) => Array.from(mem.keys())[idx] ?? null,
    removeItem: (k: string) => {
      mem.delete(k);
    },
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };

  try {
    // First launch seeds sample projects
    const initial = loadProjects();
    assert.ok(initial.length >= 1);

    // User deletes all projects and saves empty array
    saveProjects([]);
    const afterDelete = loadProjects();
    assert.equal(afterDelete.length, 0);

    // User creates one project then deletes it
    const p1 = createBlankProject('Temp');
    saveProjects([p1]);
    assert.equal(loadProjects().length, 1);
    saveProjects([]);
    assert.equal(loadProjects().length, 0);
  } finally {
    if (origStorage) {
      (globalThis as unknown as { localStorage: Storage }).localStorage = origStorage;
    } else {
      delete (globalThis as unknown as { localStorage?: Storage }).localStorage;
    }
  }
});
