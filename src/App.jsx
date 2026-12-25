import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import AuthPanel from './components/AuthPanel.jsx';
import { getPageFromPath, getPathForPage } from './lib/routes.js';
import { allocatedDays, getMaxAllocatedDays, getParentStopOptions, getStopCheckout, getStopDateRanges, insertStopBeforeReturn, isValidStopCheckout, isValidStopDateRange, resizeStopAllocations, shiftStopDates, sortStopsByDate, sumAllocatedDays } from './lib/stops.js';
import { findStayStop, stayFitsStop } from './lib/stayDates.js';
import { removeCollectionItem, saveCollectionItem } from './lib/dashboard.js';
import { setTimeoutAsync } from './lib/asyncTimer.js';
import {
  getLocationSuggestions,
  getMovementBudgetValue,
  getPreferredMovements,
  getMatchingMovements,
  getStayLocation,
  getSuggestedStay,
  locationsMatch,
} from './lib/movements.js';
import { cloudConfigured, supabase } from './lib/supabase.js';
import { getTripSwitchBlockReason, selectActiveTrip } from './lib/tripManagement.js';
import { PROFILE_PHOTO_BUCKET, profilePhotoUrl, uploadProfilePhoto } from './lib/profilePhoto.js';
import { createTripIconUrl, removeTripIcon, uploadTripIcon } from './lib/tripIcon.js';
import { describeSchemaError } from './lib/schemaError.js';
import {
  buildBudgetTravelerOptions,
  getBudgetTravelerSelection,
  resolveBudgetTravelerSelection,
} from './lib/budgetTravelers.js';
import { initialState, normalizeTripState, createEmptyTripState } from './data/trip.js';
import { countryMatches, getCountryCode, sameCity } from './data/countries.js';
import { ensureEuropeanLocations, fallbackEuropeanLocations } from './data/locationData.js';
import { getPageTitle, navItems } from './data/navigation.js';
import { addDays, dayDiff, fmtDate, stableStringify, newId } from './lib/format.js';
import { mergeRecordEdit, stopFormValues } from './trip/model/editRecord.js';
import Icon from './components/Icon.jsx';
import FormModal from './components/FormModal.jsx';
import ChecklistTaskModal from './components/ChecklistTaskModal.jsx';
import { ConfirmProvider, useConfirm } from './components/ConfirmDialog.jsx';
import LoadingPage from './components/LoadingPage.jsx';
import TripWorkspaceSetup from './components/TripWorkspaceSetup.jsx';
import TripManagerDialog from './components/TripManagerDialog.jsx';
import InviteDialog from './components/InviteDialog.jsx';
import NavContent from './components/NavContent.jsx';
import AllocationModal from './components/AllocationModal.jsx';
import TripPrintDocument from './components/TripPrintDocument.jsx';
import ThemeControl from './components/ThemeControl.jsx';
import TripChangeHistory from './components/TripChangeHistory.jsx';
import ProfileIconDialog from './components/ProfileIconDialog.jsx';
import { ChosenIcon, profileIcons, tripIcons } from './components/IconPicker.jsx';
import Itinerary from './pages/Itinerary.jsx';
import { renderSchedule } from './pages/Schedule.jsx';
import { renderOverview } from './pages/Overview.jsx';
import { renderPlaces } from './pages/Places.jsx';
import { renderStays } from './pages/Stays.jsx';
import Transport from './pages/Transport.jsx';
import { getBudgetTotals, renderBudget } from './pages/Budget.jsx';
import { renderReservations } from './pages/Reservations.jsx';
import { renderChecklists } from './pages/Checklists.jsx';
import { renderDocuments } from './pages/Documents.jsx';


const STORAGE_KEY = 'rota-trip-planner-v1';
const PENDING_SYNC_KEY = 'rota-trip-planner-pending-sync-v1';
const ACTIVE_TRIP_KEY = 'rota-trip-planner-active-trip-v1';

