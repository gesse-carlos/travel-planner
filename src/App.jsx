import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import AuthPanel from './AuthPanel.jsx';
import { getPageFromPath, getPathForPage } from './lib/routes.js';
import { getStopDateRanges, insertStopBeforeReturn, isValidStopDateRange, normalizeStops, sortStopsByDate } from './lib/stops.js';
import { getDashboardStaySummaries, removeCollectionItem, saveCollectionItem } from './lib/dashboard.js';
import { setTimeoutAsync } from './lib/asyncTimer.js';
import { cloudConfigured, supabase } from './lib/supabase.js';
import { getTripSwitchBlockReason, selectActiveTrip } from './lib/tripManagement.js';

const STORAGE_KEY = 'rota-trip-planner-v1';
const PENDING_SYNC_KEY = 'rota-trip-planner-pending-sync-v1';
const ACTIVE_TRIP_KEY = 'rota-trip-planner-active-trip-v1';

const countryStyles = {
  flight: { color: '#d8d8ca', ink: '#53625b' },
  uk: { color: '#1d4565', ink: '#fff' },
  fr: { color: '#354f9e', ink: '#fff' },
  nl: { color: '#d76c38', ink: '#fff' },
  ch: { color: '#db3d42', ink: '#fff' },
  it: { color: '#27805a', ink: '#fff' },
};
const countryNames = { uk: 'Reino Unido', fr: 'França', nl: 'Países Baixos', ch: 'Suíça', it: 'Itália' };
const countryAliases = {
  uk: ['reino unido', 'united kingdom', 'uk'],
  fr: ['frança', 'france', 'fr'],
  nl: ['países baixos', 'holanda', 'netherlands', 'nl'],
  ch: ['suíça', 'switzerland', 'ch'],
  it: ['itália', 'italia', 'italy', 'it'],
};
const countryMatches = (stop, country) => countryAliases[stop.country]?.includes(country?.trim().toLowerCase());
const findDestinationStop = (stops, city, country) => {
  const destinations = stops.filter((stop) => stop.type !== 'flight');
  return destinations.find((stop) => [stop.city, stop.name].some((place) => place?.toLowerCase() === city?.toLowerCase()))
    || destinations.find((stop) => countryMatches(stop, country));
};

const initialState = {
  trip: {
    name: 'Eurotrip 2027',
    startDate: '2027-11-26',
    totalDays: 21,
    budgetCurrency: 'BRL',
    travelers: ['Você', 'Viajante 2'],
  },
  dayNotes: {},
  comments: [],
  stops: [
    { id: 'out', name: 'Voo de ida', city: 'Brasil → Londres', country: 'flight', days: 1, type: 'flight' },
    { id: 'london', name: 'Londres', city: 'Londres', country: 'uk', days: 4, type: 'destination' },
    { id: 'france', name: 'França', city: 'França', country: 'fr', days: 3, type: 'destination' },
    { id: 'amsterdam', name: 'Amsterdã', city: 'Amsterdã', country: 'nl', days: 3, type: 'destination' },
    { id: 'switzerland', name: 'Suíça', city: 'Suíça', country: 'ch', days: 1, type: 'destination' },
    { id: 'milan', name: 'Milão e bate-voltas', city: 'Milão', country: 'it', days: 3, type: 'destination' },
    { id: 'rome', name: 'Roma', city: 'Roma', country: 'it', days: 5, type: 'destination' },
    { id: 'back', name: 'Retorno ao Brasil', city: 'Roma → Brasil', country: 'flight', days: 1, type: 'flight' },
  ],
  activities: [
    { id: 'idea-1', name: 'Passeio pelo centro histórico', city: 'Londres', country: 'Reino Unido', category: 'Passeio', date: '', time: '', price: '', currency: 'EUR', priority: 'Média', link: '', notes: 'Ideia demonstrativa — confirme horários e valores.' },
    { id: 'idea-2', name: 'Restaurante para pesquisar', city: 'Roma', country: 'Itália', category: 'Gastronomia', date: '', time: '', price: '', currency: 'EUR', priority: 'Média', link: '', notes: 'Adicione o endereço e a reserva quando escolher.' },
  ],
  stays: [],
  transports: [],
  reservations: [],
  budgets: [],
  prepTasks: [
    { id: 'p1', text: 'Verificar validade do passaporte e requisitos de entrada', category: 'Documentos', done: false },
    { id: 'p2', text: 'Pesquisar seguro-viagem e guardar a apólice', category: 'Documentos', done: false },
    { id: 'p3', text: 'Confirmar voos, hospedagens e transportes', category: 'Reservas', done: false },
    { id: 'p4', text: 'Planejar bagagem e transporte local', category: 'Preparação', done: false },
    { id: 'p5', text: 'Baixar mapas offline e salvar contatos de emergência', category: 'Preparação', done: false },
    { id: 'p6', text: 'Conferir meios de pagamento, moeda e conectividade', category: 'Preparação', done: false },
  ],
  packingTasks: [
    ...['Documentos', 'Cartões e carteira', 'Celular e carregadores', 'Adaptadores', 'Roupas adequadas ao clima', 'Calçados confortáveis', 'Higiene pessoal', 'Medicamentos de uso pessoal', 'Mochila', 'Garrafa reutilizável'].map((text, index) => ({ id: `b${index}`, text, category: 'Bagagem', done: false })),
  ],
  documents: [],
};

const normalizeTripState = (saved = {}) => ({
  ...initialState,
  ...saved,
  trip: { ...initialState.trip, ...(saved.trip || {}) },
  dayNotes: saved.dayNotes && typeof saved.dayNotes === 'object' ? saved.dayNotes : {},
  comments: Array.isArray(saved.comments) ? saved.comments : [],
  stops: normalizeStops(saved.stops, initialState.stops),
  activities: Array.isArray(saved.activities) ? saved.activities : [],
  stays: Array.isArray(saved.stays) ? saved.stays : [],
  transports: Array.isArray(saved.transports) ? saved.transports : [],
  reservations: Array.isArray(saved.reservations) ? saved.reservations : [],
  budgets: Array.isArray(saved.budgets) ? saved.budgets : [],
  prepTasks: Array.isArray(saved.prepTasks) ? saved.prepTasks : [],
  packingTasks: Array.isArray(saved.packingTasks) ? saved.packingTasks : [],
  documents: Array.isArray(saved.documents) ? saved.documents : [],
});

const createEmptyTripState = (name) => {
  const today = new Date();
  return normalizeTripState({
    trip: {
      name,
      startDate: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
      totalDays: 1,
      budgetCurrency: 'BRL',
      travelers: [],
    },
    dayNotes: {},
    comments: [],
    stops: [],
    activities: [],
    stays: [],
    transports: [],
    reservations: [],
    budgets: [],
    prepTasks: [],
    packingTasks: [],
    documents: [],
  });
};

const navItems = [
  { id: 'overview', label: 'Visão geral', icon: 'grid' },
  { id: 'schedule', label: 'Cronograma', icon: 'calendar' },
  { id: 'itinerary', label: 'Roteiro diário', icon: 'list' },
  { id: 'places', label: 'Lugares e atividades', icon: 'pin' },
  { id: 'stays', label: 'Hospedagens', icon: 'bed' },
  { id: 'transport', label: 'Transportes', icon: 'train' },
  { id: 'budget', label: 'Orçamento', icon: 'wallet' },
  { id: 'reservations', label: 'Reservas', icon: 'ticket' },
  { id: 'checklists', label: 'Checklists', icon: 'check' },
  { id: 'documents', label: 'Documentos e notas', icon: 'file' },
];

const fmtDate = (date, options = { day: '2-digit', month: 'short' }) => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('pt-BR', options).format(new Date(`${date}T12:00:00`)).replace('.', '');
};
const addDays = (date, count) => {
  const result = new Date(`${date}T12:00:00`);
  result.setDate(result.getDate() + count);
  return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, '0')}-${String(result.getDate()).padStart(2, '0')}`;
};
const dayDiff = (first, last) => Math.round((new Date(`${last}T12:00:00`) - new Date(`${first}T12:00:00`)) / 86400000) + 1;
const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
};
const currency = (amount, code = 'BRL') => {
  if (amount === '' || amount == null || Number.isNaN(Number(amount))) return '—';
  try { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: code }).format(Number(amount)); }
  catch { return `${code} ${Number(amount).toLocaleString('pt-BR')}`; }
};
const newId = () => `item-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;

