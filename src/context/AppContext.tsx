import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { IS_FILE_PROTOCOL, auth, formatUserFriendlyError, googleProvider } from '../lib/firebase';
import {
  createAppointmentDemoDoc,
  createDocumentMetadataBatch,
  createPaymentDemoDoc,
  createUserProfileDoc,
  deleteAllUserSubcollections,
  deleteApplicationAndChildren,
  fetchUserWorkspace,
  saveApplicationDoc,
  updateApplicationStageCount,
  updateAppointmentDemoDoc,
  updateUserProfileDoc,
  upsertDocumentMetadata,
} from '../services/driveeaseDb';
import {
  DEMO_APPLICATION,
  DEMO_APPLICATIONS,
  DEMO_APPLICATION_ID,
  DEMO_APPOINTMENTS,
  DEMO_DOCUMENTS,
  DEMO_PAYMENTS,
  LICENCE_SERVICES,
  STATES_AND_RTOS,
  TOUR_STEPS,
  buildJourneyStages,
} from '../data/officialData';
import {
  computeDocumentReadiness,
  getServiceDocumentTemplates,
} from '../lib/documentReadiness';
import type {
  AppointmentRecord,
  ApplicationFormData,
  ApplicationRecord,
  DocumentItem,
  DocumentReadinessSummary,
  DocumentStatus,
  JourneyStageStatus,
  NotificationPreferences,
  PageId,
  PaymentRecord,
  PaymentStatus,
  SaveStatus,
  ServiceCategory,
  ToastMessage,
  TourStatus,
  UserProfile,
} from '../types/driveease';

export type TourPhase = 'idle' | 'welcome' | 'spotlight' | 'complete';

interface WorkspaceState {
  hasCompletedTour: boolean;
  tourStatus: TourStatus;
  simpleMode: boolean;
  isDemoMode: boolean;
  selectedStateCode: string;
  selectedRtoCode: string;
  applications: ApplicationRecord[];
  documents: DocumentItem[];
  payments: PaymentRecord[];
  appointments: AppointmentRecord[];
  activeApplicationId: string | null;
  demoCompletedOverride?: number | null;
  demoStageOverrides: Record<string, number>;
  demoPaymentStageStatus?: Record<string, JourneyStageStatus>;
  userProfile: UserProfile;
  notificationPrefs: NotificationPreferences;
}

const STORAGE_KEY = 'driveease_workspace_v1';

const DEFAULT_PROFILE: UserProfile = {
  fullName: '',
  email: '',
  mobile: '',
  defaultStateCode: 'DL',
  defaultRtoCode: 'DL-03',
};

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  applicationUpdates: true,
  documentAlerts: true,
  appointmentReminders: true,
  paymentReceipts: true,
};

function createEmptyState(): WorkspaceState {
  return {
    hasCompletedTour: false,
    tourStatus: 'welcome',
    simpleMode: false,
    isDemoMode: false,
    selectedStateCode: 'DL',
    selectedRtoCode: 'DL-03',
    applications: [],
    documents: [],
    payments: [],
    appointments: [],
    activeApplicationId: null,
    demoCompletedOverride: null,
    demoStageOverrides: {},
    demoPaymentStageStatus: {},
    userProfile: DEFAULT_PROFILE,
    notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
  };
}

const VALID_PAGES: PageId[] = [
  'home',
  'services',
  'apply',
  'applications',
  'documents',
  'payments',
  'appointments',
  'journey',
  'help',
  'settings',
];

function getInitialPageFromHash(): PageId {
  try {
    const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase() as PageId;
    if (VALID_PAGES.includes(raw)) return raw;
  } catch {
    // Ignore hash read errors
  }
  return 'home';
}

function loadGuestState(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
      const completed = Boolean(parsed.hasCompletedTour);
      const legacyOverride =
        typeof parsed.demoCompletedOverride === 'number' ? parsed.demoCompletedOverride : null;
      const stageOverrides =
        parsed.demoStageOverrides && typeof parsed.demoStageOverrides === 'object'
          ? { ...parsed.demoStageOverrides }
          : {};
      if (legacyOverride !== null && stageOverrides[DEMO_APPLICATION_ID] === undefined) {
        stageOverrides[DEMO_APPLICATION_ID] = legacyOverride;
      }
      return {
        hasCompletedTour: completed,
        tourStatus:
          parsed.tourStatus === 'completed' || parsed.tourStatus === 'skipped'
            ? parsed.tourStatus
            : completed
            ? 'completed'
            : 'welcome',
        simpleMode: Boolean(parsed.simpleMode),
        isDemoMode: parsed.isDemoMode ?? IS_FILE_PROTOCOL,
        selectedStateCode: parsed.selectedStateCode || 'DL',
        selectedRtoCode: parsed.selectedRtoCode || 'DL-03',
        applications: Array.isArray(parsed.applications) ? parsed.applications : [],
        documents: Array.isArray(parsed.documents) ? parsed.documents : [],
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
        activeApplicationId: parsed.activeApplicationId ?? null,
        demoCompletedOverride: legacyOverride,
        demoStageOverrides: stageOverrides,
        demoPaymentStageStatus:
          parsed.demoPaymentStageStatus && typeof parsed.demoPaymentStageStatus === 'object'
            ? { ...parsed.demoPaymentStageStatus }
            : {},
        userProfile: parsed.userProfile ? { ...DEFAULT_PROFILE, ...parsed.userProfile } : DEFAULT_PROFILE,
        notificationPrefs: parsed.notificationPrefs
          ? { ...DEFAULT_NOTIFICATION_PREFS, ...parsed.notificationPrefs }
          : DEFAULT_NOTIFICATION_PREFS,
      };
    }
  } catch {
    // Ignore storage read issues
  }
  const initial = createEmptyState();
  if (IS_FILE_PROTOCOL) {
    initial.isDemoMode = true;
    initial.activeApplicationId = DEMO_APPLICATION_ID;
  }
  return initial;
}

function persistGuestState(state: WorkspaceState) {
  try {
    // Strip transient binary previewUrls before persisting locally
    const sanitizedDocs = state.documents.map(({ previewUrl: _preview, ...rest }) => {
      void _preview;
      return rest;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, documents: sanitizedDocs }));
  } catch {
    // Ignore quota errors
  }
}

interface AppContextValue {
  currentPage: PageId;
  navigate: (page: PageId, options?: { serviceId?: string; applicationId?: string; category?: ServiceCategory | 'all' }) => void;
  selectedServiceId: string | null;
  setSelectedServiceId: (id: string | null) => void;
  selectedCategoryFilter: ServiceCategory | 'all';
  setSelectedCategoryFilter: (cat: ServiceCategory | 'all') => void;

  // Auth & Sync
  authReady: boolean;
  user: User | null;
  isAuthBusy: boolean;
  isDataLoading: boolean;
  dataError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  retryLoadData: () => Promise<void>;

  // Preferences
  simpleMode: boolean;
  setSimpleMode: (enabled: boolean) => void;
  isDemoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
  selectedStateCode: string;
  selectedRtoCode: string;
  setStateAndRto: (stateCode: string, rtoCode?: string) => void;
  userProfile: UserProfile;
  updateUserProfile: (patch: Partial<UserProfile>) => void;
  notificationPrefs: NotificationPreferences;
  updateNotificationPrefs: (patch: Partial<NotificationPreferences>) => void;

  // Tour
  hasCompletedTour: boolean;
  tourStatus: TourStatus;
  tourPhase: TourPhase;
  tourStepIndex: number;
  startTour: () => void;
  skipTour: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  finishTour: () => void;
  replayTour: () => void;

