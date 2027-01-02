import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import NavContent from './NavContent.jsx';
import TripChangeHistory from './TripChangeHistory.jsx';
import { ChosenIcon, profileIcons, tripIcons } from './IconPicker.jsx';
import { getPathForPage } from '../lib/routes.js';

export function AppSidebar({
  page,
  setPage,
  mobileNav,
  setMobileNav,
  cloudReady,
  authSession,
  guestMode,
  setGuestMode,
  isTripOwner,
  profileName,
  profileIconsByUser,
  state,
  cloudTripId,
  tripIconUrlsByTrip,
  setProfileDialogOpen,
  setInviteModal,
  signOut,
  setTripManagerOpen,
  saveMessage,
  cloudConfigured,
  sidebarRef,
  isMobile,
}) {
  return <aside
    ref={sidebarRef}
    id="mobile-navigation"
    className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}
    aria-label="Navegação da viagem"
    aria-hidden={isMobile && !mobileNav ? 'true' : undefined}
    inert={isMobile && !mobileNav ? '' : undefined}
  >
    <div className="brand"><img className="brand-mark" src="/rota-mark.svg" alt="" /><div><strong>rota</strong><small>PLANEJADOR DE VIAGENS</small></div></div>
    <div className="profile"><ChosenIcon value={profileIconsByUser[authSession?.user?.id]} options={profileIcons} fallback={profileName.slice(0, 1).toUpperCase()} className="profile-avatar" /><div className="profile-details"><strong title={profileName}>{profileName}</strong><small>{cloudReady ? (isTripOwner ? 'Proprietário da viagem' : 'Membro da viagem') : 'Planejamento local'}</small></div>
      <div className="profile-actions">
        {authSession && cloudReady && <button className="icon-btn" title="Editar perfil" aria-label="Editar perfil" onClick={() => setProfileDialogOpen(true)}><Icon name="edit" size={17} /></button>}
        {cloudReady && isTripOwner && <button className="icon-btn" title="Convidar colaborador" aria-label="Convidar colaborador" onClick={() => setInviteModal(true)}><Icon name="users" size={17} /></button>}
        {authSession && <button className="icon-btn" title="Sair da conta" aria-label="Sair da conta" onClick={signOut}><Icon name="logout" size={17} /></button>}
        {!authSession && cloudConfigured && guestMode && <button className="small-primary" onClick={() => setGuestMode(false)}>Entrar</button>}
      </div>
    </div>
    {cloudReady && authSession
      ? <button className="trip-switcher" type="button" onClick={() => setTripManagerOpen(true)} aria-label={`Gerenciar viagens. Atual: ${state.trip.name}`}>
        <ChosenIcon value={{ icon: state.trip.icon, photoUrl: tripIconUrlsByTrip[cloudTripId] }} options={tripIcons} fallback={state.trip.name.slice(0, 1).toUpperCase()} className="trip-avatar" /><div><small>SUA VIAGEM</small><strong>{state.trip.name}</strong></div><span className="switch-chevron">⌄</span>
      </button>
      : <div className="trip-switcher"><ChosenIcon value={{ icon: state.trip.icon, photoUrl: tripIconUrlsByTrip[cloudTripId] }} options={tripIcons} fallback={state.trip.name.slice(0, 1).toUpperCase()} className="trip-avatar" /><div><small>SUA VIAGEM</small><strong>{state.trip.name}</strong></div></div>}
    <p className="nav-caption">PLANEJAMENTO</p>
    <NavContent page={page} onSelect={(nextPage) => { setPage(nextPage); setMobileNav(false); }} />
  </aside>;
}

