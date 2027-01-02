import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSession } from './features/account/hooks/useSession.js';
import { LOCAL_TRIP_CONFLICT, persistLocalRepair, readLocalTrip, writeLocalTrip } from './trip/storage/localTripStorage.js';
import { LOCAL_TRIP_KEY } from './trip/storage/storageKeys.js';
import { readActiveTrip, writeActiveTrip, removeActiveTrip } from './trip/storage/activeTripStorage.js';
import { readLegacyPendingCopy, readPendingSync } from './trip/storage/pendingSyncStorage.js';
import { downloadJson } from './trip/storage/downloadJson.js';
import LocalTripRecovery from './components/LocalTripRecovery.jsx';
import AuthPanel from './components/AuthPanel.jsx';
import { getPageFromPath, getPathForPage } from './lib/routes.js';
import { allocatedDays, getMaxAllocatedDays, getMaxAllocatedNights, getParentStopOptions, getStopCheckout, getStopDateRanges, insertStopBeforeReturn, isValidStopCheckout, isValidStopDateRange, reconcileDayTrips, resizeStopAllocations, shiftStopDates, sumAllocatedDays, tripNights } from './lib/stops.js';
import { deriveSchedule, findScheduleStop, matchesStopLocation } from './lib/schedule.js';
import { findStayConflicts } from './features/stay/domain/stayDates.js';
import { createStayActions } from './features/stay/actions/stayActions.js';
import { createStayFormConfig } from './features/stay/forms/stayFormConfig.js';
import { getDashboardSummary, removeCollectionItem, saveCollectionItem } from './lib/dashboard.js';
import {
  getLocationSuggestions,
  getMatchingMovements,
  getStayLocation,
  getSuggestedStay,
  locationsMatch,
} from './features/transport/domain/movementRules.js';
import { prepareLocalMovement, restorePreferredMovement } from './features/transport/domain/localMovementRecord.js';
import { createTransportActions } from './features/transport/actions/transportActions.js';
import { createTransportFormConfigs } from './features/transport/forms/transportFormConfig.js';
import { cloudConfigured } from './lib/supabase.js';
import { selectActiveTrip } from './lib/tripManagement.js';
import { createSignOutAction } from './features/account/actions/accountActions.js';
import { useAccountProfile } from './features/account/hooks/useAccountProfile.js';
import { acceptTripInvite } from './features/collaboration/services/invitations.js';
import {
  createSharedTrip as createTrip,
  deleteSharedTrip as deleteTrip,
  listSharedTrips,
  setSharedTripIcon,
} from './trip/storage/sharedTrips.js';
import { fetchTripIconUrls, getTripIconSignature, removeIcon, uploadIcon } from './trip/storage/tripIcons.js';
import { describeSchemaError } from './lib/schemaError.js';
import {
  buildBudgetTravelerOptions,
  getBudgetTravelerSelection,
  resolveBudgetTravelerSelection,
} from './lib/budgetTravelers.js';
import { createEmptyTripState } from './data/trip.js';
import { countryMatches, getCountryCode, sameCity } from './data/countries.js';
import { ensureEuropeanLocations, fallbackEuropeanLocations } from './data/locationData.js';
import { getPageTitle, navItems } from './data/navigation.js';
import { addDays, dayDiff, fmtDate, stableStringify, newId } from './lib/format.js';
import { mergeRecordEdit, stopFormValues } from './trip/model/editRecord.js';
import { useTripSync } from './trip/hooks/useTripSync.js';
import { useTripParticipants } from './trip/hooks/useTripParticipants.js';
import Icon from './components/Icon.jsx';
import FormModal from './components/FormModal.jsx';
import ChecklistTaskModal from './components/ChecklistTaskModal.jsx';
import { ConfirmProvider, useConfirm } from './components/ConfirmDialog.jsx';
import LoadingPage from './components/LoadingPage.jsx';
import TripWorkspaceSetup from './components/TripWorkspaceSetup.jsx';
import TripManagerDialog from './components/TripManagerDialog.jsx';
import InviteDialog from './components/InviteDialog.jsx';
import AllocationModal from './components/AllocationModal.jsx';
import TripPrintDocument from './components/TripPrintDocument.jsx';
import ThemeControl from './components/ThemeControl.jsx';
import ProfileIconDialog from './components/ProfileIconDialog.jsx';
import { AppLayout } from './components/AppLayout.jsx';
import Itinerary from './pages/Itinerary.jsx';
import { moveActivity as reorderActivities } from './features/itinerary/actions/itineraryActions.js';
import { renderSchedule } from './pages/Schedule.jsx';
import { renderOverview } from './pages/Overview.jsx';
import { renderPlaces } from './pages/Places.jsx';
import { renderStays } from './features/stay/Stays.jsx';
import Transport from './pages/Transport.jsx';
import { renderBudget } from './pages/Budget.jsx';
import { createReservationActions, renderReservations, reservationFormConfig } from './pages/Reservations.jsx';
import { renderChecklists } from './pages/Checklists.jsx';
import { createDocumentActions, documentFormConfig, renderDocuments } from './pages/Documents.jsx';
import { validateDocument, validateReservation } from './lib/recordForms.js';

const formValidationError = (message, field) => {
  const error = new Error(message);
  error.code = 'FORM_VALIDATION';
  error.fieldErrors = field ? { [field]: message } : {};
  return error;
};

function SessionWorkspace({ session }) {
  const [localTrip, setLocalTrip] = useState(() => session.authSession ? null : readLocalTrip());
  const reloadLocal = () => setLocalTrip(readLocalTrip());
  if (localTrip && !localTrip.state) return <LocalTripRecovery
    localTrip={localTrip}
    onRetry={reloadLocal}
    onLogin={cloudConfigured ? () => session.setGuestMode(false) : null}
  />;
  return <AppContent key={localTrip?.raw ?? 'missing-local-copy'} session={session} localTrip={localTrip} onReloadLocal={reloadLocal} />;
}

