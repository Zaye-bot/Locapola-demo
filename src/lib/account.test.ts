import assert from 'node:assert/strict';
import test from 'node:test';
import { getAccountInitials, getSafeAvatarUrl } from './account';

test('account initials use the supplied name or email without inventing a photo', () => {
  assert.equal(getAccountInitials({ name: 'Sinta Dewi' }), 'SD');
  assert.equal(getAccountInitials({ email: 'sinta@example.com' }), 'S');
  assert.equal(getAccountInitials({}), 'A');
});

test('avatar URLs reject executable schemes and embedded credentials', () => {
  assert.equal(getSafeAvatarUrl('https://cdn.example/avatar.jpg'), 'https://cdn.example/avatar.jpg');
  assert.equal(getSafeAvatarUrl('javascript:alert(1)'), undefined);
  assert.equal(getSafeAvatarUrl('data:image/png;base64,abc'), undefined);
  assert.equal(getSafeAvatarUrl('https://user:secret@cdn.example/avatar.jpg'), undefined);
});
