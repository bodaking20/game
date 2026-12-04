import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAssetUrl } from './assetUrl';

test('resolveAssetUrl preserves root paths under default base "/"', () => {
  assert.equal(resolveAssetUrl('/assets/sprites/icon_tea.png', '/'), '/assets/sprites/icon_tea.png');
  assert.equal(resolveAssetUrl('assets/sprites/icon_tea.png', '/'), '/assets/sprites/icon_tea.png');
});

test('resolveAssetUrl prefixes GitHub Pages repository subpath cleanly without double prefixing', () => {
  assert.equal(
    resolveAssetUrl('/assets/sprites/icon_tea.png', '/qahwet-el-moallem/'),
    '/qahwet-el-moallem/assets/sprites/icon_tea.png'
  );
  assert.equal(
    resolveAssetUrl('/assets/storyboard/first_tea.jpg', '/qahwet-el-moallem'),
    '/qahwet-el-moallem/assets/storyboard/first_tea.jpg'
  );
  assert.equal(
    resolveAssetUrl('/qahwet-el-moallem/assets/sprites/icon_tea.png', '/qahwet-el-moallem/'),
    '/qahwet-el-moallem/assets/sprites/icon_tea.png'
  );
});

test('resolveAssetUrl leaves external and data URLs untouched', () => {
  assert.equal(
    resolveAssetUrl('https://example.com/a.png', '/qahwet-el-moallem/'),
    'https://example.com/a.png'
  );
  assert.equal(
    resolveAssetUrl('data:image/png;base64,abc', '/qahwet-el-moallem/'),
    'data:image/png;base64,abc'
  );
});