function Icon({ name, size = 18 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    bed: <><path d="M3 19V6M3 17h18v2M5 17v-5h15a1 1 0 0 1 1 1v4M6 12V8h5a2 2 0 0 1 2 2v2" /></>,
    train: <><rect x="5" y="3" width="14" height="15" rx="4" /><path d="M8 21h8M9 18l-2 3M15 18l2 3M8 8h.01M16 8h.01M8 13h8" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 14h2M6 5V3h12v2" /></>,
    ticket: <><path d="M3 8a2 2 0 0 0 0 4v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4a2 2 0 0 0 0-4V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2Z" /><path d="M13 5v2M13 11v2M13 17v2" /></>,
    check: <><path d="m5 12 4 4L19 6" /><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    plane: <path d="m2 16 20-5-20-5 5 5-5 5Zm5-5 6 0" />,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    edit: <><path d="m16 4 4 4L8 20H4v-4Z" /><path d="m14 6 4 4" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" /></>,
    heart: <path d="M20.8 8.6c0 5.4-8.8 11-8.8 11s-8.8-5.6-8.8-11a4.8 4.8 0 0 1 8.8-2.7 4.8 4.8 0 0 1 8.8 2.7Z" />,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    download: <><path d="M12 3v12M7 10l5 5 5-5M4 20h16" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6M23 11h-6" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.file}</svg>;
}

function FlagIcon({ country, size = 16 }) {
  const clip = useId().replace(/:/g, '');
  const common = { width: size, height: size * 0.67, viewBox: '0 0 60 40', role: 'img', 'aria-label': `Bandeira de ${countryNames[country] || 'destino'}` };
  const flags = {
    fr: <><rect width="20" height="40" fill="#263e89" /><rect x="20" width="20" height="40" fill="#fff" /><rect x="40" width="20" height="40" fill="#e33d49" /></>,
    nl: <><rect width="60" height="13.34" fill="#d94248" /><rect y="13.33" width="60" height="13.34" fill="#fff" /><rect y="26.66" width="60" height="13.34" fill="#244c91" /></>,
    ch: <><rect width="60" height="40" fill="#d93642" /><path d="M25 8h10v9h9v8h-9v9H25v-9h-9v-8h9z" fill="#fff" /></>,
    it: <><rect width="20" height="40" fill="#198b61" /><rect x="20" width="20" height="40" fill="#fff" /><rect x="40" width="20" height="40" fill="#df4350" /></>,
    uk: <><rect width="60" height="40" fill="#23406f" /><path d="M0 0l60 40M60 0 0 40" stroke="#fff" strokeWidth="9" /><path d="M0 0l60 40M60 0 0 40" stroke="#d9414a" strokeWidth="4" /><path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="13" /><path d="M30 0v40M0 20h60" stroke="#d9414a" strokeWidth="6" /></>,
  };
  return <svg {...common} className="flag-graphic" focusable="false"><defs><clipPath id={clip}><rect width="60" height="40" rx="5" /></clipPath></defs><g clipPath={`url(#${clip})`}>{flags[country] || flags.it}</g></svg>;
}

function Field({ field, value, onChange }) {
  const common = { id: field.name, value: value ?? '', onChange: (event) => onChange(field.name, event.target.value), required: field.required };
  return <label className={`field ${field.wide ? 'field-wide' : ''}`} htmlFor={field.name}>
    <span>{field.label}{field.required && <b aria-hidden="true"> *</b>}</span>
    {field.type === 'select'
      ? <select {...common}><option value="">Selecione</option>{field.options.map((option) => <option key={option.value || option} value={option.value || option}>{option.label || option}</option>)}</select>
      : field.type === 'textarea'
        ? <textarea {...common} rows={3} placeholder={field.placeholder || ''} />
        : <input {...common} type={field.type || 'text'} placeholder={field.placeholder || ''} min={field.min} max={field.max} step={field.step} />}
  </label>;
}

function FormModal({ modal, onClose, onSave }) {
  const [values, setValues] = useState(modal.item || modal.initialValues || {});
  const setValue = (name, value) => setValues((current) => ({ ...current, [name]: value }));
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header className="modal-head"><div><p className="eyebrow">{modal.eyebrow || 'PLANEJAMENTO DA VIAGEM'}</p><h2 id="modal-title">{modal.title}</h2></div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header>
      {(modal.kind === 'stop' || modal.kind === 'newStop') && <p className="stop-date-help">Destinos incluem as datas inicial e final. Em voos, informe partida e chegada: 26→27 pode durar 1 dia. Dias alocados são independentes dessas datas.</p>}
      <form onSubmit={(event) => { event.preventDefault(); onSave(values); }}>
        <div className="form-grid">{modal.fields.map((field) => <Field key={field.name} field={field} value={values[field.name]} onChange={setValue} />)}</div>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancelar</button><button type="submit" className="button primary">{modal.item ? 'Salvar alterações' : 'Adicionar'}</button></div>
      </form>
    </section>
  </div>;
}

function App() {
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
  const [syncRetry, setSyncRetry] = useState(0);
  const [workspaceRetry, setWorkspaceRetry] = useState(0);
  const [cloudTrips, setCloudTrips] = useState([]);
  const [tripManagerOpen, setTripManagerOpen] = useState(false);
  const [inviteModal, setInviteModal] = useState(false);
  const [totalDaysDraft, setTotalDaysDraft] = useState(String(state.trip.totalDays));
  const [page, setPageState] = useState(() => getPageFromPath(window.location.pathname));
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState('');
  const [allocation, setAllocation] = useState(null);
  const [desiredEnd, setDesiredEnd] = useState('');
  const [mobileNav, setMobileNav] = useState(false);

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

  useEffect(() => { stateRef.current = state; }, [state]);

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
          .select('id, name, state, version, updated_at, owner_id')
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
      setNotice('Viagem atualizada pela outra pessoa');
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
            .select('id, name, state, version, updated_at, owner_id')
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

  useEffect(() => setTotalDaysDraft(String(state.trip.totalDays)), [state.trip.totalDays]);

  const stopDates = useMemo(() => {
    return sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate));
  }, [state.stops, state.trip.startDate]);
  const sumDays = state.stops.reduce((sum, stop) => sum + Number(stop.days || 0), 0);
  const balance = state.trip.totalDays - sumDays;
  const tripEnd = addDays(state.trip.startDate, state.trip.totalDays - 1);
  const destinationStops = stopDates.filter((stop) => stop.type !== 'flight');
  const toBudgetCurrency = (item, value) => {
    const amount = Number(value) || 0;
    if (!amount) return 0;
    if (item.currency === state.trip.budgetCurrency) return amount;
    const rate = Number(item.exchangeRate);
    return rate > 0 && item.exchangeCurrency === state.trip.budgetCurrency ? amount * rate : 0;
  };
  const totalSpend = state.budgets.reduce((sum, item) => sum + toBudgetCurrency(item, item.actual), 0);
  const totalPlanned = state.budgets.reduce((sum, item) => sum + toBudgetCurrency(item, item.estimated), 0);
  const pendingPrep = state.prepTasks.filter((task) => !task.done).length;
  const pendingBookings = state.stays.filter((stay) => stay.status !== 'Reservado').length + state.reservations.filter((item) => item.status !== 'Reservado').length;
  const dateConflicts = useMemo(() => {
    const conflicts = [];
    for (const stay of state.stays) {
      if (!stay.checkIn || !stay.checkOut) continue;
      const candidates = stopDates.filter((item) => item.type !== 'flight' && ([item.city, item.name].some((place) => place?.toLowerCase() === stay.city?.toLowerCase()) || countryMatches(item, stay.country)));
      const stop = candidates.find((item) => [item.city, item.name].some((place) => place?.toLowerCase() === stay.city?.toLowerCase())) || candidates[0];
      if (!stop && stay.city) conflicts.push(`${stay.name}: cidade ${stay.city} não corresponde a uma etapa atual do cronograma.`);
      else if (stop && (stay.checkIn < stop.start || stay.checkOut > addDays(stop.end, 1))) conflicts.push(`${stay.name}: estadia ${fmtDate(stay.checkIn)}–${fmtDate(stay.checkOut)} fora das datas de ${stop.city}.`);
    }
    for (const activity of state.activities) {
      const candidates = stopDates.filter((item) => item.type !== 'flight' && ([item.city, item.name].some((place) => place?.toLowerCase() === activity.city?.toLowerCase()) || countryMatches(item, activity.country)));
      const stop = candidates.find((item) => [item.city, item.name].some((place) => place?.toLowerCase() === activity.city?.toLowerCase())) || candidates[0];
      if (activity.date && (activity.date < state.trip.startDate || activity.date > tripEnd || (stop && (activity.date < stop.start || activity.date > stop.end)))) conflicts.push(`${activity.name}: atividade em ${fmtDate(activity.date)} fora do período do destino/viagem.`);
      else if (activity.city && !stop) conflicts.push(`${activity.name}: cidade ${activity.city} não corresponde a uma etapa atual do cronograma.`);
    }
    for (const transport of state.transports) {
      const linkedStops = stopDates.filter((item) => item.type !== 'flight' && [transport.from, transport.to].some((place) => [item.city, item.name].some((stopName) => stopName?.toLowerCase() === place?.toLowerCase())));
      if (transport.date && (transport.date < state.trip.startDate || transport.date > tripEnd || (linkedStops.length && !linkedStops.some((item) => transport.date >= item.start && transport.date <= item.end)))) conflicts.push(`${transport.from} → ${transport.to}: trecho em ${fmtDate(transport.date)} fora das datas dos destinos/viagem.`);
    }
    for (const reservation of state.reservations) {
      const linkedStop = stopDates.find((item) => item.type !== 'flight' && [item.city, item.name].some((place) => place?.toLowerCase() === reservation.destination?.toLowerCase()));
      if (reservation.date && (reservation.date < state.trip.startDate || reservation.date > tripEnd || (linkedStop && (reservation.date < linkedStop.start || reservation.date > linkedStop.end)))) conflicts.push(`${reservation.name}: reserva em ${fmtDate(reservation.date)} fora das datas do destino/viagem.`);
    }
    return conflicts;
  }, [state.stays, state.activities, state.transports, state.reservations, state.trip.startDate, state.trip.totalDays, stopDates, tripEnd]);
  const addNotice = (text) => { setNotice(text); window.setTimeout(() => setNotice(''), 2500); };
  const updateTrip = (changes) => setState((current) => ({ ...current, trip: { ...current.trip, ...changes } }));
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
    if (!window.confirm('Sair da conta? As alterações salvas já estão na viagem compartilhada.')) return;
    try { setLocalState(normalizeTripState(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || initialState)); } catch { setLocalState(initialState); }
    const { error } = await supabase.auth.signOut();
    if (error) setCloudError(error.message);
  };
  const reloadSharedTrip = () => {
    if (!syncConflict || !window.confirm('Recarregar a versão compartilhada? As alterações locais ainda não sincronizadas serão substituídas. Baixe uma cópia antes se quiser preservá-las.')) return;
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
        { name: 'city', label: 'Cidade', required: true }, { name: 'country', label: 'País' }, { name: 'date', label: 'Data', type: 'date' }, { name: 'time', label: 'Horário' },
        { name: 'duration', label: 'Duração estimada', placeholder: 'Ex.: 2 horas' }, { name: 'price', label: 'Preço', type: 'number', min: '0', step: '0.01' }, { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
        { name: 'address', label: 'Endereço', wide: true }, { name: 'link', label: 'Link', type: 'url', wide: true }, { name: 'notes', label: 'Notas e prioridade', type: 'textarea', wide: true },
      ],
    },
    stay: {
      title: 'Adicionar hospedagem', fields: [
        { name: 'name', label: 'Nome da hospedagem', required: true }, { name: 'city', label: 'Cidade', required: true }, { name: 'country', label: 'País' }, { name: 'address', label: 'Endereço', wide: true },
        { name: 'checkIn', label: 'Check-in', type: 'date' }, { name: 'checkOut', label: 'Check-out', type: 'date' }, { name: 'nights', label: 'Diárias', type: 'number', min: '1' },
        { name: 'price', label: 'Valor total', type: 'number', min: '0', step: '0.01' }, { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
        { name: 'status', label: 'Status', type: 'select', options: ['A reservar', 'A decidir', 'Reservado'] }, { name: 'link', label: 'Link', type: 'url', wide: true }, { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
      ],
    },
    transport: {
      title: 'Adicionar trecho de transporte', fields: [
        { name: 'from', label: 'Origem', required: true }, { name: 'to', label: 'Destino', required: true }, { name: 'date', label: 'Data', type: 'date' }, { name: 'time', label: 'Horário' },
        { name: 'mode', label: 'Meio de transporte', type: 'select', options: ['Avião', 'Trem', 'Ônibus', 'Carro', 'Barco', 'Táxi / aplicativo', 'A pé', 'Outro'] },
        { name: 'status', label: 'Status', type: 'select', options: ['Não confirmado', 'A confirmar', 'Confirmado'] }, { name: 'distance', label: 'Distância (km, se conhecida)', type: 'number', min: '0', step: '0.1' },
        { name: 'duration', label: 'Duração (se conhecida)', placeholder: 'Ex.: 2h 30min' }, { name: 'price', label: 'Valor (se conhecido)', type: 'number', min: '0', step: '0.01' }, { name: 'currency', label: 'Moeda', type: 'select', options: ['EUR', 'GBP', 'CHF', 'BRL', 'USD'] },
        { name: 'link', label: 'Link ou reserva', type: 'url', wide: true }, { name: 'notes', label: 'Notas', type: 'textarea', wide: true },
      ],
    },
    budget: {
      title: 'Lançar item no orçamento', fields: [
        { name: 'name', label: 'Descrição', required: true }, { name: 'category', label: 'Categoria', type: 'select', options: ['Hospedagem', 'Transporte', 'Alimentação', 'Passeios', 'Compras', 'Seguro', 'Outros'] },
        { name: 'destination', label: 'Destino' }, { name: 'traveler', label: 'Viajante', type: 'select', options: ['Você', 'Viajante 2', 'Compartilhado'] },
        { name: 'estimated', label: 'Previsto', type: 'number', min: '0', step: '0.01' }, { name: 'actual', label: 'Realizado', type: 'number', min: '0', step: '0.01' },
        { name: 'currency', label: 'Moeda original', type: 'select', options: ['BRL', 'EUR', 'GBP', 'CHF', 'USD'], required: true }, { name: 'exchangeRate', label: 'Taxa manual para BRL', type: 'number', min: '0', step: '0.0001', placeholder: 'Opcional' },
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
        { name: 'name', label: 'Nome da etapa', required: true }, { name: 'city', label: 'Cidade ou trecho' },
        { name: 'country', label: 'País', type: 'select', options: [{ value: 'uk', label: 'Reino Unido' }, { value: 'fr', label: 'França' }, { value: 'nl', label: 'Países Baixos' }, { value: 'ch', label: 'Suíça' }, { value: 'it', label: 'Itália' }, { value: 'flight', label: 'Transporte / voo' }] },
        { name: 'type', label: 'Tipo', type: 'select', options: [{ value: 'destination', label: 'Destino' }, { value: 'flight', label: 'Voo / transporte' }] },
        { name: 'startDate', label: 'Data inicial / partida', type: 'date', required: true }, { name: 'endDate', label: 'Data final / chegada', type: 'date', required: true },
        { name: 'days', label: 'Dias alocados', type: 'number', min: '1', required: true },
      ],
    },
    trip: {
      title: 'Editar viagem', fields: [
        { name: 'name', label: 'Nome da viagem', required: true, wide: true },
      ],
    },
  };

  const collections = { activity: 'activities', stay: 'stays', transport: 'transports', budget: 'budgets', reservation: 'reservations', document: 'documents' };
  const openForm = (kind, item = null, initialValues = null) => {
    const config = modalConfigs[kind];
    const formItem = kind === 'stop' && item
      ? {
        ...state.stops.find((stop) => stop.id === item.id),
        startDate: stopDates.find((stop) => stop.id === item.id)?.startDate,
        endDate: stopDates.find((stop) => stop.id === item.id)?.endDate,
      }
      : item;
    const fields = kind === 'budget'
      ? config.fields.map((field) => field.name === 'exchangeRate' ? { ...field, label: `Taxa manual para ${item?.exchangeCurrency || state.trip.budgetCurrency}` } : field)
      : config.fields;
    setModal({ ...config, fields, kind, item: formItem, initialValues, title: item ? (config.title.startsWith('Editar') ? config.title : `Editar ${config.title.toLowerCase().replace(/^adicionar /, '')}`) : config.title });
  };
  const saveForm = (values) => {
    if (modal.kind === 'trip') {
      updateTrip({ name: values.name });
      setModal(null);
      return;
    }
    const collection = collections[modal.kind];
    setState((current) => {
      const existing = current[collection] || [];
      const id = modal.item?.id || newId();
      const rateChanged = !modal.item || String(modal.item.exchangeRate ?? '') !== String(values.exchangeRate ?? '');
      const storedValues = modal.kind === 'budget' && values.exchangeRate && rateChanged
        ? { ...values, exchangeCurrency: state.trip.budgetCurrency }
        : values;
      const next = saveCollectionItem(existing, modal.item, storedValues, id);
      return { ...current, [collection]: next };
    });
    addNotice(modal.item ? 'Alterações salvas' : 'Item adicionado');
    setModal(null);
  };
  const removeItem = (collection, id) => {
    if (!window.confirm('Remover este item? Esta ação não pode ser desfeita.')) return;
    setState((current) => ({ ...current, [collection]: removeCollectionItem(current[collection], id) }));
  };
  const addStop = () => setModal({
    kind: 'newStop', title: 'Adicionar etapa ao cronograma', initialValues: (() => {
      const timeline = sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate));
      const lastStop = timeline[timeline.length - 1];
      const lastIsReturn = lastStop?.type === 'flight'
        && timeline.length > 1
        && !/\b(?:ida|outbound|departure|depart)\b/i.test(`${lastStop.name || ''} ${lastStop.city || ''}`);
      const preceding = lastIsReturn ? timeline[timeline.length - 2] : lastStop;
      const startDate = preceding
        ? addDays(preceding.endDate, preceding.type === 'flight' ? 0 : 1)
        : state.trip.startDate;
      return { days: 1, type: 'destination', country: 'it', startDate, endDate: startDate };
    })(), fields: [
      { name: 'name', label: 'Nome da etapa', required: true }, { name: 'city', label: 'Cidade ou trecho' }, { name: 'country', label: 'País', type: 'select', options: [{ value: 'uk', label: 'Reino Unido' }, { value: 'fr', label: 'França' }, { value: 'nl', label: 'Países Baixos' }, { value: 'ch', label: 'Suíça' }, { value: 'it', label: 'Itália' }, { value: 'flight', label: 'Transporte / voo' }] },
      { name: 'days', label: 'Dias alocados', type: 'number', min: '1', required: true }, { name: 'type', label: 'Tipo', type: 'select', options: [{ value: 'destination', label: 'Destino' }, { value: 'flight', label: 'Voo / transporte' }] },
      { name: 'startDate', label: 'Data inicial / partida', type: 'date', required: true }, { name: 'endDate', label: 'Data final / chegada', type: 'date', required: true },
    ],
  });
  const saveNewStop = (values) => {
    const days = Math.max(1, Number(values.days) || 1);
    if (!isValidStopDateRange(values.startDate, values.endDate)) return addNotice('Informe datas válidas e uma data final igual ou posterior à inicial.');
    if (days > balance) {
      setAllocation({ pending: { ...values, days, id: newId() }, amount: days - Math.max(balance, 0), mode: 'add' });
      setModal(null);
      return;
    }
    setState((current) => ({
      ...current,
      stops: insertStopBeforeReturn(current.stops, { ...values, days, id: newId(), country: values.country || 'it', type: values.type || 'destination' }),
    }));
    setModal(null);
  };
  const saveStop = (values) => {
    const days = Number(values.days);
    if (!Number.isInteger(days) || days < 1) return addNotice('Informe pelo menos um dia alocado.');
    if (!isValidStopDateRange(values.startDate, values.endDate)) return addNotice('Informe datas válidas e uma data final igual ou posterior à inicial.');
    setState((current) => ({ ...current, stops: current.stops.map((stop) => stop.id === modal.item.id ? { ...stop, ...values, days } : stop) }));
    setModal(null);
  };
  const removeStop = (stop) => {
    const related = [
      ...state.activities.filter((item) => item.city?.toLowerCase() === stop.city?.toLowerCase()),
      ...state.stays.filter((item) => item.city?.toLowerCase() === stop.city?.toLowerCase()),
      ...state.reservations.filter((item) => item.destination?.toLowerCase() === stop.city?.toLowerCase()),
    ];
    const suffix = related.length ? ` ${related.length} registro(s) relacionado(s) serão mantidos e poderão ficar sem etapa correspondente.` : '';
    if (!window.confirm(`Remover “${stop.name}” do cronograma? Os demais dados não serão apagados.${suffix}`)) return;
    setState((current) => ({ ...current, stops: current.stops.filter((item) => item.id !== stop.id) }));
  };
  const updateStayDates = (stay, stop) => {
    const checkOut = addDays(stop.end, 1);
    if (!window.confirm(`Atualizar check-in e check-out de ${stay.name} para ${fmtDate(stop.start)}–${fmtDate(checkOut)}?`)) return;
    setState((current) => ({ ...current, stays: current.stays.map((item) => item.id === stay.id ? { ...item, checkIn: stop.start, checkOut, nights: stop.days } : item) }));
  };
  const askAllocation = (stop, change) => {
    if (change < 0 && stop.days <= 1) return addNotice('Cada etapa precisa manter ao menos 1 dia.');
    if (change > 0 && balance <= 0) return setAllocation({ stopId: stop.id, amount: 1, mode: 'transfer' });
    setState((current) => ({ ...current, stops: current.stops.map((item) => item.id === stop.id ? { ...item, days: item.days + change } : item) }));
  };
  const applyAllocation = (transfers) => {
    setState((current) => {
      if (allocation.mode === 'add') {
        const pending = allocation.pending;
        const stages = insertStopBeforeReturn(current.stops, pending);
        return { ...current, stops: stages.map((stop) => ({ ...stop, days: stop.days - (Number(transfers[stop.id]) || 0) })) };
      }
      return {
        ...current,
        stops: current.stops.map((stop) => {
          const moved = Number(transfers[stop.id]) || 0;
          if (allocation.mode === 'date') return { ...stop, days: stop.days - moved };
          if (stop.id === allocation.stopId) return { ...stop, days: stop.days + allocation.amount };
          return { ...stop, days: stop.days - moved };
        }),
        ...(allocation.mode === 'date' ? { trip: { ...current.trip, totalDays: allocation.requestedDays } } : {}),
      };
    });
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
    const requestedDays = Number(value);
    if (!Number.isInteger(requestedDays) || requestedDays < 1) {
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
  const addTask = (group) => {
    const task = window.prompt('Qual tarefa deseja adicionar?');
    if (!task?.trim()) return;
    setState((current) => ({ ...current, [group]: [...current[group], { id: newId(), text: task.trim(), category: group === 'prepTasks' ? 'Preparação' : 'Bagagem', done: false }] }));
  };
  const deleteTask = (group, id) => setState((current) => ({ ...current, [group]: current[group].filter((task) => task.id !== id) }));
  const exportPdf = () => window.print();

  const renderSchedule = () => <section className="panel schedule-panel">
    <div className="section-top"><div><p className="eyebrow">ITINERÁRIO DA VIAGEM</p><h2>Cronograma de destinos</h2><p className="muted">Defina as datas de cada etapa; a lista segue a data inicial.</p></div><button className="button secondary" onClick={addStop}><Icon name="plus" size={16} /> Adicionar etapa</button></div>
    <div className="trip-settings">
      <label className="inline-field">Início <input type="date" value={state.trip.startDate} onChange={(event) => updateTrip({ startDate: event.target.value })} /></label>
      <label className="inline-field">Duração <input type="number" min="1" value={totalDaysDraft} onChange={(event) => setTotalDaysDraft(event.target.value)} onBlur={(event) => commitTotalDays(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} /> dias</label>
      <label className="inline-field">Data final <input type="date" value={tripEnd} onChange={(event) => onEndDateChange(event.target.value)} /></label>
      <div className={`day-balance ${balance < 0 ? 'negative' : ''}`}>{balance > 0 ? `${balance} ${balance === 1 ? 'dia disponível' : 'dias disponíveis'}` : balance === 0 ? 'Distribuição completa' : `${Math.abs(balance)} dias a redistribuir`}</div>
    </div>
    <div className="allocation-box">
      <div className="allocation-meta"><span>DIAS ALOCADOS POR ETAPA</span><span>{sumDays} de {state.trip.totalDays} dias da viagem</span></div>
      <div className="allocation-bar" aria-label="Distribuição proporcional dos dias">
        {stopDates.map((stop) => {
          const style = countryStyles[stop.country] || countryStyles.it;
          const pct = Math.max(0, stop.days / state.trip.totalDays * 100);
          return <div key={stop.id} className="allocation-segment" title={`${stop.name}: ${stop.days} ${stop.days === 1 ? 'dia' : 'dias'}`} style={{ width: `${pct}%`, backgroundColor: style.color, color: style.ink }}>
            {pct > 8 ? <span>{stop.type === 'flight' ? <Icon name="plane" size={12} /> : <FlagIcon country={stop.country} size={13} />} {stop.days}d</span> : <span className="sr-only">{stop.type === 'flight' ? 'Voo' : stop.name}: {stop.days} dias</span>}
          </div>;
        })}
      </div>
      <div className="legend-row"><span><i className="legend-dot flight-dot" /> Voos / deslocamentos</span><span>A alocação é independente das datas de calendário.</span></div>
    </div>
    {balance < 0 && <div className="alert warning"><Icon name="info" /> A soma das etapas excede a duração da viagem. Ajuste as etapas para continuar.</div>}
    {dateConflicts.length > 0 && <div className="alert warning conflict-list"><Icon name="info" /><div><strong>Há registros fora das novas datas. Eles foram preservados:</strong><ul>{dateConflicts.map((conflict) => <li key={conflict}>{conflict}</li>)}</ul><span>Edite as datas na área correspondente para resolver cada conflito.</span></div></div>}
    <div className="table-scroll">
      <table className="schedule-table"><thead><tr><th>Etapa</th><th>Datas da etapa</th><th>Tempo relativo</th><th>Dias alocados</th><th className="actions-col">Ações</th></tr></thead>
        <tbody>{stopDates.map((stop, index) => {
          const style = countryStyles[stop.country] || countryStyles.it;
          const previousStop = stopDates[index - 1];
          const nextStop = stopDates[index + 1];
          const canMoveUp = previousStop?.startDate === stop.startDate && previousStop.type !== 'flight' && stop.type !== 'flight';
          const canMoveDown = nextStop?.startDate === stop.startDate && nextStop.type !== 'flight' && stop.type !== 'flight';
          return <tr key={stop.id}>
            <td><div className="stop-name"><span className={`flag-pill ${stop.type === 'flight' ? 'flight-pill' : ''}`} style={{ backgroundColor: style.color, color: style.ink }}>{stop.type === 'flight' ? <Icon name="plane" size={14} /> : <FlagIcon country={stop.country} size={17} />}</span><div><strong>{stop.name}</strong>{stop.city !== stop.name && <small>{stop.city}</small>}</div></div></td>
            <td>{fmtDate(stop.start)}{stop.type === 'flight' ? ' → ' : '–'}{fmtDate(stop.end)}</td>
            <td><div className="bar-track" aria-label={`${stop.days} de ${Math.max(...state.stops.map((item) => item.days))} dias`}><div className="bar-fill" style={{ width: `${Math.max(8, stop.days / Math.max(...state.stops.map((item) => item.days)) * 100)}%`, backgroundColor: style.color }} /></div></td>
            <td><strong>{stop.days}</strong></td>
            <td><div className="row-actions"><button className="tiny-btn" aria-label={`Remover um dia de ${stop.name}`} onClick={() => askAllocation(stop, -1)} disabled={stop.days <= 1}>−</button><button className="tiny-btn" aria-label={`Adicionar um dia a ${stop.name}`} onClick={() => askAllocation(stop, 1)}>+</button><button className="tiny-btn" aria-label={`Mover ${stop.name} para cima`} onClick={() => reorderStop(stop.id, -1)} disabled={!canMoveUp} title={canMoveUp ? undefined : 'Ajuste as datas para mudar a ordem'}>↑</button><button className="tiny-btn" aria-label={`Mover ${stop.name} para baixo`} onClick={() => reorderStop(stop.id, 1)} disabled={!canMoveDown} title={canMoveDown ? undefined : 'Ajuste as datas para mudar a ordem'}>↓</button><button className="tiny-btn" aria-label={`Editar ${stop.name}`} onClick={() => openForm('stop', stop)}><Icon name="edit" size={13} /></button><button className="tiny-btn danger-text" aria-label={`Remover etapa ${stop.name}`} onClick={() => removeStop(stop)}><Icon name="trash" size={13} /></button></div></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    <p className="table-foot">As datas dos destinos incluem início e fim; em voos, o fim é a chegada e pode coincidir com o início do destino seguinte. Dias alocados não são recalculados ao editar datas.</p>
  </section>;

  const renderOverview = () => {
    const upcoming = [
      ...state.activities.filter((item) => item.date && item.date >= state.trip.startDate && item.date <= tripEnd).map((item) => ({ ...item, kind: 'Atividade', icon: 'pin' })),
      ...state.reservations.filter((item) => item.date && item.date >= state.trip.startDate && item.date <= tripEnd).map((item) => ({ ...item, kind: item.type || 'Reserva', icon: 'ticket' })),
      ...state.transports.filter((item) => item.date && item.date >= state.trip.startDate && item.date <= tripEnd).map((item) => ({ ...item, name: `${item.from} → ${item.to}`, kind: item.mode || 'Transporte', icon: 'train' })),
    ].sort((first, second) => first.date.localeCompare(second.date) || (first.time || '').localeCompare(second.time || '')).slice(0, 5);
    return <div className="overview-page">
    <section className="hero">
      <div className="hero-copy"><p className="eyebrow hero-eyebrow"><span className="compass-mark">✧</span> SEU PLANEJADOR DE VIAGENS</p><div className="hero-title-line"><h1>{state.trip.name}</h1><button className="hero-edit" onClick={() => openForm('trip', state.trip)}><Icon name="edit" size={14} /> Editar viagem</button></div>
        <div className="hero-meta"><span><Icon name="calendar" size={16} /> {fmtDate(state.trip.startDate, { day: '2-digit', month: 'short', year: 'numeric' })} – {fmtDate(tripEnd, { day: '2-digit', month: 'short', year: 'numeric' })}</span><span className="status-pill">Em planejamento</span><span className="traveler-count"><Icon name="users" size={14} /> {state.trip.travelers.length} viajantes</span></div></div>
      <div className="hero-summary"><p className="eyebrow">ROTA DA VIAGEM</p><p className="route-line">{destinationStops.map((stop) => stop.city || stop.name).join(' → ')}</p><div className="hero-stats"><div><strong>{state.trip.totalDays}</strong><span>dias</span></div><div><strong>{new Set(destinationStops.map((stop) => stop.country)).size}</strong><span>países</span></div><div><strong>{destinationStops.length}</strong><span>paradas</span></div></div></div>
    </section>
    <div className="overview-grid">
      <div className="main-column">
        <section className="panel dashboard-schedule"><div className="section-top"><div><h2>Cronograma de destinos</h2><p className="muted">Sua viagem, etapa por etapa.</p></div><button className="text-button" onClick={() => setPage('schedule')}>Editar cronograma <Icon name="arrow" size={15} /></button></div>
          <div className="allocation-box compact"><div className="allocation-meta"><span>DIAS POR ETAPA</span><span>{sumDays} dias atribuídos</span></div><div className="allocation-bar">{stopDates.map((stop) => { const style = countryStyles[stop.country] || countryStyles.it; return <div key={stop.id} className="allocation-segment" style={{ width: `${stop.days / Math.max(sumDays, 1) * 100}%`, backgroundColor: style.color, color: style.ink }} title={`${stop.name} — ${stop.days} dias`}>{stop.days / Math.max(sumDays, 1) * 100 > 8 && <span>{stop.type === 'flight' ? <Icon name="plane" size={11} /> : <FlagIcon country={stop.country} size={13} />} · {stop.days}</span>}</div>; })}</div></div>
          <div className="mini-stops">{stopDates.map((stop) => <div className="mini-stop" key={stop.id}><span className="mini-flag" style={{ backgroundColor: (countryStyles[stop.country] || countryStyles.it).color }}>{stop.type === 'flight' ? <Icon name="plane" size={13} /> : <FlagIcon country={stop.country} size={15} />}</span><div><strong>{stop.name}</strong><small>{fmtDate(stop.start)}{stop.type === 'flight' ? ' → ' : ' – '}{fmtDate(stop.end)}</small></div><b>{stop.days}d</b></div>)}</div>
        </section>
        <div className="stat-grid"><Stat label="Orçamento previsto" value={currency(totalPlanned, state.trip.budgetCurrency)} icon="wallet" sub={state.budgets.length ? 'Conversão apenas com taxa manual' : 'Adicione seus custos'} /><Stat label="Gastos registrados" value={currency(totalSpend, state.trip.budgetCurrency)} icon="ticket" sub={state.budgets.length ? 'Valores originais preservados' : 'Sem gastos lançados'} /><Stat label="Saldo disponível" value={currency(totalPlanned - totalSpend, state.trip.budgetCurrency)} icon="wallet" sub="Previsto menos realizado" /></div>
      </div>
      <aside className="panel dashboard-aside"><div className="section-top"><div><h2>Hospedagens</h2><p className="muted">Acompanhe suas estadias.</p></div><button className="small-primary" onClick={() => openForm('stay')}><Icon name="plus" size={14} /> Adicionar</button></div>
        {getDashboardStaySummaries(destinationStops, state.stays).map((summary) => {
          const stay = summary.stay;
          const destination = summary.destination;
          return <div className="stay-summary" key={summary.id}><span className="soft-icon"><Icon name="bed" size={17} /></span><div><strong>{stay?.name || destination?.city || destination?.name}</strong><small>{stay ? `${fmtDate(stay.checkIn)} – ${fmtDate(stay.checkOut)}` : 'Adicione datas e detalhes'}</small></div><span className={`badge ${stay?.status === 'Reservado' ? 'good' : 'pending'}`}>{stay?.status || 'A reservar'}</span></div>;
        })}
        <div className="info-note"><Icon name="info" size={16} /><span>Hospedagens são comparadas ao período de cada destino. Conflitos não removem seus registros.</span></div>
      </aside>
    </div>
    <div className="shortcut-grid">{[
      ['itinerary', 'calendar', 'Roteiro diário', `${state.trip.totalDays} dias`, 'Organize passeios e refeições por data.'],
      ['transport', 'train', 'Transportes', `${state.transports.length} trechos`, 'Registre rotas, reservas e horários.'],
      ['budget', 'wallet', 'Orçamento', state.budgets.length ? currency(totalSpend, 'BRL') : 'Planeje seus gastos', 'Registre custos previstos e realizados.'],
      ['places', 'pin', 'Lugares e atividades', `${state.activities.length} ideias salvas`, 'Guarde atrações, restaurantes e notas.'],
    ].map(([target, icon, title, value, sub]) => <button className="shortcut-card" key={target} onClick={() => setPage(target)}><div className="shortcut-head"><span className="soft-icon"><Icon name={icon} /></span><strong>{title}</strong><Icon name="arrow" size={16} /></div><b>{value}</b><small>{sub}</small></button>)}</div>
    <section className="panel upcoming-panel"><div className="section-top"><div><p className="eyebrow">AGENDA DA VIAGEM</p><h2>Próximas atividades e reservas</h2><p className="muted">Itens organizados pela data informada.</p></div><button className="text-button" onClick={() => setPage('itinerary')}>Abrir roteiro <Icon name="arrow" size={15} /></button></div>{upcoming.length ? <div className="upcoming-list">{upcoming.map((item) => <div className="upcoming-row" key={`${item.kind}-${item.id}`}><span className="soft-icon"><Icon name={item.icon} size={16} /></span><div><strong>{item.name}</strong><small>{item.kind}{item.city ? ` · ${item.city}` : ''}{item.time ? ` · ${item.time}` : ''}</small></div><time>{fmtDate(item.date)}</time></div>)}</div> : <p className="upcoming-empty">Nenhuma atividade, reserva ou trecho com data cadastrada.</p>}</section>
    <section className="next-steps"><div><p className="eyebrow">PRÓXIMOS PASSOS</p><h2>Pequenos passos, uma grande viagem.</h2><p className="muted">{pendingPrep} tarefas pré-viagem e {pendingBookings} reservas pendentes.</p></div><button className="button secondary" onClick={() => setPage(pendingPrep ? 'checklists' : 'reservations')}>{pendingPrep ? 'Ver checklist' : 'Ver reservas'} <Icon name="arrow" size={16} /></button></section>
    <section className="panel comments-panel"><div><p className="eyebrow">ANOTAÇÕES DO GRUPO</p><h2>Comentários de planejamento</h2><p className="muted">{cloudReady ? 'Comentários incluídos na viagem compartilhada.' : 'Comentários salvos neste dispositivo; conecte uma viagem compartilhada para colaborar.'}</p></div><form onSubmit={(event) => { event.preventDefault(); const text = event.currentTarget.elements.comment.value.trim(); if (!text) return; setState((current) => ({ ...current, comments: [...current.comments, { id: newId(), text, createdAt: new Date().toISOString() }] })); event.currentTarget.reset(); }}><label className="sr-only" htmlFor="comment">Escrever comentário</label><textarea id="comment" name="comment" rows="2" placeholder="Anote uma ideia ou decisão para o grupo..." /><button className="button secondary" type="submit">Adicionar nota</button></form>{state.comments.map((comment) => <div className="comment-row" key={comment.id}><span className="profile-avatar">V</span><div><strong>Viajante</strong><small>{fmtDate(comment.createdAt.slice(0, 10), { day: '2-digit', month: 'short', year: 'numeric' })}</small><p>{comment.text}</p></div><button className="icon-btn danger-text" aria-label="Remover comentário" onClick={() => setState((current) => ({ ...current, comments: current.comments.filter((item) => item.id !== comment.id) }))}><Icon name="trash" size={15} /></button></div>)}</section>
  </div>;
  };

  const renderPlaces = () => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">IDEIAS SALVAS</p><h2>Lugares e atividades</h2><p className="muted">Atrações, gastronomia, lazer, compras e pontos para fotografar.</p></div><button className="button primary" onClick={() => openForm('activity')}><Icon name="plus" /> Adicionar lugar</button></div>
    <div className="filter-chips"><span className="chip active-chip">{state.activities.length} itens</span><span className="chip">Vincule uma cidade do cronograma</span></div>
    <div className="record-grid">{state.activities.map((item) => <RecordCard key={item.id} item={item} icon="pin" onEdit={() => openForm('activity', item)} onDelete={() => removeItem('activities', item.id)} extra={<button className={`favorite-btn ${item.favorite ? 'favorited' : ''}`} aria-label={item.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'} onClick={() => setState((current) => ({ ...current, activities: current.activities.map((activity) => activity.id === item.id ? { ...activity, favorite: !activity.favorite } : activity) }))}><Icon name="heart" size={17} /></button>}><span>{item.category || 'Atividade'}{item.city ? ` · ${item.city}` : ''}</span>{item.date && <span>{fmtDate(item.date)} {item.time && `às ${item.time}`}</span>}{item.price && <span>{currency(item.price, item.currency)}</span>}{item.address && <span>{item.address}</span>}{item.notes && <p>{item.notes}</p>}{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir link</a>}</RecordCard>)}
      {!state.activities.length && <Empty icon="pin" title="Ainda sem lugares salvos" text="Adicione atrações, restaurantes e ideias para sua viagem." />}
    </div>
  </section>;

  const renderStays = () => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">ESTADIAS</p><h2>Hospedagens</h2><p className="muted">Compare opções e acompanhe datas, diárias e status.</p></div><button className="button primary" onClick={() => openForm('stay')}><Icon name="plus" /> Adicionar hospedagem</button></div>
    <div className="alert info-alert"><Icon name="info" /><span>As datas de check-in e check-out são comparadas com o cronograma. Ajustes no cronograma não alteram hospedagens automaticamente.</span></div>
    {dateConflicts.length > 0 && <div className="alert warning conflict-list"><Icon name="info" /><div><strong>Conflitos detectados; nenhum dado foi alterado.</strong><ul>{dateConflicts.map((conflict) => <li key={conflict}>{conflict}</li>)}</ul></div></div>}
    {state.stays.length ? <div className="record-grid">{state.stays.map((item) => {
      const stop = findDestinationStop(stopDates, item.city, item.country);
      const mismatch = stop && item.checkIn && item.checkOut && (item.checkIn < stop.start || item.checkOut > addDays(stop.end, 1));
      return <RecordCard key={item.id} item={item} icon="bed" onEdit={() => openForm('stay', item)} onDelete={() => removeItem('stays', item.id)}><span>{item.city}{item.country ? ` · ${item.country}` : ''}</span><span>{fmtDate(item.checkIn)} – {fmtDate(item.checkOut)}{item.nights ? ` · ${item.nights} diárias` : ''}</span><span>{item.price ? currency(item.price, item.currency) : 'Valor não informado'}</span><span className={`badge ${item.status === 'Reservado' ? 'good' : 'pending'}`}>{item.status || 'A decidir'}</span>{mismatch && <button className="inline-action" onClick={() => updateStayDates(item, stop)}>Usar período do destino · {fmtDate(stop.start)}–{fmtDate(addDays(stop.end, 1))}</button>}{item.address && <span>{item.address}</span>}{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir opção / reserva</a>}{item.notes && <p>{item.notes}</p>}</RecordCard>;
    })}</div> : <Empty icon="bed" title="Nenhuma hospedagem cadastrada" text="Cadastre opções de hotel ou aluguel e relacione-as às datas do destino." />}
    <h3 className="subheading">Destinos da viagem</h3><div className="destination-chips">{destinationStops.map((stop) => <span className="destination-chip" key={stop.id}><FlagIcon country={stop.country} size={15} />{stop.city || stop.name}<small>{fmtDate(stop.start)} – {fmtDate(stop.end)}</small></span>)}</div>
  </section>;

  const renderTransport = () => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">DESLOCAMENTOS</p><h2>Transportes e rotas</h2><p className="muted">Registre trechos manualmente; sem estimativas de distância ou tarifa inventadas.</p></div><button className="button primary" onClick={() => openForm('transport')}><Icon name="plus" /> Adicionar trecho</button></div>
    <div className="alert info-alert"><Icon name="info" /><span>Mapas e cálculo automático de rotas exigem serviço e dados externos. Nenhum serviço de mapas está configurado. Custos/termos de hospedagem de servidores e atribuição OpenStreetMap precisam ser avaliados antes de integrar.</span></div>
    <div className="map-placeholder"><span className="map-icon"><Icon name="pin" size={24} /></span><strong>Mapa não configurado</strong><p>Adicione endereços e trechos manualmente. Distâncias, tempo e tarifas só aparecerão quando você informar dados confiáveis.</p></div>
    {state.transports.length ? <div className="record-grid">{state.transports.map((item) => <RecordCard key={item.id} item={item} icon="train" onEdit={() => openForm('transport', item)} onDelete={() => removeItem('transports', item.id)}><div className="route-pair"><strong>{item.from}</strong><Icon name="arrow" size={15} /><strong>{item.to}</strong></div><span>{item.mode || 'Meio não informado'} · {fmtDate(item.date)} {item.time}</span><span className={`badge ${item.status === 'Confirmado' ? 'good' : 'pending'}`}>{item.status || 'Não confirmado'}</span>{item.distance && <span>{item.distance} km informados · {item.duration || 'duração não informada'}</span>}{item.price && <span>{currency(item.price, item.currency)}</span>}{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir reserva</a>}{item.notes && <p>{item.notes}</p>}</RecordCard>)}</div> : <Empty icon="train" title="Nenhum trecho registrado" text="Guarde origem, destino, horário, meio de transporte e estado da reserva." />}
  </section>;

  const renderBudget = () => {
    const actualBase = state.budgets.reduce((sum, item) => {
      const amount = Number(item.actual) || 0;
      if (!amount) return sum;
      if (item.currency === 'BRL' || !item.currency) return sum + amount;
      return Number(item.exchangeRate) > 0 && item.exchangeCurrency === state.trip.budgetCurrency ? sum + amount * Number(item.exchangeRate) : sum;
    }, 0);
    const plannedBase = state.budgets.reduce((sum, item) => {
      const amount = Number(item.estimated) || 0;
      if (!amount) return sum;
      if (item.currency === 'BRL' || !item.currency) return sum + amount;
      return Number(item.exchangeRate) > 0 && item.exchangeCurrency === state.trip.budgetCurrency ? sum + amount * Number(item.exchangeRate) : sum;
    }, 0);
    return <section className="panel content-panel">
      <div className="section-top"><div><p className="eyebrow">CUSTOS DA VIAGEM</p><h2>Orçamento</h2><p className="muted">Valores na moeda original; conversão só quando você informar a taxa.</p><label className="budget-currency">Moeda de referência <select value={state.trip.budgetCurrency} onChange={(event) => updateTrip({ budgetCurrency: event.target.value })}>{['BRL', 'EUR', 'GBP', 'CHF', 'USD'].map((value) => <option key={value}>{value}</option>)}</select></label></div><button className="button primary" onClick={() => openForm('budget')}><Icon name="plus" /> Adicionar custo</button></div>
      <div className="budget-totals"><div><span>Previsto convertido para {state.trip.budgetCurrency}</span><strong>{currency(plannedBase, state.trip.budgetCurrency)}</strong></div><div><span>Realizado convertido para {state.trip.budgetCurrency}</span><strong>{currency(actualBase, state.trip.budgetCurrency)}</strong></div><div><span>Saldo (previsto − realizado)</span><strong>{currency(plannedBase - actualBase, state.trip.budgetCurrency)}</strong></div></div>
      <div className="alert info-alert"><Icon name="info" /><span>Não há cotação em tempo real configurada. Itens em moeda estrangeira sem taxa manual são excluídos dos totais convertidos e permanecem visíveis na moeda original.</span></div>
      {state.budgets.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Descrição</th><th>Destino / categoria</th><th>Viajante</th><th>Previsto</th><th>Realizado</th><th>Status</th><th></th></tr></thead><tbody>{state.budgets.map((item) => <tr key={item.id}><td><strong>{item.name}</strong>{item.exchangeRate && item.currency !== state.trip.budgetCurrency && <small>Taxa informada: 1 {item.currency} = {item.exchangeRate} {item.exchangeCurrency || '—'}</small>}</td><td>{item.destination || '—'}<small>{item.category || 'Sem categoria'}</small></td><td>{item.traveler || 'Compartilhado'}</td><td>{currency(item.estimated, item.currency)}</td><td>{currency(item.actual, item.currency)}</td><td><span className={`badge ${item.status === 'Pago' ? 'good' : 'pending'}`}>{item.status || 'Pendente'}</span></td><td><div className="row-actions"><button className="tiny-btn" aria-label={`Editar ${item.name}`} onClick={() => openForm('budget', item)}><Icon name="edit" size={14} /></button><button className="tiny-btn danger-text" aria-label={`Remover ${item.name}`} onClick={() => removeItem('budgets', item.id)}><Icon name="trash" size={14} /></button></div></td></tr>)}</tbody></table></div> : <Empty icon="wallet" title="Seu orçamento começa aqui" text="Registre custos previstos e realizados por destino, categoria e viajante." />}
    </section>;
  };

  const renderReservations = () => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">CONFIRMAÇÕES</p><h2>Reservas</h2><p className="muted">Passagens, ingressos e confirmações relacionadas aos destinos.</p></div><button className="button primary" onClick={() => openForm('reservation')}><Icon name="plus" /> Adicionar reserva</button></div>
    {state.reservations.length ? <div className="record-grid">{state.reservations.map((item) => <RecordCard key={item.id} item={item} icon="ticket" onEdit={() => openForm('reservation', item)} onDelete={() => removeItem('reservations', item.id)}><span>{item.type || 'Reserva'}{item.destination && ` · ${item.destination}`}</span><span>{fmtDate(item.date)}{item.endDate && ` – ${fmtDate(item.endDate)}`}</span>{item.price && <span>{currency(item.price, item.currency)}</span>}<span className={`badge ${item.status === 'Reservado' ? 'good' : 'pending'}`}>{item.status || 'A decidir'}</span>{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir comprovante / link</a>}{item.notes && <p>{item.notes}</p>}</RecordCard>)}</div> : <Empty icon="ticket" title="Nenhuma reserva cadastrada" text="Hospedagens são gerenciadas na área de estadias; passagens e ingressos ficam aqui." />}
    <h3 className="subheading">Trechos de transporte</h3><p className="muted">Reservas de transporte permanecem vinculadas aos trechos registrados.</p><div className="destination-chips">{state.transports.map((item) => <span className="destination-chip" key={item.id}>{item.from} → {item.to}<small>{item.status || 'Não confirmado'}</small></span>)}{!state.transports.length && <span className="muted">Nenhum trecho associado ainda.</span>}</div>
  </section>;

  const renderChecklists = () => <div className="checklist-grid">
    <Checklist title="Pré-viagem" description="Tarefas para preparar a viagem." tasks={state.prepTasks} onAdd={() => addTask('prepTasks')} onToggle={(id, change) => updateChecklist('prepTasks', id, typeof change === 'boolean' ? { done: change } : change)} onDelete={(id) => deleteTask('prepTasks', id)} />
    <Checklist title="Bagagem" description="Itens para conferir antes de sair." tasks={state.packingTasks} onAdd={() => addTask('packingTasks')} onToggle={(id, change) => updateChecklist('packingTasks', id, typeof change === 'boolean' ? { done: change } : change)} onDelete={(id) => deleteTask('packingTasks', id)} />
  </div>;

  const renderDocuments = () => <section className="panel content-panel">
    <div className="section-top"><div><p className="eyebrow">ARQUIVOS E INFORMAÇÕES</p><h2>Documentos e notas</h2><p className="muted">Guarde links úteis, confirmações, seguro e contatos de emergência.</p></div><button className="button primary" onClick={() => openForm('document')}><Icon name="plus" /> Adicionar nota</button></div>
    <div className="alert info-alert"><Icon name="info" /><span>Adicione apenas links de arquivos que você controla. Não inclua senhas, credenciais ou números completos de cartão. O app não faz upload de arquivos.</span></div>
    {state.documents.length ? <div className="record-grid">{state.documents.map((item) => <RecordCard key={item.id} item={item} icon="file" onEdit={() => openForm('document', item)} onDelete={() => removeItem('documents', item.id)}><span>{item.type || 'Nota'}{item.related && ` · ${item.related}`}</span>{item.link && <a href={item.link} target="_blank" rel="noreferrer">Abrir link</a>}{item.notes && <p>{item.notes}</p>}</RecordCard>)}</div> : <Empty icon="file" title="Nenhum documento ou nota" text="Inclua referências úteis sem armazenar dados sensíveis." />}
  </section>;

  const renderItineraryPage = () => <Itinerary state={state} onAdd={(date, city) => openForm('activity', null, { date, city })} onEdit={(item) => openForm('activity', item)} onDelete={(id) => removeItem('activities', id)} onMove={moveActivity} onNoteChange={(date, note) => setState((current) => ({ ...current, dayNotes: { ...current.dayNotes, [date]: note } }))} />;

  const content = {
    overview: renderOverview,
    schedule: renderSchedule,
    itinerary: renderItineraryPage,
    places: renderPlaces,
    stays: renderStays,
    transport: renderTransport,
    budget: renderBudget,
    reservations: renderReservations,
    checklists: renderChecklists,
    documents: renderDocuments,
  }[page]?.();
  const activeNav = navItems.find((item) => item.id === page);
  const activeCloudTrip = cloudTrips.find((trip) => trip.id === cloudTripId);
  const isTripOwner = activeCloudTrip?.owner_id === authSession?.user?.id;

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
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark">r</div><div><strong>rota</strong><small>PLANEJADOR DE VIAGENS</small></div></div>
      {cloudReady && authSession
        ? <button className="trip-switcher" type="button" onClick={() => setTripManagerOpen(true)} aria-label={`Gerenciar viagens. Atual: ${state.trip.name}`}>
          <span className="trip-avatar">{state.trip.name.slice(0, 1).toUpperCase()}</span><div><small>SUA VIAGEM</small><strong>{state.trip.name}</strong></div><span className="switch-chevron">⌄</span>
        </button>
        : <div className="trip-switcher"><span className="trip-avatar">{state.trip.name.slice(0, 1).toUpperCase()}</span><div><small>SUA VIAGEM</small><strong>{state.trip.name}</strong></div></div>}
      <p className="nav-caption">PLANEJAMENTO</p><NavContent page={page} onSelect={(nextPage) => { setPage(nextPage); setMobileNav(false); }} />
      <div className="sidebar-bottom">
        <div className="local-save"><span className="save-dot" /><div><strong>{cloudReady ? 'Salvo na viagem compartilhada' : 'Salvo neste dispositivo'}</strong><small>{cloudReady ? 'Atualizações em tempo real' : cloudConfigured ? 'Modo local neste navegador' : 'Supabase não configurado'}</small></div></div>
        <div className="profile"><span className="profile-avatar">{authSession?.user?.email?.slice(0, 1).toUpperCase() || 'V'}</span><div><strong>{authSession?.user?.email || 'Viajante'}</strong><small>{cloudReady ? (isTripOwner ? 'Proprietário da viagem' : 'Membro da viagem') : 'Planejamento local'}</small></div>
          {cloudReady && isTripOwner && <button className="icon-btn" title="Convidar colaborador" aria-label="Convidar colaborador" onClick={() => setInviteModal(true)}><Icon name="users" size={17} /></button>}
          {authSession && <button className="icon-btn" title="Sair da conta" aria-label="Sair da conta" onClick={signOut}><Icon name="logout" size={17} /></button>}
          {!authSession && cloudConfigured && guestMode && <button className="small-primary" onClick={() => setGuestMode(false)}>Entrar</button>}
        </div>
      </div>
    </aside>
    {mobileNav && <button className="mobile-backdrop" aria-label="Fechar menu" onClick={() => setMobileNav(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="menu-toggle icon-btn" aria-label="Abrir navegação" onClick={() => setMobileNav(true)}><span className="hamburger" /></button><div className="breadcrumbs">{cloudReady ? <button className="breadcrumb-action" onClick={() => setTripManagerOpen(true)}>Minhas viagens</button> : <span>Minhas viagens</span>}<span>›</span><strong>{state.trip.name}</strong><span>›</span><b>{activeNav?.label}</b></div><div className="topbar-actions"><span className="save-status"><i /> {cloudReady ? syncConflict ? 'Conflito de edição' : cloudError ? 'Sincronização pendente' : notice || 'Compartilhado em tempo real' : notice || 'Salvo neste dispositivo'}</span><button className="button secondary print-button" onClick={exportPdf}><Icon name="download" size={16} /> Exportar PDF</button></div></header>
      <div className="page-content">
        {cloudError && <div className="alert warning cloud-alert" role="status"><Icon name="info" /><div><strong>Sincronização indisponível</strong><p>{cloudError}</p><button className="button secondary" onClick={retryCloudSave}>Tentar sincronizar novamente</button></div></div>}
        {syncConflict && <div className="alert warning cloud-alert conflict-banner" role="alert"><Icon name="info" /><div><strong>Outra pessoa salvou alterações nesta viagem.</strong><p>Para evitar sobrescrever os dados, suas mudanças ficaram preservadas neste navegador. Baixe uma cópia antes de recarregar a versão compartilhada.</p><div className="conflict-actions"><button className="button secondary" onClick={downloadConflictCopy}>Baixar minha cópia</button><button className="button primary" onClick={reloadSharedTrip}>Recarregar versão compartilhada</button></div></div></div>}
        {page !== 'overview' && <div className="page-heading"><div><p className="eyebrow">{page === 'schedule' ? 'DATAS E DESTINOS' : 'SUA VIAGEM'}</p><h1>{activeNav?.label}</h1></div><div className="heading-date"><Icon name="calendar" size={16} /> {fmtDate(state.trip.startDate, { day: '2-digit', month: 'short', year: 'numeric' })} – {fmtDate(tripEnd, { day: '2-digit', month: 'short', year: 'numeric' })}</div></div>}
        {content}
        <footer className="app-footer"><span>{cloudReady ? 'Rota · viagem compartilhada via Supabase.' : 'Rota · seus planos ficam neste dispositivo.'}</span><button onClick={() => addNotice('Consulte o README para detalhes de armazenamento e configuração.')}>Sobre armazenamento e serviços externos</button></footer>
      </div>
    </main>
    {modal && modal.kind !== 'newStop' && <FormModal modal={modal} onClose={() => setModal(null)} onSave={modal.kind === 'stop' ? saveStop : saveForm} />}
    {modal?.kind === 'newStop' && <FormModal modal={modal} onClose={() => setModal(null)} onSave={saveNewStop} />}
    {allocation && <AllocationModal allocation={allocation} stops={state.stops} desiredEnd={desiredEnd} onClose={() => { setAllocation(null); setDesiredEnd(''); setTotalDaysDraft(String(state.trip.totalDays)); }} onApply={applyAllocation} />}
    {inviteModal && <InviteDialog tripId={cloudTripId} onClose={() => setInviteModal(false)} />}
    {tripManagerOpen && <TripManagerDialog
      trips={cloudTrips}
      activeTripId={cloudTripId}
      userId={authSession?.user?.id}
      inviteToken={inviteTokenInUrl}
      blockedReason={tripChangeBlockReason()}
      onClose={() => setTripManagerOpen(false)}
      onSelectTrip={switchSharedTrip}
      onCreate={createSharedTrip}
      onAcceptInvite={acceptInvite}
      onDeleteTrip={deleteSharedTrip}
    />}
  </div>;
}

function RecordCard({ item, icon, onEdit, onDelete, extra, children }) {
  return <article className="record-card"><div className="record-card-top"><span className="record-icon"><Icon name={icon} /></span><div className="record-title"><h3>{item.name}</h3>{item.priority && <small>Prioridade {item.priority.toLowerCase()}</small>}</div><div className="record-tools">{extra}<button className="icon-btn" aria-label={`Editar ${item.name}`} onClick={onEdit}><Icon name="edit" size={16} /></button><button className="icon-btn danger-text" aria-label={`Remover ${item.name}`} onClick={onDelete}><Icon name="trash" size={16} /></button></div></div><div className="record-content">{children}</div></article>;
}

function LoadingPage({ message, error, onRetry, onSignOut }) {
  return <main className="auth-page"><section className="auth-card"><div className="brand auth-brand"><div className="brand-mark">r</div><div><strong>rota</strong><small>PLANEJADOR DE VIAGENS</small></div></div><p className="eyebrow">SUPABASE</p><h1>{message}</h1>{error && <p className="auth-error" role="alert">{error}</p>}{onRetry && <button className="button primary auth-submit" onClick={onRetry}>Tentar novamente</button>}{onSignOut && <button className="auth-switch" onClick={onSignOut}>Sair da conta</button>}</section></main>;
}

function TripWorkspaceSetup({ email, localState, inviteToken, error, onCreate, onAcceptInvite, onRetry, onSignOut }) {
  const [name, setName] = useState('Minha viagem');
  const [importLocal, setImportLocal] = useState(false);
  const [token, setToken] = useState(inviteToken || '');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');

  const createTrip = async (event) => {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    try { await onCreate(name, importLocal); }
    catch (createError) { setActionError(createError.message || 'Não foi possível criar a viagem.'); }
    finally { setBusy(false); }
  };
  const accept = async (event) => {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    setMessage('');
    try {
      await onAcceptInvite(token);
      setMessage('Convite aceito. Abrindo a viagem compartilhada...');
    } catch (inviteError) {
      setActionError(inviteError.message || 'Não foi possível aceitar o convite.');
    } finally { setBusy(false); }
  };

  return <main className="auth-page"><section className="auth-card workspace-setup">
    <div className="brand auth-brand"><div className="brand-mark">r</div><div><strong>rota</strong><small>PLANEJADOR DE VIAGENS</small></div></div>
    <p className="eyebrow">CONTA CONECTADA</p><h1>Configure sua viagem compartilhada</h1>
    <p className="muted">Conectado como <strong>{email}</strong>. Crie uma viagem ou aceite um convite para acessar o mesmo cronograma em tempo real.</p>
    {inviteToken && <div className="auth-message">Encontramos um convite neste link. Entre com o email convidado e confirme sua conta para aceitá-lo.</div>}
    <form className="auth-form" onSubmit={accept}>
      <label className="field"><span>Token do convite</span><input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Cole o token ou abra o link recebido" required /></label>
      <button className="button secondary auth-submit" type="submit" disabled={busy}>Aceitar convite</button>
    </form>
    <div className="setup-divider"><span>ou crie uma nova viagem</span></div>
    <form className="auth-form" onSubmit={createTrip}>
      <label className="field"><span>Nome da viagem</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required /></label>
      <label className="import-choice"><input type="checkbox" checked={importLocal} onChange={(event) => setImportLocal(event.target.checked)} /><span><strong>Importar minha cópia local</strong><small>Importa os dados atuais deste navegador, incluindo os dados demonstrativos, para a nova viagem compartilhada.</small></span></label>
      <button className="button primary auth-submit" type="submit" disabled={busy}>{busy ? 'Criando...' : 'Criar viagem compartilhada'}</button>
    </form>
    {(actionError || error) && <p className="auth-error" role="alert">{actionError || error}</p>}
    {message && <p className="auth-message" role="status">{message}</p>}
    {error && <button className="auth-switch" onClick={onRetry}>Tentar carregar de novo</button>}
    <button className="auth-switch" onClick={onSignOut}>Sair da conta</button>
  </section></main>;
}

function TripManagerDialog({ trips, activeTripId, userId, inviteToken, blockedReason, onClose, onSelectTrip, onCreate, onAcceptInvite, onDeleteTrip }) {
  const [name, setName] = useState('Minha viagem');
  const [importLocal, setImportLocal] = useState(false);
  const [token, setToken] = useState(inviteToken || '');
  const [busy, setBusy] = useState(false);
  const [deletingTripId, setDeletingTripId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');

  const createTrip = async (event) => {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    let completed = false;
    try {
      await onCreate(name, importLocal);
      completed = true;
    } catch (error) { setActionError(error.message || 'Não foi possível criar a viagem.'); }
    finally { if (!completed) setBusy(false); }
  };
  const acceptInvite = async (event) => {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    setMessage('');
    let completed = false;
    try {
      await onAcceptInvite(token);
      completed = true;
    } catch (error) { setActionError(error.message || 'Não foi possível aceitar o convite.'); }
    finally { if (!completed) setBusy(false); }
  };
  const selectTrip = (tripId) => {
    setActionError('');
    const error = onSelectTrip(tripId);
    if (error) setActionError(error);
  };
  const deleteTrip = async (trip) => {
    const confirmed = window.confirm(`Excluir permanentemente "${trip.name}"? Todos os dados, membros e convites serão removidos. Esta ação não pode ser desfeita.`);
    if (!confirmed) return;
    setDeletingTripId(trip.id);
    setActionError('');
    setMessage('');
    let activeTripDeleted = false;
    try {
      activeTripDeleted = await onDeleteTrip(trip.id);
      if (!activeTripDeleted) setMessage(`A viagem “${trip.name}” foi excluída.`);
    } catch (error) {
      setActionError(error.message || 'Não foi possível excluir a viagem.');
    } finally { if (!activeTripDeleted) setDeletingTripId(null); }
  };

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal trip-manager-modal" role="dialog" aria-modal="true" aria-labelledby="trip-manager-title">
      <header className="modal-head"><div><p className="eyebrow">CONTA COMPARTILHADA</p><h2 id="trip-manager-title">Minhas viagens</h2></div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header>
      <p className="muted">Trocar de viagem não remove seu acesso nem altera os dados. Só o proprietário pode excluir uma viagem.</p>
      {blockedReason && <div className="alert warning trip-manager-warning" role="status"><Icon name="info" /><span>{blockedReason} Troca, criação e aceite de convite aguardam a sincronização; apagar outra viagem não altera esta edição.</span></div>}
      <div className="managed-trips" aria-label="Viagens às quais sua conta tem acesso">
        {trips.length ? trips.map((trip) => {
          const isActive = trip.id === activeTripId;
          const isOwner = trip.owner_id === userId;
          return <article className={`managed-trip ${isActive ? 'managed-trip-active' : ''}`} key={trip.id}>
            <div className="managed-trip-info"><strong>{trip.name}</strong><small>{isOwner ? 'Proprietário' : 'Membro'}{isActive ? ' · aberta' : ''}</small></div>
            <div className="managed-trip-actions">
              <button className="button secondary" type="button" disabled={busy || Boolean(deletingTripId) || isActive} onClick={() => selectTrip(trip.id)}>{isActive ? 'Aberta' : 'Abrir'}</button>
              {isOwner && <button className="button secondary danger-button" type="button" disabled={busy || Boolean(deletingTripId)} onClick={() => deleteTrip(trip)}>{deletingTripId === trip.id ? 'Excluindo...' : 'Excluir'}</button>}
            </div>
          </article>;
        }) : <p className="empty-managed-trips">Sua conta ainda não tem viagens compartilhadas.</p>}
      </div>
      <div className="trip-manager-forms">
        <form className="auth-form" onSubmit={acceptInvite}>
          <p className="eyebrow">ENTRAR EM UMA VIAGEM</p>
          <label className="field"><span>Token do convite</span><input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Cole o token ou abra o link recebido" required /></label>
          <button className="button secondary auth-submit" type="submit" disabled={busy || Boolean(deletingTripId)}>{busy ? 'Aceitando...' : 'Aceitar convite'}</button>
        </form>
        <form className="auth-form" onSubmit={createTrip}>
          <p className="eyebrow">CRIAR OUTRA VIAGEM</p>
          <label className="field"><span>Nome da viagem</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required /></label>
          <label className="import-choice"><input type="checkbox" checked={importLocal} onChange={(event) => setImportLocal(event.target.checked)} /><span><strong>Importar minha cópia local</strong><small>Importa apenas os dados locais deste navegador para a nova viagem.</small></span></label>
          <button className="button primary auth-submit" type="submit" disabled={busy || Boolean(deletingTripId)}>{busy ? 'Criando...' : 'Criar viagem compartilhada'}</button>
        </form>
      </div>
      {(actionError || message) && <p className={actionError ? 'auth-error' : 'auth-message'} role={actionError ? 'alert' : 'status'}>{actionError || message}</p>}
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Fechar</button></div>
    </section>
  </div>;
}

function InviteDialog({ tripId, onClose }) {
  const [email, setEmail] = useState('');
  const [inviteUrl, setInviteUrl] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const createInvite = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    setInviteUrl('');
    try {
      const { data, error: inviteError } = await supabase.rpc('create_trip_invite', { p_trip_id: tripId, p_email: email.trim() });
      if (inviteError) throw inviteError;
      const url = new URL(window.location.href);
      url.searchParams.set('invite', data.token);
      url.hash = '';
      setInviteUrl(url.toString());
      setExpiresAt(new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(data.expires_at)));
      try {
        await navigator.clipboard.writeText(url.toString());
        setMessage('Link criado e copiado. Envie-o à pessoa convidada; o link expira em 7 dias e só pode ser usado uma vez.');
      } catch {
        setMessage('Link criado. Copie-o manualmente e envie à pessoa convidada; o link expira em 7 dias e só pode ser usado uma vez.');
      }
    } catch (inviteError) {
      setError(inviteError.message || 'Não foi possível criar o convite.');
    } finally { setBusy(false); }
  };

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal invite-modal" role="dialog" aria-modal="true" aria-labelledby="invite-title">
      <header className="modal-head"><div><p className="eyebrow">COLABORAÇÃO</p><h2 id="invite-title">Convidar para a viagem</h2></div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header>
      <p className="muted">O convite fica vinculado ao email informado. A pessoa precisa criar uma conta, confirmar o email e abrir este link para entrar.</p>
      <form className="auth-form" onSubmit={createInvite}>
        <label className="field"><span>Email da pessoa convidada</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Criando link...' : 'Criar convite'}</button>
      </form>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {message && <p className="auth-message" role="status">{message}</p>}
      {inviteUrl && <label className="field invite-link-field"><span>Link do convite · expira {expiresAt}</span><textarea rows={3} readOnly value={inviteUrl} onFocus={(event) => event.target.select()} /></label>}
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Fechar</button></div>
    </section>
  </div>;
}

function Stat({ label, value, icon, sub }) {
  return <article className="panel stat-card"><div className="stat-icon"><Icon name={icon} /></div><div><span className="muted">{label}</span><strong>{value}</strong><small>{sub}</small></div></article>;
}

function NavContent({ page, onSelect }) {
  return <nav className="nav-list" aria-label="Áreas da viagem">
    {navItems.map((item) => <button key={item.id} className={`nav-link ${page === item.id ? 'active' : ''}`} onClick={() => onSelect(item.id)}><Icon name={item.icon} size={17} /><span>{item.label}</span></button>)}
  </nav>;
}

function Empty({ icon, title, text }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name={icon} size={22} /></span><strong>{title}</strong><p>{text}</p></div>;
}

function Checklist({ title, description, tasks, onAdd, onToggle, onDelete }) {
  const complete = tasks.filter((task) => task.done).length;
  return <section className="panel checklist-panel"><div className="section-top"><div><p className="eyebrow">LISTA DE CONFERÊNCIA</p><h2>{title}</h2><p className="muted">{description}</p></div><button className="button secondary" onClick={onAdd}><Icon name="plus" /> Adicionar</button></div><div className="progress-line"><span style={{ width: `${tasks.length ? complete / tasks.length * 100 : 0}%` }} /></div><p className="progress-caption">{complete} de {tasks.length} concluídas</p><div className="task-list">{tasks.map((task) => <label className={`task-row ${task.done ? 'task-done' : ''}`} key={task.id}><input type="checkbox" checked={task.done} onChange={(event) => onToggle(task.id, event.target.checked)} /><span className="task-text">{task.text}<small>{task.category}</small></span><button type="button" className="icon-btn" aria-label={`Editar tarefa ${task.text}`} onClick={(event) => { event.preventDefault(); const text = window.prompt('Editar tarefa', task.text); if (text?.trim()) onToggle(task.id, { text: text.trim() }); }}><Icon name="edit" size={14} /></button><button type="button" className="icon-btn danger-text" aria-label={`Remover tarefa ${task.text}`} onClick={(event) => { event.preventDefault(); onDelete(task.id); }}><Icon name="trash" size={15} /></button></label>)}</div></section>;
}

function Itinerary({ state, onAdd, onEdit, onDelete, onMove, onNoteChange }) {
  const [selected, setSelected] = useState('');
  const [monthOffset, setMonthOffset] = useState(0);
  const dates = useMemo(() => {
    const start = new Date(`${state.trip.startDate}T12:00:00`);
    start.setMonth(start.getMonth() + monthOffset);
    const first = new Date(start.getFullYear(), start.getMonth(), 1, 12);
    const last = new Date(start.getFullYear(), start.getMonth() + 1, 0, 12);
    const mondayOffset = (first.getDay() + 6) % 7;
    const rows = [];
    for (let cursor = 0; cursor < mondayOffset; cursor++) rows.push(null);
    for (let day = 1; day <= last.getDate(); day++) rows.push(`${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    return { rows, label: new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(first), year: first.getFullYear(), month: first.getMonth() };
  }, [state.trip.startDate, monthOffset]);
  const currentDate = selected || state.trip.startDate;
  const destination = useMemo(() => {
    return sortStopsByDate(getStopDateRanges(state.stops, state.trip.startDate))
      .find((stop) => stop.type !== 'flight' && currentDate >= stop.startDate && currentDate <= stop.endDate) || null;
  }, [state.stops, state.trip.startDate, currentDate]);
  const activities = state.activities
    .filter((item) => item.date === currentDate)
    .sort((first, second) => (first.order ?? Number.MAX_SAFE_INTEGER) - (second.order ?? Number.MAX_SAFE_INTEGER) || (first.time || '').localeCompare(second.time || '') || first.name.localeCompare(second.name, 'pt-BR'));
  return <div className="itinerary-layout"><section className="panel calendar-panel"><div className="section-top"><div><p className="eyebrow">CALENDÁRIO MENSAL</p><h2>{dates.label}</h2></div><div className="calendar-nav"><button className="tiny-btn" onClick={() => setMonthOffset((value) => value - 1)} aria-label="Mês anterior">‹</button><button className="tiny-btn" onClick={() => setMonthOffset((value) => value + 1)} aria-label="Próximo mês">›</button></div></div><div className="calendar-grid">{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label) => <span className="weekday" key={label}>{label}</span>)}{dates.rows.map((date, index) => <button key={date || `blank-${index}`} disabled={!date} className={`calendar-day ${date === currentDate ? 'selected-day' : ''} ${date && (date < state.trip.startDate || date > addDays(state.trip.startDate, state.trip.totalDays - 1)) ? 'outside-trip' : ''}`} onClick={() => date && setSelected(date)}>{date ? Number(date.slice(-2)) : ''}{date && state.activities.some((item) => item.date === date) && <i />}</button>)}</div><div className="calendar-legend"><span><i className="calendar-dot" /> Dia selecionado</span><span>• Atividades salvas</span></div></section>
    <section className="panel day-panel"><div className="section-top"><div><p className="eyebrow">DETALHES DO DIA</p><h2>{fmtDate(currentDate, { weekday: 'long', day: '2-digit', month: 'long' })}</h2><p className="muted">{destination ? `${destination.city || destination.name} · Dia da viagem ${dayDiff(state.trip.startDate, currentDate)}` : 'Data fora do cronograma atual'}</p></div><button className="button primary" onClick={() => onAdd(currentDate, destination?.city || '')}><Icon name="plus" /> Adicionar atividade</button></div>
      <div className="day-activities">{activities.length ? activities.map((item, index) => <article className="day-activity" key={item.id}><span className="activity-time">{item.time || '—'}</span><div className="activity-card"><div><strong>{item.name}</strong><small>{item.category || 'Atividade'} · {item.city || destination?.city || 'Destino não informado'}</small></div><div className="record-tools"><button className="icon-btn" aria-label={`Mover ${item.name} para cima`} onClick={() => onMove(item.id, -1, activities)} disabled={index === 0}>↑</button><button className="icon-btn" aria-label={`Mover ${item.name} para baixo`} onClick={() => onMove(item.id, 1, activities)} disabled={index === activities.length - 1}>↓</button><button className="icon-btn" aria-label={`Editar ${item.name}`} onClick={() => onEdit(item)}><Icon name="edit" size={15} /></button><button className="icon-btn danger-text" aria-label={`Remover ${item.name}`} onClick={() => onDelete(item.id)}><Icon name="trash" size={15} /></button></div>{item.notes && <p>{item.notes}</p>}</div></article>) : <Empty icon="calendar" title="Dia sem atividades" text="Adicione passeios, refeições e notas de deslocamento para este dia." />}</div>
      <label className="field transport-note"><span>Notas de transporte do dia</span><textarea rows={3} value={state.dayNotes?.[currentDate] || ''} onChange={(event) => onNoteChange(currentDate, event.target.value)} placeholder="Registre conexões, pontos de encontro e observações..." /></label>
    </section></div>;
}

function AllocationModal({ allocation, stops, desiredEnd, onClose, onApply }) {
  const [transfers, setTransfers] = useState({});
  const eligible = stops.filter((stop) => stop.id !== allocation.stopId && stop.days > 1);
  const title = allocation.mode === 'date' ? 'Ajustar etapas para a nova data' : allocation.mode === 'add' ? 'Redistribuir dias para a nova etapa' : 'Realocar um dia';
  const required = allocation.mode === 'date' ? allocation.delta : allocation.mode === 'add' ? allocation.amount : 1;
  const selectedTotal = Object.values(transfers).reduce((sum, value) => sum + (Number(value) || 0), 0);
  const capacity = eligible.reduce((sum, stop) => sum + stop.days - 1, 0);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal allocation-modal" role="dialog" aria-modal="true" aria-labelledby="allocation-title"><header className="modal-head"><div><p className="eyebrow">CONFIRME A DISTRIBUIÇÃO</p><h2 id="allocation-title">{title}</h2></div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header><p className="muted">{allocation.mode === 'date' ? `A nova data final (${fmtDate(desiredEnd, { day: '2-digit', month: 'long', year: 'numeric' })}) exige liberar ${required} dia(s). Escolha de quais etapas retirar dias; seus outros dados serão preservados.` : `Não há saldo livre suficiente. Escolha explicitamente de quais etapas retirar ${required} dia(s).`}</p>
      {allocation.mode === 'add' && <div className="transfer-target">Nova etapa: <strong>{allocation.pending.name}</strong> · {allocation.pending.days} dias</div>}
      <div className="donor-list">{eligible.map((stop) => <label className={`donor-option ${Number(transfers[stop.id]) ? 'donor-selected' : ''}`} key={stop.id}><span>{stop.type === 'flight' ? <Icon name="plane" size={14} /> : <FlagIcon country={stop.country} size={16} />}</span><strong>{stop.name}</strong><small>{stop.days} → {stop.days - (Number(transfers[stop.id]) || 0)} dias</small><input type="number" aria-label={`Dias a retirar de ${stop.name}`} min="0" max={stop.days - 1} value={transfers[stop.id] || 0} onChange={(event) => setTransfers((current) => ({ ...current, [stop.id]: Math.min(stop.days - 1, Math.max(0, Number(event.target.value) || 0)) }))} /></label>)}</div>
      {capacity < required ? <p className="alert warning">As etapas não têm dias suficientes para esta alteração sem ficarem abaixo de um dia.</p> : <p className={`transfer-total ${selectedTotal === required ? 'transfer-valid' : ''}`}>Selecionados: {selectedTotal} de {required} dias</p>}
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Cancelar</button><button className="button primary" disabled={selectedTotal !== required || capacity < required} onClick={() => onApply(transfers)}>Confirmar realocação</button></div>
    </section></div>;
}

export default App;
