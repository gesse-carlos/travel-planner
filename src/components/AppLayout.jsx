import React from 'react';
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
}) {
  return <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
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
    <div className="sidebar-bottom">
      <div className="local-save"><span className="save-dot" /><div><strong>{saveMessage || (cloudReady ? 'Salvo na viagem compartilhada' : 'Salvo neste dispositivo')}</strong><small>{cloudReady ? 'Atualizações em tempo real' : cloudConfigured ? 'Modo local neste navegador' : 'Supabase não configurado'}</small></div></div>
    </div>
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
}) {
  return <header className="topbar">
    <button className="menu-toggle icon-btn" aria-label="Abrir navegação" onClick={() => setMobileNav(true)}><span className="hamburger" /></button>
    <nav className="breadcrumbs" aria-label="Caminho da página">
      {cloudReady ? <button className="breadcrumb-action" onClick={() => setTripManagerOpen(true)}>Minhas viagens</button> : <span>Minhas viagens</span>}
      <span aria-hidden="true">›</span>
      {page === 'overview' ? <strong className="breadcrumb-trip">{state.trip.name}</strong> : <a className="breadcrumb-trip breadcrumb-trip-link" href={getPathForPage('overview')} onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); setPage('overview'); } }}>{state.trip.name}</a>}
      <span aria-hidden="true">›</span><b aria-current="page">{activeNav?.label}</b>
    </nav>
    <div className="topbar-actions"><span className="save-status"><i /> {saveMessage || notice || (cloudReady ? 'Compartilhado em tempo real' : 'Salvo neste dispositivo')}</span>{cloudReady && <TripChangeHistory key={cloudTripId} tripId={cloudTripId} version={syncConflict?.remote?.version || cloudVersion} profileRevision={historyProfileRevision} />}<button className="button secondary print-button" onClick={exportPdf}><Icon name="download" size={16} /> Exportar PDF</button></div>
  </header>;
}

export function AppPageContent({ children }) {
  return <div className="page-content">{children}</div>;
}

export function AppLayout({ children, overlays, printDocument, sidebarProps, topbarProps, mobileNav, setMobileNav }) {
  return <div className="app-shell">
    {printDocument}
    <AppSidebar {...sidebarProps} />
    {mobileNav && <button className="mobile-backdrop" aria-label="Fechar menu" onClick={() => setMobileNav(false)} />}
    <main className="main-area">
      <AppTopbar {...topbarProps} setMobileNav={setMobileNav} />
      <AppPageContent>{children}</AppPageContent>
    </main>
    {overlays}
  </div>;
}