function AppContent() {
  const confirm = useConfirm();
  const [state, setLocalState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return normalizeTripState(JSON.parse(saved));
    } catch { /* Recarrega os dados de demonstração se o armazenamento estiver indisponível. */ }
    return initialState;
  });
  const stateRef = useRef(state);
  const dirtyRef = useRef(false);
  const versionRef = useRef(0);
  const tripIdRef = useRef(null);
  const pendingWriteRef = useRef(null);
  const invitePromisesRef = useRef(new Map());
  const [authSession, setAuthSession] = useState(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [guestMode, setGuestMode] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(Boolean(supabase));
  const [needsTripSetup, setNeedsTripSetup] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudTripId, setCloudTripId] = useState(null);
  const [cloudVersion, setCloudVersion] = useState(0);
  const [cloudError, setCloudError] = useState('');
  const [syncConflict, setSyncConflict] = useState(null);
  const syncConflictRef = useRef(syncConflict);
  syncConflictRef.current = syncConflict;
  const [syncRetry, setSyncRetry] = useState(0);
  const [workspaceRetry, setWorkspaceRetry] = useState(0);
  const [cloudTrips, setCloudTrips] = useState([]);
  const [tripIconUrlsByTrip, setTripIconUrlsByTrip] = useState({});
  const [tripIconError, setTripIconError] = useState('');
  const [tripManagerOpen, setTripManagerOpen] = useState(false);
  const [inviteModal, setInviteModal] = useState(false);
  const [totalDaysDraft, setTotalDaysDraft] = useState(String(state.trip.totalDays));
  const [page, setPageState] = useState(() => getPageFromPath(window.location.pathname));
  const [modal, setModal] = useState(null);
  const [taskGroup, setTaskGroup] = useState(null);
  const [notice, setNotice] = useState('');
  const [allocation, setAllocation] = useState(null);
  const [desiredEnd, setDesiredEnd] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [profileIconsByUser, setProfileIconsByUser] = useState({});
  const [profileError, setProfileError] = useState('');
  const [profileRetry, setProfileRetry] = useState(0);
  const [historyProfileRevision, setHistoryProfileRevision] = useState(0);
  const [budgetMembersState, setBudgetMembersState] = useState({ tripId: null, members: [], status: 'idle', error: '' });
  const [budgetMembersRetry, setBudgetMembersRetry] = useState(0);
  const [europeanLocations, setEuropeanLocations] = useState(fallbackEuropeanLocations);
  const [locationStatus, setLocationStatus] = useState('idle');
  const [locationRetry, setLocationRetry] = useState(0);
  const profileRequestRef = useRef(0);
  const budgetMembersRequestRef = useRef(0);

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

  const setState = (updater) => {
    if (cloudReady && authSession && !guestMode) dirtyRef.current = true;
    setLocalState(updater);
  };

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

  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    if (!supabase || !authSession?.user?.id || !cloudReady) {
      setProfileIconsByUser({});
      setProfileError('');
      return undefined;
    }
    let active = true;
    const request = ++profileRequestRef.current;
    const loadProfiles = async () => {
      const { data, error } = await supabase.from('user_profiles').select('user_id, icon, photo_path, display_name');
      if (error) throw error;
      if (active && request === profileRequestRef.current) {
        setProfileIconsByUser(Object.fromEntries((data || []).map((profile) => [profile.user_id, { icon: profile.icon, photoPath: profile.photo_path, photoUrl: profilePhotoUrl(supabase, profile.photo_path), displayName: profile.display_name }])));
        setProfileError('');
      }
    };
    loadProfiles().catch((error) => { if (active && request === profileRequestRef.current) setProfileError(`Não foi possível carregar os ícones de perfil: ${describeSchemaError(error)}`); });
    return () => { active = false; };
  }, [authSession?.user?.id, cloudReady, cloudTripId, cloudVersion, profileRetry]);

  useEffect(() => {
    if (!supabase || !authSession?.user?.id || !cloudReady || !cloudTripId || guestMode) {
      setBudgetMembersState({ tripId: null, members: [], status: 'idle', error: '' });
      return undefined;
    }

    let active = true;
    const request = ++budgetMembersRequestRef.current;
    setBudgetMembersState({ tripId: cloudTripId, members: [], status: 'loading', error: '' });
    const loadMembers = async () => {
      const { data, error } = await supabase.rpc('get_trip_participants', { p_trip_id: cloudTripId });
      if (error) throw error;
      if (!Array.isArray(data)) throw new Error('A resposta de participantes da viagem é inválida.');
      if (active && request === budgetMembersRequestRef.current) {
        setBudgetMembersState({
          tripId: cloudTripId,
          members: data.filter((member) => String(member?.user_id || '').trim()),
          status: 'ready',
          error: '',
        });
      }
    };
    loadMembers().catch((error) => {
      if (active && request === budgetMembersRequestRef.current) {
        setBudgetMembersState({
          tripId: cloudTripId,
          members: [],
          status: 'error',
          error: `Não foi possível carregar os viajantes da viagem: ${describeSchemaError(error)}`,
        });
      }
    });
    return () => { active = false; };
  }, [authSession?.user?.id, budgetMembersRetry, cloudReady, cloudTripId, cloudVersion, guestMode]);

  useEffect(() => {
    if (!supabase || !authSession?.user?.id || !cloudReady) {
      setTripIconUrlsByTrip({});
      setTripIconError('');
      return undefined;
    }
    let active = true;
    const loadTripIcons = async () => {
      const results = await Promise.all(cloudTrips
        .filter((trip) => trip.icon_path)
        .map(async (trip) => {
          try { return { id: trip.id, url: await createTripIconUrl(supabase, trip.icon_path) }; }
          catch (error) { return { id: trip.id, error }; }
        }));
      if (!active) return;
      setTripIconUrlsByTrip(Object.fromEntries(results.filter((result) => result.url).map(({ id, url }) => [id, url])));
      const failed = results.find((result) => result.error);
      setTripIconError(failed
        ? `Não foi possível carregar um ícone de viagem: ${describeSchemaError(failed.error)}`
        : '');
    };
    loadTripIcons().catch((error) => {
      if (active) setTripIconError(`Não foi possível carregar os ícones das viagens: ${describeSchemaError(error)}`);
    });
    return () => { active = false; };
  }, [authSession?.user?.id, cloudReady, cloudTrips, cloudVersion]);

  const saveProfileIcon = async ({ icon, photo, useExistingPhoto, displayName }) => {
    const userId = authSession.user.id;
    const photoPath = photo ? await uploadProfilePhoto(supabase, userId, photo) : useExistingPhoto ? profileIconsByUser[userId]?.photoPath : null;
    const { error } = await supabase.from('user_profiles').upsert({ user_id: userId, icon: photoPath ? null : icon || null, photo_path: photoPath || null, display_name: displayName || null });
    if (error) {
      if (photo) {
        const { error: cleanupError } = await supabase.storage.from(PROFILE_PHOTO_BUCKET).remove([photoPath]);
        if (cleanupError) throw new Error(`${describeSchemaError(error)} Não foi possível remover a foto enviada: ${cleanupError.message}`);
      }
      throw error;
    }
    profileRequestRef.current += 1;
    setProfileIconsByUser((current) => ({ ...current, [userId]: { icon: photoPath ? null : icon, photoPath, photoUrl: profilePhotoUrl(supabase, photoPath), displayName } }));
    setHistoryProfileRevision((value) => value + 1);
    setProfileError('');
  };

  useEffect(() => {
    if (authSession && !guestMode) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { setNotice('Não foi possível salvar neste dispositivo'); }
    const timer = setTimeout(() => setNotice(''), 2200);
    return () => clearTimeout(timer);
  }, [state, authSession, guestMode]);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setAuthSession(session);
      setAuthReady(true);
      if (session) setGuestMode(false);
      else {
        setCloudReady(false);
        setCloudTripId(null);
        tripIdRef.current = null;
        dirtyRef.current = false;
        setSyncConflict(null);
      }
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setCloudError(error.message);
      setAuthSession(data?.session || null);
      setAuthReady(true);
      if (data?.session) setGuestMode(false);
      setCloudLoading(false);
    }).catch((error) => {
      if (active) {
        setCloudError(error.message || 'Não foi possível verificar a sessão.');
        setAuthReady(true);
        setCloudLoading(false);
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!supabase || !authSession?.user?.id) {
      setCloudLoading(false);
      return undefined;
    }
    let active = true;
    setCloudLoading(true);
    setCloudError('');
    setCloudReady(false);
    setNeedsTripSetup(false);

    const loadWorkspace = async () => {
      const loadTrips = async () => {
        const { data, error } = await supabase
          .from('trips')
          .select('id, name, state, version, updated_at, owner_id, icon_path')
          .order('updated_at', { ascending: false });
        if (error) throw error;
        return data || [];
      };
      let trips = await loadTrips();
      const inviteToken = new URLSearchParams(window.location.search).get('invite');
      if (inviteToken) {
        const currentTrip = selectActiveTrip(trips, localStorage.getItem(ACTIVE_TRIP_KEY));
        let pendingBackup = null;
        try { pendingBackup = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || 'null'); } catch { pendingBackup = null; }
        if (currentTrip && pendingBackup?.tripId === currentTrip.id) {
          setCloudError('Há alterações pendentes nesta viagem. Sincronize ou resolva o conflito antes de aceitar o convite e trocar de viagem.');
        } else {
          try {
            let acceptPromise = invitePromisesRef.current.get(inviteToken);
            if (!acceptPromise) {
              acceptPromise = supabase.rpc('accept_trip_invite', { p_token: inviteToken });
              invitePromisesRef.current.set(inviteToken, acceptPromise);
            }
            const { data: acceptedTrip, error: inviteError } = await acceptPromise;
            if (inviteError) throw inviteError;
            if (!acceptedTrip?.id) throw new Error('O convite foi aceito, mas não foi possível identificar a viagem.');
            localStorage.setItem(ACTIVE_TRIP_KEY, acceptedTrip.id);
            window.history.replaceState({}, '', window.location.pathname);
            trips = await loadTrips();
          } catch (inviteError) {
            setCloudError(inviteError.message || 'Não foi possível aceitar o convite.');
          }
        }
      }

      if (!active) return;
      setCloudTrips(trips);
      if (!trips.length) {
        setNeedsTripSetup(true);
        setCloudLoading(false);
        return;
      }

      const selectedTrip = selectActiveTrip(trips, localStorage.getItem(ACTIVE_TRIP_KEY));
      localStorage.setItem(ACTIVE_TRIP_KEY, selectedTrip.id);
      const cloudState = normalizeTripState(selectedTrip.state);
      let stateToShow = cloudState;
      let pendingBackup = null;
      try { pendingBackup = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || 'null'); } catch { pendingBackup = null; }
      if (pendingBackup?.tripId === selectedTrip.id && pendingBackup.state) {
        stateToShow = normalizeTripState(pendingBackup.state);
        if (Number(pendingBackup.baseVersion) === Number(selectedTrip.version)) {
          dirtyRef.current = true;
        } else {
          dirtyRef.current = false;
          setSyncConflict({ localState: stateToShow, remote: selectedTrip });
        }
      } else {
        dirtyRef.current = false;
      }
      tripIdRef.current = selectedTrip.id;
      versionRef.current = Number(selectedTrip.version);
      setLocalState(stateToShow);
      setCloudTripId(selectedTrip.id);
      setCloudVersion(Number(selectedTrip.version));
      setCloudReady(true);
      setCloudLoading(false);
    };

    loadWorkspace().catch((error) => {
      if (!active) return;
      setCloudError(error.message || 'Não foi possível carregar a viagem compartilhada.');
      if (new URLSearchParams(window.location.search).has('invite')) setNeedsTripSetup(true);
      setCloudLoading(false);
    });
    return () => { active = false; };
  }, [authSession?.user?.id, workspaceRetry]);

  useEffect(() => {
    if (!supabase || !cloudReady || !cloudTripId || !authSession) return undefined;
    let active = true;
    const reconcileTrip = (incoming) => {
      if (!incoming || incoming.id !== tripIdRef.current) return;
      const incomingVersion = Number(incoming.version);
      if (incomingVersion <= versionRef.current) return;
      setCloudTrips((current) => current.map((trip) => trip.id === incoming.id ? { ...trip, ...incoming } : trip));
      const sameAsSubmitted = pendingWriteRef.current
        && Number(pendingWriteRef.current.version) === incomingVersion
        && stableStringify(pendingWriteRef.current.state) === stableStringify(incoming.state);
      if (sameAsSubmitted) {
        versionRef.current = incomingVersion;
        setCloudVersion(incomingVersion);
        if (stableStringify(stateRef.current) === stableStringify(incoming.state)) {
          dirtyRef.current = false;
          localStorage.removeItem(PENDING_SYNC_KEY);
        }
        return;
      }
      if (dirtyRef.current) {
        setSyncConflict({ localState: stateRef.current, remote: incoming });
        return;
      }
      versionRef.current = incomingVersion;
      setCloudVersion(incomingVersion);
      setLocalState(normalizeTripState(incoming.state));
      localStorage.removeItem(PENDING_SYNC_KEY);
      setNotice('Viagem atualizada');
    };
    const channel = supabase.channel(`shared-trip-${cloudTripId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'trips',
        filter: `id=eq.${cloudTripId}`,
      }, (payload) => reconcileTrip(payload.new))
      .subscribe((status) => {
        if (!active) return;
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setCloudError('Conexão em tempo real indisponível. As alterações salvas ainda podem ser recarregadas.');
        } else if (status === 'SUBSCRIBED') {
          setCloudError('');
          supabase.from('trips')
            .select('id, name, state, version, updated_at, owner_id, icon_path')
            .eq('id', cloudTripId)
            .maybeSingle()
            .then(({ data, error }) => {
              if (!active) return;
              if (error) {
                setCloudError(`Canal conectado, mas não foi possível confirmar a versão atual: ${error.message}`);
              } else if (!data) {
                setCloudError('A viagem compartilhada não está mais disponível para esta conta.');
              } else {
                reconcileTrip(data);
              }
            })
            .catch((error) => {
              if (active) setCloudError(`Não foi possível confirmar a versão atual: ${error.message}`);
            });
        }
      });
    return () => { active = false; supabase.removeChannel(channel); };
  }, [supabase, cloudReady, cloudTripId, authSession]);

  useEffect(() => {
    if (!cloudReady || !cloudTripId || !authSession || !dirtyRef.current) return undefined;
    try {
      localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify({
        tripId: cloudTripId,
        baseVersion: versionRef.current,
        state,
        savedAt: new Date().toISOString(),
      }));
    } catch (error) {
      setCloudError(`Não foi possível guardar a cópia pendente neste navegador: ${error.message}`);
    }
    if (syncConflict || pendingWriteRef.current) return undefined;
    const snapshot = state;
    const expectedVersion = versionRef.current;
    const tripId = cloudTripId;
    const timer = setTimeoutAsync(async () => {
      if (!dirtyRef.current || syncConflict || pendingWriteRef.current || tripIdRef.current !== tripId) return;
      pendingWriteRef.current = { state: snapshot, version: expectedVersion + 1 };
      const { data, error } = await supabase.rpc('save_shared_trip', {
        p_trip_id: tripId,
        p_expected_version: expectedVersion,
        p_state: snapshot,
      });
      if (tripIdRef.current !== tripId) {
        pendingWriteRef.current = null;
        return;
      }
      pendingWriteRef.current = null;
      if (error) {
        setCloudError(`Não foi possível sincronizar. A edição foi preservada neste navegador. ${error.message}`);
        return;
      }
      if (data.conflict) {
        setSyncConflict({ localState: stateRef.current, remote: data });
        setCloudError('');
        return;
      }
      versionRef.current = Number(data.version);
      setCloudVersion(Number(data.version));
      setCloudError('');
      if (JSON.stringify(stateRef.current) === JSON.stringify(snapshot)) {
        dirtyRef.current = false;
        localStorage.removeItem(PENDING_SYNC_KEY);
        setNotice('Sincronizado com a viagem compartilhada');
      }
    }, 500, (error) => {
      pendingWriteRef.current = null;
      setCloudError(`Falha ao sincronizar; a edição local foi preservada. ${error.message}`);
    });
    return () => window.clearTimeout(timer);
  }, [state, cloudReady, cloudTripId, cloudVersion, authSession, syncConflict, syncRetry]);

  const editingTotalDays = useRef(false);
  useEffect(() => {
    if (!editingTotalDays.current) setTotalDaysDraft(String(state.trip.totalDays));
  }, [state.trip.totalDays]);

  const stopDates = useMemo(() => {
    return sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate));
  }, [state.stops, state.trip.startDate]);
  const sumDays = sumAllocatedDays(state.stops);
  const balance = state.trip.totalDays - sumDays;
  const tripEnd = addDays(state.trip.startDate, state.trip.totalDays - 1);
  const draftDays = Number(totalDaysDraft);
  const validDraftDays = Number.isSafeInteger(draftDays) && draftDays >= 1
    && draftDays <= dayDiff(state.trip.startDate, '9999-12-31');
  const scheduleEnd = editingTotalDays.current && validDraftDays
    ? addDays(state.trip.startDate, draftDays - 1) : tripEnd;
  const destinationStops = stopDates.filter((stop) => stop.type !== 'flight');
  const budgetTotals = getBudgetTotals(state.budgets);
  const sharedBudgetTrip = Boolean(cloudReady && cloudTripId && authSession && !guestMode);
  const hasCurrentBudgetMembers = sharedBudgetTrip && budgetMembersState.tripId === cloudTripId;
  const budgetMembers = hasCurrentBudgetMembers ? budgetMembersState.members : [];
  const budgetMemberStatus = sharedBudgetTrip
    ? hasCurrentBudgetMembers ? budgetMembersState.status : 'loading'
    : 'ready';
  const budgetMemberError = hasCurrentBudgetMembers ? budgetMembersState.error : '';
  const budgetTravelerOptions = buildBudgetTravelerOptions({
    sharedTrip: sharedBudgetTrip,
    members: budgetMembers,
    localTravelers: state.trip.travelers,
    status: budgetMemberStatus,
    item: modal?.kind === 'budget' ? modal.item : null,
  });
  const totalSpend = budgetTotals.actual;
  const includedMovements = [
    ...(state.transports || []).filter((item) => item.includeInBudget && !item.linkedBudgetId),
    ...getPreferredMovements(state.localMovements || []).filter((item) => item.includeInBudget && !item.linkedBudgetId),
  ];
  const totalPlanned = budgetTotals.planned + includedMovements.reduce(
    (sum, item) => sum + getMovementBudgetValue(item, 'BRL', state.trip.travelers?.length || 1),
    0,
  );
  const pendingPrep = state.prepTasks.filter((task) => !task.done).length;
  const pendingBookings = state.stays.filter((stay) => stay.status !== 'Reservado').length + state.reservations.filter((item) => item.status !== 'Reservado').length;
  const dateConflicts = useMemo(() => {
    const conflicts = [];
    for (const stay of state.stays) {
      if (!stay.checkIn || !stay.checkOut) continue;
      const stop = findStayStop(stopDates, stay);
      if (!stop && stay.city) conflicts.push(`${stay.name}: cidade ${stay.city} não corresponde a uma etapa atual do cronograma.`);
      else if (stop && !stayFitsStop(stay, stop)) conflicts.push(`${stay.name}: estadia ${fmtDate(stay.checkIn)}–${fmtDate(stay.checkOut)} fora das datas de ${stop.city} (check-out ${fmtDate(getStopCheckout(stop))}).`);
    }
    for (const activity of state.activities) {
      const candidates = stopDates.filter((item) => item.type !== 'flight' && ([item.city, item.name].some((place) => sameCity(place, activity.city)) || countryMatches(item, activity.country)));
      const stop = candidates.find((item) => [item.city, item.name].some((place) => sameCity(place, activity.city))) || candidates[0];
      if (activity.date && (activity.date < state.trip.startDate || activity.date > tripEnd || (stop && (activity.date < stop.start || activity.date > stop.end)))) conflicts.push(`${activity.name}: atividade em ${fmtDate(activity.date)} fora do período do destino/viagem.`);
      else if (activity.city && !stop) conflicts.push(`${activity.name}: cidade ${activity.city} não corresponde a uma etapa atual do cronograma.`);
    }
    for (const transport of state.transports) {
      const linkedStops = stopDates.filter((item) => item.type !== 'flight' && [transport.from, transport.to].some((place) => [item.city, item.name].some((stopName) => sameCity(stopName, place))));
      if (transport.date && (transport.date < state.trip.startDate || transport.date > tripEnd || (linkedStops.length && !linkedStops.some((item) => transport.date >= item.start && transport.date <= item.end)))) conflicts.push(`${transport.from} → ${transport.to}: trecho em ${fmtDate(transport.date)} fora das datas dos destinos/viagem.`);
    }
    for (const reservation of state.reservations) {
      const linkedStop = stopDates.find((item) => item.type !== 'flight' && [item.city, item.name].some((place) => sameCity(place, reservation.destination)));
      if (reservation.date && (reservation.date < state.trip.startDate || reservation.date > tripEnd || (linkedStop && (reservation.date < linkedStop.start || reservation.date > linkedStop.end)))) conflicts.push(`${reservation.name}: reserva em ${fmtDate(reservation.date)} fora das datas do destino/viagem.`);
    }
    return conflicts;
  }, [state.stays, state.activities, state.transports, state.reservations, state.trip.startDate, state.trip.totalDays, stopDates, tripEnd]);
  const addNotice = (text) => { setNotice(text); window.setTimeout(() => setNotice(''), 2500); };
  const updateTrip = (changes) => setState((current) => ({ ...current, trip: { ...current.trip, ...changes } }));
  const onStartDateChange = (value) => {
    if (!isValidStopDateRange(value, value)) return addNotice('Informe uma data inicial válida.');
    const shift = dayDiff(state.trip.startDate, value) - 1;
    setState((current) => ({
      ...current,
      trip: { ...current.trip, startDate: value },
      stops: shiftStopDates(current.stops, current.trip.startDate, shift),
    }));
  };
  const tripChangeBlockReason = () => {
    const reason = getTripSwitchBlockReason({
      dirty: dirtyRef.current,
      writePending: Boolean(pendingWriteRef.current),
      conflict: Boolean(syncConflict),
    });
    if (reason) return reason;
    const activeTripId = cloudTripId || localStorage.getItem(ACTIVE_TRIP_KEY);
    if (!activeTripId) return '';
    try {
      const pendingBackup = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || 'null');
      return pendingBackup?.tripId === activeTripId
        ? 'Há uma cópia local de alterações ainda pendente. Sincronize ou resolva o conflito antes de trocar de viagem.'
        : '';
    } catch {
      return 'Não foi possível verificar a cópia pendente desta viagem. Recarregue e resolva a sincronização antes de trocar.';
    }
  };
  const createSharedTrip = async (name, importLocal) => {
    const blockedReason = tripChangeBlockReason();
    if (blockedReason) throw new Error(blockedReason);
    setCloudError('');
    let sharedState;
    if (importLocal) {
      try {
        sharedState = normalizeTripState(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || initialState);
      } catch {
        sharedState = normalizeTripState(stateRef.current);
      }
      sharedState.trip = { ...sharedState.trip, name: name.trim() };
    } else {
      sharedState = createEmptyTripState(name.trim());
    }
    const { data, error } = await supabase.rpc('create_shared_trip', { p_name: name.trim(), p_state: sharedState });
    if (error) throw error;
    tripIdRef.current = data.id;
    versionRef.current = Number(data.version);
    dirtyRef.current = false;
    localStorage.setItem(ACTIVE_TRIP_KEY, data.id);
    localStorage.removeItem(PENDING_SYNC_KEY);
    setCloudTrips((current) => [{ ...data, owner_id: authSession.user.id }, ...current]);
    setLocalState(normalizeTripState(data.state));
    setCloudTripId(data.id);
    setCloudVersion(Number(data.version));
    setSyncConflict(null);
    setNeedsTripSetup(false);
    setCloudReady(true);
    setTripManagerOpen(false);
    setNotice('Viagem compartilhada criada');
  };
  const acceptInvite = async (token) => {
    const blockedReason = tripChangeBlockReason();
    if (blockedReason) throw new Error(blockedReason);
    const { data, error } = await supabase.rpc('accept_trip_invite', { p_token: token.trim() });
    if (error) throw error;
    if (!data?.id) throw new Error('O convite foi aceito, mas não foi possível identificar a viagem.');
    localStorage.setItem(ACTIVE_TRIP_KEY, data.id);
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
    localStorage.setItem(ACTIVE_TRIP_KEY, targetTrip.id);
    setCloudError('');
    setTripManagerOpen(false);
    setCloudLoading(true);
    setCloudReady(false);
    setCloudTripId(null);
    tripIdRef.current = null;
    versionRef.current = 0;
    setSyncConflict(null);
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
    const { data, error } = await supabase.rpc('delete_shared_trip', { p_trip_id: tripId });
    if (error) throw error;
    if (data?.id !== tripId || data?.deleted !== true) throw new Error('Não foi possível confirmar a exclusão da viagem.');

    const remainingTrips = cloudTrips.filter((item) => item.id !== tripId);
    setCloudTrips(remainingTrips);
    if (tripId !== cloudTripId) return false;

    let pendingBackup = null;
    try { pendingBackup = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || 'null'); } catch { pendingBackup = null; }
    if (pendingBackup?.tripId === tripId) localStorage.removeItem(PENDING_SYNC_KEY);
    const nextTrip = selectActiveTrip(remainingTrips, null);
    if (nextTrip) localStorage.setItem(ACTIVE_TRIP_KEY, nextTrip.id);
    else localStorage.removeItem(ACTIVE_TRIP_KEY);
    setTripManagerOpen(false);
    setCloudError('');
    setCloudReady(false);
    setCloudLoading(true);
    setCloudTripId(null);
    tripIdRef.current = null;
    versionRef.current = 0;
    dirtyRef.current = false;
    setSyncConflict(null);
    setWorkspaceRetry((value) => value + 1);
    return true;
  };
  const signOut = async () => {
    if (dirtyRef.current || syncConflict) {
      setCloudError('Resolva ou baixe a cópia de alterações pendentes antes de sair da conta.');
      return;
    }
    if (!await confirm({ title: 'Sair da conta', confirmLabel: 'Sair', message: 'Sair da conta? As alterações salvas já estão na viagem compartilhada.' })) return;
    if (dirtyRef.current || syncConflictRef.current) {
      setCloudError('Resolva ou baixe a cópia de alterações pendentes antes de sair da conta.');
      return;
    }
    try { setLocalState(normalizeTripState(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || initialState)); } catch { setLocalState(initialState); }
    const { error } = await supabase.auth.signOut();
    if (error) setCloudError(error.message);
  };
  const reloadSharedTrip = async () => {
    if (!syncConflict) return;
    const snapshot = stableStringify(stateRef.current);
    if (!await confirm({ title: 'Recarregar versão compartilhada', confirmLabel: 'Recarregar', message: 'Recarregar a versão compartilhada? As alterações locais ainda não sincronizadas serão substituídas. Baixe uma cópia antes se quiser preservá-las.' })) return;
    if (syncConflictRef.current !== syncConflict || stableStringify(stateRef.current) !== snapshot) return setCloudError('Os dados mudaram. Revise o conflito antes de recarregar.');
    const remote = syncConflict.remote;
    dirtyRef.current = false;
    versionRef.current = Number(remote.version);
    setCloudVersion(Number(remote.version));
    setLocalState(normalizeTripState(remote.state));
    setSyncConflict(null);
    setCloudError('');
    localStorage.removeItem(PENDING_SYNC_KEY);
    setNotice('Versão compartilhada recarregada');
  };
  const downloadConflictCopy = () => {
    if (!syncConflict?.localState) return;
    const blob = new Blob([JSON.stringify(syncConflict.localState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'copia-local-viagem.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const retryCloudSave = () => {
    setCloudError('');
    setSyncRetry((value) => value + 1);
  };
  const inviteTokenInUrl = new URLSearchParams(window.location.search).get('invite');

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
    stay: {
      title: 'Adicionar hospedagem', fields: [
        { name: 'name', label: 'Nome da hospedagem', required: true },
        { name: 'country', label: 'País', type: 'select', required: true, options: () => europeanLocations.countries.map((country) => ({ value: country.code, label: country.name })) },
        { name: 'city', label: 'Cidade', type: 'select', required: true, options: (values) => (europeanLocations.cities[values.country] || []).map((city) => ({ value: city, label: city })) },
        { name: 'address', label: 'Endereço', wide: true },
        { name: 'checkIn', label: 'Check-in', type: 'date' }, { name: 'checkOut', label: 'Check-out', type: 'date' }, { name: 'nights', label: 'Diárias', type: 'number', min: '1' },
        { name: 'price', label: 'Valor total', type: 'number', min: '0', step: '0.01' }, { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
        { name: 'status', label: 'Status', type: 'select', options: ['A reservar', 'A decidir', 'Reservado'] }, { name: 'link', label: 'Link', type: 'url', wide: true }, { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
      ],
    },
    transport: {
      title: 'Adicionar trecho de transporte', fields: [
        { name: 'from', label: 'Origem', required: true }, { name: 'to', label: 'Destino', required: true },
        { name: 'departurePointType', label: 'Tipo do ponto de embarque', type: 'select', options: ['Aeroporto', 'Estação ferroviária', 'Outro'] },
        { name: 'departurePoint', label: 'Aeroporto / estação de embarque' },
        { name: 'arrivalPointType', label: 'Tipo do ponto de desembarque', type: 'select', options: ['Aeroporto', 'Estação ferroviária', 'Outro'] },
        { name: 'arrivalPoint', label: 'Aeroporto / estação de desembarque' },
        { name: 'city', label: 'Cidade de chegada / partida' }, { name: 'country', label: 'País' },
        { name: 'date', label: 'Data', type: 'date' }, { name: 'time', label: 'Horário' },
        { name: 'routeType', label: 'Tipo de trecho', type: 'select', options: ['Voo nacional / internacional', 'Trem entre cidades / países', 'Ônibus intermunicipal / internacional', 'Outro'] },
        { name: 'mode', label: 'Meio de transporte', type: 'select', options: ['Avião', 'Trem', 'Ônibus', 'Carro', 'Barco', 'Táxi / aplicativo', 'A pé', 'Outro'] },
        { name: 'status', label: 'Status', type: 'select', options: ['Não confirmado', 'A confirmar', 'Confirmado'] }, { name: 'distance', label: 'Distância (km, se conhecida)', type: 'number', min: '0', step: '0.1' },
        { name: 'duration', label: 'Duração (se conhecida)', placeholder: 'Ex.: 2h 30min' }, { name: 'pricePerPerson', label: 'Valor por pessoa', type: 'number', min: '0', step: '0.01' }, { name: 'price', label: 'Valor total (se conhecido)', type: 'number', min: '0', step: '0.01' }, { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
        { name: 'exchangeRate', label: 'Taxa manual para BRL', type: 'number', min: '0', step: '0.0001', placeholder: 'Opcional' },
        { name: 'budgetAmountBrl', label: 'Equivalente total já convertido em reais para o orçamento', type: 'number', min: '0', step: '0.01', visible: (values) => values.currency && values.currency !== 'BRL' && values.includeInBudget },
        { name: 'includeInBudget', label: 'Incluir custo no orçamento geral', type: 'checkbox' }, { name: 'linkedBudgetId', label: 'Vincular a custo já cadastrado', type: 'select', options: [] },
        { name: 'link', label: 'Link ou reserva', type: 'url', wide: true }, { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
      ],
    },
    localMovement: {
      title: 'Adicionar deslocamento local', fields: [
        { name: 'category', label: 'Tipo de deslocamento', type: 'select', options: ['Aeroporto → hospedagem', 'Estação → hospedagem', 'Hospedagem → atividade', 'Atividade → atividade', 'Atividade → hospedagem', 'Hospedagem → aeroporto', 'Hospedagem → estação', 'Personalizado'] },
        { name: 'country', label: 'País', type: 'select', options: (values, locations = europeanLocations) => {
          const names = [...locations.countries.map((country) => country.name), ...[...state.stops, ...state.stays, ...state.activities, ...state.localMovements].map((item) => item.country).filter(Boolean)];
          return [...new Set(names)].map((name) => ({ value: name, label: name }));
        } },
        { name: 'city', label: 'Cidade', type: 'select', options: (values, locations = europeanLocations) => {
          const code = getCountryCode(values.country);
          const registered = [...state.stops, ...state.stays, ...state.activities, ...state.localMovements]
            .filter((item) => item.country && (getCountryCode(item.country) || item.country) === (code || values.country))
            .map((item) => item.city).filter(Boolean);
          return [...new Set([...(locations.cities[code] || []), ...registered])].map((city) => ({ value: city, label: city }));
        } },
        { name: 'mapsUrl', label: 'Link da rota no Google Maps', type: 'url', wide: true, placeholder: 'Cole o link compartilhado da rota' },
        { name: 'from', label: 'Origem / endereço', required: true }, { name: 'to', label: 'Destino / endereço', required: true },
        { name: 'date', label: 'Data', type: 'date' },
        { name: 'mode', label: 'Modalidade', type: 'select', options: ['A pé', 'Metrô', 'Ônibus', 'Trem', 'Avião', 'Carro', 'Táxi / aplicativo', 'Bicicleta', 'Outro'] },
        { name: 'boardingPoint', label: 'Ponto de embarque', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Avião', 'Outro'].includes(values.mode) },
        { name: 'arrivalPoint', label: 'Ponto de desembarque', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Avião', 'Outro'].includes(values.mode) },
        { name: 'lines', label: 'Linhas de metrô / trem / ônibus', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Outro'].includes(values.mode) },
        { name: 'transfers', label: 'Baldeações', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Avião', 'Outro'].includes(values.mode) },
        { name: 'walking', label: 'Trechos a pé', visible: (values) => ['Metrô', 'Ônibus', 'Trem', 'Avião', 'Outro'].includes(values.mode) },
        { name: 'distance', label: 'Distância (km informados)', type: 'number', min: '0', step: '0.1' },
        { name: 'duration', label: 'Duração informada', placeholder: 'Ex.: 25 min' },
        { name: 'pricePerPerson', label: 'Custo por pessoa', type: 'number', min: '0', step: '0.01' },
        { name: 'priceTotal', label: 'Custo total (ou calculado para viajantes)', type: 'number', min: '0', step: '0.01' },
        { name: 'currency', label: 'Moeda local', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
        { name: 'exchangeRate', label: 'Taxa manual para BRL', type: 'number', min: '0', step: '0.0001', placeholder: 'Opcional' },
        { name: 'budgetAmountBrl', label: 'Equivalente total já convertido em reais para o orçamento', type: 'number', min: '0', step: '0.01', visible: (values) => values.currency && values.currency !== 'BRL' && values.includeInBudget },
        { name: 'payment', label: 'Formas de pagamento' },
        { name: 'includeInBudget', label: 'Incluir custo no orçamento geral', type: 'checkbox' },
        { name: 'linkedBudgetId', label: 'Vincular a custo já cadastrado', type: 'select', options: [] },
        { name: 'status', label: 'Status', type: 'select', options: ['Não confirmado', 'A confirmar', 'Confirmado'] },
        { name: 'instructions', label: 'Instruções detalhadas', type: 'textarea', wide: true },
        { name: 'link', label: 'Link externo / reserva', type: 'url', wide: true },
        { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
      ],
    },
    budget: {
      title: 'Lançar item no orçamento', fields: [
        { name: 'name', label: 'Descrição', required: true }, { name: 'category', label: 'Categoria', type: 'select', options: ['Hospedagem', 'Transporte', 'Alimentação', 'Passeios', 'Compras', 'Seguro', 'Outros'] },
        { name: 'destination', label: 'Destino' }, { name: 'travelerSelection', label: 'Viajante', type: 'select', required: true },
        { name: 'estimated', label: 'Previsto em reais (R$)', type: 'number', min: '0', step: '0.01' }, { name: 'actual', label: 'Realizado em reais (R$)', type: 'number', min: '0', step: '0.01' },
        { name: 'status', label: 'Situação', type: 'select', options: ['Pendente', 'Pago'] }, { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
      ],
    },
    reservation: {
      title: 'Adicionar reserva', fields: [
        { name: 'name', label: 'Nome da reserva', required: true }, { name: 'type', label: 'Tipo', type: 'select', options: ['Hospedagem', 'Passagem', 'Ingresso', 'Restaurante', 'Outro'] },
        { name: 'destination', label: 'Destino / atividade' }, { name: 'date', label: 'Data', type: 'date' }, { name: 'endDate', label: 'Data final', type: 'date' },
        { name: 'price', label: 'Valor', type: 'number', min: '0', step: '0.01' }, { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
        { name: 'status', label: 'Status', type: 'select', options: ['A reservar', 'A decidir', 'Reservado'] }, { name: 'link', label: 'Link / comprovante', type: 'url', wide: true }, { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
      ],
    },
    document: {
      title: 'Adicionar documento ou nota', fields: [
        { name: 'name', label: 'Título', required: true }, { name: 'type', label: 'Tipo', type: 'select', options: ['Passagem', 'Confirmação', 'Seguro', 'Contato de emergência', 'Nota', 'Outro'] },
        { name: 'related', label: 'Reserva ou destino relacionado' }, { name: 'link', label: 'Link do arquivo ou documento', type: 'url', wide: true },
        { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
      ],
    },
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
    if (modal.kind === 'trip') {
      const currentIconPath = activeCloudTrip?.icon_path || null;
      let nextIconPath = currentIconPath;
      let uploadedIconPath = null;
      if (values.tripIconFile || values.removeTripIcon) {
        if (!cloudReady || activeCloudTrip?.owner_id !== authSession?.user?.id) {
          throw new Error('Somente o proprietário da viagem compartilhada pode alterar a imagem.');
        }
        try {
          if (values.tripIconFile) {
            uploadedIconPath = await uploadTripIcon(supabase, cloudTripId, values.tripIconFile);
            nextIconPath = uploadedIconPath;
          } else {
            nextIconPath = null;
          }
          if (nextIconPath !== currentIconPath) {
            const { data, error } = await supabase.rpc('set_shared_trip_icon', {
              p_trip_id: cloudTripId,
              p_expected_version: versionRef.current,
              p_icon_path: nextIconPath,
            });
            if (error) throw error;
            if (data?.conflict) throw new Error('A viagem mudou. Recarregue a versão compartilhada antes de alterar o ícone.');
            versionRef.current = Number(data.version);
            setCloudVersion(Number(data.version));
            setCloudTrips((current) => current.map((trip) => trip.id === cloudTripId ? { ...trip, ...data } : trip));
            setTripIconUrlsByTrip((current) => {
              const next = { ...current };
              delete next[cloudTripId];
              return next;
            });
            if (currentIconPath) {
              try { await removeTripIcon(supabase, currentIconPath); }
              catch (cleanupError) {
                setNotice(`Ícone atualizado, mas o arquivo anterior não foi removido: ${describeSchemaError(cleanupError)}`);
              }
            }
          }
        } catch (saveError) {
          if (uploadedIconPath) {
            try { await removeTripIcon(supabase, uploadedIconPath); }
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
        const existingMovement = existing.find((movement) => movement.id === id);
        const existingRouteKey = existingMovement?.routeKey || existingMovement?.id;
        const routeEndpointsChanged = existingMovement
          && (!locationsMatch(existingMovement.from, values.from) || !locationsMatch(existingMovement.to, values.to));
        const matchingGroup = existing.filter((movement) =>
          (movement.routeKey || movement.id) === (values.routeKey || existingRouteKey)
          && locationsMatch(movement.from, values.from)
          && locationsMatch(movement.to, values.to),
        );
        const routeKey = routeEndpointsChanged || (values.routeKey && !matchingGroup.length)
          ? id
          : values.routeKey || existingRouteKey || id;
        storedValues = {
          ...storedValues,
          name: values.name?.trim() || `${values.from} → ${values.to}`,
          routeKey,
          preferred: routeEndpointsChanged ? true : existingMovement ? Boolean(existingMovement.preferred) : (values.preferred ?? !matchingGroup.length),
          priceTotal: values.priceTotal,
        };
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
        const routeKey = removed.routeKey || removed.id;
        const alternatives = next.localMovements.filter((item) => (item.routeKey || item.id) === routeKey);
        if (alternatives.length && !alternatives.some((item) => item.preferred)) {
          next.localMovements = next.localMovements.map((item) =>
            item.id === alternatives[0].id ? { ...item, preferred: true } : item,
          );
        }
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
  const addStop = () => setModal({
    kind: 'newStop', title: 'Adicionar etapa ao cronograma', initialValues: (() => {
      const timeline = sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate));
      const lastStage = [...timeline].reverse().find((stop) => stop.type !== 'flight' && stop.type !== 'day-trip');
      const startDate = lastStage ? addDays(lastStage.endDate, 1) : state.trip.startDate;
      return { days: 1, type: 'destination', country: 'it', startDate, endDate: startDate };
    })(), fields: [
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
  const withoutOrphanParent = (stop) => {
    if (stop.type === 'day-trip' || !('parentStopId' in stop)) return stop;
    const { parentStopId, ...rest } = stop;
    return rest;
  };
  const validateDayTripParent = (values, snapshot, selfId) => {
    if (values.type !== 'day-trip') return true;
    const parent = getParentStopOptions(snapshot.stops, selfId).find((stop) => stop.id === values.parentStopId);
    if (!parent) { addNotice('Escolha a etapa à qual o bate-volta pertence.'); return false; }
    const range = getStopDateRanges(snapshot.stops, snapshot.trip.startDate).find((stop) => stop.id === parent.id);
    if (range && (values.startDate < range.startDate || values.startDate > range.endDate)) {
      addNotice(`O bate-volta deve acontecer dentro dos dias de ${parent.name} (${fmtDate(range.startDate)}–${fmtDate(range.endDate)}).`);
      return false;
    }
    return true;
  };
  const saveNewStop = (values) => {
    const days = values.type === 'flight' ? 1 : Number(values.days);
    const current = stateRef.current;
    const available = Number(current.trip.totalDays) - sumAllocatedDays(current.stops);
    if (!Number.isSafeInteger(days) || days < 1) return addNotice('Informe um número válido de dias alocados.');
    if (!isValidStopDateRange(values.startDate, values.endDate)) return addNotice('Informe datas válidas e uma data final igual ou posterior à inicial.');
    if ((!values.type || values.type === 'destination') && !isValidStopCheckout(values.endDate, values.checkOut)) return addNotice('O check-out deve ser uma data válida igual ou posterior ao fim do destino.');
    if (values.type === 'day-trip' && (days !== 1 || values.startDate !== values.endDate)) return addNotice('Bate-volta deve ter 1 dia e a mesma data de ida e retorno.');
    if (!validateDayTripParent(values, current)) return;
    const requested = allocatedDays({ type: values.type, days });
    if (requested > available) {
      setAllocation({ pending: { ...values, days, id: newId() }, amount: requested - available, mode: 'add' });
      return;
    }
    if (values.type !== 'flight' && days > getMaxAllocatedDays(values.startDate, values.endDate)) {
      return addNotice('A alocação não pode exceder os dias visíveis entre as datas da etapa.');
    }
    let applied = false;
    flushSync(() => setState((latest) => {
      const availableNow = Number(latest.trip.totalDays) - sumAllocatedDays(latest.stops);
      if (requested > availableNow) return latest;
      applied = true;
      return { ...latest, stops: insertStopBeforeReturn(latest.stops, withoutOrphanParent({ ...values, days, id: newId(), country: values.country || 'it', type: values.type || 'destination' })) };
    }));
    if (!applied) return addNotice('O saldo mudou. Revise a alocação antes de salvar.');
    setModal(null);
  };
  const saveStop = (draft) => {
    if (modal.tripId !== tripIdRef.current) throw new Error('A viagem mudou. Reabra o formulário.');
    const current = stateRef.current;
    const values = mergeRecordEdit(modal.item, draft, stopFormValues(current, stopDates, modal.item.id));
    const days = values.type === 'flight' ? 1 : Number(values.days);
    const target = current.stops.find((stop) => stop.id === modal.item.id);
    if (!target) return addNotice('A etapa não está mais disponível.');
    const available = Number(current.trip.totalDays) - sumAllocatedDays(current.stops);
    if (!Number.isSafeInteger(days) || days < 1) return addNotice('Informe um número válido de dias alocados.');
    if (!isValidStopDateRange(values.startDate, values.endDate)) return addNotice('Informe datas válidas e uma data final igual ou posterior à inicial.');
    if ((!values.type || values.type === 'destination') && !isValidStopCheckout(values.endDate, values.checkOut)) return addNotice('O check-out deve ser uma data válida igual ou posterior ao fim do destino.');
    if (values.type === 'day-trip' && (days !== 1 || values.startDate !== values.endDate)) return addNotice('Bate-volta deve ter 1 dia e a mesma data de ida e retorno.');
    if (!validateDayTripParent(values, current, target.id)) return;
    const requested = allocatedDays({ ...values, days });
    const increase = requested - allocatedDays(target);
    if (increase > 0 && increase > available) {
      setAllocation({ stopId: target.id, original: target, pending: { ...values, days }, amount: increase - available, mode: 'edit' });
      return;
    }
    if (values.type !== 'flight' && days > getMaxAllocatedDays(values.startDate, values.endDate)) {
      return addNotice('A alocação não pode exceder os dias visíveis entre as datas da etapa.');
    }
    let applied = false;
    flushSync(() => setState((latest) => {
      const actual = latest.stops.find((stop) => stop.id === target.id);
      const availableNow = Number(latest.trip.totalDays) - sumAllocatedDays(latest.stops);
      const delta = requested - allocatedDays(actual);
      if (!actual || (delta > 0 && delta > availableNow)) return latest;
      applied = true;
      return { ...latest, stops: latest.stops.map((stop) => stop.id === target.id ? withoutOrphanParent({ ...stop, ...values, days }) : stop) };
    }));
    if (!applied) return addNotice('O saldo mudou. Revise a alocação antes de salvar.');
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
  const updateStayDates = async (stay, stop) => {
    const snapshot = stableStringify(stateRef.current);
    const tripId = tripIdRef.current;
    const checkOut = getStopCheckout(stop);
    if (!await confirm({ title: 'Atualizar hospedagem', confirmLabel: 'Atualizar', message: `Atualizar check-in e check-out de ${stay.name} para ${fmtDate(stop.start)}–${fmtDate(checkOut)}?` })) return;
    if (tripIdRef.current !== tripId || stableStringify(stateRef.current) !== snapshot) return addNotice('Os dados mudaram. Revise a hospedagem antes de atualizar.');
    setState((current) => ({ ...current, stays: current.stays.map((item) => item.id === stay.id ? { ...item, checkIn: stop.start, checkOut, nights: dayDiff(stop.start, checkOut) - 1 } : item) }));
  };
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
      return addNotice('A etapa mudou durante a distribuição. Cancele e revise antes de salvar.');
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
      return addNotice('A distribuição mudou ou é inválida. Revise os dias selecionados.');
    }
    if ((allocation.mode === 'add' || allocation.mode === 'edit')
      && allocation.pending.type !== 'flight' && allocation.pending.days > getMaxAllocatedDays(allocation.pending.startDate, allocation.pending.endDate)) {
      return addNotice('A alocação não pode exceder os dias visíveis entre as datas da etapa.');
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
        const stops = resizeStopAllocations(current.stops, current.trip.startDate, changes);
        return { ...current, stops: stops.map((stop) => stop.id === allocation.stopId ? withoutOrphanParent({ ...stop, ...allocation.pending }) : stop) };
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
    if (!applied) return addNotice('A distribuição mudou. Revise os dias selecionados.');
    if (allocation.mode === 'add' || allocation.mode === 'edit') setModal(null);
    setAllocation(null);
    setDesiredEnd('');
  };
  const onEndDateChange = (value) => {
    const requestedDays = dayDiff(state.trip.startDate, value);
    if (!value || requestedDays < 1) return addNotice('A data final deve ser posterior à data inicial.');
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
      return addNotice('Informe uma duração válida de pelo menos um dia.');
    }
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
    const orderedIds = visibleActivities.map((item) => item.id);
    const index = orderedIds.indexOf(id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= orderedIds.length) return;
    [orderedIds[index], orderedIds[target]] = [orderedIds[target], orderedIds[index]];
    const orderById = new Map(orderedIds.map((activityId, position) => [activityId, position]));
    setState((current) => ({ ...current, activities: current.activities.map((item) => orderById.has(item.id) ? { ...item, order: orderById.get(item.id) } : item) }));
  };
  const addTask = (task) => {
    setState((current) => ({ ...current, [taskGroup]: [...current[taskGroup], { id: newId(), text: task, category: taskGroup === 'prepTasks' ? 'Preparação' : 'Bagagem', done: false }] }));
    setTaskGroup(null);
  };
  const deleteTask = (group, id) => setState((current) => ({ ...current, [group]: current[group].filter((task) => task.id !== id) }));
  const exportPdf = () => window.print();

  const renderSchedulePage = () => renderSchedule({ state, totalDaysDraft, changeTotalDays, commitTotalDays, tripEnd: scheduleEnd, onEndDateChange, onStartDateChange, balance, sumDays, stopDates, dateConflicts, addStop, updateTrip, askAllocation, reorderStop, openForm, removeStop });
  const renderOverviewPage = () => renderOverview({ state, setState, tripEnd, destinationStops, setPage, sumDays, stopDates, totalPlanned, totalSpend, openForm, pendingPrep, pendingBookings, cloudReady, userId: authSession?.user?.id, profileIconsByUser, supabase, cloudTripId, cloudVersion, tripIconUrl: tripIconUrlsByTrip[cloudTripId] });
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
  const duplicateMovement = (movement) => openForm('localMovement', null, {
    ...movement, id: undefined, name: '', routeKey: movement.routeKey || movement.id, preferred: false,
  });
  const invertMovement = (movement) => openForm('localMovement', null, {
    ...movement,
    id: undefined,
    name: '',
    routeKey: newId(),
    from: movement.to,
    to: movement.from,
    waypoints: [...(movement.waypoints || [])].reverse(),
    routePoints: [...(movement.routePoints || [])].reverse(),
    mapsUrl: '',
    walkingRoute: null,
    category: ({
      'Aeroporto → hospedagem': 'Hospedagem → aeroporto',
      'Estação → hospedagem': 'Hospedagem → estação',
      'Hospedagem → atividade': 'Atividade → hospedagem',
      'Atividade → hospedagem': 'Hospedagem → atividade',
    })[movement.category] || movement.category,
    boardingPoint: movement.arrivalPoint || '',
    arrivalPoint: movement.boardingPoint || '',
    preferred: true,
  });
  const duplicateTransport = (transport) => openForm('transport', null, {
    ...transport,
    id: undefined,
    name: '',
    includeInBudget: transport.includeInBudget ?? true,
  });
  const invertTransport = (transport) => openForm('transport', null, {
    ...transport,
    id: undefined,
    name: '',
    from: transport.to,
    to: transport.from,
    departurePoint: transport.arrivalPoint || '',
    arrivalPoint: transport.departurePoint || '',
    includeInBudget: transport.includeInBudget ?? true,
  });
  const planTransfer = (suggestion) => openForm('localMovement', null, {
    from: suggestion.from,
    to: suggestion.to,
    city: suggestion.city,
    country: suggestion.country,
    date: suggestion.date,
    name: suggestion.title,
    category: suggestion.type === 'arrival'
      ? (suggestion.pointType === 'Aeroporto' ? 'Aeroporto → hospedagem' : suggestion.pointType === 'Estação ferroviária' ? 'Estação → hospedagem' : 'Personalizado')
      : (suggestion.pointType === 'Aeroporto' ? 'Hospedagem → aeroporto' : suggestion.pointType === 'Estação ferroviária' ? 'Hospedagem → estação' : 'Personalizado'),
    includeInBudget: true,
    preferred: true,
  });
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
    travelers: state.trip.travelers?.length || 1,
    budgetMembers,
    sharedBudgetTrip,
    budgetMemberStatus,
  });
  const renderReservationsPage = () => renderReservations({ state, openForm, removeItem });
  const renderChecklistsPage = () => renderChecklists({ state, addTask: setTaskGroup, updateChecklist, deleteTask });
  const renderDocumentsPage = () => renderDocuments({ state, openForm, removeItem });
  const renderItineraryPage = () => <Itinerary
    state={state}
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

  if (supabase && !authReady) return <LoadingPage message="Verificando sua conta..." />;
  if (supabase && !authSession && !guestMode) return <AuthPanel supabase={supabase} inviteToken={inviteTokenInUrl} onGuest={() => setGuestMode(true)} />;
  if (supabase && authSession && cloudLoading) return <LoadingPage message="Carregando viagem compartilhada..." />;
  if (supabase && authSession && needsTripSetup) return <TripWorkspaceSetup
    email={authSession.user.email}
    localState={state}
    inviteToken={inviteTokenInUrl}
    error={cloudError}
    onCreate={createSharedTrip}
    onAcceptInvite={acceptInvite}
    onRetry={() => { setCloudError(''); setWorkspaceRetry((value) => value + 1); }}
    onSignOut={signOut}
  />;
  if (supabase && authSession && !cloudReady) return <LoadingPage
    message={cloudError ? 'Não foi possível carregar sua viagem.' : 'Conectando à viagem compartilhada...'}
    error={cloudError}
    onRetry={() => { setCloudError(''); setWorkspaceRetry((value) => value + 1); }}
    onSignOut={signOut}
  />;

  return <div className="app-shell">
    {printing && <TripPrintDocument state={state} stopDates={stopDates} tripEnd={tripEnd} />}
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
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
      <p className="nav-caption">PLANEJAMENTO</p><NavContent page={page} onSelect={(nextPage) => { setPage(nextPage); setMobileNav(false); }} />
      <div className="sidebar-bottom">
        <div className="local-save"><span className="save-dot" /><div><strong>{cloudReady ? 'Salvo na viagem compartilhada' : 'Salvo neste dispositivo'}</strong><small>{cloudReady ? 'Atualizações em tempo real' : cloudConfigured ? 'Modo local neste navegador' : 'Supabase não configurado'}</small></div></div>
      </div>
    </aside>
    {mobileNav && <button className="mobile-backdrop" aria-label="Fechar menu" onClick={() => setMobileNav(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="menu-toggle icon-btn" aria-label="Abrir navegação" onClick={() => setMobileNav(true)}><span className="hamburger" /></button><nav className="breadcrumbs" aria-label="Caminho da página">{cloudReady ? <button className="breadcrumb-action" onClick={() => setTripManagerOpen(true)}>Minhas viagens</button> : <span>Minhas viagens</span>}<span aria-hidden="true">›</span>{page === 'overview' ? <strong className="breadcrumb-trip">{state.trip.name}</strong> : <a className="breadcrumb-trip breadcrumb-trip-link" href={getPathForPage('overview')} onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); setPage('overview'); } }}>{state.trip.name}</a>}<span aria-hidden="true">›</span><b aria-current="page">{activeNav?.label}</b></nav><div className="topbar-actions"><span className="save-status"><i /> {cloudReady ? syncConflict ? 'Conflito de edição' : cloudError ? 'Sincronização pendente' : notice || 'Compartilhado em tempo real' : notice || 'Salvo neste dispositivo'}</span>{cloudReady && <TripChangeHistory key={cloudTripId} supabase={supabase} tripId={cloudTripId} version={syncConflict?.remote?.version || cloudVersion} profileRevision={historyProfileRevision} />}<button className="button secondary print-button" onClick={exportPdf}><Icon name="download" size={16} /> Exportar PDF</button></div></header>
      <div className="page-content">
        {cloudError && <div className="alert warning cloud-alert" role="status"><Icon name="info" /><div><strong>Sincronização indisponível</strong><p>{cloudError}</p><button className="button secondary" onClick={retryCloudSave}>Tentar sincronizar novamente</button></div></div>}
        {syncConflict && <div className="alert warning cloud-alert conflict-banner" role="alert"><Icon name="info" /><div><strong>Outra pessoa salvou alterações nesta viagem.</strong><p>Para evitar sobrescrever os dados, suas mudanças ficaram preservadas neste navegador. Baixe uma cópia antes de recarregar a versão compartilhada.</p><div className="conflict-actions"><button className="button secondary" onClick={downloadConflictCopy}>Baixar minha cópia</button><button className="button primary" onClick={reloadSharedTrip}>Recarregar versão compartilhada</button></div></div></div>}
        {page !== 'overview' && <div className="page-heading"><div><p className="eyebrow">{page === 'schedule' ? 'DATAS E DESTINOS' : 'SUA VIAGEM'}</p><h1>{activeNav?.label}</h1></div><div className="heading-date"><Icon name="calendar" size={16} /> {fmtDate(state.trip.startDate, { day: '2-digit', month: 'short', year: 'numeric' })} – {fmtDate(tripEnd, { day: '2-digit', month: 'short', year: 'numeric' })}</div></div>}
        {content}
        <footer className="app-footer"><span>{cloudReady ? 'Rota · viagem compartilhada via Supabase.' : 'Rota · seus planos ficam neste dispositivo.'}</span><button onClick={() => addNotice('Consulte o README para detalhes de armazenamento e configuração.')}>Sobre armazenamento e serviços externos</button></footer>
      </div>
    </main>
    {taskGroup && <ChecklistTaskModal onClose={() => setTaskGroup(null)} onSave={addTask} />}
    {modal && <FormModal modal={modal} hidden={Boolean(allocation)} onClose={() => setModal(null)} onSave={modal.kind === 'newStop' ? saveNewStop : modal.kind === 'stop' ? saveStop : saveForm} canUploadTripIcon={cloudReady && isTripOwner} tripIconPath={activeCloudTrip?.icon_path} tripIconUrl={tripIconUrlsByTrip[cloudTripId]} locations={europeanLocations} locationStatus={locationStatus} onRetryLocations={() => setLocationRetry((value) => value + 1)} budgetTravelerOptions={budgetTravelerOptions} budgetSharedTrip={sharedBudgetTrip} budgetMemberStatus={budgetMemberStatus} budgetMemberError={budgetMemberError} budgetMemberCount={budgetMembers.length} onRetryBudgetMembers={() => setBudgetMembersRetry((value) => value + 1)} />}
    {allocation && <AllocationModal allocation={allocation} stops={state.stops} desiredEnd={desiredEnd} onClose={() => { setAllocation(null); setDesiredEnd(''); setTotalDaysDraft(String(state.trip.totalDays)); }} onApply={applyAllocation} />}
    {inviteModal && <InviteDialog tripId={cloudTripId} onClose={() => setInviteModal(false)} />}
    {profileDialogOpen && <ProfileIconDialog value={profileIconsByUser[authSession.user.id]} loadError={profileError} onRetry={() => setProfileRetry((value) => value + 1)} onSave={saveProfileIcon} onClose={() => setProfileDialogOpen(false)} />}
    {tripManagerOpen && <TripManagerDialog
      trips={cloudTrips.map((trip) => trip.id === cloudTripId ? { ...trip, name: state.trip.name, state } : trip).map((trip) => ({ ...trip, iconUrl: tripIconUrlsByTrip[trip.id] }))}
      activeTripId={cloudTripId}
      userId={authSession?.user?.id}
      inviteToken={inviteTokenInUrl}
      blockedReason={tripChangeBlockReason()}
      tripIconError={tripIconError}
      onClose={() => setTripManagerOpen(false)}
      onSelectTrip={switchSharedTrip}
      onCreate={createSharedTrip}
      onAcceptInvite={acceptInvite}
      onDeleteTrip={deleteSharedTrip}
    />}
  </div>;
}

export default function App() {
  return <ConfirmProvider><ThemeControl /><AppContent /></ConfirmProvider>;
}
