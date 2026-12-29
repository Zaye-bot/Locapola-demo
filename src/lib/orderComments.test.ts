import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalOrderComment, parseLocalComments } from './orderComments';

const validComment = {
  id: 'local-1',
  name: 'Sinta',
  message: 'Ukuran pas dan bahan nyaman.',
  rating: 5,
  createdAt: '2026-12-29T00:00:00.000Z',
};

test('local comment parsing keeps valid entries and drops malformed data', () => {
  const raw = JSON.stringify([
    validComment,
    { ...validComment, id: 'bad-rating', rating: 9 },
    { ...validComment, id: 'bad-date', createdAt: 'not-a-date' },
    { ...validComment, id: 'bad-message', message: '' },
    null,
  ]);

  assert.deepEqual(parseLocalComments(raw), [validComment]);
  assert.deepEqual(parseLocalComments('{broken'), []);
  assert.deepEqual(parseLocalComments(JSON.stringify({ comments: [validComment] })), []);
});

test('local comment creation trims input and rejects invalid values', () => {
  const created = createLocalOrderComment(
    { name: ' Sinta ', message: ' Bagus ', rating: 5 },
    new Date('2026-12-29T00:00:00.000Z'),
  );
  assert.equal(created?.name, 'Sinta');
  assert.equal(created?.message, 'Bagus');
  assert.equal(created?.createdAt, '2026-12-29T00:00:00.000Z');
  assert.equal(createLocalOrderComment({ name: 'Sinta', message: 'Bagus', rating: 0 }), null);
  assert.equal(createLocalOrderComment({ name: '', message: 'Bagus', rating: 5 }), null);
  assert.equal(createLocalOrderComment({ name: 'Sinta', message: 'x'.repeat(1001), rating: 5 }), null);
});
