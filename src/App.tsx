import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  CloudRain,
  Droplets,
  Leaf,
  LogOut,
  Map as MapIcon,
  Megaphone,
  ShieldCheck,
  Truck,
  Wrench,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebase';
import { ADMIN_EMAIL, FALLBACK_WEATHER } from './data/karachiData';
import { COPY, NAV_ITEMS } from './i18n';
import {
  fetchKarachiWeather,
  updateGlobalRainAlert,
} from './services/civicService';
import {
  KARACHI_TOWNS,
  type AppSettingDoc,
  type ComplaintDoc,
  type Language,
  type ModuleId,
  type TankerRequestDoc,
  type WeatherState,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WeatherModule } from './components/WeatherModule';
import { AvailabilityModule } from './components/AvailabilityModule';
import { LeakageModule } from './components/LeakageModule';
import { FloodMapModule } from './components/FloodMapModule';
import { TankerModule } from './components/TankerModule';
import { CommunityModule } from './components/CommunityModule';
import { ConservationModule } from './components/ConservationModule';
import { AdminModule } from './components/AdminModule';

const NAV_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
  weather: CloudRain,
  availability: Droplets,
  leakage: Wrench,
  flood: MapIcon,
  tanker: Truck,
  community: Megaphone,
  conservation: Leaf,
  admin: ShieldCheck,
};