  // Data
  allApplications: ApplicationRecord[];
  activeApplication: ApplicationRecord | null;
  setActiveApplicationId: (id: string | null) => void;
  allDocuments: DocumentItem[];
  allPayments: PaymentRecord[];
  allAppointments: AppointmentRecord[];

  // Recovery & Save Status
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  lastSaveError: string | null;
  isOnline: boolean;
  resumeTargetId: string | null;
  clearResumeTarget: () => void;
  resumeApplication: (applicationId: string) => void;
  interruptedDraft: ApplicationRecord | null;
  dismissInterruptedNotice: () => void;
  getReadinessForApplication: (applicationId: string) => DocumentReadinessSummary;

  // Mutations
  saveApplicationDraft: (
    payload: {
      id?: string;
      serviceId: string;
      stateCode: string;
      rtoCode: string;
      currentWizardStep: number;
      formData: ApplicationFormData;
    },
    options?: { silent?: boolean; autoSave?: boolean }
  ) => ApplicationRecord;
  submitPrototypeApplication: (payload: {
    id?: string;
    serviceId: string;
    stateCode: string;
    rtoCode: string;
    formData: ApplicationFormData;
  }) => ApplicationRecord;
  deleteApplication: (id: string) => void;
  updateDocumentUpload: (
    docId: string,
    applicationId: string,
    fileInfo: {
      fileName: string;
      fileSize: string;
      fileSizeBytes?: number;
      fileType: string;
      fileHash?: string;
      previewUrl?: string;
      validationState?: DocumentItem['validationState'];
      validationWarnings?: string[];
    }
  ) => void;
  recordDocumentFailure: (docId: string, applicationId: string, reason: string) => void;
  removeDocumentUpload: (docId: string) => void;
  ensureDocumentsForApplication: (applicationId: string, serviceId?: string) => void;
  bookDemoAppointment: (applicationId: string, date: string, timeSlot: string, purpose: string, rtoCode: string, rtoName: string) => void;
  rescheduleDemoAppointment: (appointmentId: string, newDate: string, newSlot: string) => void;
  cancelDemoAppointment: (appointmentId: string) => void;
  recordDemoPayment: (
    applicationId: string,
    outcome: PaymentStatus,
    options?: { method?: string; retryOfId?: string }
  ) => { record?: PaymentRecord; blockedDuplicate?: boolean };
  advanceDemoStage: (applicationId: string) => void;
  resetDemoJourney: (applicationId: string) => void;
  clearAllLocalData: () => void;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState<WorkspaceState>(() => loadGuestState());
  const [volatilePreviews, setVolatilePreviews] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState<PageId>(() => getInitialPageFromHash());
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<ServiceCategory | 'all'>('all');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthBusy, setIsAuthBusy] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [tourPhase, setTourPhase] = useState<TourPhase>('idle');
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const tourInitializedRef = useRef(false);
  const preTourScrollRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const preTourPageRef = useRef<PageId>('home');

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [lastSaveError, setLastSaveError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? navigator.onLine : true
  );
  const [resumeTargetId, setResumeTargetId] = useState<string | null>(null);
  const [interruptedDismissed, setInterruptedDismissed] = useState(false);

  const remoteAppIdsRef = useRef<Set<string>>(new Set());
  const remoteDocIdsRef = useRef<Set<string>>(new Set());
  const remoteAptIdsRef = useRef<Set<string>>(new Set());

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadRemoteWorkspaceForUser = useCallback(
    async (firebaseUser: User) => {
      setIsDataLoading(true);
      setDataError(null);
      try {
        const remote = await fetchUserWorkspace(firebaseUser.uid);
        let profile = remote.profile;

        if (!profile) {
          const fallbackGuest = loadGuestState();
          profile = {
            fullName: (firebaseUser.displayName || '').slice(0, 120),
            email: (firebaseUser.email || '').slice(0, 180),
            mobile: '',
            defaultStateCode: fallbackGuest.selectedStateCode || 'DL',
            defaultRtoCode: fallbackGuest.selectedRtoCode || 'DL-03',
            hasCompletedTour: fallbackGuest.hasCompletedTour,
            simpleMode: fallbackGuest.simpleMode,
          };
          await createUserProfileDoc(firebaseUser.uid, profile);
        }

        remoteAppIdsRef.current = new Set(remote.applications.map((a) => a.id));
        remoteDocIdsRef.current = new Set(remote.documents.map((d) => d.id));
        remoteAptIdsRef.current = new Set(remote.appointments.map((a) => a.id));

        setPersisted((prev) => ({
          ...prev,
          hasCompletedTour: profile.hasCompletedTour,
          simpleMode: profile.simpleMode,
          selectedStateCode: profile.defaultStateCode,
          selectedRtoCode: profile.defaultRtoCode,
          applications: remote.applications,
          documents: remote.documents,
          payments: remote.payments,
          appointments: remote.appointments,
          activeApplicationId:
            remote.applications[0]?.id ?? (prev.isDemoMode ? DEMO_APPLICATION_ID : null),
          userProfile: {
            fullName: profile.fullName,
            email: profile.email,
            mobile: profile.mobile,
            defaultStateCode: profile.defaultStateCode,
            defaultRtoCode: profile.defaultRtoCode,
          },
        }));

        if (!tourInitializedRef.current) {
          tourInitializedRef.current = true;
          if (!profile.hasCompletedTour) {
            setTourPhase('welcome');
          } else {
            setTourPhase('idle');
          }
        }
      } catch (err) {
        const message = formatUserFriendlyError(err, 'Unable to load your saved DriveEase records.');
        setDataError(message);
        pushToast({ title: 'Cloud sync paused', description: message, tone: 'warning' });
      } finally {
        setIsDataLoading(false);
      }
    },
    [pushToast]
  );

  // Sync hash navigation for browser Back/Forward (works cleanly over file://)
  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialPageFromHash();
      setCurrentPage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Track online/offline state for reassuring recovery messaging
  useEffect(() => {
    if (IS_FILE_PROTOCOL) return;
    const handleOnline = () => {
      setIsOnline(true);
      setSaveStatus((prev) => (prev === 'offline' ? 'saved' : prev));
      pushToast({
        title: 'Connection restored',
        description: 'Your saved draft is intact and ready to continue.',
        tone: 'success',
      });
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSaveStatus('offline');
      pushToast({
        title: 'You are offline',
        description: "Don't worry — your draft changes continue saving locally in this browser.",
        tone: 'warning',
      });
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [pushToast]);

  // Subscribe to Firebase Auth state (skipped cleanly on file:// standalone opens)
  useEffect(() => {
    if (IS_FILE_PROTOCOL || !auth) {
      setAuthReady(true);
      setUser(null);
      setIsDataLoading(false);
      setDataError(null);
      const guest = loadGuestState();
      setPersisted(guest);
      if (!tourInitializedRef.current) {
        tourInitializedRef.current = true;
        if (!guest.hasCompletedTour) {
          setTourPhase('welcome');
        }
      }
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser) {
        void loadRemoteWorkspaceForUser(firebaseUser);
      } else {
        remoteAppIdsRef.current.clear();
        remoteDocIdsRef.current.clear();
        remoteAptIdsRef.current.clear();
        setDataError(null);
        setIsDataLoading(false);
        const guest = loadGuestState();
        setPersisted(guest);
        if (!tourInitializedRef.current) {
          tourInitializedRef.current = true;
          if (!guest.hasCompletedTour) {
            setTourPhase('welcome');
          }
        }
      }
    });
    return unsubscribe;
  }, [loadRemoteWorkspaceForUser]);

  // Persist guest workspace locally when signed out
  useEffect(() => {
    if (!authReady || user) return;
    persistGuestState(persisted);
  }, [authReady, user, persisted]);

  // Apply Simple Mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('simple-mode', persisted.simpleMode);
  }, [persisted.simpleMode]);

  const signInWithGoogle = useCallback(async () => {
    if (IS_FILE_PROTOCOL || !auth || !googleProvider) {
      pushToast({
        title: 'Standalone Demo Mode',
        description: 'Google Sign-In requires hosting over http:// or https://. All your demo work saves locally in this browser.',
        tone: 'info',
      });
      return;
    }
    setIsAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast({
        title: 'Signed in with Google',
        description: 'Your DriveEase profile and drafts now sync to your cloud workspace.',
        tone: 'success',
      });
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        pushToast({
          title: 'Sign-in could not complete',
          description: 'Please allow pop-ups and try again.',
          tone: 'error',
        });
      }
    } finally {
      setIsAuthBusy(false);
    }
  }, [pushToast]);

  const signOutUser = useCallback(async () => {
    if (IS_FILE_PROTOCOL || !auth) return;
    setIsAuthBusy(true);
    try {
      await signOut(auth);
      setVolatilePreviews({});
      setPersisted(createEmptyState());
      setCurrentPage('home');
      try {
        window.location.hash = '#home';
      } catch {
        // Ignore hash errors
      }
      pushToast({
        title: 'Signed out',
        description: 'Your cloud records remain safely stored in your account.',
        tone: 'info',
      });
    } catch {
      pushToast({ title: 'Could not sign out', description: 'Please retry in a moment.', tone: 'error' });
    } finally {
      setIsAuthBusy(false);
    }
  }, [pushToast]);

  const retryLoadData = useCallback(async () => {
    if (user) {
      await loadRemoteWorkspaceForUser(user);
    }
  }, [user, loadRemoteWorkspaceForUser]);

  const reportWriteError = useCallback(
    (err: unknown, title = 'Could not save change') => {
      const description = formatUserFriendlyError(err);
      setDataError(description);
      pushToast({ title, description, tone: 'error' });
    },
    [pushToast]
  );

  const navigate = useCallback(
    (page: PageId, options?: { serviceId?: string; applicationId?: string; category?: ServiceCategory | 'all' }) => {
      if (options?.serviceId !== undefined) {
        setSelectedServiceId(options.serviceId);
      }
      if (options?.applicationId !== undefined) {
        setPersisted((prev) => ({ ...prev, activeApplicationId: options.applicationId ?? null }));
      }
      if (options?.category !== undefined) {
        setSelectedCategoryFilter(options.category);
      }
      setCurrentPage(page);
      try {
        if (window.location.hash !== `#${page}`) {
          window.location.hash = `#${page}`;
        }
      } catch {
        // Ignore hash errors
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const syncHash = useCallback((page: PageId) => {
    try {
      if (window.location.hash !== `#${page}`) {
        window.location.hash = `#${page}`;
      }
    } catch {
      // Ignore hash errors
    }
  }, []);

  // Tour controls — explicit, side-effect-free state updates
  const startTour = useCallback(() => {
    preTourScrollRef.current = { x: window.scrollX || 0, y: window.scrollY || 0 };
    preTourPageRef.current = currentPage;
    setTourStepIndex(0);
    setCurrentPage(TOUR_STEPS[0].page);
    syncHash(TOUR_STEPS[0].page);
    setTourPhase('spotlight');
    setPersisted((prev) => ({ ...prev, tourStatus: 'active' }));
  }, [currentPage, syncHash]);

  const persistTourDone = useCallback(
    (status: 'completed' | 'skipped') => {
      setPersisted((prev) => ({ ...prev, hasCompletedTour: true, tourStatus: status }));
      if (user) {
        void updateUserProfileDoc(user.uid, { hasCompletedTour: true }).catch((err) => {
          reportWriteError(err, 'Could not sync tour completion');
        });
      }
    },
    [user, reportWriteError]
  );

  const skipTour = useCallback(() => {
    setTourPhase('idle');
    setTourStepIndex(0);
    setCurrentPage('home');
    syncHash('home');
    persistTourDone('skipped');
    window.setTimeout(() => {
      window.scrollTo({ top: preTourScrollRef.current.y, left: preTourScrollRef.current.x, behavior: 'auto' });
    }, 0);
    pushToast({
      title: 'Tour skipped',
      description: 'You can replay the guided tour anytime from Help & Support or Settings.',
      tone: 'info',
    });
  }, [persistTourDone, pushToast, syncHash]);

  const nextTourStep = useCallback(() => {
    const next = tourStepIndex + 1;
    if (next >= TOUR_STEPS.length) {
      setTourPhase('complete');
      return;
    }
    const nextPage = TOUR_STEPS[next].page;
    setTourStepIndex(next);
    setCurrentPage(nextPage);
    syncHash(nextPage);
  }, [tourStepIndex, syncHash]);

  const prevTourStep = useCallback(() => {
    const prev = Math.max(0, tourStepIndex - 1);
    const prevPage = TOUR_STEPS[prev].page;
    setTourStepIndex(prev);
    setCurrentPage(prevPage);
    syncHash(prevPage);
  }, [tourStepIndex, syncHash]);

  const finishTour = useCallback(() => {
    setTourPhase('idle');
    setTourStepIndex(0);
    setCurrentPage('home');
    syncHash('home');
    persistTourDone('completed');
    window.setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }, 0);
    pushToast({
      title: 'Welcome to DriveEase',
      description: 'Explore services or use Demo Workspace to test connected sample applications.',
      tone: 'success',
    });
  }, [persistTourDone, pushToast, syncHash]);

  const replayTour = useCallback(() => {
    preTourScrollRef.current = { x: window.scrollX || 0, y: window.scrollY || 0 };
    preTourPageRef.current = currentPage;
    setTourStepIndex(0);
    setCurrentPage('home');
    syncHash('home');
    setTourPhase('welcome');
  }, [currentPage, syncHash]);

  // Preferences
  const setSimpleMode = useCallback(
    (enabled: boolean) => {
      setPersisted((prev) => ({ ...prev, simpleMode: enabled }));
      if (user) {
        void updateUserProfileDoc(user.uid, { simpleMode: enabled }).catch((err) => {
          reportWriteError(err, 'Could not sync Simple Mode');
        });
      }
      pushToast({
        title: enabled ? 'Simple Mode enabled' : 'Standard Mode enabled',
        description: enabled
          ? 'Larger text, calmer spacing, and simpler explanations are now active.'
          : 'Full interface density restored.',
        tone: 'info',
      });
    },
    [user, reportWriteError, pushToast]
  );

  const setDemoMode = useCallback(
    (enabled: boolean) => {
      setPersisted((prev) => ({
        ...prev,
        isDemoMode: enabled,
        activeApplicationId: enabled ? DEMO_APPLICATION_ID : prev.applications[0]?.id ?? null,
      }));
      pushToast({
        title: enabled ? 'Demo Workspace active' : 'Demo Workspace hidden',
        description: enabled
          ? 'Showing a sample application, documents, receipt, and appointment (not real records).'
          : 'Switched back to your personal workspace only.',
        tone: 'info',
      });
    },
    [pushToast]
  );

  const setStateAndRto = useCallback(
    (stateCode: string, rtoCode?: string) => {
      const stateObj = STATES_AND_RTOS.find((s) => s.code === stateCode) || STATES_AND_RTOS[0];
      const chosenRto = rtoCode && stateObj.rtos.some((r) => r.code === rtoCode) ? rtoCode : stateObj.rtos[0].code;
      setPersisted((prev) => ({
        ...prev,
        selectedStateCode: stateObj.code,
        selectedRtoCode: chosenRto,
      }));
      if (user) {
        void updateUserProfileDoc(user.uid, {
          defaultStateCode: stateObj.code,
          defaultRtoCode: chosenRto,
        }).catch(() => {
          // Non-blocking preference sync
        });
      }
    },
    [user]
  );

  const updateUserProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      const prevProfile = persisted.userProfile;
      setPersisted((prev) => ({
        ...prev,
        selectedStateCode: patch.defaultStateCode ?? prev.selectedStateCode,
        selectedRtoCode: patch.defaultRtoCode ?? prev.selectedRtoCode,
        userProfile: { ...prev.userProfile, ...patch },
      }));

      if (user) {
        void updateUserProfileDoc(user.uid, patch)
          .then(() => {
            pushToast({ title: 'Profile saved to your account', tone: 'success' });
          })
          .catch((err) => {
            setPersisted((prev) => ({ ...prev, userProfile: prevProfile }));
            reportWriteError(err, 'Could not update profile');
          });
      } else {
        pushToast({ title: 'Preferences saved locally', tone: 'success' });
      }
    },
    [persisted.userProfile, user, reportWriteError, pushToast]
  );

  const updateNotificationPrefs = useCallback(
    (patch: Partial<NotificationPreferences>) => {
      setPersisted((prev) => ({
        ...prev,
        notificationPrefs: { ...prev.notificationPrefs, ...patch },
      }));
      pushToast({ title: 'Notification preference updated (local)', tone: 'info' });
    },
    [pushToast]
  );

  // Derived data combining user records + connected demo records + volatile preview URLs
  const allApplications = useMemo(() => {
    const overrides = persisted.demoStageOverrides || {};
    const paymentStageOverrides = persisted.demoPaymentStageStatus || {};
    const demoApps = DEMO_APPLICATIONS.map((baseApp) => {
      const overrideCount = overrides[baseApp.id];
      const payStatus = paymentStageOverrides[baseApp.id];
      const stages = baseApp.stages.map((st, idx) => {
        let next = st;
        if (typeof overrideCount === 'number') {
          next =
            idx < overrideCount
              ? { ...st, status: 'Completed' as const, lastUpdated: st.lastUpdated || 'Simulated' }
              : idx === overrideCount
              ? { ...st, status: 'In Progress' as const, lastUpdated: 'Current step (Demo)' }
              : { ...st, status: 'Not Started' as const, lastUpdated: undefined };
        }
        if (payStatus && next.id === 'st-payment') {
          next = {
            ...next,
            status: payStatus,
            lastUpdated: 'Just now (Simulated)',
            nextAction:
              payStatus === 'Completed'
                ? 'Simulated payment complete — receipt saved in Payments.'
                : payStatus === 'Action Required'
                ? 'Simulated payment failed. Your application and documents are saved — retry from Payments.'
                : 'Simulated payment pending — verify status before retrying.',
          };
        }
        return next;
      });
      const isComplete = typeof overrideCount === 'number' && overrideCount >= baseApp.stages.length;
      return {
        ...baseApp,
        status: isComplete ? ('Completed (Demo)' as const) : baseApp.status,
        stages,
      };
    });
    return persisted.isDemoMode ? [...demoApps, ...persisted.applications] : persisted.applications;
  }, [persisted.isDemoMode, persisted.applications, persisted.demoStageOverrides, persisted.demoPaymentStageStatus]);

  const allDocuments = useMemo(() => {
    const hydrate = (d: DocumentItem): DocumentItem =>
      volatilePreviews[d.id] ? { ...d, previewUrl: volatilePreviews[d.id] } : d;
    const userDocs = persisted.documents.map(hydrate);
    if (persisted.isDemoMode) {
      const overrideMap = new Map(userDocs.map((d) => [d.id, d]));
      const mergedDemo = DEMO_DOCUMENTS.map((d) => hydrate(overrideMap.get(d.id) || d));
      const nonDemoUserDocs = userDocs.filter((d) => !d.id.startsWith('doc-demo-'));
      return [...mergedDemo, ...nonDemoUserDocs];
    }
    return userDocs.filter((d) => !d.id.startsWith('doc-demo-'));
  }, [persisted.isDemoMode, persisted.documents, volatilePreviews]);

  const allPayments = useMemo(() => {
    const userPayments = persisted.payments;
    return persisted.isDemoMode ? [...DEMO_PAYMENTS, ...userPayments] : userPayments;
  }, [persisted.isDemoMode, persisted.payments]);

  const allAppointments = useMemo(() => {
    const userApts = persisted.appointments;
    if (persisted.isDemoMode) {
      const overrideIds = new Set(userApts.map((a) => a.id));
      const baseDemo = DEMO_APPOINTMENTS.filter((a) => !overrideIds.has(a.id));
      return [...baseDemo, ...userApts];
    }
    return userApts.filter((a) => !a.isDemo);
  }, [persisted.isDemoMode, persisted.appointments]);

  const activeApplication = useMemo(() => {
    if (persisted.activeApplicationId) {
      const match = allApplications.find((a) => a.id === persisted.activeApplicationId);
      if (match) return match;
    }
    return allApplications[0] ?? null;
  }, [allApplications, persisted.activeApplicationId]);

  const interruptedDraft = useMemo(() => {
    if (interruptedDismissed) return null;
    // Prefer a user-created draft first; fall back to the active demo draft
    const userDraft = persisted.applications.find((a) => a.status === 'Draft');
    if (userDraft) return userDraft;
    return null;
  }, [persisted.applications, interruptedDismissed]);

  const dismissInterruptedNotice = useCallback(() => {
    setInterruptedDismissed(true);
  }, []);

  const clearResumeTarget = useCallback(() => {
    setResumeTargetId(null);
  }, []);

  const resumeApplication = useCallback(
    (applicationId: string) => {
      const target = allApplications.find((a) => a.id === applicationId);
      if (target) {
        setSelectedServiceId(null);
        setResumeTargetId(target.id);
        setPersisted((prev) => ({ ...prev, activeApplicationId: target.id }));
      }
      setCurrentPage('apply');
      syncHash('apply');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [allApplications, syncHash]
  );

  const getReadinessForApplication = useCallback(
    (applicationId: string): DocumentReadinessSummary => {
      const docs = allDocuments.filter((d) => d.applicationId === applicationId);
      return computeDocumentReadiness(docs);
    },
    [allDocuments]
  );

  const setActiveApplicationId = useCallback((id: string | null) => {
    setPersisted((prev) => ({ ...prev, activeApplicationId: id }));
  }, []);

  const ensureDocumentsForApplication = useCallback(
    (applicationId: string, serviceId?: string) => {
      if (DEMO_APPLICATIONS.some((a) => a.id === applicationId)) return;
      const alreadyExists = persisted.documents.some((d) => d.applicationId === applicationId);
      if (alreadyExists) return;
      const app = persisted.applications.find((a) => a.id === applicationId);
      const templates = getServiceDocumentTemplates(serviceId || app?.serviceId || LICENCE_SERVICES[0].id);
      const newDocs: DocumentItem[] = templates.map((tpl) => ({
        ...tpl,
        id: `${tpl.id}-${applicationId}`,
        applicationId,
      }));
      setPersisted((prev) => ({ ...prev, documents: [...prev.documents, ...newDocs] }));

      if (user) {
        void createDocumentMetadataBatch(user.uid, newDocs)
          .then(() => {
            newDocs.forEach((d) => remoteDocIdsRef.current.add(d.id));
          })
          .catch((err) => reportWriteError(err, 'Could not prepare document checklist'));
      }
    },
    [persisted.documents, persisted.applications, user, reportWriteError]
  );

  const saveApplicationDraft = useCallback(
    (
      payload: {
        id?: string;
        serviceId: string;
        stateCode: string;
        rtoCode: string;
        currentWizardStep: number;
        formData: ApplicationFormData;
      },
      options?: { silent?: boolean; autoSave?: boolean }
    ): ApplicationRecord => {
      const service = LICENCE_SERVICES.find((s) => s.id === payload.serviceId) || LICENCE_SERVICES[0];
      const stateObj = STATES_AND_RTOS.find((s) => s.code === payload.stateCode) || STATES_AND_RTOS[0];
      const rtoObj = stateObj.rtos.find((r) => r.code === payload.rtoCode) || stateObj.rtos[0];
      const nowIso = new Date().toISOString();
      const nowStr = nowIso.slice(0, 10);
      const isDemoId = DEMO_APPLICATIONS.some((a) => a.id === payload.id);
      const id = payload.id && !isDemoId ? payload.id : `app-${Date.now()}`;
      const existing = persisted.applications.find((a) => a.id === id);
      const isNew = !remoteAppIdsRef.current.has(id);

      setSaveStatus(isOnline ? 'saving' : 'offline');
      setLastSaveError(null);

      const record: ApplicationRecord = {
        id,
        referenceNumber: existing?.referenceNumber || `DE-DRAFT-${Math.floor(1000 + Math.random() * 9000)}`,
        serviceId: service.id,
        serviceName: service.name,
        category: service.category,
        stateCode: stateObj.code,
        stateName: stateObj.name,
        rtoCode: rtoObj.code,
        rtoName: rtoObj.name,
        status: 'Draft',
        isDemo: false,
        currentWizardStep: payload.currentWizardStep,
        createdAt: existing?.createdAt || nowStr,
        updatedAt: nowStr,
        lastSavedAt: nowIso,
        formData: payload.formData,
        stages: buildJourneyStages(service.journeyTemplate, {
          stateName: stateObj.name,
          rtoName: rtoObj.name,
          isContactless: service.isContactlessEligible,
        }),
      };

      const existingDocsForApp = persisted.documents.filter((d) => d.applicationId === id);
      const serviceChanged = Boolean(existing && existing.serviceId !== service.id);
      const hasAnyUploads = existingDocsForApp.some((d) => Boolean(d.fileName));
      const needsFreshDocs = existingDocsForApp.length === 0 || (serviceChanged && !hasAnyUploads);
      const createdDocs: DocumentItem[] = needsFreshDocs
        ? getServiceDocumentTemplates(service.id).map((tpl) => ({
            ...tpl,
            id: `${tpl.id}-${id}`,
            applicationId: id,
          }))
        : [];

      setPersisted((prev) => ({
        ...prev,
        applications: [record, ...prev.applications.filter((a) => a.id !== id)],
        documents: needsFreshDocs
          ? [...prev.documents.filter((d) => d.applicationId !== id), ...createdDocs]
          : prev.documents,
        activeApplicationId: id,
      }));

      setLastSavedAt(nowIso);
      if (!isOnline) {
        setSaveStatus('offline');
      } else if (!user) {
        setSaveStatus('saved');
      }

      if (user && isOnline) {
        void (async () => {
          try {
            await saveApplicationDoc(user.uid, record, isNew);
            remoteAppIdsRef.current.add(id);
            if (createdDocs.length > 0 && !serviceChanged) {
              await createDocumentMetadataBatch(user.uid, createdDocs);
              createdDocs.forEach((d) => remoteDocIdsRef.current.add(d.id));
            }
            setSaveStatus('saved');
            setLastSaveError(null);
            if (!options?.silent) {
              pushToast({
                title: 'Draft saved to cloud',
                description: `${service.shortTitle} · ${rtoObj.code}`,
                tone: 'success',
              });
            }
          } catch (err) {
            setSaveStatus('error');
            setLastSaveError(formatUserFriendlyError(err, 'Cloud save paused — kept locally.'));
            if (!options?.autoSave) {
              reportWriteError(err, 'Could not save draft');
            }
          }
        })();
      } else if (!options?.silent) {
        pushToast({
          title: isOnline ? 'Draft saved locally' : 'Saved offline in this browser',
          description: `${service.shortTitle} · Sign in to sync across devices`,
          tone: 'success',
        });
      }

      return record;
    },
    [persisted.applications, persisted.documents, user, isOnline, reportWriteError, pushToast]
  );

  const submitPrototypeApplication = useCallback(
    (payload: {
      id?: string;
      serviceId: string;
      stateCode: string;
      rtoCode: string;
      formData: ApplicationFormData;
    }): ApplicationRecord => {
      const service = LICENCE_SERVICES.find((s) => s.id === payload.serviceId) || LICENCE_SERVICES[0];
      const stateObj = STATES_AND_RTOS.find((s) => s.code === payload.stateCode) || STATES_AND_RTOS[0];
      const rtoObj = stateObj.rtos.find((r) => r.code === payload.rtoCode) || stateObj.rtos[0];
      const nowIso = new Date().toISOString();
      const nowStr = nowIso.slice(0, 10);
      const isDemoId = DEMO_APPLICATIONS.some((a) => a.id === payload.id);
      const id = payload.id && !isDemoId ? payload.id : `app-${Date.now()}`;
      const isNew = !remoteAppIdsRef.current.has(id);

      const stages = buildJourneyStages(service.journeyTemplate, {
        stateName: stateObj.name,
        rtoName: rtoObj.name,
        isContactless: service.isContactlessEligible,
      }).map((s, idx) =>
        idx <= 2
          ? { ...s, status: 'Completed' as const, lastUpdated: 'Today' }
          : idx === 3
          ? { ...s, status: 'In Progress' as const, lastUpdated: 'Awaiting simulated payment' }
          : s
      );

      const record: ApplicationRecord = {
        id,
        referenceNumber: `DE-PROTO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        serviceId: service.id,
        serviceName: service.name,
        category: service.category,
        stateCode: stateObj.code,
        stateName: stateObj.name,
        rtoCode: rtoObj.code,
        rtoName: rtoObj.name,
        status: 'Submitted (Prototype)',
        isDemo: false,
        currentWizardStep: 7,
        createdAt: nowStr,
        updatedAt: nowStr,
        lastSavedAt: nowIso,
        formData: payload.formData,
        stages,
      };

      const hasDocs = persisted.documents.some((d) => d.applicationId === id);
      const createdDocs: DocumentItem[] = hasDocs
        ? []
        : getServiceDocumentTemplates(service.id).map((tpl) => ({
            ...tpl,
            id: `${tpl.id}-${id}`,
            applicationId: id,
          }));

      setPersisted((prev) => ({
        ...prev,
        applications: [record, ...prev.applications.filter((a) => a.id !== id)],
        documents: hasDocs ? prev.documents : [...prev.documents, ...createdDocs],
        activeApplicationId: id,
      }));
      setLastSavedAt(nowIso);
      setSaveStatus(isOnline ? 'saved' : 'offline');

      if (user && isOnline) {
        void (async () => {
          try {
            await saveApplicationDoc(user.uid, record, isNew);
            remoteAppIdsRef.current.add(id);
            if (createdDocs.length > 0) {
              await createDocumentMetadataBatch(user.uid, createdDocs);
              createdDocs.forEach((d) => remoteDocIdsRef.current.add(d.id));
            }
            pushToast({
              title: 'Prototype application saved to cloud',
              description: 'Demonstration record only — not submitted to Parivahan.',
              tone: 'success',
            });
          } catch (err) {
            reportWriteError(err, 'Could not save prototype application');
          }
        })();
      } else {
        pushToast({
          title: 'Prototype application saved locally',
          description: 'Demonstration record only — not submitted to Parivahan.',
          tone: 'success',
        });
      }

      return record;
    },
    [persisted.documents, user, isOnline, reportWriteError, pushToast]
  );

  const deleteApplication = useCallback(
    (id: string) => {
      if (id === DEMO_APPLICATION_ID) {
        setDemoMode(false);
        return;
      }
      setPersisted((prev) => ({
        ...prev,
        applications: prev.applications.filter((a) => a.id !== id),
        documents: prev.documents.filter((d) => d.applicationId !== id),
        payments: prev.payments.filter((p) => p.applicationId !== id),
        appointments: prev.appointments.filter((a) => a.applicationId !== id),
        activeApplicationId: prev.activeApplicationId === id ? null : prev.activeApplicationId,
      }));

      if (user) {
        void deleteApplicationAndChildren(user.uid, id)
          .then(() => {
            remoteAppIdsRef.current.delete(id);
            pushToast({ title: 'Application deleted from your workspace', tone: 'info' });
          })
          .catch((err) => reportWriteError(err, 'Could not delete application'));
      } else {
        pushToast({ title: 'Application removed from local workspace', tone: 'info' });
      }
    },
    [user, reportWriteError, pushToast, setDemoMode]
  );

  const updateDocumentUpload = useCallback(
    (
      docId: string,
      applicationId: string,
      fileInfo: {
        fileName: string;
        fileSize: string;
        fileSizeBytes?: number;
        fileType: string;
        fileHash?: string;
        previewUrl?: string;
        validationState?: DocumentItem['validationState'];
        validationWarnings?: string[];
      }
    ) => {
      const todayLabel = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      if (fileInfo.previewUrl) {
        setVolatilePreviews((prev) => ({ ...prev, [docId]: fileInfo.previewUrl! }));
      }

      const isDemoDoc = docId.startsWith('doc-demo-');
      const sourceList = isDemoDoc ? DEMO_DOCUMENTS : persisted.documents;
      const target = persisted.documents.find((d) => d.id === docId) || sourceList.find((d) => d.id === docId);

      const nextItem: DocumentItem = target
        ? {
            ...target,
            applicationId,
            fileName: fileInfo.fileName,
            fileSize: fileInfo.fileSize,
            fileSizeBytes: fileInfo.fileSizeBytes,
            fileType: fileInfo.fileType,
            fileHash: fileInfo.fileHash,
            uploadedAt: todayLabel,
            status: 'Uploaded' as DocumentStatus,
            validationState: fileInfo.validationState || 'valid',
            validationIssues: [],
            validationWarnings: fileInfo.validationWarnings || [],
            lastError: undefined,
            reviewerNote:
              'Passed DriveEase local checks (format, size, and header integrity). Official verification occurs only on the Parivahan portal.',
          }
        : {
            id: docId,
            applicationId,
            category: 'Supporting',
            title: fileInfo.fileName,
            description: 'Uploaded supporting file.',
            simpleDescription: 'Uploaded file.',
            required: false,
            isPrototypeRule: true,
            acceptedFormats: ['PDF', 'JPG', 'PNG'],
            maxSizeLabel: '500 KB max (prototype limit)',
            maxSizeBytes: 500 * 1024,
            fileName: fileInfo.fileName,
            fileSize: fileInfo.fileSize,
            fileSizeBytes: fileInfo.fileSizeBytes,
            fileType: fileInfo.fileType,
            fileHash: fileInfo.fileHash,
            uploadedAt: todayLabel,
            status: 'Uploaded',
            validationState: fileInfo.validationState || 'valid',
            validationIssues: [],
            validationWarnings: fileInfo.validationWarnings || [],
            lastError: undefined,
            reviewerNote:
              'Passed DriveEase local checks. Official verification occurs only on the Parivahan portal.',
            preparationTip: '',
          };

      setPersisted((prev) => ({
        ...prev,
        documents: [...prev.documents.filter((d) => d.id !== docId), nextItem],
      }));

      if (user && isOnline) {
        const existsRemotely = remoteDocIdsRef.current.has(docId);
        void upsertDocumentMetadata(user.uid, nextItem, existsRemotely)
          .then(() => {
            remoteDocIdsRef.current.add(docId);
            pushToast({
              title: 'Document saved & locally checked',
              description: `${fileInfo.fileName} (${fileInfo.fileSize}) · Status: Uploaded`,
              tone: 'success',
            });
          })
          .catch((err) => reportWriteError(err, 'Could not save document metadata'));
      } else {
        pushToast({
          title: 'Document uploaded locally',
          description: `${fileInfo.fileName} (${fileInfo.fileSize}) · Passed local checks`,
          tone: 'success',
        });
      }
    },
    [persisted.documents, user, isOnline, reportWriteError, pushToast]
  );

  const recordDocumentFailure = useCallback(
    (docId: string, applicationId: string, reason: string) => {
      const isDemoDoc = docId.startsWith('doc-demo-');
      const sourceList = isDemoDoc ? DEMO_DOCUMENTS : persisted.documents;
      const target = persisted.documents.find((d) => d.id === docId) || sourceList.find((d) => d.id === docId);
      if (!target) return;

      const failedItem: DocumentItem = {
        ...target,
        applicationId,
        validationState: 'invalid',
        validationIssues: [reason],
        lastError: reason,
        reviewerNote: reason,
      };
      setPersisted((prev) => ({
        ...prev,
        documents: [...prev.documents.filter((d) => d.id !== docId), failedItem],
      }));
      pushToast({
        title: 'Document upload needs attention',
        description: 'Your other documents and application details are safely preserved.',
        tone: 'warning',
      });
    },
    [persisted.documents, pushToast]
  );

  const removeDocumentUpload = useCallback(
    (docId: string) => {
      setVolatilePreviews((prev) => {
        const next = { ...prev };
        delete next[docId];
        return next;
      });
      const isDemoDoc = docId.startsWith('doc-demo-');
      const sourceList = isDemoDoc ? DEMO_DOCUMENTS : persisted.documents;
      const existing = persisted.documents.find((d) => d.id === docId) || sourceList.find((d) => d.id === docId);
      if (!existing) return;

      const resetDoc: DocumentItem = {
        ...existing,
        status: 'Not Uploaded',
        fileName: undefined,
        fileSize: undefined,
        fileSizeBytes: undefined,
        fileType: undefined,
        fileHash: undefined,
        previewUrl: undefined,
        uploadedAt: undefined,
        reviewerNote: undefined,
        validationState: 'missing',
        validationIssues: [],
        validationWarnings: [],
        lastError: undefined,
      };

      setPersisted((prev) => ({
        ...prev,
        documents: [...prev.documents.filter((d) => d.id !== docId), resetDoc],
      }));

      if (user && remoteDocIdsRef.current.has(docId)) {
        void upsertDocumentMetadata(user.uid, resetDoc, true)
          .then(() => pushToast({ title: 'Uploaded file removed', tone: 'info' }))
          .catch((err) => reportWriteError(err, 'Could not update document status'));
      } else {
        pushToast({ title: 'Uploaded file removed', tone: 'info' });
      }
    },
    [persisted.documents, user, reportWriteError, pushToast]
  );

  const bookDemoAppointment = useCallback(
    (applicationId: string, date: string, timeSlot: string, purpose: string, rtoCode: string, rtoName: string) => {
      const record: AppointmentRecord = {
        id: `apt-${Date.now()}`,
        applicationId,
        purpose,
        rtoCode,
        rtoName,
        date,
        timeSlot,
        status: 'Confirmed',
        bookingRef: `DEMO-SLOT-${Math.floor(1000 + Math.random() * 9000)}`,
        isDemo: true,
        checklist: [
          'Printed application acknowledgement & payment receipt',
          'Original valid ID proof / Learner’s Licence',
          'Vehicle papers (RC, Insurance, PUC) and L-plate for skill tests',
          'Arrive 20–30 minutes prior to slot time',
        ],
      };
      setPersisted((prev) => ({
        ...prev,
        appointments: [record, ...prev.appointments],
      }));

      if (user) {
        void createAppointmentDemoDoc(user.uid, record)
          .then(() => {
            remoteAptIdsRef.current.add(record.id);
            pushToast({
              title: 'Demo appointment saved to cloud',
              description: `${date} · ${timeSlot} (Not a real RTO booking)`,
              tone: 'success',
            });
          })
          .catch((err) => reportWriteError(err, 'Could not save demo appointment'));
      } else {
        pushToast({
          title: 'Demo appointment saved locally',
          description: `${date} · ${timeSlot} (Not a real RTO booking)`,
          tone: 'success',
        });
      }
    },
    [user, reportWriteError, pushToast]
  );

  const rescheduleDemoAppointment = useCallback(
    (appointmentId: string, newDate: string, newSlot: string) => {
      const demoBase = DEMO_APPOINTMENTS.find((a) => a.id === appointmentId);
      const existing = persisted.appointments.find((a) => a.id === appointmentId) || demoBase;
      if (!existing || existing.status === 'Cancelled') return;

      const updated: AppointmentRecord = {
        ...existing,
        date: newDate,
        timeSlot: newSlot,
        status: 'Rescheduled',
        isDemo: true,
      };
      setPersisted((prev) => ({
        ...prev,
        appointments: [updated, ...prev.appointments.filter((a) => a.id !== appointmentId)],
      }));

      if (user) {
        const op = remoteAptIdsRef.current.has(appointmentId)
          ? updateAppointmentDemoDoc(user.uid, appointmentId, { date: newDate, timeSlot: newSlot, status: 'Rescheduled' })
          : createAppointmentDemoDoc(user.uid, updated).then(() => {
              remoteAptIdsRef.current.add(appointmentId);
            });
        void op
          .then(() => pushToast({ title: 'Demo slot rescheduled', description: `${newDate} · ${newSlot}`, tone: 'info' }))
          .catch((err) => reportWriteError(err, 'Could not reschedule slot'));
      } else {
        pushToast({ title: 'Demo slot rescheduled', description: `${newDate} · ${newSlot}`, tone: 'info' });
      }
    },
    [persisted.appointments, user, reportWriteError, pushToast]
  );

  const cancelDemoAppointment = useCallback(
    (appointmentId: string) => {
      const demoBase = DEMO_APPOINTMENTS.find((a) => a.id === appointmentId);
      const existing = persisted.appointments.find((a) => a.id === appointmentId) || demoBase;
      if (!existing || existing.status === 'Cancelled') return;

      const updated: AppointmentRecord = { ...existing, status: 'Cancelled', isDemo: true };
      setPersisted((prev) => ({
        ...prev,
        appointments: [updated, ...prev.appointments.filter((a) => a.id !== appointmentId)],
      }));

      if (user) {
        const op = remoteAptIdsRef.current.has(appointmentId)
          ? updateAppointmentDemoDoc(user.uid, appointmentId, { status: 'Cancelled' })
          : createAppointmentDemoDoc(user.uid, updated).then(() => {
              remoteAptIdsRef.current.add(appointmentId);
            });
        void op
          .then(() => pushToast({ title: 'Demo appointment cancelled', tone: 'info' }))
          .catch((err) => reportWriteError(err, 'Could not cancel slot'));
      } else {
        pushToast({ title: 'Demo appointment cancelled', tone: 'info' });
      }
    },
    [persisted.appointments, user, reportWriteError, pushToast]
  );

  const recordDemoPayment = useCallback(
    (
      applicationId: string,
      outcome: PaymentStatus,
      options?: { method?: string; retryOfId?: string }
    ): { record?: PaymentRecord; blockedDuplicate?: boolean } => {
      // Prevent accidental duplicate successful demo payments for the same application
      if (outcome === 'Successful') {
        const alreadyPaid = allPayments.some(
          (p) => p.applicationId === applicationId && p.status === 'Successful'
        );
        if (alreadyPaid) {
          pushToast({
            title: 'Duplicate payment prevented',
            description:
              'This application already has a successful simulated payment receipt. Review Payments before retrying.',
            tone: 'warning',
          });
          return { blockedDuplicate: true };
        }
      }

      const app = allApplications.find((a) => a.id === applicationId);
      const service = LICENCE_SERVICES.find((s) => s.id === app?.serviceId) || LICENCE_SERVICES[0];
      const base = service.estimatedBaseFee;
      const smartCard = service.category === 'learners' ? 50 : 200;
      const total = base + smartCard;
      const todayLabel = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const methodLabel = options?.method ? `${options.method} (Demo Simulation)` : 'UPI (Demo Simulation)';
      const record: PaymentRecord = {
        id: `pay-${Date.now()}`,
        applicationId,
        referenceNumber: `DEMO-RCPT-${Math.floor(10000 + Math.random() * 89999)}`,
        status: outcome,
        date: todayLabel,
        method: methodLabel,
        totalAmount: total,
        isDemo: true,
        retryOfId: options?.retryOfId,
        note:
          outcome === 'Successful'
            ? 'Demonstration receipt only — no real funds were charged or transferred.'
            : outcome === 'Pending'
            ? 'Simulated pending settlement. Always verify payment status before paying again.'
            : 'Simulated payment failure. Your application details and uploaded documents are safely preserved — retry when ready.',
        items: [
          { id: `li-1-${Date.now()}`, label: `${service.shortTitle} Statutory Fee`, statutoryRef: 'CMVR Indicative', amount: base },
          { id: `li-2-${Date.now()}`, label: 'Smart Card & Service Charge', statutoryRef: 'State Indicative', amount: smartCard },
        ],
      };

      const nextStageStatus: JourneyStageStatus =
        outcome === 'Successful'
          ? 'Completed'
          : outcome === 'Failed'
          ? 'Action Required'
          : 'Awaiting Official Update';

      const isDemoApp = DEMO_APPLICATIONS.some((a) => a.id === applicationId);

      setPersisted((prev) => ({
        ...prev,
        payments: [record, ...prev.payments],
        demoPaymentStageStatus: isDemoApp
          ? { ...(prev.demoPaymentStageStatus || {}), [applicationId]: nextStageStatus }
          : prev.demoPaymentStageStatus,
        applications: !isDemoApp
          ? prev.applications.map((a) => {
              if (a.id !== applicationId) return a;
              const payIdx = a.stages.findIndex((s) => s.id === 'st-payment');
              return {
                ...a,
                updatedAt: new Date().toISOString().slice(0, 10),
                stages: a.stages.map((s, idx) => {
                  if (idx === payIdx) {
                    return {
                      ...s,
                      status: nextStageStatus,
                      lastUpdated: 'Just now (Simulated)',
                      nextAction:
                        outcome === 'Successful'
                          ? 'Simulated payment complete — receipt saved in Payments.'
                          : outcome === 'Failed'
                          ? 'Retry simulated payment from Payments. Your application and documents remain saved.'
                          : 'Simulated payment pending — verify before retrying.',
                    };
                  }
                  if (outcome === 'Successful' && payIdx >= 0 && idx === payIdx + 1 && s.status === 'Not Started') {
                    return { ...s, status: 'In Progress' as const, lastUpdated: 'Next step (Demo)' };
                  }
                  return s;
                }),
              };
            })
          : prev.applications,
      }));

      if (user && isOnline) {
        void createPaymentDemoDoc(user.uid, record)
          .then(() => {
            pushToast({
              title:
                outcome === 'Successful'
                  ? 'Demo receipt saved to cloud'
                  : outcome === 'Pending'
                  ? 'Simulated pending payment recorded'
                  : 'Simulated payment failure recorded',
              description: 'No real transaction occurred.',
              tone: outcome === 'Successful' ? 'success' : 'warning',
            });
          })
          .catch((err) => reportWriteError(err, 'Could not record demo payment'));
      } else {
        pushToast({
          title:
            outcome === 'Successful'
              ? 'Demo receipt generated'
              : outcome === 'Pending'
              ? 'Simulated pending payment recorded'
              : 'Simulated payment failure recorded',
          description: 'No real transaction occurred. Application details remain saved.',
          tone: outcome === 'Successful' ? 'success' : 'warning',
        });
      }

      return { record };
    },
    [allApplications, allPayments, user, isOnline, reportWriteError, pushToast]
  );

  const advanceDemoStage = useCallback(
    (applicationId: string) => {
      const demoApp = DEMO_APPLICATIONS.find((a) => a.id === applicationId);
      if (demoApp) {
        const maxLen = demoApp.stages.length;
        setPersisted((prev) => {
          const prevOverrides = prev.demoStageOverrides || {};
          const currentDone =
            typeof prevOverrides[applicationId] === 'number'
              ? prevOverrides[applicationId]
              : demoApp.stages.filter((s) => s.status === 'Completed').length;
          return {
            ...prev,
            demoCompletedOverride:
              applicationId === DEMO_APPLICATION_ID
                ? Math.min(maxLen, currentDone + 1)
                : prev.demoCompletedOverride,
            demoStageOverrides: {
              ...prevOverrides,
              [applicationId]: Math.min(maxLen, currentDone + 1),
            },
          };
        });
        pushToast({
          title: 'Demo stage advanced',
          description: 'Interactive simulation only — not a real government status change.',
          tone: 'info',
        });
        return;
      }

      const target = persisted.applications.find((a) => a.id === applicationId);
      if (!target) return;
      const firstIncomplete = target.stages.findIndex((s) => s.status !== 'Completed');
      if (firstIncomplete === -1) return;
      const nextCount = firstIncomplete + 1;

      setPersisted((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                stages: app.stages.map((s, idx) =>
                  idx === firstIncomplete
                    ? { ...s, status: 'Completed' as const, lastUpdated: 'Simulated' }
                    : idx === firstIncomplete + 1
                    ? { ...s, status: 'In Progress' as const, lastUpdated: 'Next step (Demo)' }
                    : s
                ),
              }
            : app
        ),
      }));

      if (user && remoteAppIdsRef.current.has(applicationId)) {
        void updateApplicationStageCount(user.uid, applicationId, nextCount).catch((err) =>
          reportWriteError(err, 'Could not sync timeline step')
        );
      }
      pushToast({
        title: 'Preview milestone marked completed',
        description: 'Demo simulation only.',
        tone: 'info',
      });
    },
    [persisted.applications, user, reportWriteError, pushToast]
  );

  const resetDemoJourney = useCallback(
    (applicationId: string) => {
      const demoApp = DEMO_APPLICATIONS.find((a) => a.id === applicationId);
      if (demoApp) {
        setPersisted((prev) => {
          const nextOverrides = { ...(prev.demoStageOverrides || {}) };
          delete nextOverrides[applicationId];
          return {
            ...prev,
            demoCompletedOverride:
              applicationId === DEMO_APPLICATION_ID ? null : prev.demoCompletedOverride,
            demoStageOverrides: nextOverrides,
          };
        });
        pushToast({ title: 'Demo timeline reset to default sample state', tone: 'info' });
        return;
      }
      setPersisted((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                stages: app.stages.map((s, idx) =>
                  idx === 0
                    ? { ...s, status: 'Completed' as const }
                    : idx === 1
                    ? { ...s, status: 'In Progress' as const }
                    : { ...s, status: 'Not Started' as const }
                ),
              }
            : app
        ),
      }));

      if (user && remoteAppIdsRef.current.has(applicationId)) {
        void updateApplicationStageCount(user.uid, applicationId, 1).catch((err) =>
          reportWriteError(err, 'Could not reset timeline step')
        );
      }
      pushToast({ title: 'Preview timeline reset', tone: 'info' });
    },
    [user, reportWriteError, pushToast]
  );

  const clearAllLocalData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setVolatilePreviews({});
    setPersisted({
      ...createEmptyState(),
      hasCompletedTour: true,
      userProfile: user
        ? { ...DEFAULT_PROFILE, fullName: user.displayName || '', email: user.email || '' }
        : DEFAULT_PROFILE,
    });

    if (user) {
      void deleteAllUserSubcollections(user.uid)
        .then(() => {
          remoteAppIdsRef.current.clear();
          remoteDocIdsRef.current.clear();
          remoteAptIdsRef.current.clear();
          pushToast({ title: 'Cloud workspace records cleared', tone: 'info' });
        })
        .catch((err) => reportWriteError(err, 'Could not clear cloud records'));
    } else {
      pushToast({ title: 'Local workspace cleared', tone: 'info' });
    }
  }, [user, reportWriteError, pushToast]);

  const value: AppContextValue = {
    currentPage,
    navigate,
    selectedServiceId,
    setSelectedServiceId,
    selectedCategoryFilter,
    setSelectedCategoryFilter,
    authReady,
    user,
    isAuthBusy,
    isDataLoading,
    dataError,
    signInWithGoogle,
    signOutUser,
    retryLoadData,
    simpleMode: persisted.simpleMode,
    setSimpleMode,
    isDemoMode: persisted.isDemoMode,
    setDemoMode,
    selectedStateCode: persisted.selectedStateCode,
    selectedRtoCode: persisted.selectedRtoCode,
    setStateAndRto,
    userProfile: persisted.userProfile,
    updateUserProfile,
    notificationPrefs: persisted.notificationPrefs,
    updateNotificationPrefs,
    hasCompletedTour: persisted.hasCompletedTour,
    tourStatus: persisted.tourStatus,
    tourPhase,
    tourStepIndex,
    startTour,
    skipTour,
    nextTourStep,
    prevTourStep,
    finishTour,
    replayTour,
    allApplications,
    activeApplication,
    setActiveApplicationId,
    allDocuments,
    allPayments,
    allAppointments,
    saveStatus,
    lastSavedAt,
    lastSaveError,
    isOnline,
    resumeTargetId,
    clearResumeTarget,
    resumeApplication,
    interruptedDraft,
    dismissInterruptedNotice,
    getReadinessForApplication,
    saveApplicationDraft,
    submitPrototypeApplication,
    deleteApplication,
    updateDocumentUpload,
    recordDocumentFailure,
    removeDocumentUpload,
    ensureDocumentsForApplication,
    bookDemoAppointment,
    rescheduleDemoAppointment,
    cancelDemoAppointment,
    recordDemoPayment,
    advanceDemoStage,
    resetDemoJourney,
    clearAllLocalData,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