function AppContent({ session, localTrip, onReloadLocal }) {
  const confirm = useConfirm();
  const { authSession, guestMode, setGuestMode, isCurrentSession } = session;
  const userId = authSession?.user.id;
  const [localSaveFailed, setLocalSaveFailed] = useState(false);
  const [localRecovery, setLocalRecovery] = useState(null);
  const [legacyCopy, setLegacyCopy] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const invitePromisesRef = useRef(new Map());
  const [cloudLoading, setCloudLoading] = useState(cloudConfigured);
  const [needsTripSetup, setNeedsTripSetup] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [recovery, setRecovery] = useState(null);
  const [workspaceRetry, setWorkspaceRetry] = useState(0);
  const [cloudTrips, setCloudTrips] = useState([]);
  const [tripIconUrlsByTrip, setTripIconUrlsByTrip] = useState({});
  const [tripIconError, setTripIconError] = useState('');
  const [tripManagerOpen, setTripManagerOpen] = useState(false);
  const [inviteModal, setInviteModal] = useState(false);
  const [page, setPageState] = useState(() => getPageFromPath(window.location.pathname));
  const [modal, setModal] = useState(null);
  const [taskGroup, setTaskGroup] = useState(null);
  const [notice, setNotice] = useState('');
  const [scheduleError, setScheduleError] = useState(null);
  const [allocation, setAllocation] = useState(null);
  const [desiredEnd, setDesiredEnd] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [europeanLocations, setEuropeanLocations] = useState(fallbackEuropeanLocations);
  const [locationStatus, setLocationStatus] = useState('idle');
  const [locationRetry, setLocationRetry] = useState(0);
  const onRecovery = useCallback((invalidTrip) => setRecovery(invalidTrip), []);

  const {
    state, setState, stateRef, tripIdRef, cloudTripId, cloudVersion,
    openSharedTrip, closeSharedTrip,
    syncConflict, syncError, saveStatus, syncState, retrySync, reloadSharedTrip,
    downloadConflictCopy, tripChangeBlockReason, hasPendingChanges,
    isCurrentTrip, confirmIconVersion,
  } = useTripSync({ userId, isCurrentSession, localTrip, setCloudTrips, setNotice, onRecovery });
  const localOriginRef = useRef(localTrip?.raw ?? null);
  const localStateRef = useRef(state);
  useEffect(() => { localStateRef.current = state; }, [state]);

  const enterLocalConflict = useCallback((error, draftState = localStateRef.current) => {
    const draft = error?.draftRaw || JSON.stringify(draftState);
    const currentRaw = error?.currentRaw ?? null;
    setLocalRecovery({
      status: 'conflict',
      raw: currentRaw,
      currentRaw,
      draft,
      message: error?.message || 'A cópia local mudou em outra aba. Escolha qual conteúdo deseja preservar antes de continuar.',
    });
  }, []);

  const replaceLocalCopy = useCallback(() => {
    if (!localRecovery?.draft) return;
    try {
      const draft = JSON.parse(localRecovery.draft);
      const raw = writeLocalTrip(draft, { expectedRaw: localRecovery.currentRaw });
      localOriginRef.current = raw;
      onReloadLocal();
      setLocalRecovery(null);
    } catch (error) {
      if (error?.code === LOCAL_TRIP_CONFLICT) {
        enterLocalConflict(error);
      } else {
        setLocalRecovery((current) => ({ ...current, message: error.message || 'Não foi possível preservar o rascunho.' }));
      }
    }
  }, [enterLocalConflict, localRecovery, onReloadLocal]);
  const cloudReady = Boolean(cloudTripId);
  const tripIconSignature = getTripIconSignature(cloudTrips);
  const {
    profiles: profileIconsByUser,
    profileError,
    retryProfiles,
    historyProfileRevision,
    saveProfileIcon,
  } = useAccountProfile({ userId, cloudReady, cloudTripId, cloudVersion, isCurrentSession });
  const participants = useTripParticipants(undefined, cloudReady ? cloudTripId : null);
  const [totalDaysDraft, setTotalDaysDraft] = useState(() => String(state.trip.totalDays));

  useEffect(() => {
    if (!['activity', 'stay', 'stop', 'newStop', 'localMovement'].includes(modal?.kind)) return undefined;
    let active = true;
    setLocationStatus('loading');
    ensureEuropeanLocations().then((locations) => {
      if (active) {
        setEuropeanLocations(locations);
        setLocationStatus('ready');
      }
    }).catch(() => {
      if (active) setLocationStatus('error');
    });
    return () => { active = false; };
  }, [modal?.kind, locationRetry]);

  useEffect(() => {
    const preparePrint = () => flushSync(() => setPrinting(true));
    const finishPrint = () => setPrinting(false);
    window.addEventListener('beforeprint', preparePrint);
    window.addEventListener('afterprint', finishPrint);
    return () => {
      window.removeEventListener('beforeprint', preparePrint);
      window.removeEventListener('afterprint', finishPrint);
    };
  }, []);

  const setPage = (nextPage) => {
    const resolvedPage = typeof nextPage === 'function' ? nextPage(page) : nextPage;
    const path = getPathForPage(resolvedPage);
    setPageState(getPageFromPath(path));
    if (window.location.pathname !== path) {
      window.history.pushState({ page: resolvedPage }, '', `${path}${window.location.search}${window.location.hash}`);
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      setPageState(getPageFromPath(window.location.pathname));
      setMobileNav(false);
    };
    const currentPage = getPageFromPath(window.location.pathname);
    const canonicalPath = getPathForPage(currentPage);
    if (window.location.pathname !== canonicalPath) {
      window.history.replaceState(window.history.state, '', `${canonicalPath}${window.location.search}${window.location.hash}`);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => { document.title = getPageTitle(page); }, [page]);

  useEffect(() => {
    if (!cloudConfigured || !authSession?.user?.id || !cloudReady) {
      setTripIconUrlsByTrip({});
      setTripIconError('');
      return undefined;
    }
    let active = true;
    const loadTripIcons = async () => {
      const { urls, error } = await fetchTripIconUrls(cloudTrips);
      if (!active) return;
      setTripIconUrlsByTrip(urls);
      setTripIconError(error
        ? `Não foi possível carregar um ícone de viagem: ${describeSchemaError(error)}`
        : '');
    };
    loadTripIcons().catch((error) => {
      if (active) setTripIconError(`Não foi possível carregar os ícones das viagens: ${describeSchemaError(error)}`);
    });
    return () => { active = false; };
  }, [authSession?.user?.id, cloudReady, tripIconSignature]);

  useEffect(() => {
    if (!localTrip || localRecovery || !isCurrentSession()) return;
    try {
      if (localTrip.status === 'ready' && state === localTrip.state) {
        if (!localTrip.repair) return;
        localOriginRef.current = persistLocalRepair(localTrip.repair);
      } else {
        localOriginRef.current = writeLocalTrip(state, { expectedRaw: localOriginRef.current });
      }
      setLocalSaveFailed(false);
    } catch (error) {
      if (error?.code === LOCAL_TRIP_CONFLICT) {
        enterLocalConflict(error, state);
      } else {
        setLocalSaveFailed(true);
      }
    }
  }, [state, localTrip, localRecovery, isCurrentSession, enterLocalConflict]);

  useEffect(() => {
    if (!localTrip || localRecovery || !isCurrentSession()) return undefined;
    const onStorage = (event) => {
      if (event.key !== LOCAL_TRIP_KEY) return;
      let currentRaw;
      try {
        currentRaw = localStorage.getItem(LOCAL_TRIP_KEY);
      } catch {
        return;
      }
      // Use the current value, not event.newValue: a delayed event must never
      // replace the copy that is actually in storage.
      if (currentRaw === localOriginRef.current) return;
      enterLocalConflict({
        code: LOCAL_TRIP_CONFLICT,
        currentRaw,
        draftRaw: JSON.stringify(localStateRef.current),
        message: 'Outra aba alterou ou removeu a cópia local. Baixe o rascunho e escolha qual conteúdo deseja preservar.',
      });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [enterLocalConflict, isCurrentSession, localRecovery, localTrip]);

  useEffect(() => {
    if (!cloudConfigured || !authSession?.user?.id) {
      setCloudLoading(false);
      return undefined;
    }
    let active = true;
    setCloudLoading(true);
    setCloudError('');
    setNeedsTripSetup(false);

    const loadWorkspace = async () => {
      let trips = await listSharedTrips();
      if (!active || !isCurrentSession()) return;
      const inviteToken = new URLSearchParams(window.location.search).get('invite');
      if (inviteToken) {
        const currentTrip = selectActiveTrip(trips, readActiveTrip(userId, trips));
        if (currentTrip && readPendingSync(userId, currentTrip.id)) {
          setCloudError('Há alterações pendentes nesta viagem. Sincronize ou resolva o conflito antes de aceitar o convite e trocar de viagem.');
        } else {
          try {
            let acceptPromise = invitePromisesRef.current.get(inviteToken);
            if (!acceptPromise) {
              acceptPromise = acceptTripInvite(inviteToken);
              invitePromisesRef.current.set(inviteToken, acceptPromise);
            }
            const acceptedTrip = await acceptPromise;
            if (!active || !isCurrentSession()) return;
            writeActiveTrip(userId, acceptedTrip.id);
            window.history.replaceState({}, '', window.location.pathname);
            trips = await listSharedTrips();
          } catch (inviteError) {
            if (!active || !isCurrentSession()) return;
            setCloudError(inviteError.message || 'Não foi possível aceitar o convite.');
          }
        }
      }

      if (!active || !isCurrentSession()) return;
      setCloudTrips(trips);
      if (!trips.length) {
        setNeedsTripSetup(true);
        setCloudLoading(false);
        return;
      }

      const selectedTrip = selectActiveTrip(trips, readActiveTrip(userId, trips));
      writeActiveTrip(userId, selectedTrip.id);
      setLegacyCopy(readLegacyPendingCopy(userId, selectedTrip.id));
      openSharedTrip(selectedTrip);
      setCloudLoading(false);
    };

    loadWorkspace().catch((error) => {
      if (!active) return;
      if (error?.code === 'INVALID_TRIP_DATA' && error.raw !== undefined) {
        setRecovery({ status: 'invalid', source: 'shared', raw: error.raw, message: 'A cópia pendente contém registros inválidos. O conteúdo original foi preservado.' });
      }
      setCloudError(error.message || 'Não foi possível carregar a viagem compartilhada.');
      if (new URLSearchParams(window.location.search).has('invite')) setNeedsTripSetup(true);
      setCloudLoading(false);
    });
    return () => { active = false; };
  }, [userId, workspaceRetry, isCurrentSession, openSharedTrip]);

  const editingTotalDays = useRef(false);
  useEffect(() => {
    if (!editingTotalDays.current) setTotalDaysDraft(String(state.trip.totalDays));
  }, [state.trip.totalDays]);

  const dashboard = useMemo(() => getDashboardSummary(state), [state]);
  const { schedule, destinationStops, budget: budgetSummary, pendingPrep, pendingBookings } = dashboard;
  const { stopDates, sumDays, balance, tripEnd, tripNights: tripNightsTotal, nightModel } = schedule;
  const draftDays = Number(totalDaysDraft);
  const validDraftDays = Number.isSafeInteger(draftDays) && draftDays >= 1
    && draftDays <= dayDiff(state.trip.startDate, '9999-12-31');
  const scheduleEnd = editingTotalDays.current && validDraftDays
    ? addDays(state.trip.startDate, draftDays - 1) : tripEnd;
  const sharedBudgetTrip = Boolean(cloudReady && cloudTripId && authSession && !guestMode);
  const { members: budgetMembers, status: budgetMemberStatus, error: budgetMemberError } = participants;
  const budgetTravelerOptions = buildBudgetTravelerOptions({
    sharedTrip: sharedBudgetTrip,
    members: budgetMembers,
    localTravelers: state.trip.travelers,
    status: budgetMemberStatus,
    item: modal?.kind === 'budget' ? modal.item : null,
  });
  const totalSpend = budgetSummary.actual;
  const totalPlanned = budgetSummary.planned;
  const dateConflicts = useMemo(() => {
    const conflicts = [];
    for (const conflict of findStayConflicts(state.stays, stopDates)) {
      if (conflict.type === 'city') conflicts.push(`${conflict.stay.name}: cidade ${conflict.stay.city} não corresponde a uma etapa atual do cronograma.`);
      else conflicts.push(`${conflict.stay.name}: estadia ${fmtDate(conflict.stay.checkIn)}–${fmtDate(conflict.stay.checkOut)} fora das datas de ${conflict.stop.city} (check-out ${fmtDate(getStopCheckout(conflict.stop))}).`);
    }
    for (const activity of state.activities) {
      const stop = findScheduleStop(stopDates, activity.date, (item) => item.type !== 'flight'
        && matchesStopLocation(item, activity));
      if (activity.date && (activity.date < state.trip.startDate || activity.date > tripEnd || (stop && (activity.date < stop.start || activity.date > stop.end)))) conflicts.push(`${activity.name}: atividade em ${fmtDate(activity.date)} fora do período do destino/viagem.`);
      else if (activity.city && !stop) conflicts.push(`${activity.name}: cidade ${activity.city} não corresponde a uma etapa atual do cronograma.`);
    }
    for (const transport of state.transports) {
      const linkedStops = stopDates.filter((item) => item.type !== 'flight' && [transport.from, transport.to].some((place) => [item.city, item.name].some((stopName) => sameCity(stopName, place))));
      if (transport.date && (transport.date < state.trip.startDate || transport.date > tripEnd || (linkedStops.length && !linkedStops.some((item) => transport.date >= item.start && transport.date <= item.end)))) conflicts.push(`${transport.from} → ${transport.to}: trecho em ${fmtDate(transport.date)} fora das datas dos destinos/viagem.`);
    }
    for (const reservation of state.reservations) {
      const linkedStop = findScheduleStop(stopDates, reservation.date, (item) => item.type !== 'flight'
        && matchesStopLocation(item, { city: reservation.destination }));
      if (reservation.date && (reservation.date < state.trip.startDate || reservation.date > tripEnd || (linkedStop && (reservation.date < linkedStop.start || reservation.date > linkedStop.end)))) conflicts.push(`${reservation.name}: reserva em ${fmtDate(reservation.date)} fora das datas do destino/viagem.`);
    }
    return conflicts;
  }, [state.stays, state.activities, state.transports, state.reservations, state.trip.startDate, state.trip.totalDays, stopDates, tripEnd]);
  const addNotice = (text) => { setNotice(text); window.setTimeout(() => setNotice(''), 2500); };
  const updateTrip = (changes) => setState((current) => ({ ...current, trip: { ...current.trip, ...changes } }));
  const onStartDateChange = (value) => {
    if (!isValidStopDateRange(value, value)) {
      setScheduleError({ field: 'startDate', message: 'Informe uma data inicial válida.' });
      return;
    }
    setScheduleError(null);
    const shift = dayDiff(state.trip.startDate, value) - 1;
    setState((current) => ({
      ...current,
      trip: { ...current.trip, startDate: value },
      stops: shiftStopDates(current.stops, current.trip.startDate, shift),
    }));
  };
  const createSharedTrip = async (name, importLocal) => {
    const blockedReason = tripChangeBlockReason();
    if (blockedReason) throw new Error(blockedReason);
    setCloudError('');
    let sharedState;
    if (importLocal) {
      const local = readLocalTrip();
      if (!local.state) throw new Error('Não foi possível importar a cópia local. Abra o modo local para recuperá-la.');
      sharedState = { ...local.state, trip: { ...local.state.trip, name: name.trim() } };
    } else {
      sharedState = createEmptyTripState(name.trim());
    }
    const data = await createTrip(name, sharedState);
    if (!isCurrentTrip()) return;
    writeActiveTrip(userId, data.id);
    setLegacyCopy(null);
    setCloudTrips((current) => [{ ...data, owner_id: authSession.user.id }, ...current]);
    openSharedTrip(data);
    setNeedsTripSetup(false);
    setTripManagerOpen(false);
    setNotice('Viagem compartilhada criada');
  };
  const acceptInvite = async (token) => {
    const blockedReason = tripChangeBlockReason();
    if (blockedReason) throw new Error(blockedReason);
    const data = await acceptTripInvite(token);
    if (!isCurrentTrip()) return;
    writeActiveTrip(userId, data.id);
    window.history.replaceState({}, '', window.location.pathname);
    setCloudError('');
    setTripManagerOpen(false);
    setWorkspaceRetry((value) => value + 1);
  };
  const switchSharedTrip = (tripId) => {
    const blockedReason = tripChangeBlockReason();
    if (blockedReason) return blockedReason;
    const targetTrip = cloudTrips.find((trip) => trip.id === tripId);
    if (!targetTrip) return 'Esta viagem não está mais disponível para sua conta. Atualize a lista e tente novamente.';
    if (tripId === cloudTripId) {
      setTripManagerOpen(false);
      return '';
    }
    try {
      writeActiveTrip(userId, targetTrip.id);
    } catch {
      return 'Não foi possível salvar a seleção desta viagem.';
    }
    setCloudError('');
    setTripManagerOpen(false);
    setCloudLoading(true);
    closeSharedTrip();
    setWorkspaceRetry((value) => value + 1);
    return '';
  };
  const deleteSharedTrip = async (tripId) => {
    const trip = cloudTrips.find((item) => item.id === tripId);
    if (!trip) throw new Error('Esta viagem não está mais disponível para sua conta.');
    if (trip.owner_id !== authSession?.user?.id) throw new Error('Somente o proprietário pode excluir esta viagem.');
    if (tripId === cloudTripId) {
      const blockedReason = tripChangeBlockReason();
      if (blockedReason) throw new Error(blockedReason);
    }
    await deleteTrip(tripId);
    if (!isCurrentTrip()) return;

    const remainingTrips = cloudTrips.filter((item) => item.id !== tripId);
    setCloudTrips(remainingTrips);
    if (tripId !== cloudTripId) return false;

    const nextTrip = selectActiveTrip(remainingTrips, null);
    if (nextTrip) writeActiveTrip(userId, nextTrip.id);
    else removeActiveTrip(userId);
    setTripManagerOpen(false);
    setCloudError('');
    setCloudLoading(true);
    closeSharedTrip();
    setWorkspaceRetry((value) => value + 1);
    return true;
  };
  const signOut = createSignOutAction({ hasPendingChanges, confirm, session, isCurrentSession, setSigningOut, setCloudError });
  const retryCloudSave = () => retrySync();
  const inviteTokenInUrl = new URLSearchParams(window.location.search).get('invite');

  const transportModalConfigs = createTransportFormConfigs({ state, europeanLocations });
  const modalConfigs = {
    activity: {
      title: 'Adicionar lugar ou atividade', fields: [
        { name: 'name', label: 'Nome', required: true }, { name: 'category', label: 'Categoria', type: 'select', options: ['Turismo', 'Gastronomia', 'Lazer', 'Compras', 'Vida noturna', 'Fotografia'] },
        { name: 'country', label: 'País', type: 'select', options: () => europeanLocations.countries.map((country) => ({ value: country.code, label: country.name })) },
        { name: 'city', label: 'Cidade', required: true, suggestions: (values) => [...(europeanLocations.cities[values.country] || []), ...getLocationSuggestions(state)] },
        { name: 'date', label: 'Data', type: 'date' }, { name: 'time', label: 'Horário' },
        { name: 'departureFrom', label: 'Origem sugerida para o deslocamento', placeholder: 'Hospedagem ou outro local' },
        { name: 'duration', label: 'Duração estimada', placeholder: 'Ex.: 2 horas' }, { name: 'price', label: 'Preço', type: 'number', min: '0', step: '0.01' }, { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
        { name: 'address', label: 'Endereço', wide: true }, { name: 'link', label: 'Link', type: 'url', wide: true }, { name: 'notes', label: 'Notas e prioridade', type: 'textarea', wide: true },
      ],
    },
    stay: createStayFormConfig({ europeanLocations }),
    ...transportModalConfigs,
    budget: {
      title: 'Lançar item no orçamento', fields: [
        { name: 'name', label: 'Descrição', required: true }, { name: 'category', label: 'Categoria', type: 'select', options: ['Hospedagem', 'Transporte', 'Alimentação', 'Passeios', 'Compras', 'Seguro', 'Outros'] },
        { name: 'destination', label: 'Destino' }, { name: 'travelerSelection', label: 'Viajante', type: 'select', required: true },
        { name: 'estimated', label: 'Previsto em reais (R$)', type: 'number', min: '0', step: '0.01' }, { name: 'actual', label: 'Realizado em reais (R$)', type: 'number', min: '0', step: '0.01' },
        { name: 'status', label: 'Situação', type: 'select', options: ['Pendente', 'Pago'] }, { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
      ],
    },
    reservation: reservationFormConfig,
    document: documentFormConfig,
    stop: {
      title: 'Editar etapa', fields: [
        { name: 'name', label: 'Nome da etapa', required: true },
        { name: 'country', label: 'País', type: 'select', options: (values) => [...europeanLocations.countries.map((country) => ({ value: country.code, label: country.name })), { value: 'flight', label: 'Transporte / voo' }] },
        { name: 'city', label: 'Cidade', type: 'select', visible: (values) => values.type !== 'flight', options: (values) => (europeanLocations.cities[values.country] || []).map((city) => ({ value: city, label: city })) },
        { name: 'type', label: 'Tipo', type: 'select', options: [{ value: 'destination', label: 'Destino' }, { value: 'flight', label: 'Voo / transporte' }, { value: 'day-trip', label: 'Bate-volta' }] },
        { name: 'segment', label: 'Trecho', placeholder: 'Ex.: FCO → GIG', visible: (values) => values.type === 'flight' },
        { name: 'parentStopId', label: 'Etapa à qual pertence', type: 'select', required: true, visible: (values) => values.type === 'day-trip', options: (values) => getParentStopOptions(stateRef.current.stops, values.id).map((stop) => ({ value: stop.id, label: stop.name })) },
        { name: 'startDate', label: 'Data inicial / partida', type: 'date', required: true }, { name: 'endDate', label: 'Data final / chegada', type: 'date', required: true },
        { name: 'checkOut', label: 'Check-out do destino (opcional)', type: 'date' },
        { name: 'days', label: 'Dias alocados', type: 'number', min: '1', required: true, visible: (values) => values.type !== 'flight' },
      ],
    },
    trip: {
      title: 'Editar viagem', fields: [
        { name: 'name', label: 'Nome da viagem', required: true, wide: true },
      ],
    },
  };

  const collections = { activity: 'activities', stay: 'stays', transport: 'transports', localMovement: 'localMovements', budget: 'budgets', reservation: 'reservations', document: 'documents' };
  const usedCitiesByCountry = () => {
    const used = {};
    [...state.stops, ...state.stays, ...state.activities].forEach((item) => {
      if (!item.city || !item.country || item.country === 'flight') return;
      const code = getCountryCode(item.country) || item.country;
      used[code] = [...new Set([...(used[code] || []), item.city])];
    });
    return used;
  };
  const openForm = (kind, item = null, initialValues = null) => {
    const config = modalConfigs[kind];
    const formItem = kind === 'stop' && item
      ? stopFormValues(state, stopDates, item.id)
      : kind === 'budget' && item
        ? { ...item, travelerSelection: getBudgetTravelerSelection(item) }
      : item;
    const suggestedOrigin = (values) => getStayLocation(getSuggestedStay(state.stays, values));
    const nextInitialValues = item ? initialValues : {
      ...(kind === 'transport' || kind === 'localMovement' ? { includeInBudget: true, status: 'Não confirmado' } : {}),
      ...(kind === 'budget' ? { travelerSelection: 'shared' } : {}),
      ...(initialValues || {}),
    };
    if (kind === 'localMovement' && !item && nextInitialValues.from && nextInitialValues.to && !nextInitialValues.routeKey) {
      const existingRoute = getMatchingMovements(state.localMovements, nextInitialValues.from, nextInitialValues.to)[0];
      if (existingRoute) {
        nextInitialValues.routeKey = existingRoute.routeKey || existingRoute.id;
        nextInitialValues.preferred = false;
      }
    }
    if (kind === 'activity' && !item) {
      nextInitialValues.departureFrom = nextInitialValues.departureFrom || suggestedOrigin(nextInitialValues);
    }
    const locationSuggestions = getLocationSuggestions(state);
    const fields = config.fields.map((field) => {
      if (['from', 'to', 'departurePoint', 'arrivalPoint', 'departureFrom', 'boardingPoint'].includes(field.name)) {
        return { ...field, suggestions: locationSuggestions };
      }
      if (field.name === 'linkedBudgetId') {
        return {
          ...field,
          options: [
            { value: '', label: 'Criar despesa do deslocamento separadamente' },
            ...state.budgets.map((budget) => ({ value: budget.id, label: budget.name })),
          ],
        };
      }
      if (field.name === 'exchangeRate') {
        return { ...field, label: `Taxa manual para ${item?.exchangeCurrency || state.trip.budgetCurrency}` };
      }
      return field;
    });
    const legacyForeignBudget = kind === 'budget' && item && item.currency !== 'BRL';
    const resolvedFields = kind === 'budget' && legacyForeignBudget
      ? fields.flatMap((field) => field.name === 'estimated'
        ? [
          { name: 'estimatedBrl', label: 'Equivalente previsto informado em reais (R$)', type: 'number', min: '0', step: '0.01' },
          { name: 'actualBrl', label: 'Equivalente realizado informado em reais (R$)', type: 'number', min: '0', step: '0.01' },
        ]
        : field.name === 'actual' ? [] : [field])
      : fields;
    setModal({
      ...config,
      fields: resolvedFields,
      kind,
      item: formItem,
      tripId: cloudTripId,
      initialValues: nextInitialValues,
      locationSuggestions,
      usedCities: usedCitiesByCountry(),
      suggestOrigin: kind === 'activity' ? suggestedOrigin : undefined,
      title: item ? (config.title.startsWith('Editar') ? config.title : `Editar ${config.title.toLowerCase().replace(/^adicionar /, '')}`) : config.title,
    });
  };
  const saveForm = async (draft) => {
    if (modal.tripId !== tripIdRef.current) throw new Error('A viagem mudou. Reabra o formulário.');
    const latest = stateRef.current;
    const collection = collections[modal.kind];
    const record = modal.kind === 'trip' ? latest.trip
      : modal.item && latest[collection].find((item) => item.id === modal.item.id);
    const currentValues = modal.kind === 'budget' && record
      ? { ...record, travelerSelection: getBudgetTravelerSelection(record) } : record;
    const values = modal.item ? mergeRecordEdit(modal.item, draft, currentValues) : draft;
    const recordValidation = modal.kind === 'document' ? validateDocument(values)
      : modal.kind === 'reservation' ? validateReservation(values) : '';
    if (recordValidation) {
      const field = modal.kind === 'reservation'
        ? (recordValidation.includes('data final') ? 'endDate' : 'price')
        : 'name';
      throw formValidationError(recordValidation, field);
    }
    if (modal.kind === 'trip') {
      const currentIconPath = activeCloudTrip?.icon_path || null;
      let nextIconPath = currentIconPath;
      let uploadedIconPath = null;
      if (values.tripIconFile || values.removeTripIcon) {
        if (!isCurrentTrip()) return;
        if (hasPendingChanges()) throw new Error('Sincronize as alterações pendentes antes de alterar o ícone da viagem.');
        if (!cloudReady || activeCloudTrip?.owner_id !== authSession?.user?.id) {
          throw new Error('Somente o proprietário da viagem compartilhada pode alterar a imagem.');
        }
        try {
          if (values.tripIconFile) {
            uploadedIconPath = await uploadIcon(cloudTripId, values.tripIconFile);
            if (!isCurrentTrip()) return;
            nextIconPath = uploadedIconPath;
          } else {
            nextIconPath = null;
          }
          if (nextIconPath !== currentIconPath) {
            const data = await setSharedTripIcon(cloudTripId, cloudVersion, nextIconPath);
            if (!isCurrentTrip()) return;
            confirmIconVersion(data);
            setTripIconUrlsByTrip((current) => {
              const next = { ...current };
              delete next[cloudTripId];
              return next;
            });
            if (currentIconPath) {
              try { await removeIcon(currentIconPath); }
              catch (cleanupError) {
                setNotice(`Ícone atualizado, mas o arquivo anterior não foi removido: ${describeSchemaError(cleanupError)}`);
              }
            }
          }
        } catch (saveError) {
          if (isCurrentSession() && uploadedIconPath) {
            try { await removeIcon(uploadedIconPath); }
            catch (cleanupError) {
              throw new Error(`${describeSchemaError(saveError)} Não foi possível remover a nova imagem enviada: ${describeSchemaError(cleanupError)}`);
            }
          }
          throw saveError;
        }
      }
      // A imagem pode ter levado alguns segundos para subir. Revalide o texto
      // antes de aplicar o rascunho e preserve alterações remotas independentes.
      const edited = mergeRecordEdit(modal.item, draft, stateRef.current.trip);
      updateTrip({ name: edited.name, icon: edited.icon || '' });
      setModal(null);
      return;
    }
    let formValues = values;
    if (modal.kind === 'budget') {
      const { travelerSelection, ...budgetValues } = values;
      formValues = {
        ...budgetValues,
        ...resolveBudgetTravelerSelection({
          selection: travelerSelection,
          item: record,
          sharedTrip: sharedBudgetTrip,
          members: budgetMembers,
          localTravelers: stateRef.current.trip.travelers,
          status: budgetMemberStatus,
        }),
      };
    }
    const id = modal.item?.id || newId();
    setState((current) => {
      const existing = current[collection] || [];
      const rateChanged = !modal.item || String(modal.item.exchangeRate ?? '') !== String(values.exchangeRate ?? '');
      let storedValues = formValues;
      if (modal.kind === 'budget' && (!modal.item || modal.item.currency === 'BRL')) {
        storedValues = { ...storedValues, currency: 'BRL' };
      }
      if (['budget', 'transport', 'localMovement'].includes(modal.kind) && values.exchangeRate && rateChanged) {
        storedValues = { ...storedValues, exchangeCurrency: state.trip.budgetCurrency };
      }
      if (modal.kind === 'localMovement') {
        storedValues = prepareLocalMovement({ values: storedValues, existing, id });
      }
      const existingItem = modal.kind === 'budget' && modal.item
        ? Object.fromEntries(Object.entries(modal.item).filter(([key]) => key !== 'travelerSelection'))
        : modal.item;
      const next = saveCollectionItem(existing, existingItem, storedValues, id);
      return { ...current, [collection]: next };
    });
    addNotice(modal.item ? 'Alterações salvas' : 'Item adicionado');
    setModal(null);
  };
  const removeItem = async (collection, id) => {
    const snapshot = stableStringify(stateRef.current[collection].find((item) => item.id === id));
    const tripId = tripIdRef.current;
    if (!await confirm({ title: 'Remover item', confirmLabel: 'Remover', message: 'Remover este item? Esta ação não pode ser desfeita.' })) return;
    if (tripIdRef.current !== tripId || stableStringify(stateRef.current[collection].find((item) => item.id === id)) !== snapshot) return addNotice('O item mudou. Revise antes de remover.');
    setState((current) => {
      const removed = current[collection].find((item) => item.id === id);
      const next = { ...current, [collection]: removeCollectionItem(current[collection], id) };
      if (collection === 'localMovements' && removed?.preferred) {
        next.localMovements = restorePreferredMovement(next.localMovements, removed);
      }
      if (collection === 'budgets') {
        next.transports = next.transports.map((item) =>
          item.linkedBudgetId === id ? { ...item, linkedBudgetId: '', includeInBudget: true } : item,
        );
        next.localMovements = next.localMovements.map((item) =>
          item.linkedBudgetId === id ? { ...item, linkedBudgetId: '', includeInBudget: true } : item,
        );
      }
      return next;
    });
  };
  const addStop = (initialOverrides = {}) => setModal({
    kind: 'newStop', title: 'Adicionar etapa ao cronograma', initialValues: (() => {
      const timeline = deriveSchedule(state).stopDates;
      const lastStage = [...timeline].reverse().find((stop) => stop.type !== 'flight' && stop.type !== 'day-trip');
      const startDate = lastStage ? addDays(lastStage.endDate, 1) : state.trip.startDate;
      return { days: 1, type: 'destination', country: 'it', startDate, endDate: startDate, ...initialOverrides };
    })(), usedCities: usedCitiesByCountry(), fields: [
      { name: 'name', label: 'Nome da etapa', required: true },
      { name: 'country', label: 'País', type: 'select', options: () => [...europeanLocations.countries.map((country) => ({ value: country.code, label: country.name })), { value: 'flight', label: 'Transporte / voo' }] },
      { name: 'city', label: 'Cidade', type: 'select', visible: (values) => values.type !== 'flight', options: (values) => (europeanLocations.cities[values.country] || []).map((city) => ({ value: city, label: city })) },
      { name: 'days', label: 'Dias alocados', type: 'number', min: '1', required: true, visible: (values) => values.type !== 'flight' }, { name: 'type', label: 'Tipo', type: 'select', options: [{ value: 'destination', label: 'Destino' }, { value: 'flight', label: 'Voo / transporte' }, { value: 'day-trip', label: 'Bate-volta' }] },
      { name: 'segment', label: 'Trecho', placeholder: 'Ex.: FCO → GIG', visible: (values) => values.type === 'flight' },
      { name: 'parentStopId', label: 'Etapa à qual pertence', type: 'select', required: true, visible: (values) => values.type === 'day-trip', options: (values) => getParentStopOptions(stateRef.current.stops, values.id).map((stop) => ({ value: stop.id, label: stop.name })) },
      { name: 'startDate', label: 'Data inicial / partida', type: 'date', required: true }, { name: 'endDate', label: 'Data final / chegada', type: 'date', required: true },
      { name: 'checkOut', label: 'Check-out do destino (opcional)', type: 'date' },
    ],
  });
  const addDayTrip = (parent) => addStop({
    name: `Bate-volta em ${parent.city || parent.name}`,
    type: 'day-trip',
    parentStopId: parent.id,
    country: parent.country,
    city: parent.city || parent.name,
    startDate: parent.startDate,
    endDate: parent.startDate,
    days: 0,
  });
  const withoutOrphanParent = (stop) => {
    if (stop.type === 'day-trip' || !('parentStopId' in stop)) return stop;
    const { parentStopId, ...rest } = stop;
    return rest;
  };
  const validateDayTripParent = (values, snapshot, selfId) => {
    if (values.type !== 'day-trip') return true;
    const parent = getParentStopOptions(snapshot.stops, selfId).find((stop) => stop.id === values.parentStopId);
    if (!parent) return 'Escolha a etapa à qual o bate-volta pertence.';
    const range = getStopDateRanges(snapshot.stops, snapshot.trip.startDate).find((stop) => stop.id === parent.id);
    if (range && (values.startDate < range.startDate || values.startDate > range.endDate)) {
      return `O bate-volta deve acontecer dentro dos dias de ${parent.name} (${fmtDate(range.startDate)}–${fmtDate(range.endDate)}).`;
    }
    return true;
  };
  const isDestinationValues = (values) => !values.type || values.type === 'destination';
  const normalizeDestinationValues = (values, isNew = false) => {
    if (!isDestinationValues(values)) return values;
    const checkOut = values.checkOut || (isNew && values.endDate ? addDays(values.endDate, 1) : '');
    if (!checkOut) return values;
    const nights = tripNights(values.startDate, checkOut);
    return {
      ...values,
      startDate: values.startDate,
      endDate: checkOut,
      checkOut,
      days: nights,
    };
  };
  const saveNewStop = (values) => {
    const normalized = normalizeDestinationValues(values, true);
    const days = normalized.type === 'flight' ? 1 : normalized.type === 'day-trip' ? 0 : isDestinationValues(normalized) && normalized.checkOut
      ? getMaxAllocatedNights(normalized.startDate, normalized.checkOut) : Number(normalized.days);
    const current = stateRef.current;
    const available = Number(current.trip.totalDays) - sumAllocatedDays(current.stops);
    if (!Number.isSafeInteger(days) || days < 0 || (!isDestinationValues(normalized) && normalized.type !== 'day-trip' && days < 1)) throw formValidationError('Informe um número válido de diárias.', isDestinationValues(normalized) ? 'checkOut' : 'days');
    const dateEnd = isDestinationValues(normalized) && normalized.checkOut ? normalized.checkOut : normalized.endDate;
    if (!isValidStopDateRange(normalized.startDate, dateEnd)) throw formValidationError('Informe datas válidas e uma data final igual ou posterior à inicial.', 'endDate');
    if (isDestinationValues(normalized) && !isValidStopCheckout(normalized.startDate, normalized.checkOut)) throw formValidationError('O check-out deve ser uma data igual ou posterior ao check-in.', 'checkOut');
    if (normalized.type === 'day-trip' && (days !== 0 || normalized.startDate !== normalized.endDate)) throw formValidationError('Bate-volta deve ter uma data de ida e retorno iguais, sem diária própria.', 'endDate');
    const parentValidation = validateDayTripParent(normalized, current);
    if (parentValidation !== true) throw formValidationError(parentValidation, 'parentStopId');
    const requested = allocatedDays({ ...normalized, days });
    if (requested > available) {
      setAllocation({ pending: { ...normalized, days, id: newId() }, amount: requested - available, mode: 'add' });
      return;
    }
    if (!isDestinationValues(normalized) && normalized.type !== 'flight' && days > getMaxAllocatedDays(normalized.startDate, normalized.endDate)) {
      throw formValidationError('A alocação não pode exceder os dias visíveis entre as datas da etapa.', 'days');
    }
    let applied = false;
    flushSync(() => setState((latest) => {
      const availableNow = Number(latest.trip.totalDays) - sumAllocatedDays(latest.stops);
      if (requested > availableNow) return latest;
      applied = true;
      return { ...latest, stops: insertStopBeforeReturn(latest.stops, withoutOrphanParent({ ...normalized, days, id: newId(), country: normalized.country || 'it', type: normalized.type || 'destination' })) };
    }));
    if (!applied) throw formValidationError('O saldo mudou. Revise a alocação antes de salvar.');
    setModal(null);
  };
  const saveStop = (draft) => {
    if (modal.tripId !== tripIdRef.current) throw new Error('A viagem mudou. Reabra o formulário.');
    const current = stateRef.current;
    const values = mergeRecordEdit(modal.item, draft, stopFormValues(current, stopDates, modal.item.id));
    const normalized = normalizeDestinationValues(values);
    const days = normalized.type === 'flight' ? 1 : normalized.type === 'day-trip' ? 0 : isDestinationValues(normalized) && normalized.checkOut
      ? getMaxAllocatedNights(normalized.startDate, normalized.checkOut) : Number(normalized.days);
    const target = current.stops.find((stop) => stop.id === modal.item.id);
    if (!target) throw formValidationError('A etapa não está mais disponível.');
    const available = Number(current.trip.totalDays) - sumAllocatedDays(current.stops);
    if (!Number.isSafeInteger(days) || days < 0 || (!isDestinationValues(normalized) && normalized.type !== 'day-trip' && days < 1)) throw formValidationError('Informe um número válido de diárias.', isDestinationValues(normalized) ? 'checkOut' : 'days');
    const dateEnd = isDestinationValues(normalized) && normalized.checkOut ? normalized.checkOut : normalized.endDate;
    if (!isValidStopDateRange(normalized.startDate, dateEnd)) throw formValidationError('Informe datas válidas e uma data final igual ou posterior à inicial.', 'endDate');
    if (isDestinationValues(normalized) && !isValidStopCheckout(normalized.startDate, normalized.checkOut)) throw formValidationError('O check-out deve ser uma data igual ou posterior ao check-in.', 'checkOut');
    if (normalized.type === 'day-trip' && (days !== 0 || normalized.startDate !== normalized.endDate)) throw formValidationError('Bate-volta deve ter uma data de ida e retorno iguais, sem diária própria.', 'endDate');
    const parentValidation = validateDayTripParent(normalized, current, target.id);
    if (parentValidation !== true) throw formValidationError(parentValidation, 'parentStopId');
    const requested = allocatedDays({ ...normalized, days });
    const increase = requested - allocatedDays(target);
    if (increase > 0 && increase > available) {
      setAllocation({ stopId: target.id, original: target, pending: { ...normalized, days }, amount: increase - available, mode: 'edit' });
      return;
    }
    if (!isDestinationValues(normalized) && normalized.type !== 'flight' && days > getMaxAllocatedDays(normalized.startDate, normalized.endDate)) {
      throw formValidationError('A alocação não pode exceder os dias visíveis entre as datas da etapa.', 'days');
    }
    let applied = false;
    flushSync(() => setState((latest) => {
      const actual = latest.stops.find((stop) => stop.id === target.id);
      const availableNow = Number(latest.trip.totalDays) - sumAllocatedDays(latest.stops);
      const delta = requested - allocatedDays(actual);
      if (!actual || (delta > 0 && delta > availableNow)) return latest;
      applied = true;
      const editedStops = latest.stops.map((stop) => stop.id === target.id ? withoutOrphanParent({ ...stop, ...normalized, days }) : stop);
      return { ...latest, stops: reconcileDayTrips(latest.stops, editedStops, latest.trip.startDate) };
    }));
    if (!applied) throw formValidationError('O saldo mudou. Revise a etapa antes de salvar.');
    setModal(null);
  };
  const removeStop = async (stop) => {
    const snapshot = stableStringify(stateRef.current);
    const tripId = tripIdRef.current;
    const related = [
      ...state.activities.filter((item) => sameCity(item.city, stop.city)),
      ...state.stays.filter((item) => sameCity(item.city, stop.city)),
      ...state.reservations.filter((item) => sameCity(item.destination, stop.city)),
    ];
    const orphanTrips = state.stops.filter((item) => item.type === 'day-trip' && item.parentStopId === stop.id);
    const suffix = (related.length ? ` ${related.length} registro(s) relacionado(s) serão mantidos e poderão ficar sem etapa correspondente.` : '')
      + (orphanTrips.length ? ` ${orphanTrips.length} bate-volta(s) vinculado(s) serão mantidos sem etapa; escolha outra ao editá-los.` : '');
    if (!await confirm({ title: 'Remover etapa', confirmLabel: 'Remover', message: `Remover “${stop.name}” do cronograma? Os demais dados não serão apagados.${suffix}` })) return;
    if (tripIdRef.current !== tripId || stableStringify(stateRef.current) !== snapshot) return addNotice('Os dados mudaram. Revise a etapa antes de remover.');
    setState((current) => ({ ...current, stops: current.stops.filter((item) => item.id !== stop.id).map((item) => {
      if (item.type !== 'day-trip' || item.parentStopId !== stop.id) return item;
      const { parentStopId, ...rest } = item;
      return rest;
    }) }));
  };
  const { updateStayDates } = createStayActions({
    confirm,
    getState: () => stateRef.current,
    getTripId: () => tripIdRef.current,
    setState,
    addNotice,
  });
  const askAllocation = (stop, change) => {
    const current = stateRef.current;
    const target = current.stops.find((item) => item.id === stop.id);
    if (!target || ![-1, 1].includes(change)) return addNotice('Não foi possível alterar a etapa.');
    if (target.type === 'day-trip') return addNotice('Bate-volta deve ter 1 dia e a mesma data de ida e retorno.');
    if (target.type === 'flight') return addNotice('Voo / transporte não tem dias alocados. Edite as datas de partida e chegada.');
    if (change < 0 && Number(target.days) <= 1) return addNotice('Cada etapa precisa manter ao menos 1 dia.');
    const currentBalance = Number(current.trip.totalDays) - sumAllocatedDays(current.stops);
    if (change > 0 && currentBalance <= 0) return setAllocation({ stopId: target.id, amount: 1, required: 1 - currentBalance, mode: 'transfer' });
    const requestedDays = Number(target.days) + change;
    if (!Number.isSafeInteger(requestedDays)) return addNotice('Não foi possível alterar a etapa.');
    let applied = false;
    flushSync(() => setState((latest) => {
      const actual = latest.stops.find((item) => item.id === target.id);
      const available = Number(latest.trip.totalDays) - sumAllocatedDays(latest.stops);
      if (!actual || Number(actual.days) !== Number(target.days) || (change > 0 && available < change)) return latest;
      applied = true;
      return { ...latest, stops: resizeStopAllocations(latest.stops, latest.trip.startDate, { [target.id]: requestedDays }) };
    }));
    if (!applied) addNotice('O saldo mudou. Tente alterar a etapa novamente.');
  };
  const applyAllocation = (transfers) => {
    const current = stateRef.current;
    const target = current.stops.find((stop) => stop.id === allocation.stopId);
    if (allocation.mode === 'edit' && stableStringify(allocation.original) !== stableStringify(target)) {
      throw formValidationError('A etapa mudou durante a distribuição. Cancele e revise antes de salvar.');
    }
    const currentBalance = Number(current.trip.totalDays) - sumAllocatedDays(current.stops);
    const needed = allocation.mode === 'date' ? -currentBalance + Number(current.trip.totalDays) - allocation.requestedDays
      : allocation.mode === 'add' ? allocatedDays(allocation.pending) - currentBalance
        : allocation.mode === 'edit' ? allocatedDays(allocation.pending) - allocatedDays(target) - currentBalance
          : allocation.amount - currentBalance;
    const entries = Object.entries(transfers);
    if (!Number.isSafeInteger(needed) || needed < 1 || (allocation.mode !== 'date' && allocation.mode !== 'add' && !target)
      || entries.some(([id, value]) => {
        const donor = current.stops.find((stop) => stop.id === id);
        const amount = Number(value);
        return !donor || allocatedDays(donor) === 0 || id === allocation.stopId || !Number.isSafeInteger(amount) || amount < 0 || amount > Number(donor.days) - 1;
      }) || entries.reduce((sum, [, value]) => sum + Number(value), 0) !== needed) {
      throw formValidationError('A distribuição mudou ou é inválida. Revise os dias selecionados.');
    }
    if ((allocation.mode === 'add' || allocation.mode === 'edit')
      && allocation.pending.type !== 'flight' && allocation.pending.days > getMaxAllocatedDays(allocation.pending.startDate, allocation.pending.endDate)) {
      throw formValidationError('A alocação não pode exceder os dias visíveis entre as datas da etapa.');
    }
    let applied = false;
    flushSync(() => setState((latest) => {
      if (latest !== current) return latest;
      applied = true;
      if (allocation.mode === 'add') {
        const pending = withoutOrphanParent(allocation.pending);
        const stages = insertStopBeforeReturn(current.stops, pending);
        const changes = Object.fromEntries(stages
          .filter((stop) => Number(transfers[stop.id]) > 0)
          .map((stop) => [stop.id, stop.days - Number(transfers[stop.id])]));
        return { ...current, stops: resizeStopAllocations(stages, current.trip.startDate, changes) };
      }
      if (allocation.mode === 'edit') {
        const changes = Object.fromEntries(current.stops
          .filter((stop) => Number(transfers[stop.id]) > 0)
          .map((stop) => [stop.id, stop.days - Number(transfers[stop.id])]));
        const resized = resizeStopAllocations(current.stops, current.trip.startDate, changes);
        const editedStops = resized.map((stop) => stop.id === allocation.stopId ? withoutOrphanParent({ ...stop, ...allocation.pending }) : stop);
        return { ...current, stops: reconcileDayTrips(current.stops, editedStops, current.trip.startDate) };
      }
      const changes = Object.fromEntries(current.stops.map((stop) => {
        const moved = Number(transfers[stop.id]) || 0;
        const days = allocation.mode === 'date'
          ? stop.days - moved
          : stop.id === allocation.stopId
            ? stop.days + allocation.amount
            : stop.days - moved;
        return [stop.id, days];
      }).filter(([id, days]) => {
        const stop = current.stops.find((item) => item.id === id);
        return days !== Number(stop.days);
      }));
      return {
        ...current,
        stops: resizeStopAllocations(current.stops, current.trip.startDate, changes),
        ...(allocation.mode === 'date' ? { trip: { ...current.trip, totalDays: allocation.requestedDays } } : {}),
      };
    }));
    if (!applied) throw formValidationError('A distribuição mudou. Revise os dias selecionados.');
    if (allocation.mode === 'add' || allocation.mode === 'edit') setModal(null);
    setAllocation(null);
    setDesiredEnd('');
  };
  const onEndDateChange = (value) => {
    const requestedDays = dayDiff(state.trip.startDate, value);
    if (!value || requestedDays < 1) {
      setScheduleError({ field: 'endDate', message: 'A data final deve ser posterior à data inicial.' });
      return;
    }
    setScheduleError(null);
    setDesiredEnd(value);
    const delta = requestedDays - sumDays;
    if (delta >= 0) {
      updateTrip({ totalDays: requestedDays });
      setDesiredEnd('');
      addNotice(delta ? `${delta} dia(s) disponível(is) para distribuir.` : 'Datas recalculadas.');
    } else {
      setAllocation({ mode: 'date', requestedDays, delta: Math.abs(delta) });
    }
  };
  const commitTotalDays = (value) => {
    editingTotalDays.current = false;
    const requestedDays = Number(value);
    if (!Number.isSafeInteger(requestedDays) || requestedDays < 1 || requestedDays > dayDiff(state.trip.startDate, '9999-12-31')) {
      setTotalDaysDraft(String(state.trip.totalDays));
      setScheduleError({ field: 'duration', message: 'Informe uma duração válida de pelo menos um dia.' });
      return;
    }
    setScheduleError(null);
    if (requestedDays >= sumDays) {
      updateTrip({ totalDays: requestedDays });
      return;
    }
    const delta = sumDays - requestedDays;
    setDesiredEnd(addDays(state.trip.startDate, requestedDays - 1));
    setAllocation({ mode: 'date', requestedDays, delta });
  };
  const changeTotalDays = (value) => {
    editingTotalDays.current = true;
    setTotalDaysDraft(value);
    const requestedDays = Number(value);
    if (Number.isSafeInteger(requestedDays) && requestedDays >= Math.max(1, sumDays) && requestedDays <= dayDiff(state.trip.startDate, '9999-12-31')) {
      updateTrip({ totalDays: requestedDays });
    }
  };
  const reorderStop = (stopId, direction) => {
    const index = stopDates.findIndex((stop) => stop.id === stopId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= stopDates.length) return;
    const currentStop = stopDates[index];
    const targetStop = stopDates[target];
    if (currentStop.type === 'flight' || targetStop.type === 'flight' || currentStop.startDate !== targetStop.startDate) return;
    setState((current) => {
      const stops = [...current.stops];
      const currentIndex = stops.findIndex((stop) => stop.id === currentStop.id);
      const targetIndex = stops.findIndex((stop) => stop.id === targetStop.id);
      [stops[currentIndex], stops[targetIndex]] = [stops[targetIndex], stops[currentIndex]];
      return { ...current, stops };
    });
  };
  const updateChecklist = (group, id, patch) => setState((current) => ({ ...current, [group]: current[group].map((task) => task.id === id ? { ...task, ...patch } : task) }));
  const moveActivity = (id, direction, visibleActivities) => {
    setState((current) => ({ ...current, activities: reorderActivities(current.activities, id, direction, visibleActivities) }));
  };
  const addTask = (task) => {
    setState((current) => ({ ...current, [taskGroup]: [...current[taskGroup], { id: newId(), text: task, category: taskGroup === 'prepTasks' ? 'Preparação' : 'Bagagem', done: false }] }));
    setTaskGroup(null);
  };
  const deleteTask = (group, id) => setState((current) => ({ ...current, [group]: current[group].filter((task) => task.id !== id) }));
  const exportPdf = () => window.print();

  const renderSchedulePage = () => renderSchedule({ state, totalDaysDraft, changeTotalDays, commitTotalDays, tripEnd: scheduleEnd, onEndDateChange, onStartDateChange, scheduleError, balance, sumDays, tripNights: tripNightsTotal, nightModel, stopDates, coverage: schedule.coverage, dateConflicts, addStop, addDayTrip, askAllocation, reorderStop, openForm, removeStop });
  const renderOverviewPage = () => renderOverview({ state, setState, tripEnd, destinationStops, setPage, sumDays, tripNights: tripNightsTotal, stopDates, totalPlanned, totalSpend, openForm, pendingPrep, pendingBookings, upcoming: dashboard.upcoming, staySummaries: dashboard.staySummaries, cloudReady, userId: authSession?.user?.id, profileIconsByUser, participants, cloudTripId, tripIconUrl: tripIconUrlsByTrip[cloudTripId] });
  const renderPlacesPage = () => renderPlaces({ state, setState, openForm, removeItem, travelers: state.trip.travelers?.length || 1 });
  const renderStaysPage = () => renderStays({ state, stopDates, dateConflicts, openForm, removeItem, updateStayDates, destinationStops, travelers: state.trip.travelers?.length || 1 });
  const preferMovement = (movementId) => setState((current) => {
    const selected = current.localMovements.find((movement) => movement.id === movementId);
    if (!selected) return current;
    const routeKey = selected.routeKey || selected.id;
    return {
      ...current,
      localMovements: current.localMovements.map((movement) =>
        (movement.routeKey || movement.id) === routeKey ? { ...movement, preferred: movement.id === movementId } : movement,
      ),
    };
  });
  const {
    duplicateMovement,
    invertMovement,
    duplicateTransport,
    invertTransport,
    planTransfer,
  } = createTransportActions({ openForm, newId });
  const renderTransportPage = () => <Transport
    state={state}
    openForm={openForm}
    removeItem={removeItem}
    preferMovement={preferMovement}
    duplicateMovement={duplicateMovement}
    invertMovement={invertMovement}
    duplicateTransport={duplicateTransport}
    invertTransport={invertTransport}
    planTransfer={planTransfer}
    travelers={state.trip.travelers?.length || 1}
  />;
  const renderBudgetPage = () => renderBudget({
    state,
    updateTrip,
    openForm,
    removeItem,
    budgetMembers,
    sharedBudgetTrip,
    budgetMemberStatus,
  });
  const renderReservationsPage = () => renderReservations({ state, actions: createReservationActions({ openForm, removeItem }) });
  const renderChecklistsPage = () => renderChecklists({ state, addTask: setTaskGroup, updateChecklist, deleteTask });
  const renderDocumentsPage = () => renderDocuments({ state, actions: createDocumentActions({ openForm, removeItem }) });
  const renderItineraryPage = () => <Itinerary
    state={state}
    tripIdentity={cloudTripId || 'local'}
    travelers={state.trip.travelers?.length || 1}
    onPlanMovement={(values) => openForm('localMovement', null, { ...values, includeInBudget: true, preferred: true })}
    onAdd={(date, city) => {
      const suggested = getStayLocation(getSuggestedStay(state.stays, { city, date }));
      openForm('activity', null, { date, city, departureFrom: suggested });
    }}
    onEdit={(item) => openForm('activity', item)}
    onDelete={(id) => removeItem('activities', id)}
    onMove={moveActivity}
    onNoteChange={(date, note) => setState((current) => ({ ...current, dayNotes: { ...current.dayNotes, [date]: note } }))}
  />;

  const content = {
    overview: renderOverviewPage,
    schedule: renderSchedulePage,
    itinerary: renderItineraryPage,
    places: renderPlacesPage,
    stays: renderStaysPage,
    transport: renderTransportPage,
    budget: renderBudgetPage,
    reservations: renderReservationsPage,
    checklists: renderChecklistsPage,
    documents: renderDocumentsPage,
  }[page]?.();
  const activeNav = navItems.find((item) => item.id === page);
  const activeCloudTrip = cloudTrips.find((trip) => trip.id === cloudTripId);
  const isTripOwner = activeCloudTrip?.owner_id === authSession?.user?.id;
  const profileName = profileIconsByUser[authSession?.user?.id]?.displayName?.trim() || authSession?.user?.email || 'Viajante';
  const saveMessage = cloudReady ? saveStatus : localSaveFailed ? 'Falha ao salvar' : '';
  const saveState = cloudReady
    ? syncState
    : localSaveFailed
      ? { kind: 'failure', label: 'Falha — rascunho preservado' }
      : { kind: 'saved', label: 'Salvo neste dispositivo' };
  const syncMessage = syncError || cloudError;

  if (localRecovery) return <LocalTripRecovery
    localTrip={localRecovery}
    onRetry={() => { setLocalRecovery(null); onReloadLocal(); }}
    onReplace={replaceLocalCopy}
  />;
  if (recovery) return <LocalTripRecovery
    localTrip={recovery}
    kind="shared"
    onRetry={() => { setRecovery(null); setWorkspaceRetry((value) => value + 1); }}
  />;
  if (signingOut) return <LoadingPage message="Saindo da conta..." />;
  if (cloudConfigured && authSession && cloudLoading) return <LoadingPage message="Carregando viagem compartilhada..." />;
  if (cloudConfigured && authSession && needsTripSetup) return <TripWorkspaceSetup
    email={authSession.user.email}
    inviteToken={inviteTokenInUrl}
    error={cloudError}
    onCreate={createSharedTrip}
    onAcceptInvite={acceptInvite}
    onRetry={() => { setCloudError(''); setWorkspaceRetry((value) => value + 1); }}
    onSignOut={signOut}
  />;
  if (cloudConfigured && authSession && !cloudReady) return <LoadingPage
    message={cloudError ? 'Não foi possível carregar sua viagem.' : 'Conectando à viagem compartilhada...'}
    error={cloudError}
    onRetry={() => { setCloudError(''); setWorkspaceRetry((value) => value + 1); }}
    onSignOut={signOut}
  />;

  const layoutOverlays = <>
    {taskGroup && <ChecklistTaskModal onClose={() => setTaskGroup(null)} onSave={addTask} />}
    {modal && <FormModal modal={modal} hidden={Boolean(allocation)} onClose={() => setModal(null)} onSave={modal.kind === 'newStop' ? saveNewStop : modal.kind === 'stop' ? saveStop : saveForm} canUploadTripIcon={cloudReady && isTripOwner} tripIconPath={activeCloudTrip?.icon_path} tripIconUrl={tripIconUrlsByTrip[cloudTripId]} locations={europeanLocations} locationStatus={locationStatus} onRetryLocations={() => setLocationRetry((value) => value + 1)} budgetTravelerOptions={budgetTravelerOptions} budgetSharedTrip={sharedBudgetTrip} budgetMemberStatus={budgetMemberStatus} budgetMemberError={budgetMemberError} budgetMemberCount={budgetMembers.length} onRetryBudgetMembers={participants.refresh} />}
    {allocation && <AllocationModal allocation={allocation} stops={state.stops} desiredEnd={desiredEnd} onClose={() => { setAllocation(null); setDesiredEnd(''); setTotalDaysDraft(String(state.trip.totalDays)); }} onApply={applyAllocation} />}
    {inviteModal && <InviteDialog tripId={cloudTripId} onClose={() => setInviteModal(false)} />}
    {profileDialogOpen && <ProfileIconDialog value={profileIconsByUser[authSession.user.id]} loadError={profileError} onRetry={retryProfiles} onSave={saveProfileIcon} onClose={() => setProfileDialogOpen(false)} />}
    {tripManagerOpen && <TripManagerDialog trips={cloudTrips.map((trip) => trip.id === cloudTripId ? { ...trip, name: state.trip.name, state } : trip).map((trip) => ({ ...trip, iconUrl: tripIconUrlsByTrip[trip.id] }))} activeTripId={cloudTripId} userId={authSession?.user?.id} inviteToken={inviteTokenInUrl} blockedReason={tripChangeBlockReason()} tripIconError={tripIconError} onClose={() => setTripManagerOpen(false)} onSelectTrip={switchSharedTrip} onCreate={createSharedTrip} onAcceptInvite={acceptInvite} onDeleteTrip={deleteSharedTrip} />}
  </>;

  return <AppLayout
    printDocument={printing && <TripPrintDocument state={state} stopDates={stopDates} tripEnd={tripEnd} />}
    mobileNav={mobileNav}
    setMobileNav={setMobileNav}
    sidebarProps={{ page, setPage, mobileNav, setMobileNav, cloudReady, authSession, guestMode, setGuestMode, isTripOwner, profileName, profileIconsByUser, state, cloudTripId, tripIconUrlsByTrip, setProfileDialogOpen, setInviteModal, signOut, setTripManagerOpen, saveMessage, cloudConfigured }}
    topbarProps={{ page, activeNav, state, cloudReady, setTripManagerOpen, setPage, saveMessage, notice: notice && notice !== syncState?.label ? notice : '', syncConflict, cloudVersion, cloudTripId, historyProfileRevision, exportPdf }}
    overlays={layoutOverlays}
    saveState={saveState}
  >
    {/* Layout-only shell is kept in AppLayout; this area contains page state and alerts. */}
    <>
        {localSaveFailed && <div className="alert warning cloud-alert" role="alert">
          <p>Não foi possível salvar neste dispositivo. Baixe a viagem antes de sair.</p>
          <button className="button secondary" onClick={() => downloadJson(JSON.stringify(state, null, 2), 'viagem-local.json')}>Baixar viagem local</button>
        </div>}
        {legacyCopy && <div className="alert warning cloud-alert" role="status">
          <p>Há uma cópia antiga desta viagem neste navegador. Não foi possível identificar a conta que a editou. A cópia não será sincronizada.</p>
          <button className="button secondary" onClick={() => downloadJson(legacyCopy, 'copia-antiga.json')}>Baixar cópia antiga</button>
        </div>}
        {syncMessage && <div className="alert warning cloud-alert" role="status"><Icon name="info" /><div><strong>Sincronização indisponível</strong><p>{syncMessage}</p>{syncError && !syncConflict && hasPendingChanges() && <button className="button secondary" onClick={downloadConflictCopy}>Baixar minha cópia</button>}<button className="button secondary" onClick={retryCloudSave}>Tentar sincronizar novamente</button></div></div>}
        {syncConflict && <div className="alert warning cloud-alert conflict-banner" role="alert"><Icon name="info" /><div><strong>Outra pessoa salvou alterações nesta viagem.</strong><p>Suas alterações continuam abertas. Baixe uma cópia antes de recarregar a versão compartilhada {syncConflict.remote.version}.</p><div className="conflict-actions"><button className="button secondary" onClick={downloadConflictCopy}>Baixar minha cópia</button><button className="button primary" onClick={() => reloadSharedTrip(confirm)}>Recarregar versão compartilhada</button></div></div></div>}
        {page !== 'overview' && <div className="page-heading"><div><p className="eyebrow">{page === 'schedule' ? 'DATAS E DESTINOS' : 'SUA VIAGEM'}</p><h1>{activeNav?.label}</h1></div><div className="heading-date"><Icon name="calendar" size={16} /> {fmtDate(state.trip.startDate, { day: '2-digit', month: 'short', year: 'numeric' })} – {fmtDate(tripEnd, { day: '2-digit', month: 'short', year: 'numeric' })}</div></div>}
        {content}
        <footer className="app-footer"><span>{cloudReady ? 'Rota · viagem compartilhada via Supabase.' : 'Rota · seus planos ficam neste dispositivo.'}</span><button onClick={() => addNotice('Consulte o README para detalhes de armazenamento e configuração.')}>Sobre armazenamento e serviços externos</button></footer>
    </>
  </AppLayout>;
}

export default function App() {
  const session = useSession();
  let content;
  if (!session.authReady) {
    content = <LoadingPage message="Verificando sua conta..." />;
  } else if (cloudConfigured && !session.authSession && !session.guestMode) {
    content = <AuthPanel inviteToken={new URLSearchParams(window.location.search).get('invite')} onGuest={() => session.setGuestMode(true)} />;
  } else {
    content = <SessionWorkspace session={session} />;
  }
  return <><ThemeControl /><ConfirmProvider key={session.scopeId}>{content}</ConfirmProvider></>;
}