function PaaniAlertShell() {
  const [activeModule, setActiveModule] = useState<ModuleId>(() => {
    const ticket = new URLSearchParams(window.location.search).get('ticket');
    return ticket ? 'leakage' : 'weather';
  });
  const [initialTicketId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('ticket')
  );
  const [selectedTown, setSelectedTown] = useState<string>('All Karachi');
  const [lang, setLang] = useState<Language>('en');
  const [prefilledCoords, setPrefilledCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);

  const [weather, setWeather] = useState<WeatherState>(FALLBACK_WEATHER);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [complaints, setComplaints] = useState<ComplaintDoc[]>([]);
  const [complaintsLoading, setComplaintsLoading] = useState(true);
  const [tankerRequests, setTankerRequests] = useState<TankerRequestDoc[]>([]);

  const [rainSetting, setRainSetting] = useState<AppSettingDoc>({
    heavyRainAlert: false,
    alertMessage: '',
    updatedBy: '',
    updatedAt: null,
  });
  const [alertUpdating, setAlertUpdating] = useState(false);

  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);

  const notify = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3600);
  }, []);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return user.email?.toLowerCase() === ADMIN_EMAIL || isAdminDoc;
  }, [user, isAdminDoc]);

  const refreshWeather = useCallback(async () => {
    setWeatherLoading(true);
    const data = await fetchKarachiWeather();
    setWeather(data);
    setWeatherLoading(false);
  }, []);

  // Boot connection check + live weather
  useEffect(() => {
    testConnection();
    refreshWeather();
  }, [refreshWeather]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Optional admin role lookup doc
  useEffect(() => {
    if (!authReady || !user) {
      setIsAdminDoc(false);
      return;
    }
    const adminRef = doc(db, 'admins', user.uid);
    const unsubscribe = onSnapshot(
      adminRef,
      (snap) => {
        setIsAdminDoc(snap.exists());
      },
      () => {
        setIsAdminDoc(false);
      }
    );
    return unsubscribe;
  }, [authReady, user]);

  // Public global rain alert setting
  useEffect(() => {
    const settingRef = doc(db, 'appSettings', 'global');
    const unsubscribe = onSnapshot(
      settingRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setRainSetting({
            heavyRainAlert: Boolean(data.heavyRainAlert),
            alertMessage: typeof data.alertMessage === 'string' ? data.alertMessage : '',
            updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
            updatedAt: data.updatedAt ?? null,
          });
        }
      },
      (error) => {
        if (error.message.includes('Missing or insufficient permissions')) {
          console.warn('Alert setting listener skipped:', error.message);
        }
      }
    );
    return unsubscribe;
  }, []);

  // Public non-PII civic complaints feed (bounded limit, sorted client-side)
  useEffect(() => {
    const path = 'complaints';
    const q = query(collection(db, path), where('isPublic', '==', true), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs: ComplaintDoc[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            ticketId: String(data.ticketId || docSnap.id),
            category: data.category,
            town: data.town,
            location: String(data.location || ''),
            description: String(data.description || ''),
            lat: Number(data.lat ?? 24.8607),
            lng: Number(data.lng ?? 67.0011),
            severity: data.severity || 'Medium',
            status: data.status || 'Pending',
            upvotes: Number(data.upvotes ?? 1),
            verifications: Number(data.verifications ?? 1),
            hasPhoto: Boolean(data.hasPhoto),
            isPublic: Boolean(data.isPublic),
            reporterUid: String(data.reporterUid || ''),
            reporterLabel: String(data.reporterLabel || 'Citizen'),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        docs.sort((a, b) => {
          const timeA = a.createdAt?.toMillis?.() ?? 0;
          const timeB = b.createdAt?.toMillis?.() ?? 0;
          return timeB - timeA;
        });
        setComplaints(docs);
        setComplaintsLoading(false);
      },
      (error) => {
        setComplaintsLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, []);

  // Private PII-isolated tanker requests (scoped by uid unless admin)
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !user?.emailVerified) {
      setTankerRequests([]);
      return;
    }
    const path = 'tankerRequests';
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('requesterUid', '==', uid), limit(50));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs: TankerRequestDoc[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            tokenCode: String(data.tokenCode || docSnap.id),
            provider: String(data.provider || ''),
            capacity: data.capacity,
            town: data.town,
            phone: String(data.phone || ''),
            address: String(data.address || ''),
            status: data.status || 'Requested',
            requesterUid: String(data.requesterUid || ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        docs.sort((a, b) => {
          const timeA = a.createdAt?.toMillis?.() ?? 0;
          const timeB = b.createdAt?.toMillis?.() ?? 0;
          return timeB - timeA;
        });
        setTankerRequests(docs);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [authReady, uid, user?.emailVerified, isAdmin]);

  async function handleSignIn() {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in successfully.');
    } catch (error) {
      console.error('Sign-in failed:', error);
      notify('Sign-in was cancelled or blocked. Please allow the popup and try again.', 'error');
    }
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
      notify('Signed out.');
    } catch {
      notify('Unable to sign out right now.', 'error');
    }
  }

  async function handleToggleRainAlert() {
    if (!user || !isAdmin) return;
    setAlertUpdating(true);
    try {
      const next = !rainSetting.heavyRainAlert;
      await updateGlobalRainAlert(
        user,
        next,
        next ? COPY.en.heavyRainDefault : ''
      );
      notify(next ? 'Heavy rain warning published to all users.' : 'Heavy rain warning cleared.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update rain warning.', 'error');
    } finally {
      setAlertUpdating(false);
    }
  }

  function handlePickMapLocation(coords: { lat: number; lng: number }) {
    setPrefilledCoords(coords);
    setActiveModule('leakage');
    notify(`Coordinates ${coords.lat}, ${coords.lng} copied to leakage report.`);
  }

  const pendingCount = useMemo(
    () => complaints.filter((c) => c.status === 'Pending').length,
    [complaints]
  );

  const copy = COPY[lang];
  const activeNavLabel =
    NAV_ITEMS.find((item) => item.id === activeModule)?.[lang === 'en' ? 'labelEn' : 'labelUr'] ||
    copy.appTitle;

  return (
    <div className="min-h-screen flex bg-[#f4f6f9] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[#0c2336] text-white z-30">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="text-lg font-semibold tracking-tight whitespace-nowrap">
            {copy.appTitle}
          </div>
          <div className="text-xs text-sky-200/80 mt-0.5">Karachi Water & Rain</div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Modules">
          {NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.id];
            const active = activeModule === item.id;
            const count =
              item.id === 'community'
                ? complaints.length
                : item.id === 'admin'
                ? pendingCount
                : null;
            return (
              <button
                key={item.id}
                onClick={() => setActiveModule(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm cursor-pointer ${
                  active
                    ? 'bg-white text-[#0c2336] font-semibold'
                    : 'text-sky-100/85 hover:bg-white/10 hover:text-white font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">
                    {lang === 'en' ? item.labelEn : item.labelUr}
                  </span>
                </span>
                {count !== null && count > 0 && (
                  <span
                    className={`font-mono tabular-nums text-xs ${
                      active ? 'text-[#0369a1]' : 'text-sky-200'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-white/10 text-xs text-sky-200/80">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-white font-medium truncate">
                  {user.displayName || user.email}
                </div>
                <div className="text-sky-200/75">{isAdmin ? copy.adminBadge : 'Citizen'}</div>
              </div>
              <button
                onClick={handleSignOut}
                aria-label={copy.signOut}
                className="p-1.5 text-sky-200 hover:text-white cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleSignIn}
              className="w-full px-3 py-2 text-xs font-medium bg-[#0369a1] text-white rounded-lg hover:bg-[#0284c7] cursor-pointer whitespace-nowrap"
            >
              {copy.signIn}
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 md:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="md:hidden text-sm font-semibold text-slate-900 whitespace-nowrap shrink-0">
              {copy.appTitle}
            </span>
            <span className="hidden md:inline text-sm text-slate-500 whitespace-nowrap shrink-0">
              Karachi / <span className="text-slate-900 font-medium">{activeNavLabel}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={selectedTown}
              onChange={(e) => setSelectedTown(e.target.value)}
              aria-label="Filter by Karachi town"
              className="hidden sm:block px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="All Karachi">{copy.allKarachi}</option>
              {KARACHI_TOWNS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              onClick={() => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))}
              className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'en' ? 'اردو' : 'EN'}
            </button>
            {user ? (
              <button
                onClick={handleSignOut}
                className="md:hidden px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-lg text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copy.signOut}
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                className="px-3 py-1.5 text-xs font-medium bg-[#0369a1] text-white rounded-lg hover:bg-[#075985] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in
              </button>
            )}
          </div>
        </header>

        {/* Mobile Module Strip */}
        <div className="md:hidden bg-white border-b border-slate-200 px-3 py-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveModule(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-[#0c2336] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lang === 'en' ? item.shortEn : item.shortUr}
              </button>
            );
          })}
        </div>

        {/* Global Heavy Rain Warning Banner */}
        {rainSetting.heavyRainAlert && (
          <div className="bg-red-700 text-white px-4 md:px-6 py-2.5 text-xs md:text-sm flex items-center justify-between gap-4">
            <p>
              <strong>{copy.heavyRainTitle}:</strong>{' '}
              {rainSetting.alertMessage || copy.heavyRainDefault}
            </p>
            {isAdmin && (
              <button
                onClick={handleToggleRainAlert}
                disabled={alertUpdating}
                className="px-2.5 py-1 text-xs font-medium border border-white/40 rounded hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Active Module Content */}
        <main className="flex-1 p-4 md:p-6 max-w-6xl w-full mx-auto">
          {activeModule === 'weather' && (
            <WeatherModule
              heading={copy.weatherHeading}
              subtitle={copy.weatherSub}
              weather={weather}
              weatherLoading={weatherLoading}
              onRefreshWeather={refreshWeather}
              heavyRainAlert={rainSetting.heavyRainAlert}
              isAdmin={isAdmin}
              onToggleRainAlert={handleToggleRainAlert}
              alertUpdating={alertUpdating}
            />
          )}

          {activeModule === 'availability' && (
            <AvailabilityModule
              heading={copy.availabilityHeading}
              subtitle={copy.availabilitySub}
              selectedTown={selectedTown}
              complaints={complaints}
              user={user}
              onRequireSignIn={handleSignIn}
              onNotify={notify}
            />
          )}

          {activeModule === 'leakage' && (
            <LeakageModule
              heading={copy.leakageHeading}
              subtitle={copy.leakageSub}
              complaints={complaints}
              user={user}
              prefilledCoords={prefilledCoords}
              initialTicketId={initialTicketId}
              onRequireSignIn={handleSignIn}
              onNotify={notify}
            />
          )}

          {activeModule === 'flood' && (
            <FloodMapModule
              heading={copy.floodHeading}
              subtitle={copy.floodSub}
              complaints={complaints}
              onPickMapLocation={handlePickMapLocation}
            />
          )}

          {activeModule === 'tanker' && (
            <TankerModule
              heading={copy.tankerHeading}
              subtitle={copy.tankerSub}
              tankerRequests={tankerRequests}
              user={user}
              onRequireSignIn={handleSignIn}
              onNotify={notify}
            />
          )}

          {activeModule === 'community' && (
            <CommunityModule
              heading={copy.communityHeading}
              subtitle={copy.communitySub}
              selectedTown={selectedTown}
              complaints={complaints}
              loading={complaintsLoading}
              user={user}
              onRequireSignIn={handleSignIn}
              onNotify={notify}
            />
          )}

          {activeModule === 'conservation' && (
            <ConservationModule
              heading={copy.conservationHeading}
              subtitle={copy.conservationSub}
            />
          )}

          {activeModule === 'admin' && (
            <AdminModule
              heading={copy.adminHeading}
              subtitle={copy.adminSub}
              complaints={complaints}
              tankerRequests={tankerRequests}
              user={user}
              isAdmin={isAdmin}
              onRequireSignIn={handleSignIn}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Transient Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg max-w-sm ${
            toast.tone === 'error' ? 'bg-red-800 text-white' : 'bg-slate-900 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PaaniAlertShell />
    </ErrorBoundary>
  );
}
