import React, { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppLayout } from './AppLayout.jsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Harness({ media }) {
  const [mobileNav, setMobileNav] = useState(false);
  const noop = vi.fn();
  return <AppLayout
    mobileNav={mobileNav}
    setMobileNav={setMobileNav}
    sidebarProps={{
      page: 'overview', setPage: noop, mobileNav, setMobileNav, cloudReady: false,
      authSession: null, guestMode: false, setGuestMode: noop, isTripOwner: false,
      profileName: 'Viajante', profileIconsByUser: {}, state: { trip: { name: 'Eurotrip 2027' } },
      cloudTripId: null, tripIconUrlsByTrip: {}, setProfileDialogOpen: noop,
      setInviteModal: noop, signOut: noop, setTripManagerOpen: noop, saveMessage: '',
      cloudConfigured: false,
    }}
    topbarProps={{
      page: 'overview', activeNav: { label: 'Visão geral' }, state: { trip: { name: 'Eurotrip 2027' } },
      cloudReady: false, setTripManagerOpen: noop, setPage: noop, saveMessage: '', notice: '',
      syncConflict: null, cloudVersion: null, cloudTripId: null, historyProfileRevision: null,
      exportPdf: noop,
    }}
    overlays={null}
    printDocument={null}
  >{media && <span>Conteúdo</span>}</AppLayout>;
}

function mobileMediaQuery(matches = true) {
  let onChange;
  const media = {
    matches,
    addEventListener: vi.fn((_event, listener) => { onChange = listener; }),
    removeEventListener: vi.fn(),
  };
  return { media, change: (nextMatches) => onChange?.({ matches: nextMatches }) };
}

it('AC-NAV-02 AC-LAYOUT-01: controla foco, Escape e mudança entre larguras do menu móvel', async () => {
  const user = userEvent.setup();
  const { media, change } = mobileMediaQuery();
  vi.stubGlobal('matchMedia', vi.fn(() => media));
  render(<Harness media={media} />);

  const toggle = screen.getByRole('button', { name: 'Abrir navegação' });
  const sidebar = document.getElementById('mobile-navigation');
  expect(toggle.getAttribute('aria-controls')).toBe('mobile-navigation');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(sidebar.getAttribute('aria-hidden')).toBe('true');
  expect(sidebar.getAttribute('inert')).toBe('');
  expect(sidebar.querySelector('.nav-link').getAttribute('aria-current')).toBe('page');

  await user.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Visão geral' }));
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cronograma' }));
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Visão geral' }));

  await user.keyboard('{Escape}');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(toggle);
  expect(sidebar.getAttribute('inert')).toBe('');

  await user.click(toggle);
  await user.click(screen.getByRole('button', { name: 'Cronograma' }));
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(toggle);

  await user.click(toggle);
  act(() => change(false));
  expect(sidebar.getAttribute('aria-hidden')).toBeNull();
  expect(sidebar.getAttribute('inert')).toBeNull();
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  act(() => change(true));
  expect(sidebar.getAttribute('aria-hidden')).toBe('true');
  expect(sidebar.getAttribute('inert')).toBe('');
});

it('AC-NAV-02 AC-NAV-05 AC-LAYOUT-01 / UX-09 UX-10 UX-11: mantém o foco válido ao reentrar no móvel após a transição 780 → 781 → 780 px', async () => {
  const { media, change } = mobileMediaQuery();
  vi.stubGlobal('matchMedia', vi.fn(() => media));
  render(<Harness media={media} />);

  const toggle = screen.getByRole('button', { name: 'Abrir navegação' });
  await userEvent.setup().click(toggle);
  const navLink = screen.getByRole('button', { name: 'Visão geral' });
  expect(document.activeElement).toBe(navLink);

  act(() => change(false));
  expect(document.getElementById('mobile-navigation').getAttribute('aria-hidden')).toBeNull();
  expect(document.activeElement).toBe(navLink);

  act(() => change(true));
  await waitFor(() => expect(document.activeElement).toBe(toggle));
  expect(document.getElementById('mobile-navigation').getAttribute('inert')).toBe('');
});
