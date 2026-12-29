import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Header } from './Header';

const baseProps = {
  bagCount: 0,
  activeSection: 'home',
  onNavigate: () => {},
  onSearchClick: () => {},
  onOpenBag: () => {},
  onOpenMenu: () => {},
};

test('logged-out navbar keeps the login action and uses the Locapola wordmark', () => {
  const html = renderToStaticMarkup(<Header {...baseProps} authUser={null} />);
  assert.match(html, /Masuk atau daftar/);
  assert.match(html, /locapola-logo\.svg/);
  assert.doesNotMatch(html, /href="\/account"/);
});

test('logged-in navbar replaces login with the account avatar link', () => {
  const html = renderToStaticMarkup(
    <Header
      {...baseProps}
      authUser={{
        id: 'user-1',
        name: 'Sinta Dewi',
        email: 'sinta@example.com',
        avatarUrl: 'https://cdn.example/avatar.jpg',
      }}
    />,
  );
  assert.match(html, /href="\/account"/);
  assert.match(html, /https:\/\/cdn\.example\/avatar\.jpg/);
  assert.doesNotMatch(html, /Masuk atau daftar/);
});

test('account avatar falls back to initials when no photo is available', () => {
  const html = renderToStaticMarkup(
    <Header
      {...baseProps}
      authUser={{ id: 'user-2', name: 'Sinta Dewi', email: 'sinta@example.com' }}
    />,
  );
  assert.match(html, />SD</);
  assert.doesNotMatch(html, /Masuk atau daftar/);
});
