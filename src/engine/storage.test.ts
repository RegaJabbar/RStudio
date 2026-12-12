import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectReferencedMediaIds,
  deleteProjectAndCleanupStorage,
  filterDeletedProjects,
  getOrphanMediaAssetIds,
  loadDeletedProjectIds,
  loadProjects,
  saveProjects,
} from './storage';
import { createBlankProject, createDefaultClip } from './timelineEngine';

function withMockLocalStorage(fn: (mem: Map<string, string>) => Promise<void> | void) {
  return async () => {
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
      await fn(mem);
    } finally {
      if (origStorage) {
        (globalThis as unknown as { localStorage: Storage }).localStorage = origStorage;
      } else {
        delete (globalThis as unknown as { localStorage?: Storage }).localStorage;
      }
    }
  };
}

test(
  'deleted projects stay deleted with tombstones and never resurrect on reopen',
  withMockLocalStorage(async (mem) => {
    // First launch seeds sample projects
    const initial = loadProjects();
    assert.ok(initial.length >= 2);
    const firstId = initial[0].id;
    const remaining = initial.slice(1);

    // Delete first project cleanly
    await deleteProjectAndCleanupStorage(firstId, remaining);
    assert.ok(loadDeletedProjectIds().includes(firstId));
    assert.equal(loadProjects().some((p) => p.id === firstId), false);

    // Simulate stale localStorage snapshot containing the deleted project
    mem.set('cutcraft_projects_v1', JSON.stringify(initial));
    const reopened = loadProjects();
    assert.equal(reopened.some((p) => p.id === firstId), false);

    // Delete remaining projects and verify zero re-seed even if projects key is cleared
    for (const p of remaining) {
      await deleteProjectAndCleanupStorage(p.id, []);
    }
    assert.equal(loadProjects().length, 0);
    mem.delete('cutcraft_projects_v1');
    assert.equal(loadProjects().length, 0);
  })
);

test('getOrphanMediaAssetIds identifies deleted project media while preserving shared media', () => {
  const projA = createBlankProject('Project A');
  projA.clips.push(
    createDefaultClip({
      trackId: 'track_video',
      type: 'video',
      name: 'Shared Video',
      mediaId: 'media_shared',
    }),
    createDefaultClip({
      trackId: 'track_audio',
      type: 'audio',
      name: 'Only A Audio',
      mediaId: 'media_only_a',
    })
  );

  const projB = createBlankProject('Project B');
  projB.clips.push(
    createDefaultClip({
      trackId: 'track_video',
      type: 'video',
      name: 'Shared Copy',
      mediaId: 'media_shared',
    })
  );

  const remainingAfterDeleteA = filterDeletedProjects([projA, projB], [projA.id]);
  assert.equal(remainingAfterDeleteA.length, 1);

  const referenced = collectReferencedMediaIds(remainingAfterDeleteA);
  assert.equal(referenced.has('media_shared'), true);
  assert.equal(referenced.has('media_only_a'), false);

  const orphans = getOrphanMediaAssetIds(remainingAfterDeleteA, ['media_shared', 'media_only_a', 'media_stray']);
  assert.deepEqual(orphans, ['media_only_a', 'media_stray']);

  // Deleting all projects leaves zero referenced IDs and flags all stored media as orphans
  const allOrphans = getOrphanMediaAssetIds([], ['media_shared', 'media_only_a']);
  assert.deepEqual(allOrphans, ['media_shared', 'media_only_a']);
});

test(
  'saveProjects preserves non-deleted projects cleanly',
  withMockLocalStorage(() => {
    const p1 = createBlankProject('Alpha');
    saveProjects([p1]);
    assert.equal(loadProjects().length, 1);
    assert.equal(loadProjects()[0].title, 'Alpha');
  })
);