export function AppTopbar({
  page,
  activeNav,
  state,
  cloudReady,
  setTripManagerOpen,
  setPage,
  saveMessage,
  notice,
  syncConflict,
  cloudVersion,
  cloudTripId,
  historyProfileRevision,
  exportPdf,
  setMobileNav,
  mobileNav,
  menuToggleRef,
}) {
  return <header className="topbar">
    <button
      ref={menuToggleRef}
      className="menu-toggle icon-btn"
      type="button"
      aria-label={mobileNav ? 'Fechar navegação' : 'Abrir navegação'}
      aria-controls="mobile-navigation"
      aria-expanded={mobileNav}
      onClick={() => setMobileNav(!mobileNav)}
    ><span className="hamburger" /></button>
    <nav className="breadcrumbs" aria-label="Caminho da página">
      {cloudReady ? <button className="breadcrumb-action" onClick={() => setTripManagerOpen(true)}>Minhas viagens</button> : <span>Minhas viagens</span>}
      <span aria-hidden="true">›</span>
      {page === 'overview' ? <strong className="breadcrumb-trip">{state.trip.name}</strong> : <a className="breadcrumb-trip breadcrumb-trip-link" href={getPathForPage('overview')} onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); setPage('overview'); } }}>{state.trip.name}</a>}
      <span aria-hidden="true">›</span><b aria-current="page">{activeNav?.label}</b>
    </nav>
    <div className="topbar-actions">{notice && <span className="notice" role="status">{notice}</span>}{cloudReady && <TripChangeHistory key={cloudTripId} tripId={cloudTripId} version={syncConflict?.remote?.version || cloudVersion} profileRevision={historyProfileRevision} />}<button className="button secondary print-button" onClick={exportPdf}><Icon name="download" size={16} /> Exportar PDF</button></div>
  </header>;
}

export function SaveStateBanner({ status }) {
  if (!status) return null;
  const isRecoveryState = status.kind === 'failure' || status.kind === 'conflict';
  return <div className={`save-state save-state-${status.kind}`} role={isRecoveryState ? undefined : 'status'} aria-live={isRecoveryState ? undefined : 'polite'} aria-atomic="true" aria-hidden={isRecoveryState || undefined}>
    <span className="save-state-dot" aria-hidden="true" />
    <strong>{status.label}</strong>
  </div>;
}

export function AppPageContent({ children, saveState }) {
  return <div className="page-content"><SaveStateBanner status={saveState} />{children}</div>;
}

export function AppLayout({ children, overlays, printDocument, sidebarProps, topbarProps, mobileNav, setMobileNav, saveState }) {
  const getMobileMediaQuery = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(max-width: 780px)')
    : null;
  const hasResponsiveMedia = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
  const [isMobile, setIsMobile] = useState(() => getMobileMediaQuery()?.matches ?? false);
  const isMobileRef = useRef(isMobile);
  const sidebarRef = useRef(null);
  const menuToggleRef = useRef(null);

  useEffect(() => {
    const mediaQuery = getMobileMediaQuery();
    if (!mediaQuery) return undefined;
    const handleMediaChange = (event) => {
      const wasMobile = isMobileRef.current;
      isMobileRef.current = event.matches;
      setIsMobile(event.matches);
      if (!event.matches) {
        setMobileNav(false);
        return;
      }
      if (!wasMobile) {
        setMobileNav(false);
        window.requestAnimationFrame(() => {
          if (sidebarRef.current?.contains(document.activeElement)) menuToggleRef.current?.focus();
        });
      }
    };
    setIsMobile(mediaQuery.matches);
    isMobileRef.current = mediaQuery.matches;
    mediaQuery.addEventListener?.('change', handleMediaChange);
    return () => mediaQuery.removeEventListener?.('change', handleMediaChange);
  }, [setMobileNav]);

  const mobileNavOpen = mobileNav && (!hasResponsiveMedia || isMobile);
  const closeMobileNav = () => {
    setMobileNav(false);
    menuToggleRef.current?.focus();
  };

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    sidebarRef.current?.querySelector('.nav-link')?.focus();
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      closeMobileNav();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen]);

  return <div className="app-shell">
    {printDocument}
    <AppSidebar {...sidebarProps} mobileNav={mobileNavOpen} setMobileNav={closeMobileNav} sidebarRef={sidebarRef} isMobile={isMobile} />
    {mobileNavOpen && <button className="mobile-backdrop" type="button" aria-label="Fechar menu" onClick={closeMobileNav} />}
    <main className="main-area">
      <AppTopbar {...topbarProps} mobileNav={mobileNavOpen} menuToggleRef={menuToggleRef} setMobileNav={(open) => open ? setMobileNav(true) : closeMobileNav()} />
      <AppPageContent saveState={saveState}>{children}</AppPageContent>
    </main>
    {overlays}
  </div>;
}
