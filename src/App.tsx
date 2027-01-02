import React, { useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  PixelAlertIcon,
  PixelBoltIcon,
  PixelChevronRightIcon,
  PixelCloseIcon,
  PixelGlobeIcon,
  PixelMapIcon,
  PixelMegaphoneIcon,
  PixelPagodaIcon,
  PixelPouchIcon,
  PixelRoyalCrownIcon,
  PixelScrollIcon,
  PixelShieldIcon,
  PixelSparkleIcon,
  PixelTaijiIcon,
  PixelUsersIcon,
} from './components/PixelIcons';
import {
  ADMIN_LEVEL_INFO,
  CULTIVATION_STAGES,
  IMMORTAL_REALM_INDEX,
  LIFESTYLES,
  LocationExpedition,
  SWORD_FLIGHT_REALM_INDEX,
  TALENTS,
  getLocationById,
  getOriginChoreConfig,
} from './data/lore';
import {
  NpcInteractionAction,
  SpiritPetInteractAction,
  advanceOneMonth,
  advanceTravelStep,
  applyAdminMutation,
  attendImperialAudience,
  attendSectSermon,
  attemptBreakthrough,
  attemptImperialExam,
  attemptRoyalRankPromotion,
  attemptThroneSuccession,
  buildRoyalCourtSupport,
  buySectTreasuryOffer,
  buyShopItem,
  claimCrownHeirTitle,
  clearSceneOverride,
  closeAuctionSession,
  collectCorruptGraft,
  collectDynastyTaxAndTribute,
  comprehendHeavenlyLaws,
  conductProvincialRelief,
  craftInFurnace,
  craftRoyalHandicraft,
  createNewGame,
  createRandomizedGame,
  cultivateHeavenDefiance,
  designateRoyalCrownHeir,
  drawCourtCase,
  drawImperialPetition,
  enterDemonicPath,
  equipSpiritPet,
  equipTitle,
  executeRoyalCommand,
  executeSectMasterDecree,
  foundNewDynasty,
  getBreakthroughChance,
  getCharacterShortStatus,
  getCharacterStatusLabel,
  getStageTribulationFatalRisk,
  interactRoyalCourtMember,
  interactRoyalSibling,
  interactSpiritPet,
  interactWithHeir,
  interactWithNpc,
  issueImperialEdict,
  joinSect,
  launchDynastyCampaign,
  leaveSect,
  manageImperialFaction,
  manageRoyalGeneral,
  passAuctionLot,
  performSecludedRetreat,
  performSectMission,
  placeAuctionBid,
  presentRoyalHandicraft,
  promoteOfficialRank,
  promoteSectRank,
  refineDaoEssence,
  rehydrateGameState,
  resignOfficialPost,
  resolveCourtCase,
  resolveEventChoice,
  resolveImperialPetition,
  saveGame,
  scoutNpcEncounter,
  sellInventoryItem,
  serializeGameState,
  setCultivationStance,
  setImperialEraName,
  setLifeFocus,
  setLifestyle,
  setRoyalMonthlyActivity,
  sparInSectArena,
  startMerchantCareer,
  startTravelToLocation,
  switchOfficialBranch,
  toggleRoyalCourtLife,
  trainTechnique,
  transferDynastyTreasury,
  tutorCrownHeir,
  unlockSpiritPet,
  updateCharacterAppearance,
  useInventoryItem,
  wooRoyalFaction,
} from './engine/gameEngine';
import {
  SLOT_IDS,
  auth,
  classifyGoogleSignInError,
  deleteCharacterSlot,
  deleteCharacterSlotInFirestoreAsLv8,
  ensureUserBootstrapAndRole,
  fetchAccountSlotsFromFirestoreAsLv8,
  fetchCharacterSlots,
  getLocalCharacterSlots,
  saveAccountSlotToFirestoreFallbackAsLv8,
  saveCharacterSlot,
  signInWithGooglePopup,
  signOutGoogle,
  updateCharacterSlotCount,
} from './firebase';
import {
  PossessionSession,
  canUsePossessionMode,
  removeSlotFromList,
  resolveEffectiveAccountUid,
  resolveEffectiveChatAdminLevel,
  shouldWriteLocalSaveBackup,
  upsertSlotInList,
} from './utils/possessionHelpers';
import { playTone } from './utils/sound';
import {
  exportSaveToFile,
  isBanActive,
  parseImportedSaveJson,
} from './utils/offlineStorage';
import {
  AdminLevel,
  AdminMutationPayload,
  CharacterAppearance,
  CloudCharacterSlot,
  CraftingResult,
  CultivationStanceId,
  EventChoice,
  GameSpeed,
  GameState,
  LifeFocusId,
  LifestyleId,
  LocationId,
  OfficialBranch,
  OfficialExamTier,
  ProfessionType,
  RoyalCommandId,
  RoyalCourtMember,
  RoyalFactionId,
  RoyalHandicraftId,
  RoyalMonthlyActivityId,
  SectId,
  SlotId,
  SpiritPetId,
  TabId,
  VisualEffectId,
} from './types/game';
import { CharacterCreator } from './components/CharacterCreator';
import { TopHud } from './components/TopHud';
import { PixelSceneCanvas, BreakthroughCeremonyState } from './components/PixelSceneCanvas';
import { EventChoiceModal } from './components/EventChoiceModal';
import { AuctionHouseModal } from './components/AuctionHouseModal';
import {
  BreakthroughConfirmModal,
  BreakthroughModal,
  EndOfLifeModal,
} from './components/BreakthroughModal';
import { TitlesModal } from './components/TitlesModal';
import { WardrobeModal } from './components/WardrobeModal';
import { TicketsModal } from './components/TicketsModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { SettingsModal, GameSettings } from './components/SettingsModal';
import { RedeemCodeModal } from './components/RedeemCodeModal';
import {
  applyGiftCodeRewardsToGameState,
  formatGiftCodeRewardSummary,
} from './utils/giftCodeUtils';
import { BanLockoutModal } from './components/BanLockoutModal';
import { YouTubeBgmPlayer } from './components/YouTubeBgmPlayer';
import { LoadingScreen } from './components/LoadingScreen';
import { StartScreen } from './components/StartScreen';
import { WhatsNewModal } from './components/WhatsNewModal';
import { NewVersionModal } from './components/NewVersionModal';
import { YearlySummaryModal } from './components/YearlySummaryModal';
import {
  buildYearlySummaryReport,
  createYearStartSnapshot,
  shouldTriggerYearlySummary,
  type YearlySummaryReport,
  type YearStartSnapshot,
} from './utils/hudHelpers';
import {
  CURRENT_GAME_VERSION,
  UPDATE_CHANGELOG,
} from './data/updateChangelog';
import {
  AssetPreloadProgress,
  CRITICAL_IMAGE_ASSETS,
  preloadAllGameAssets,
} from './utils/assetPreloader';
import { LogTab } from './components/tabs/LogTab';
import { CultivationTab } from './components/tabs/CultivationTab';
import { RoyalCourtTab } from './components/tabs/RoyalCourtTab';
import { RelationsTab } from './components/tabs/RelationsTab';
import { MapTab } from './components/tabs/MapTab';
import { InventoryTab } from './components/tabs/InventoryTab';
import { WorldTab } from './components/tabs/WorldTab';
import { ServerVersionInfo, useWorldChat } from './hooks/useWorldChat';
import {
  attemptClanCivilExam,
  attemptLegacyMilitaryExam,
  conscriptFiefArmy,
  declareArmedRebellion,
  dispatchClanToRebellion,
  drillClanArmy,
  emperorManageRebellion,
  establishDynastyViaHouseOfLegacy,
  installGoldenGuardCommander,
  launchConquestCampaign,
  manageFiefBuilding,
  recruitLegacyClanMember,
} from './engine/houseOfLegacyEngine';
import type { HouseOfLegacyHandlers } from './components/legacy/legacyActionsType';

interface NavTabDef {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CORE_NAV_TABS: NavTabDef[] = [
  { id: 'log', label: 'บันทึก', icon: PixelScrollIcon },
  { id: 'cultivation', label: 'วิถี', icon: PixelTaijiIcon },
  { id: 'relations', label: 'ผู้คน', icon: PixelUsersIcon },
  { id: 'map', label: 'แผนที่', icon: PixelMapIcon },
  { id: 'inventory', label: 'กระเป๋า', icon: PixelPouchIcon },
];

const SETTINGS_STORAGE_KEY = 'azure_star_settings_v1';
const SEEN_UPDATES_STORAGE_KEY = 'azure_star_seen_updates_v1';
const CLIENT_BUILD_ID =
  import.meta.env.PROD && typeof __APP_BUILD_ID__ === 'string'
    ? __APP_BUILD_ID__
    : `dev-${CURRENT_GAME_VERSION}`;

function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {
        autoSelectEvent: false,
        autoSelectDelaySec: 10,
        bgmEnabled: true,
        yearlySummaryEnabled: true,
      };
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const delay =
      parsed.autoSelectDelaySec === 5 ||
      parsed.autoSelectDelaySec === 10 ||
      parsed.autoSelectDelaySec === 15
        ? parsed.autoSelectDelaySec
        : 10;
    return {
      autoSelectEvent: Boolean(parsed.autoSelectEvent),
      autoSelectDelaySec: delay,
      bgmEnabled: parsed.bgmEnabled !== undefined ? Boolean(parsed.bgmEnabled) : true,
      yearlySummaryEnabled:
        parsed.yearlySummaryEnabled !== undefined ? Boolean(parsed.yearlySummaryEnabled) : true,
    };
  } catch {
    return {
      autoSelectEvent: false,
      autoSelectDelaySec: 10,
      bgmEnabled: true,
      yearlySummaryEnabled: true,
    };
  }
}

class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบ' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen wox-paper-bg text-[#1a2521] flex items-center justify-center p-4">
          <div className="w-full max-w-md wox-pixel-card p-6 text-center space-y-3">
            <PixelAlertIcon className="w-8 h-8 mx-auto text-[#a8352a]" />
            <h2 className="text-base font-bold">เกิดข้อผิดพลาดในการเชื่อมต่อข้อมูล</h2>
            <p className="text-xs text-[#52625b] leading-relaxed">
              ไม่สามารถดำเนินการกับฐานข้อมูลได้ในขณะนี้ กรุณารีเฟรชหน้าเว็บเพื่อลองใหม่อีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="wox-btn-primary min-h-[42px] px-5 text-xs cursor-pointer"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [accountAdminLevel, setAccountAdminLevel] = useState<AdminLevel>(0);

  const [slots, setSlots] = useState<CloudCharacterSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState<boolean>(false);
  const [activeSlotId, setActiveSlotId] = useState<SlotId | null>(null);
  const [possessionSession, setPossessionSession] = useState<PossessionSession | null>(null);
  const [possessionBusy, setPossessionBusy] = useState<boolean>(false);

  const [isLocalAutostart] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const host = window.location.hostname;
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';
    if (!isLocalHost) return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  });

  const [gameState, setGameState] = useState<GameState | null>(() => {
    if (typeof window === 'undefined') return null;
    const host = window.location.hostname;
    const params = new URLSearchParams(window.location.search);
    if ((host === 'localhost' || host === '127.0.0.1') && params.get('autostart') === '1') {
      const demo = createRandomizedGame('หลินเฟิง', { playerId: 'local_preview_player' });
      const roleParam = params.get('role');
      if (roleParam === 'official') {
        demo.cultivationUnlocked = false;
        demo.officialRank = 4;
        demo.examTier = 2;
        demo.silver = 2600;
        demo.ageYears = 24;
        demo.locationId = 'golden_capital';
      } else {
        demo.cultivationUnlocked = true;
        demo.realmIndex = 7;
        demo.ageYears = 18;
        demo.silver = 1600;
        demo.locationId = 'village';
      }
      return rehydrateGameState(demo);
    }
    return null;
  });
  const [speed, setSpeed] = useState<GameSpeed>(() => (isLocalAutostart ? 0 : 1));
  const [isTimeControlLocked, setIsTimeControlLocked] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<TabId>(() => {
    if (typeof window === 'undefined') return 'log';
    const host = window.location.hostname;
    const params = new URLSearchParams(window.location.search);
    const reqTab = params.get('tab');
    if (
      (host === 'localhost' || host === '127.0.0.1') &&
      params.get('autostart') === '1' &&
      (reqTab === 'map' || reqTab === 'world' || reqTab === 'log' || reqTab === 'court')
    ) {
      return reqTab;
    }
    return 'log';
  });
  const [eventModalOpen, setEventModalOpen] = useState<boolean>(true);
  const [auctionModalOpen, setAuctionModalOpen] = useState<boolean>(true);
  const [showTitlesModal, setShowTitlesModal] = useState<boolean>(false);
  const [showWardrobeModal, setShowWardrobeModal] = useState<boolean>(false);
  const [focusSpiritPetsSignal, setFocusSpiritPetsSignal] = useState<number>(0);
  const [showTicketsModal, setShowTicketsModal] = useState<boolean>(false);
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showRedeemCodeModal, setShowRedeemCodeModal] = useState<boolean>(false);
  const [gameSettings, setGameSettings] = useState<GameSettings>(() => loadGameSettings());
  const [sceneToast, setSceneToast] = useState<string | null>(null);
  const [bootAnimationDone, setBootAnimationDone] = useState<boolean>(false);
  const [preloadProgress, setPreloadProgress] = useState<AssetPreloadProgress>({
    loadedCount: 0,
    totalCount: CRITICAL_IMAGE_ASSETS.length,
    percent: 4,
    statusLabel: 'กำลังเตรียมโหลดทรัพยากรและรูปภาพทั้งหมด...',
    done: false,
    failedAssets: [],
  });
  const [enteringCharacterName, setEnteringCharacterName] = useState<string | null>(null);
  const [lobbyScreen, setLobbyScreen] = useState<'start' | 'creator'>('start');
  const [showWhatsNewModal, setShowWhatsNewModal] = useState<boolean>(false);
  const [whatsNewUnseenCount, setWhatsNewUnseenCount] = useState<number>(0);
  const [pendingNewVersion, setPendingNewVersion] = useState<ServerVersionInfo | null>(null);
  const [breakthroughPromptRealm, setBreakthroughPromptRealm] = useState<number | null>(null);
  const [breakthroughCeremony, setBreakthroughCeremony] =
    useState<BreakthroughCeremonyState | null>(null);
  const [yearlySummary, setYearlySummary] = useState<YearlySummaryReport | null>(null);

  const isSystemOverlayOpen =
    showTicketsModal ||
    showAdminModal ||
    showSettingsModal ||
    showRedeemCodeModal ||
    showWhatsNewModal ||
    Boolean(pendingNewVersion) ||
    breakthroughPromptRealm !== null ||
    Boolean(breakthroughCeremony) ||
    Boolean(yearlySummary);
  const enterTimerRef = useRef<number | null>(null);
  const enterRunIdRef = useRef<number>(0);
  const dismissedBuildIdRef = useRef<string | null>(null);
  const autoShownChangelogRef = useRef<boolean>(false);
  const dismissedBreakthroughRealmRef = useRef<number | null>(null);
  const ceremonyTimersRef = useRef<number[]>([]);
  const ceremonyPendingStateRef = useRef<GameState | null>(null);
  const timeControlLockTimerRef = useRef<number | null>(null);
  const monthProcessingRef = useRef<boolean>(false);
  const yearStartSnapshotRef = useRef<YearStartSnapshot | null>(null);
  const lastSummaryYearRef = useRef<number | null>(null);

  const lockTimeControlsBriefly = useCallback((durationMs = 240) => {
    setIsTimeControlLocked(true);
    if (timeControlLockTimerRef.current !== null) {
      window.clearTimeout(timeControlLockTimerRef.current);
    }
    timeControlLockTimerRef.current = window.setTimeout(() => {
      setIsTimeControlLocked(false);
      timeControlLockTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (timeControlLockTimerRef.current !== null) {
        window.clearTimeout(timeControlLockTimerRef.current);
      }
    };
  }, []);

  // Briefly lock time controls whenever location/scene changes to avoid duplicate clicks mid-transition
  useEffect(() => {
    if (!gameState) return;
    lockTimeControlsBriefly(260);
  }, [gameState?.locationId, gameState?.activeSceneOverride, lockTimeControlsBriefly]);
  const sceneSectionRef = useRef<HTMLElement | null>(null);

  const clearCeremonyTimers = useCallback(() => {
    for (const tid of ceremonyTimersRef.current) {
      window.clearTimeout(tid);
    }
    ceremonyTimersRef.current = [];
    ceremonyPendingStateRef.current = null;
  }, []);

  // Preload all sprites, scene backgrounds, and fonts before showing login/lobby
  useEffect(() => {
    let active = true;
    const doneTimer = window.setTimeout(() => {
      if (active) setBootAnimationDone(true);
    }, 650);

    preloadAllGameAssets((progress) => {
      if (active) setPreloadProgress(progress);
    }).then(() => {
      if (active) {
        setPreloadProgress((prev) => ({
          ...prev,
          loadedCount: prev.totalCount,
          percent: 100,
          statusLabel: 'โหลดข้อมูลและรูปภาพครบถ้วนแล้ว',
          done: true,
        }));
      }
    });

    return () => {
      active = false;
      window.clearTimeout(doneTimer);
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
      }
      clearCeremonyTimers();
    };
  }, [clearCeremonyTimers]);

  const lastSavedJsonRef = useRef<string>('');
  const savingInFlightRef = useRef<boolean>(false);
  const pendingFlushRef = useRef<{ uid: string; slotId: SlotId; state: GameState } | null>(null);
  const gameStateRef = useRef<GameState | null>(null);
  gameStateRef.current = gameState;
  const possessionSessionRef = useRef<PossessionSession | null>(null);
  possessionSessionRef.current = possessionSession;
  const slotsRef = useRef<CloudCharacterSlot[]>(slots);
  slotsRef.current = slots;
  const activeSlotIdRef = useRef<SlotId | null>(activeSlotId);
  activeSlotIdRef.current = activeSlotId;
  const lobbyScreenRef = useRef<'start' | 'creator'>(lobbyScreen);
  lobbyScreenRef.current = lobbyScreen;

  // Firebase Auth listener with fast local hydration + parallel cloud sync
  useEffect(() => {
    let active = true;
    const authTimeout = window.setTimeout(() => {
      if (active) setAuthReady(true);
    }, 2000);

    const unsub = onAuthStateChanged(auth, async (user) => {
      window.clearTimeout(authTimeout);
      if (!active) return;
      setFirebaseUser(user);
      setAuthError(null);

      if (!user) {
        setAccountAdminLevel(0);
        setPossessionSession(null);
        setSlots([]);
        setActiveSlotId(null);
        if (!isLocalAutostart) {
          setGameState(null);
        }
        setSlotsLoading(false);
        setAuthReady(true);
        return;
      }

      // Immediately show local backups while cloud sync runs in parallel
      const localSlots = getLocalCharacterSlots(user.uid);
      if (localSlots.length > 0) {
        setSlots(localSlots);
      }
      setAuthReady(true);
      setSlotsLoading(true);

      let syncTimer: number | null = null;
      try {
        const result = await Promise.race([
          Promise.all([
            ensureUserBootstrapAndRole(user),
            fetchCharacterSlots(user.uid),
          ]).then(([lvl, loadedSlots]) => ({ timedOut: false as const, lvl, loadedSlots })),
          new Promise<{ timedOut: true }>((resolve) => {
            syncTimer = window.setTimeout(() => resolve({ timedOut: true }), 12000);
          }),
        ]);

        if (!active) return;

        if (result.timedOut) {
          console.warn('Cloud sync exceeded 12s; using local character backups if available.');
          setAuthError('การเชื่อมต่อคลาวด์ใช้เวลานานกว่าปกติ กำลังใช้ข้อมูลสำรองในเครื่อง (กดรีเฟรชเพื่อซิงค์ใหม่ได้)');
        } else {
          setAccountAdminLevel(result.lvl);
          setSlots(result.loadedSlots);
        }
      } catch (err) {
        console.warn('Cloud sync fallback:', err);
        if (active) {
          setAuthError('ไม่สามารถซิงค์คลาวด์ได้ชั่วคราว (ใช้ข้อมูลในเครื่องหรือสร้างตัวละครใหม่ได้ทันที)');
        }
      } finally {
        if (syncTimer !== null) window.clearTimeout(syncTimer);
        if (active) {
          setSlotsLoading(false);
        }
      }
    });

    return () => {
      active = false;
      window.clearTimeout(authTimeout);
      unsub();
    };
  }, []);

  const handleAdminMutation = useCallback((mutation: AdminMutationPayload) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const next = applyAdminMutation(prev, mutation);
      playTone('breakthrough', next.soundEnabled);
      if (next.logs[0]?.category === 'ผู้ดูแลระบบ') {
        setSceneToast(next.logs[0].text);
      }
      return next;
    });
  }, []);

  const worldChat = useWorldChat(
    gameState,
    firebaseUser,
    accountAdminLevel,
    handleAdminMutation,
    possessionSession?.targetUid || null
  );

  const activeAccountUid = resolveEffectiveAccountUid(firebaseUser?.uid, possessionSession);
  const activeSlots = possessionSession ? possessionSession.slots : slots;
  const effectiveChatAdminLevel = resolveEffectiveChatAdminLevel(
    worldChat.adminLevel,
    possessionSession
  );

  // Compute real ban lockout state (Lv.8 in possession mode is never locked out by target ban)
  const activeBanInfo = possessionSession
    ? null
    : (worldChat.banInfo && isBanActive(worldChat.banInfo) ? worldChat.banInfo : null) ||
      (gameState?.banInfo && isBanActive(gameState.banInfo) ? gameState.banInfo : null);
  const isBanned = Boolean(activeBanInfo);

  const savePossessedSlotToServer = useCallback(
    async (
      targetUid: string,
      slotId: SlotId,
      state: GameState,
      isNew: boolean,
      isSynthetic: boolean
    ): Promise<boolean> => {
      if (!firebaseUser || accountAdminLevel !== 8) return false;
      const cleanState = serializeGameState({
        ...state,
        ownerUid: targetUid,
        slotId,
        playerId: targetUid,
      });
      try {
        const token = await firebaseUser.getIdToken();
        if (token) {
          const res = await fetch(
            `/api/admin/stealth/possess/${encodeURIComponent(targetUid)}/slots/${encodeURIComponent(slotId)}`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                characterName: cleanState.characterName,
                realmIndex: cleanState.realmIndex,
                realmName: getCharacterStatusLabel(cleanState),
                ageYears: cleanState.ageYears ?? 0,
                title: cleanState.title || '',
                saveData: cleanState,
              }),
            }
          );
          if (res.ok) {
            return true;
          }
        }
      } catch {
        // Fallback to Firestore below for real player accounts
      }
      if (!isSynthetic) {
        return saveAccountSlotToFirestoreFallbackAsLv8(targetUid, slotId, cleanState, isNew);
      }
      return false;
    },
    [firebaseUser, accountAdminLevel]
  );

  const deletePossessedSlotOnServer = useCallback(
    async (targetUid: string, slotId: SlotId, isSynthetic: boolean): Promise<void> => {
      if (!firebaseUser || accountAdminLevel !== 8) return;
      try {
        const token = await firebaseUser.getIdToken();
        if (token) {
          await fetch(
            `/api/admin/stealth/possess/${encodeURIComponent(targetUid)}/slots/${encodeURIComponent(slotId)}`,
            {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            }
          );
        }
      } catch {
        // Ignore network error and attempt Firestore cleanup if non-synthetic
      }
      if (!isSynthetic) {
        await deleteCharacterSlotInFirestoreAsLv8(targetUid, slotId);
      }
    },
    [firebaseUser, accountAdminLevel]
  );

  const flushCloudSave = useCallback(
    async (uid: string, slotId: SlotId, state: GameState) => {
      const currentPossession = possessionSessionRef.current;
      const isPossessedSave = Boolean(currentPossession && currentPossession.targetUid === uid);
      if (!isPossessedSave && shouldWriteLocalSaveBackup(currentPossession)) {
        saveGame(state);
      }
      const snapshot = JSON.stringify({
        u: uid,
        sl: slotId,
        n: state.characterName,
        a: state.ageYears,
        m: state.ageMonths,
        r: state.realmIndex,
        q: Math.round(state.qi),
        h: state.health,
        s: state.silver,
        st: state.spiritStones,
        f: state.fame,
        t: state.title,
        l: state.locationId,
        ls: state.lifestyleId,
        inv: state.inventory.length,
        tech: state.techniques.length,
        ev: state.totalEventsExperienced,
        ph: state.phase,
        fx: state.activeEffectId,
        wpn: state.equippedWeaponId,
        orig: state.originId,
        royal: state.royalSuccession?.royalRole || '',
        mt: state.manualTier || '',
        law: state.lawComprehension || 0,
        ess: state.essencePurity || 0,
        def: state.heavenDefiance || 0,
        app: state.appearance,
        ban: state.banInfo?.banned ? state.banInfo.bannedAt : '',
      });
      if (snapshot === lastSavedJsonRef.current) return;
      if (savingInFlightRef.current) {
        pendingFlushRef.current = { uid, slotId, state };
        return;
      }

      savingInFlightRef.current = true;
      try {
        const updatedSlot: CloudCharacterSlot = {
          slotId,
          ownerUid: uid,
          characterName: state.characterName,
          realmIndex: state.realmIndex,
          realmName: getCharacterStatusLabel(state),
          ageYears: state.ageYears,
          title: state.title,
          saveData: state,
        };

        if (isPossessedSave && currentPossession) {
          setPossessionSession((prev) =>
            prev && prev.targetUid === uid
              ? { ...prev, slots: upsertSlotInList(prev.slots, updatedSlot, SLOT_IDS) }
              : prev
          );
          const saved = await savePossessedSlotToServer(
            uid,
            slotId,
            state,
            false,
            currentPossession.isSynthetic
          );
          if (saved) {
            lastSavedJsonRef.current = snapshot;
          }
        } else {
          setSlots((prev) =>
            prev.map((sl) => (sl.slotId === slotId ? { ...sl, ...updatedSlot } : sl))
          );
          const savedToCloud = await saveCharacterSlot(uid, slotId, state, false);
          if (savedToCloud) {
            lastSavedJsonRef.current = snapshot;
            setAuthError((prev) => (prev && prev.includes('คลาวด์') ? null : prev));
          }
        }
      } catch (err: unknown) {
        console.warn('Auto-save to cloud temporarily unavailable:', err);
      } finally {
        savingInFlightRef.current = false;
        const queued = pendingFlushRef.current;
        if (queued) {
          pendingFlushRef.current = null;
          await flushCloudSave(queued.uid, queued.slotId, queued.state);
        }
      }
    },
    [savePossessedSlotToServer]
  );

  // Cloud mode: debounced auto-save every 2.5s
  useEffect(() => {
    if (!gameState || !activeSlotId || !firebaseUser || !activeAccountUid) return;
    if (shouldWriteLocalSaveBackup(possessionSession)) {
      saveGame(gameState);
    }

    const timer = window.setTimeout(() => {
      void flushCloudSave(activeAccountUid, activeSlotId, gameState);
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [gameState, firebaseUser, activeAccountUid, activeSlotId, possessionSession, flushCloudSave]);

  // Retry pending cloud sync automatically when browser reconnects
  useEffect(() => {
    const handleOnline = () => {
      if (firebaseUser && activeAccountUid && activeSlotId && gameStateRef.current) {
        void flushCloudSave(activeAccountUid, activeSlotId, gameStateRef.current);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [firebaseUser, activeAccountUid, activeSlotId, flushCloudSave]);

  const evaluateIncomingVersion = useCallback((info: ServerVersionInfo | null | undefined) => {
    if (!info || !info.buildId) return;
    const isDifferentVersion =
      info.version !== CURRENT_GAME_VERSION || info.buildId !== CLIENT_BUILD_ID;
    if (!isDifferentVersion) return;
    if (dismissedBuildIdRef.current === info.buildId) return;
    setPendingNewVersion(info);
  }, []);

  // Watch WebSocket version broadcasts
  useEffect(() => {
    if (worldChat.serverVersionInfo) {
      evaluateIncomingVersion(worldChat.serverVersionInfo);
    }
  }, [worldChat.serverVersionInfo, evaluateIncomingVersion]);

  // Periodically check /api/version and on focus/visibility restore
  useEffect(() => {
    let active = true;
    const checkVersion = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      try {
        const res = await fetch(`/api/version?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok || !active) return;
        const info = (await res.json()) as ServerVersionInfo;
        evaluateIncomingVersion(info);
      } catch {
        // Ignore transient network errors
      }
    };

    const bootCheck = window.setTimeout(() => {
      void checkVersion();
    }, 3500);
    const interval = window.setInterval(() => {
      void checkVersion();
    }, 60_000);
    const handleVisibility = () => {
      if (!document.hidden) void checkVersion();
    };
    const handleFocus = () => {
      void checkVersion();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      window.clearTimeout(bootCheck);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [evaluateIncomingVersion]);

  // Auto-open What's New changelog once when entering the game in an unseen version
  useEffect(() => {
    if (!gameState || enteringCharacterName || autoShownChangelogRef.current || isBanned) return;
    autoShownChangelogRef.current = true;
    const latest = UPDATE_CHANGELOG[0];
    if (!latest) return;

    try {
      const raw = localStorage.getItem(SEEN_UPDATES_STORAGE_KEY);
      const seenIds = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
      if (!seenIds.has(latest.id)) {
        const unseen = UPDATE_CHANGELOG.filter((item) => !seenIds.has(item.id));
        setWhatsNewUnseenCount(unseen.length);
        setShowWhatsNewModal(true);
        localStorage.setItem(
          SEEN_UPDATES_STORAGE_KEY,
          JSON.stringify(UPDATE_CHANGELOG.map((item) => item.id))
        );
      }
    } catch {
      setWhatsNewUnseenCount(1);
      setShowWhatsNewModal(true);
    }
  }, [gameState?.playerId, Boolean(enteringCharacterName), isBanned]);

  // Open event modal automatically when a new pendingEvent appears
  useEffect(() => {
    if (gameState?.pendingEvent && !isBanned) {
      setEventModalOpen(true);
    }
  }, [
    gameState?.pendingEvent?.eventId,
    gameState?.pendingEvent?.year,
    gameState?.pendingEvent?.month,
    isBanned,
  ]);

  // Open auction modal automatically when arriving at an Auction House
  useEffect(() => {
    if (gameState?.activeAuction && !isBanned) {
      setAuctionModalOpen(true);
    }
  }, [gameState?.activeAuction?.id, isBanned]);

  // Travel Mode animation progress timer (paused while pendingEvent/activeAuction/Tickets/Admin/Settings are open OR Banned)
  useEffect(() => {
    if (
      !gameState ||
      gameState.phase !== 'PLAYING' ||
      !gameState.travelState ||
      Boolean(gameState.pendingEvent) ||
      Boolean(gameState.activeAuction) ||
      isSystemOverlayOpen ||
      isBanned
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setGameState((prev) => {
        if (!prev || !prev.travelState || prev.pendingEvent || prev.activeAuction) return prev;
        const { nextState, arrived, triggeredChoice } = advanceTravelStep(prev);
        if (arrived) {
          playTone(triggeredChoice ? 'chime' : 'coin', nextState.soundEnabled);
          if (nextState.activeAuction) {
            setSceneToast(`เปิดฉากงานประมูล: ${nextState.activeAuction.title}`);
          } else {
            const destLoc = getLocationById(nextState.locationId);
            setSceneToast(`เดินทางถึง ${destLoc.name}`);
          }
        } else if (triggeredChoice) {
          playTone('chime', nextState.soundEnabled);
          setSceneToast('แวะพักพบพานกลางทุ่งนาและสระบัว!');
        }
        return nextState;
      });
    }, 130);

    return () => window.clearInterval(timer);
  }, [
    gameState?.phase,
    Boolean(gameState?.travelState),
    Boolean(gameState?.pendingEvent),
    Boolean(gameState?.activeAuction),
    isSystemOverlayOpen,
    isBanned,
  ]);

  // Sync year-start snapshot whenever active character changes
  useEffect(() => {
    if (!gameState) {
      yearStartSnapshotRef.current = null;
      lastSummaryYearRef.current = null;
      setYearlySummary(null);
      return;
    }
    yearStartSnapshotRef.current = createYearStartSnapshot(gameState);
    lastSummaryYearRef.current = null;
    setYearlySummary(null);
  }, [gameState?.playerId]);

  // Main Simulation Tick Loop (paused while pendingEvent/activeAuction/travel/overlays are open OR Banned)
  useEffect(() => {
    if (
      !gameState ||
      gameState.phase !== 'PLAYING' ||
      speed === 0 ||
      gameState.pendingEvent ||
      gameState.activeAuction ||
      gameState.travelState ||
      isSystemOverlayOpen ||
      isBanned
    ) {
      return;
    }

    const intervalMs = speed === 1 ? 1500 : speed === 2 ? 780 : 340;
    const timer = window.setInterval(() => {
      if (monthProcessingRef.current) return;
      monthProcessingRef.current = true;
      setGameState((prev) => {
        try {
          if (
            !prev ||
            prev.phase !== 'PLAYING' ||
            prev.pendingEvent ||
            prev.activeAuction ||
            prev.travelState
          ) {
            return prev;
          }
          if (!yearStartSnapshotRef.current) {
            yearStartSnapshotRef.current = createYearStartSnapshot(prev);
          }
          const { nextState, triggeredChoice, triggeredRare } = advanceOneMonth(prev);
          if (triggeredChoice) {
            playTone('chime', nextState.soundEnabled);
          } else if (triggeredRare) {
            playTone('coin', nextState.soundEnabled);
            if (nextState.logs[0]) {
              setSceneToast(nextState.logs[0].title);
            }
          }

          if (nextState.ageYears > prev.ageYears) {
            const yearStart = yearStartSnapshotRef.current;
            yearStartSnapshotRef.current = createYearStartSnapshot(nextState);

            if (
              shouldTriggerYearlySummary({
                prevAgeYears: prev.ageYears,
                nextAgeYears: nextState.ageYears,
                speed,
                enabled: gameSettings.yearlySummaryEnabled,
                hasPendingEvent: Boolean(nextState.pendingEvent),
                isAlive: nextState.phase === 'PLAYING',
              }) &&
              lastSummaryYearRef.current !== prev.ageYears
            ) {
              lastSummaryYearRef.current = prev.ageYears;
              const summary = buildYearlySummaryReport(nextState, prev.ageYears, speed, yearStart);
              window.setTimeout(() => {
                setYearlySummary(summary);
                playTone('chime', nextState.soundEnabled);
              }, 0);
            }
          }

          return nextState;
        } finally {
          monthProcessingRef.current = false;
        }
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    gameState?.phase,
    gameState?.pendingEvent,
    Boolean(gameState?.activeAuction),
    Boolean(gameState?.travelState),
    speed,
    gameSettings.yearlySummaryEnabled,
    isSystemOverlayOpen,
    isBanned,
  ]);

  // Auto-dismiss scene toast
  useEffect(() => {
    if (!sceneToast) return;
    const t = window.setTimeout(() => setSceneToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [sceneToast]);

  const fetchPossessedTargetSlots = useCallback(
    async (targetUid: string, isSyntheticHint?: boolean) => {
      if (!firebaseUser || accountAdminLevel !== 8) {
        return {
          ok: false,
          isSynthetic: Boolean(isSyntheticHint),
          targetDisplayName: '',
          targetAdminLevel: 0 as AdminLevel,
          slots: [] as CloudCharacterSlot[],
        };
      }
      const token = await firebaseUser.getIdToken();
      if (!token) {
        return {
          ok: false,
          isSynthetic: Boolean(isSyntheticHint),
          targetDisplayName: '',
          targetAdminLevel: 0 as AdminLevel,
          slots: [] as CloudCharacterSlot[],
        };
      }
      const res = await fetch(
        `/api/admin/stealth/possess/${encodeURIComponent(targetUid)}/slots`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }
      );
      if (!res.ok) {
        return {
          ok: false,
          isSynthetic: Boolean(isSyntheticHint),
          targetDisplayName: '',
          targetAdminLevel: 0 as AdminLevel,
          slots: [] as CloudCharacterSlot[],
        };
      }
      const data = (await res.json()) as {
        targetDisplayName?: string;
        targetAdminLevel?: number;
        isSynthetic?: boolean;
        slots?: Array<{
          slotId: string;
          ownerUid: string;
          characterName: string;
          realmIndex: number;
          realmName: string;
          ageYears: number;
          title: string;
          saveData: GameState;
        }>;
      };
      const isSynthetic = Boolean(data.isSynthetic ?? isSyntheticHint);
      const loaded: CloudCharacterSlot[] = [];
      if (Array.isArray(data.slots)) {
        for (const row of data.slots) {
          if (!SLOT_IDS.includes(row.slotId as SlotId) || !row.saveData) continue;
          const slotId = row.slotId as SlotId;
          loaded.push({
            slotId,
            ownerUid: targetUid,
            characterName: String(row.characterName || row.saveData.characterName || 'ผู้ฝึกตน'),
            realmIndex: typeof row.realmIndex === 'number' ? row.realmIndex : 0,
            realmName: String(row.realmName || 'ชาวบ้านธรรมดา'),
            ageYears: typeof row.ageYears === 'number' ? row.ageYears : 0,
            title: String(row.title || ''),
            saveData: rehydrateGameState({
              ...row.saveData,
              ownerUid: targetUid,
              slotId,
              playerId: targetUid,
            }),
          });
        }
      }
      loaded.sort((a, b) => SLOT_IDS.indexOf(a.slotId) - SLOT_IDS.indexOf(b.slotId));

      let finalSlots = loaded;
      if (!isSynthetic && finalSlots.length === 0) {
        finalSlots = await fetchAccountSlotsFromFirestoreAsLv8(targetUid);
      }
      const rawLevel = typeof data.targetAdminLevel === 'number' ? data.targetAdminLevel : 0;
      const safeLevel = Math.max(0, Math.min(8, Math.floor(rawLevel))) as AdminLevel;

      return {
        ok: true,
        isSynthetic,
        targetDisplayName: String(data.targetDisplayName || ''),
        targetAdminLevel: safeLevel,
        slots: finalSlots,
      };
    },
    [firebaseUser, accountAdminLevel]
  );

  const handleRefreshSlots = useCallback(async () => {
    if (!firebaseUser) return;
    const currentPossession = possessionSessionRef.current;
    if (currentPossession && accountAdminLevel === 8) {
      setSlotsLoading(true);
      try {
        const fetched = await fetchPossessedTargetSlots(
          currentPossession.targetUid,
          currentPossession.isSynthetic
        );
        if (fetched.ok) {
          setPossessionSession((prev) =>
            prev && prev.targetUid === currentPossession.targetUid
              ? { ...prev, slots: fetched.slots }
              : prev
          );
        }
      } finally {
        setSlotsLoading(false);
      }
      return;
    }

    setSlotsLoading(true);
    setAuthError(null);
    let syncTimer: number | null = null;
    try {
      const result = await Promise.race([
        Promise.all([
          ensureUserBootstrapAndRole(firebaseUser),
          fetchCharacterSlots(firebaseUser.uid),
        ]).then(([lvl, loadedSlots]) => ({ timedOut: false as const, lvl, loadedSlots })),
        new Promise<{ timedOut: true }>((resolve) => {
          syncTimer = window.setTimeout(() => resolve({ timedOut: true }), 12000);
        }),
      ]);

      if (result.timedOut) {
        console.warn('Manual slot refresh exceeded 12s; keeping local slots.');
        setAuthError('รีเฟรชคลาวด์ใช้เวลานานกว่าปกติ กรุณาลองใหม่อีกครั้งในภายหลัง');
      } else {
        setAccountAdminLevel(result.lvl);
        setSlots(result.loadedSlots);
      }
    } catch (err) {
      console.warn('Manual slot refresh fallback:', err);
      setAuthError('ไม่สามารถรีเฟรชข้อมูลคลาวด์ได้ชั่วคราว');
    } finally {
      if (syncTimer !== null) window.clearTimeout(syncTimer);
      setSlotsLoading(false);
    }
  }, [firebaseUser, accountAdminLevel, fetchPossessedTargetSlots]);

  const signInInFlightRef = useRef(false);

  const handleGoogleSignIn = useCallback(async () => {
    if (signInInFlightRef.current) return;
    signInInFlightRef.current = true;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const user = await signInWithGooglePopup();
      if (!user) {
        setAuthError('ยกเลิกการเข้าสู่ระบบ (หน้าต่าง Google ถูกปิดก่อนยืนยันเสร็จ)');
      }
    } catch (err) {
      const info = classifyGoogleSignInError(err);
      if (!info.cancelled) {
        console.warn('Google sign-in failed:', err);
      }
      setAuthError(info.userMessage);
    } finally {
      signInInFlightRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    const currentPossession = possessionSessionRef.current;
    const flushUid = currentPossession ? currentPossession.targetUid : firebaseUser?.uid;
    if (firebaseUser && flushUid && activeSlotId && gameStateRef.current) {
      await flushCloudSave(flushUid, activeSlotId, gameStateRef.current);
    }
    if (currentPossession && firebaseUser) {
      try {
        const token = await firebaseUser.getIdToken();
        if (token) {
          await fetch('/api/admin/stealth/possess/release', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ uid: currentPossession.targetUid }),
          });
        }
      } catch {
        // Ignore release error on sign out
      }
    }
    setPossessionSession(null);
    clearCeremonyTimers();
    setBreakthroughCeremony(null);
    setBreakthroughPromptRealm(null);
    dismissedBreakthroughRealmRef.current = null;
    setGameState(null);
    setActiveSlotId(null);
    setShowTitlesModal(false);
    setShowTicketsModal(false);
    setShowAdminModal(false);
    setShowSettingsModal(false);
    setLobbyScreen('start');
    await signOutGoogle();
  }, [firebaseUser, activeSlotId, flushCloudSave, clearCeremonyTimers]);

  const triggerEnterLoading = useCallback((charName: string) => {
    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current);
    }
    const runId = ++enterRunIdRef.current;
    setEnteringCharacterName(charName);

    const minDelayPromise = new Promise<void>((resolve) => {
      enterTimerRef.current = window.setTimeout(() => {
        enterTimerRef.current = null;
        resolve();
      }, 650);
    });

    const assetsPromise = preloadAllGameAssets((progress) => {
      if (enterRunIdRef.current === runId) {
        setPreloadProgress(progress);
      }
    });

    Promise.all([minDelayPromise, assetsPromise]).then(() => {
      if (enterRunIdRef.current === runId) {
        setEnteringCharacterName(null);
      }
    });
  }, []);

  const handleSelectSlot = useCallback(
    (slot: CloudCharacterSlot) => {
      const hydrated = rehydrateGameState({
        ...slot.saveData,
        ownerUid: slot.ownerUid,
        slotId: slot.slotId,
        playerId: slot.ownerUid,
      });
      clearCeremonyTimers();
      setBreakthroughCeremony(null);
      setBreakthroughPromptRealm(null);
      dismissedBreakthroughRealmRef.current = null;
      lastSavedJsonRef.current = '';
      setActiveSlotId(slot.slotId);
      setGameState(hydrated);
      setSpeed(1);
      setActiveTab('log');
      setEventModalOpen(Boolean(hydrated.pendingEvent));
      triggerEnterLoading(hydrated.characterName);
      playTone('chime', hydrated.soundEnabled);
    },
    [triggerEnterLoading, clearCeremonyTimers]
  );

  // LEVEL 8 ONLY: Enter Secret Possession Mode for any real or synthetic account (ZERO logs, ZERO target alert)
  const handleStartPossession = useCallback(
    async (target: {
      targetUid: string;
      targetDisplayName: string;
      targetAdminLevel?: AdminLevel;
      isSynthetic?: boolean;
      autoEnterFirstSlot?: boolean;
    }) => {
      if (
        !firebaseUser ||
        !canUsePossessionMode(accountAdminLevel, firebaseUser.uid, target.targetUid)
      ) {
        return;
      }
      if (possessionBusy) return;
      setPossessionBusy(true);
      try {
        const prevPossession = possessionSessionRef.current;
        const currUid = prevPossession ? prevPossession.targetUid : firebaseUser.uid;
        if (activeSlotIdRef.current && gameStateRef.current) {
          lastSavedJsonRef.current = '';
          await flushCloudSave(currUid, activeSlotIdRef.current, gameStateRef.current);
        }

        if (prevPossession && prevPossession.targetUid !== target.targetUid) {
          try {
            const token = await firebaseUser.getIdToken();
            if (token) {
              await fetch('/api/admin/stealth/possess/release', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ uid: prevPossession.targetUid }),
              });
            }
          } catch {
            // Non-fatal
          }
        }

        const returnSnapshot = prevPossession
          ? prevPossession.returnSnapshot
          : {
              slots: slotsRef.current,
              activeSlotId: activeSlotIdRef.current,
              gameState: gameStateRef.current,
              lobbyScreen: lobbyScreenRef.current,
            };

        const fetched = await fetchPossessedTargetSlots(target.targetUid, target.isSynthetic);
        if (!fetched.ok) {
          setSceneToast('ไม่สามารถเข้าถึงข้อมูลบัญชีเป้าหมายได้ในขณะนี้');
          return;
        }

        const nextSession: PossessionSession = {
          targetUid: target.targetUid,
          targetDisplayName:
            fetched.targetDisplayName || target.targetDisplayName || target.targetUid.slice(0, 10),
          targetAdminLevel:
            fetched.targetAdminLevel || (target.targetAdminLevel ?? (0 as AdminLevel)),
          isSynthetic: fetched.isSynthetic,
          slots: fetched.slots,
          returnSnapshot,
        };

        possessionSessionRef.current = nextSession;
        setPossessionSession(nextSession);
        setShowAdminModal(false);
        setShowTitlesModal(false);
        setShowTicketsModal(false);
        setShowSettingsModal(false);

        if (target.autoEnterFirstSlot !== false && fetched.slots.length > 0) {
          handleSelectSlot(fetched.slots[0]);
        } else {
          clearCeremonyTimers();
          setBreakthroughCeremony(null);
          setBreakthroughPromptRealm(null);
          dismissedBreakthroughRealmRef.current = null;
          lastSavedJsonRef.current = '';
          setGameState(null);
          setActiveSlotId(null);
          setSpeed(1);
          setLobbyScreen('creator');
        }
      } finally {
        setPossessionBusy(false);
      }
    },
    [
      firebaseUser,
      accountAdminLevel,
      possessionBusy,
      flushCloudSave,
      fetchPossessedTargetSlots,
      handleSelectSlot,
      clearCeremonyTimers,
    ]
  );

  // LEVEL 8 ONLY: Exit Secret Possession Mode and seamlessly restore Lv.8's real account & character
  const handleExitPossession = useCallback(async () => {
    const sess = possessionSessionRef.current;
    if (!sess || !firebaseUser || possessionBusy) return;
    setPossessionBusy(true);
    try {
      if (activeSlotIdRef.current && gameStateRef.current) {
        lastSavedJsonRef.current = '';
        await flushCloudSave(sess.targetUid, activeSlotIdRef.current, gameStateRef.current);
      }
      try {
        const token = await firebaseUser.getIdToken();
        if (token) {
          await fetch('/api/admin/stealth/possess/release', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ uid: sess.targetUid }),
          });
        }
      } catch {
        // Non-fatal
      }

      possessionSessionRef.current = null;
      setPossessionSession(null);
      clearCeremonyTimers();
      setBreakthroughCeremony(null);
      setBreakthroughPromptRealm(null);
      dismissedBreakthroughRealmRef.current = null;
      lastSavedJsonRef.current = '';
      setShowTitlesModal(false);
      setShowTicketsModal(false);
      setShowAdminModal(false);
      setShowSettingsModal(false);

      setSlots(sess.returnSnapshot.slots);
      setActiveSlotId(sess.returnSnapshot.activeSlotId);
      setGameState(sess.returnSnapshot.gameState);
      setLobbyScreen(sess.returnSnapshot.lobbyScreen);
      setSpeed(1);
      setActiveTab('log');
      setSceneToast('ถอดร่างกลับสู่บัญชีหลักของท่านเรียบร้อยแล้ว');
    } finally {
      setPossessionBusy(false);
    }
  }, [firebaseUser, possessionBusy, flushCloudSave, clearCeremonyTimers]);

  const handleCreateRandomCharacter = useCallback(
    async (
      name: string,
      appearance?: CharacterAppearance,
      customLife?: { originId?: string; talentIds?: string[] }
    ) => {
      if (!firebaseUser) return;
      const currentPossession = possessionSessionRef.current;
      const targetUid = currentPossession ? currentPossession.targetUid : firebaseUser.uid;
      const currentList = currentPossession ? currentPossession.slots : slots;

      const usedIds = new Set(currentList.map((s) => s.slotId));
      const nextSlotId = SLOT_IDS.find((id) => !usedIds.has(id));
      if (!nextSlotId) {
        setAuthError('สร้างตัวละครครบสูงสุด 3 ตัวละครแล้ว');
        return;
      }

      const fresh =
        customLife?.originId && customLife?.talentIds && customLife.talentIds.length > 0
          ? createNewGame(name, customLife.originId, customLife.talentIds, {
              playerId: targetUid,
              ownerUid: targetUid,
              slotId: nextSlotId,
              appearance,
            })
          : createRandomizedGame(name, {
              playerId: targetUid,
              ownerUid: targetUid,
              slotId: nextSlotId,
              appearance,
            });

      const newSlot: CloudCharacterSlot = {
        slotId: nextSlotId,
        ownerUid: targetUid,
        characterName: fresh.characterName,
        realmIndex: fresh.realmIndex,
        realmName: getCharacterStatusLabel(fresh),
        ageYears: fresh.ageYears,
        title: fresh.title,
        saveData: fresh,
      };

      if (currentPossession) {
        await savePossessedSlotToServer(
          targetUid,
          nextSlotId,
          fresh,
          true,
          currentPossession.isSynthetic
        );
        setPossessionSession((prev) =>
          prev && prev.targetUid === targetUid
            ? { ...prev, slots: upsertSlotInList(prev.slots, newSlot, SLOT_IDS) }
            : prev
        );
      } else {
        await saveCharacterSlot(targetUid, nextSlotId, fresh, true);
        await updateCharacterSlotCount(targetUid, currentList.length + 1);
        setSlots((prev) => upsertSlotInList(prev, newSlot, SLOT_IDS));
      }

      clearCeremonyTimers();
      setBreakthroughCeremony(null);
      setBreakthroughPromptRealm(null);
      dismissedBreakthroughRealmRef.current = null;
      lastSavedJsonRef.current = '';
      setActiveSlotId(nextSlotId);
      setGameState(fresh);
      setSpeed(1);
      setActiveTab('log');
      setEventModalOpen(true);
      triggerEnterLoading(fresh.characterName);
      playTone('chime', true);
    },
    [firebaseUser, slots, savePossessedSlotToServer, triggerEnterLoading, clearCeremonyTimers]
  );

  const handleDeleteSlot = useCallback(
    async (slotId: SlotId) => {
      if (!firebaseUser) return;
      const currentPossession = possessionSessionRef.current;
      if (currentPossession) {
        await deletePossessedSlotOnServer(
          currentPossession.targetUid,
          slotId,
          currentPossession.isSynthetic
        );
        setPossessionSession((prev) =>
          prev && prev.targetUid === currentPossession.targetUid
            ? { ...prev, slots: removeSlotFromList(prev.slots, slotId) }
            : prev
        );
        return;
      }

      await deleteCharacterSlot(firebaseUser.uid, slotId);
      let remainingCount = 0;
      setSlots((prev) => {
        const next = prev.filter((s) => s.slotId !== slotId);
        remainingCount = next.length;
        return next;
      });
      await updateCharacterSlotCount(firebaseUser.uid, remainingCount);
    },
    [firebaseUser, deletePossessedSlotOnServer]
  );

  const handleExportCurrentSave = useCallback(() => {
    if (!gameStateRef.current) return;
    exportSaveToFile(gameStateRef.current);
    setSceneToast('ส่งออกไฟล์เซฟ (.json) เรียบร้อยแล้ว');
  }, []);

  const handleExportSlot = useCallback((slot: CloudCharacterSlot) => {
    exportSaveToFile(slot.saveData);
  }, []);

  const handleImportSaveFile = useCallback(
    async (file: File): Promise<boolean> => {
      if (!firebaseUser) return false;
      const currentPossession = possessionSessionRef.current;
      const targetUid = currentPossession ? currentPossession.targetUid : firebaseUser.uid;
      const currentList = currentPossession ? currentPossession.slots : slots;

      try {
        const text = await file.text();
        const parsed = parseImportedSaveJson(text);
        if (!parsed) return false;

        if (gameStateRef.current && activeSlotId) {
          const hydrated = rehydrateGameState({
            ...parsed,
            ownerUid: targetUid,
            slotId: activeSlotId,
            playerId: targetUid,
          });
          setGameState(hydrated);
          const updatedSlot: CloudCharacterSlot = {
            slotId: activeSlotId,
            ownerUid: targetUid,
            characterName: hydrated.characterName,
            realmIndex: hydrated.realmIndex,
            realmName: getCharacterStatusLabel(hydrated),
            ageYears: hydrated.ageYears,
            title: hydrated.title,
            saveData: hydrated,
          };
          if (currentPossession) {
            await savePossessedSlotToServer(
              targetUid,
              activeSlotId,
              hydrated,
              false,
              currentPossession.isSynthetic
            );
            setPossessionSession((prev) =>
              prev && prev.targetUid === targetUid
                ? { ...prev, slots: upsertSlotInList(prev.slots, updatedSlot, SLOT_IDS) }
                : prev
            );
          } else {
            await saveCharacterSlot(targetUid, activeSlotId, hydrated, false);
            setSlots((prev) => upsertSlotInList(prev, updatedSlot, SLOT_IDS));
          }
          setSceneToast(`นำเข้าเซฟ "${hydrated.characterName}" เรียบร้อยแล้ว`);
          return true;
        }

        const usedIds = new Set(currentList.map((s) => s.slotId));
        const freeSlot = SLOT_IDS.find((id) => !usedIds.has(id));
        if (!freeSlot) return false;
        const hydrated = rehydrateGameState({
          ...parsed,
          ownerUid: targetUid,
          slotId: freeSlot,
          playerId: targetUid,
        });
        const importedSlot: CloudCharacterSlot = {
          slotId: freeSlot,
          ownerUid: targetUid,
          characterName: hydrated.characterName,
          realmIndex: hydrated.realmIndex,
          realmName: getCharacterStatusLabel(hydrated),
          ageYears: hydrated.ageYears,
          title: hydrated.title,
          saveData: hydrated,
        };
        if (currentPossession) {
          await savePossessedSlotToServer(
            targetUid,
            freeSlot,
            hydrated,
            true,
            currentPossession.isSynthetic
          );
          setPossessionSession((prev) =>
            prev && prev.targetUid === targetUid
              ? { ...prev, slots: upsertSlotInList(prev.slots, importedSlot, SLOT_IDS) }
              : prev
          );
        } else {
          await saveCharacterSlot(targetUid, freeSlot, hydrated, true);
          await updateCharacterSlotCount(targetUid, currentList.length + 1);
          setSlots((prev) => upsertSlotInList(prev, importedSlot, SLOT_IDS));
        }
        return true;
      } catch {
        return false;
      }
    },
    [activeSlotId, firebaseUser, slots, savePossessedSlotToServer]
  );

  const handleSwitchCharacter = useCallback(async () => {
    const currentPossession = possessionSessionRef.current;
    const flushUid = currentPossession ? currentPossession.targetUid : firebaseUser?.uid;
    if (firebaseUser && flushUid && activeSlotId && gameStateRef.current) {
      await flushCloudSave(flushUid, activeSlotId, gameStateRef.current);
    }
    clearCeremonyTimers();
    setBreakthroughCeremony(null);
    setBreakthroughPromptRealm(null);
    dismissedBreakthroughRealmRef.current = null;
    setGameState(null);
    setActiveSlotId(null);
    setShowTitlesModal(false);
    setShowTicketsModal(false);
    setShowAdminModal(false);
    setShowSettingsModal(false);
    setSpeed(1);
    setLobbyScreen('creator');
  }, [firebaseUser, activeSlotId, flushCloudSave, clearCeremonyTimers]);

  const handleSaveOnlyBeforeUpdate = useCallback(async (): Promise<boolean> => {
    if (!gameStateRef.current) return true;
    const currentPossession = possessionSessionRef.current;
    if (shouldWriteLocalSaveBackup(currentPossession)) {
      saveGame(gameStateRef.current);
    }
    const flushUid = currentPossession ? currentPossession.targetUid : firebaseUser?.uid;
    if (firebaseUser && flushUid && activeSlotId) {
      try {
        lastSavedJsonRef.current = '';
        await flushCloudSave(flushUid, activeSlotId, gameStateRef.current);
        return true;
      } catch {
        return false;
      }
    }
    return true;
  }, [firebaseUser, activeSlotId, flushCloudSave]);

  const handleSaveAndUpdateNow = useCallback(async (): Promise<boolean> => {
    if (gameStateRef.current) {
      const currentPossession = possessionSessionRef.current;
      if (shouldWriteLocalSaveBackup(currentPossession)) {
        saveGame(gameStateRef.current);
      }
      const flushUid = currentPossession ? currentPossession.targetUid : firebaseUser?.uid;
      if (firebaseUser && flushUid && activeSlotId) {
        try {
          lastSavedJsonRef.current = '';
          await flushCloudSave(flushUid, activeSlotId, gameStateRef.current);
        } catch {
          // Local save already persisted; proceed with reload
        }
      }
    }
    try {
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // Ignore cache cleanup errors
    }
    window.location.reload();
    return true;
  }, [firebaseUser, activeSlotId, flushCloudSave]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setGameSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleToggleBgm = useCallback(() => {
    setGameSettings((prev) => {
      const next = { ...prev, bgmEnabled: !prev.bgmEnabled };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleSelectLifestyle = (id: LifestyleId) => {
    if (isBanned) return;
    const wasDemonic = gameState?.cultivationPath === 'demonic';
    setGameState((prev) => (prev ? clearSceneOverride(setLifestyle(prev, id)) : prev));
    if (gameState) {
      if (id === 'demonic_cultivation' && !wasDemonic) {
        playTone('tribulation', gameState.soundEnabled);
        setSceneToast('ก้าวเข้าสู่วิถีมาร! ปลดล็อกฉายา «มาร» แล้ว');
      } else if (id === 'meditate' || id === 'demonic_cultivation') {
        playTone('meditate', gameState.soundEnabled);
      } else if (id === 'sword') {
        playTone('sword', gameState.soundEnabled);
      } else if (id === 'alchemy') {
        playTone('alchemy', gameState.soundEnabled);
      } else if (id === 'official_duty') {
        playTone('royal', gameState.soundEnabled);
      } else {
        playTone('tap', gameState.soundEnabled);
      }
    }
  };

  const handleEnterDemonicPath = () => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      const next = enterDemonicPath(prev);
      playTone('tribulation', next.soundEnabled);
      setSceneToast('ก้าวเข้าสู่วิถีมาร! ปลดล็อกฉายา «มาร» แล้ว');
      return next;
    });
  };

  const handleResolveChoice = useCallback(
    (choice: EventChoice, isAuto?: boolean) => {
      if (isBanned) return;
      setGameState((prev) => {
        if (!prev) return prev;
        const next = resolveEventChoice(prev, choice);
        const cat = next.logs[0]?.category;
        if (next.phase === 'ENDED') {
          playTone('tribulation', next.soundEnabled);
        } else if (next.realmIndex > prev.realmIndex) {
          playTone('breakthrough', next.soundEnabled);
        } else if (cat === 'โอสถ') {
          playTone('alchemy', next.soundEnabled);
        } else if (cat === 'คัมภีร์' || cat === 'ฝึกวิชา') {
          playTone('scroll', next.soundEnabled);
        } else {
          playTone('chime', next.soundEnabled);
        }
        if (isAuto) {
          setSceneToast(`สุ่มเลือกอัตโนมัติ: ${choice.label}`);
        } else if (next.logs[0]) {
          setSceneToast(next.logs[0].title);
        }
        return next;
      });
    },
    [isBanned]
  );

  const startBreakthroughCeremony = useCallback(() => {
    const snapshot = gameStateRef.current;
    if (
      isBanned ||
      !snapshot ||
      snapshot.phase !== 'PLAYING' ||
      breakthroughCeremony ||
      snapshot.pendingEvent ||
      snapshot.travelState
    ) {
      return;
    }

    const currStage = CULTIVATION_STAGES[snapshot.realmIndex];
    const nextStg = CULTIVATION_STAGES[snapshot.realmIndex + 1];
    if (
      !snapshot.cultivationUnlocked ||
      !snapshot.spiritRoot?.hasRoot ||
      !snapshot.hasCultivationManual ||
      !currStage ||
      !nextStg ||
      snapshot.qi < currStage.qiRequired
    ) {
      return;
    }

    clearCeremonyTimers();
    setBreakthroughPromptRealm(null);
    sceneSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    playTone(
      snapshot.realmIndex >= SWORD_FLIGHT_REALM_INDEX ? 'sword' : 'travel',
      snapshot.soundEnabled
    );

    const hasTrib = Boolean(nextStg.hasTribulation);
    const ceremonyPath = snapshot.cultivationPath;
    const isDemonicPath = ceremonyPath === 'demonic';
    setBreakthroughCeremony({
      phase: 'walk',
      startedAt: performance.now(),
      fromRealm: currStage.fullName,
      toRealm: nextStg.fullName,
      hadTribulation: hasTrib,
      cultivationPath: ceremonyPath,
    });

    const chargeTimer = window.setTimeout(() => {
      const curr = gameStateRef.current;
      if (curr) {
        playTone(isDemonicPath ? 'demonic_charge' : 'meditate', curr.soundEnabled);
      }
      setBreakthroughCeremony({
        phase: 'charge',
        startedAt: performance.now(),
        fromRealm: currStage.fullName,
        toRealm: nextStg.fullName,
        hadTribulation: hasTrib,
        cultivationPath: ceremonyPath,
      });
    }, 1480);

    const lightningTimer = window.setTimeout(() => {
      const latest = gameStateRef.current || snapshot;
      const computedNext = attemptBreakthrough(latest);
      ceremonyPendingStateRef.current = computedNext;
      playTone('lightning_strike', latest.soundEnabled);
      setBreakthroughCeremony({
        phase: 'lightning',
        startedAt: performance.now(),
        success: Boolean(computedNext.lastBreakthrough?.success),
        fromRealm: currStage.fullName,
        toRealm: nextStg.fullName,
        hadTribulation: hasTrib,
        cultivationPath: ceremonyPath,
      });
    }, 2230);

    const ascendTimer = window.setTimeout(() => {
      const outcome = ceremonyPendingStateRef.current;
      const latest = gameStateRef.current || snapshot;
      const succeeded = Boolean(outcome?.lastBreakthrough?.success);
      if (succeeded) {
        playTone(
          isDemonicPath ? 'demonic_ascension_pillar' : 'ascension_pillar',
          latest.soundEnabled
        );
      } else {
        const isDeadlyOrTrib =
          outcome?.phase === 'ENDED' || hasTrib || latest.realmIndex >= 21;
        playTone(isDeadlyOrTrib ? 'tribulation' : 'breakthrough_fail', latest.soundEnabled);
      }
      setBreakthroughCeremony({
        phase: 'ascend',
        startedAt: performance.now(),
        success: succeeded,
        fromRealm: currStage.fullName,
        toRealm: nextStg.fullName,
        hadTribulation: hasTrib,
        cultivationPath: ceremonyPath,
      });
    }, 3480);

    const finishTimer = window.setTimeout(() => {
      const finalNext = ceremonyPendingStateRef.current;
      ceremonyPendingStateRef.current = null;
      ceremonyTimersRef.current = [];
      if (finalNext) {
        setGameState(finalNext);
        if (finalNext.lastBreakthrough?.success) {
          dismissedBreakthroughRealmRef.current = null;
        }
      }
      setBreakthroughCeremony(null);
    }, 4930);

    ceremonyTimersRef.current = [chargeTimer, lightningTimer, ascendTimer, finishTimer];
  }, [isBanned, breakthroughCeremony, clearCeremonyTimers]);

  // Automatically ask the player once per realm when Qi reaches the breakthrough limit
  useEffect(() => {
    if (
      !gameState ||
      gameState.phase !== 'PLAYING' ||
      isBanned ||
      Boolean(enteringCharacterName) ||
      Boolean(gameState.pendingEvent) ||
      Boolean(gameState.activeAuction) ||
      Boolean(gameState.travelState) ||
      Boolean(gameState.lastBreakthrough) ||
      isSystemOverlayOpen
    ) {
      return;
    }

    const currStage = CULTIVATION_STAGES[gameState.realmIndex];
    const nextStg = CULTIVATION_STAGES[gameState.realmIndex + 1];
    const ready = Boolean(
      gameState.cultivationUnlocked &&
        gameState.spiritRoot?.hasRoot &&
        gameState.hasCultivationManual &&
        currStage &&
        nextStg &&
        gameState.qi >= currStage.qiRequired
    );

    if (ready && dismissedBreakthroughRealmRef.current !== gameState.realmIndex) {
      dismissedBreakthroughRealmRef.current = gameState.realmIndex;
      playTone('chime', gameState.soundEnabled);
      setBreakthroughPromptRealm(gameState.realmIndex);
    }
  }, [
    gameState?.phase,
    gameState?.realmIndex,
    gameState?.qi,
    gameState?.cultivationUnlocked,
    gameState?.hasCultivationManual,
    Boolean(gameState?.pendingEvent),
    Boolean(gameState?.activeAuction),
    Boolean(gameState?.travelState),
    Boolean(gameState?.lastBreakthrough),
    isSystemOverlayOpen,
    isBanned,
    Boolean(enteringCharacterName),
  ]);

  const handleBreakthrough = () => {
    startBreakthroughCeremony();
  };

  const handleTravel = (locationId: LocationId) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      playTone(
        prev.cultivationUnlocked && prev.realmIndex >= SWORD_FLIGHT_REALM_INDEX ? 'sword' : 'travel',
        prev.soundEnabled
      );
      return startTravelToLocation(prev, locationId);
    });
  };

  const handleStartExpedition = (expedition: LocationExpedition) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      playTone(
        expedition.sceneOverride === 'throne_hall'
          ? 'royal'
          : prev.cultivationUnlocked && prev.realmIndex >= SWORD_FLIGHT_REALM_INDEX
            ? 'sword'
            : 'travel',
        prev.soundEnabled
      );
      const isAuctionExpedition = expedition.sceneOverride === 'auction';
      const targetLoc = getLocationById(expedition.locationId);
      return startTravelToLocation(prev, expedition.locationId, {
        purpose: expedition.questTitle,
        sceneType: expedition.sceneType,
        sceneOverride: expedition.sceneOverride,
        arrivalEventId: isAuctionExpedition ? undefined : expedition.arrivalEventId,
        startAuctionOnArrival: isAuctionExpedition
          ? {
              hostLocationId: expedition.locationId,
              hostLocationName: targetLoc.name,
              tier:
                expedition.locationId === 'alchemy_valley'
                  ? 'mystic'
                  : expedition.locationId === 'golden_capital'
                    ? 'imperial'
                    : 'regional',
              title: expedition.questTitle || `หอประมูล${targetLoc.name}`,
            }
          : undefined,
        forceEvenIfSameLocation: isAuctionExpedition,
      });
    });
  };

  const handleAuctionBid = () => {
    if (isBanned || !gameState) return;
    const { nextState, status, message } = placeAuctionBid(gameState);
    setGameState(nextState);
    if (status === 'won') {
      playTone('breakthrough', nextState.soundEnabled);
    } else if (status === 'outbid') {
      playTone('coin', nextState.soundEnabled);
    } else {
      playTone('tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleAuctionPass = () => {
    if (isBanned || !gameState) return;
    const nextState = passAuctionLot(gameState);
    setGameState(nextState);
    playTone('tap', nextState.soundEnabled);
  };

  const handleAuctionClose = () => {
    if (isBanned || !gameState) return;
    const nextState = closeAuctionSession(gameState);
    setGameState(nextState);
    setAuctionModalOpen(false);
    playTone('scroll', nextState.soundEnabled);
  };

  const handleStartMerchantCareer = () => {
    if (isBanned || !gameState) return;
    const nextState = startMerchantCareer(gameState);
    if (nextState !== gameState) {
      setGameState(nextState);
      playTone('coin', nextState.soundEnabled);
      setSceneToast('เปิดเส้นทางพ่อค้าสำเร็จ! ปลดล็อกวิถีค้าขายและสิทธิ์เข้าเมืองหลวง');
    }
  };

  const handleEquipTitle = (titleId: string) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      playTone('scroll', prev.soundEnabled);
      const next = equipTitle(prev, titleId);
      setSceneToast(next.title ? `สวมฉายา: ${next.title}` : 'ถอดฉายาแล้ว');
      return next;
    });
  };

  const handleUseItem = (itemId: string) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      const next = useInventoryItem(prev, itemId);
      const changed = next !== prev;
      playTone(
        changed ? (next.realmIndex > prev.realmIndex ? 'breakthrough' : 'scroll') : 'tap',
        next.soundEnabled
      );
      if (next.logs[0] && next.logs[0].id !== prev.logs[0]?.id) {
        setSceneToast(next.logs[0].title);
      }
      return next;
    });
  };

  const handlePromoteOfficial = () => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      const next = promoteOfficialRank(prev);
      if (next !== prev) {
        playTone('royal', next.soundEnabled);
        if (next.logs[0]) setSceneToast(next.logs[0].title);
      }
      return next;
    });
  };

  const handleAttemptExam = (targetTier: Exclude<OfficialExamTier, 0>) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      const beforeTier = prev.examTier ?? 0;
      const next = attemptImperialExam(prev, targetTier);
      const passed = (next.examTier ?? 0) > beforeTier;
      playTone(passed ? 'breakthrough' : 'scroll', next.soundEnabled);
      if (next.logs[0] && next.logs[0].id !== prev.logs[0]?.id) {
        setSceneToast(next.logs[0].title);
      }
      return next;
    });
  };

  const handleDrawCourtCase = () => {
    if (isBanned || !gameState) return;
    const next = drawCourtCase(gameState);
    if (next !== gameState) {
      playTone('scroll', next.soundEnabled);
      setGameState(next);
    }
  };

  const handleResolveCourtCase = (choiceId: string) => {
    if (isBanned || !gameState) return;
    const { nextState, message } = resolveCourtCase(gameState, choiceId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone('royal', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleConductRelief = () => {
    if (isBanned || !gameState) return;
    const { nextState, message } = conductProvincialRelief(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone('chime', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleAttendAudience = () => {
    if (isBanned || !gameState) return;
    const { nextState, message } = attendImperialAudience(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone('royal', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleCollectGraft = () => {
    if (isBanned || !gameState) return;
    const { nextState, exposed, message } = collectCorruptGraft(gameState);
    setGameState(nextState);
    playTone(exposed ? 'danger' : 'coin', nextState.soundEnabled);
    setSceneToast(message);
  };

  const handleSwitchOfficialBranch = (branch: OfficialBranch) => {
    if (isBanned || !gameState) return;
    const next = switchOfficialBranch(gameState, branch);
    setGameState(next);
    if (next !== gameState) {
      playTone('scroll', next.soundEnabled);
      if (next.logs[0]) setSceneToast(next.logs[0].title);
    }
  };

  const handleResignOfficial = () => {
    if (isBanned || !gameState) return;
    const next = resignOfficialPost(gameState);
    setGameState(next);
    if (next !== gameState) {
      playTone('tap', next.soundEnabled);
      if (next.logs[0]) setSceneToast(next.logs[0].title);
    }
  };

  const handleSellItem = (itemId: string) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      playTone('coin', prev.soundEnabled);
      return sellInventoryItem(prev, itemId);
    });
  };

  const handleBuyItem = (itemId: string) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      playTone('coin', prev.soundEnabled);
      return buyShopItem(prev, itemId);
    });
  };

  const handleScoutEncounter = () => {
    if (isBanned || !gameState) return null;
    const { nextState, encounteredNpc, limitReached } = scoutNpcEncounter(gameState);
    if (limitReached) {
      setSceneToast('ปีนี้พบปะผู้คนครบ 3 ครั้งแล้ว รอขึ้นปีใหม่จึงออกพบปะได้อีก');
      return null;
    }
    setGameState(nextState);
    if (encounteredNpc) {
      playTone('chime', nextState.soundEnabled);
      setSceneToast(`พบผู้คนใหม่: ${encounteredNpc.name}`);
    }
    return encounteredNpc;
  };

  const handleInteractNpc = (
    npcId: string,
    action: NpcInteractionAction,
    itemId?: string
  ) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      const tone =
        action === 'spar'
          ? 'sword'
          : action === 'dual_cultivate'
            ? 'meditate'
            : action === 'study_together' || action === 'mentor'
              ? 'scroll'
              : action === 'gift' || action === 'gift_item' || action === 'reconcile'
                ? 'coin'
                : action === 'bond' || action === 'conceive_heir' || action === 'sworn'
                  ? 'breakthrough'
                  : 'chime';
      playTone(tone, prev.soundEnabled);
      const next = interactWithNpc(prev, npcId, action, itemId);
      if (next.logs[0] && next.logs[0].id !== prev.logs[0]?.id) {
        setSceneToast(next.logs[0].title);
      }
      return next;
    });
  };

  const handleInteractHeir = (heirId: string, action: 'nurture' | 'teach') => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      playTone(action === 'teach' ? 'scroll' : 'chime', prev.soundEnabled);
      const next = interactWithHeir(prev, heirId, action);
      if (next.logs[0] && next.logs[0].id !== prev.logs[0]?.id) {
        setSceneToast(next.logs[0].title);
      }
      return next;
    });
  };

  const handleEquipSpiritPet = (petId: SpiritPetId | null) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      const next = equipSpiritPet(prev, petId);
      if (next !== prev) {
        playTone(petId ? 'breakthrough' : 'tap', prev.soundEnabled);
        if (next.logs[0] && next.logs[0].id !== prev.logs[0]?.id) {
          setSceneToast(next.logs[0].title);
        }
      }
      return next;
    });
  };

  const handleUnlockSpiritPet = (
    petId: SpiritPetId,
    mode?: 'egg' | 'ritual_stones' | 'ritual_silver'
  ): { success: boolean; message: string } => {
    if (isBanned || !gameState) {
      return { success: false, message: 'ไม่สามารถทำรายการได้ในขณะนี้' };
    }
    const res = unlockSpiritPet(gameState, petId, mode);
    if (res.success) {
      setGameState(res.nextState);
      playTone('breakthrough', gameState.soundEnabled);
      setSceneToast(res.message);
    } else {
      playTone('tap', gameState.soundEnabled);
    }
    return { success: res.success, message: res.message };
  };

  const handleInteractSpiritPet = (
    petId: SpiritPetId,
    action: SpiritPetInteractAction
  ): { success: boolean; message: string } => {
    if (isBanned || !gameState) {
      return { success: false, message: 'ไม่สามารถทำรายการได้ในขณะนี้' };
    }
    const res = interactSpiritPet(gameState, petId, action);
    if (res.success) {
      setGameState(res.nextState);
      playTone(action === 'blessing' || res.leveledUp ? 'breakthrough' : 'chime', gameState.soundEnabled);
      setSceneToast(res.message);
    } else {
      playTone('tap', gameState.soundEnabled);
    }
    return { success: res.success, message: res.message };
  };

  const handleTrainTechnique = (techId: string) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      playTone('scroll', prev.soundEnabled);
      return trainTechnique(prev, techId);
    });
  };

  const handleEquipTechnique = (techId: string) => {
    if (isBanned) return;
    setGameState((prev) => {
      if (!prev) return prev;
      playTone('scroll', prev.soundEnabled);
      return { ...prev, equippedTechniqueId: techId };
    });
  };

  const handleCraftInFurnace = (
    profession: ProfessionType,
    slotItemIds: (string | null)[]
  ): CraftingResult => {
    if (isBanned || !gameState) {
      return {
        success: false,
        profession,
        expGained: 0,
        leveledUp: false,
        newLevel: 1,
        message: isBanned ? 'บัญชีถูกระงับการใช้งานชั่วคราว/ถาวร' : 'ไม่พบข้อมูลตัวละคร',
      };
    }
    const { nextState, result } = craftInFurnace(gameState, profession, slotItemIds);
    setGameState(nextState);
    if (result.success) {
      playTone(result.leveledUp ? 'breakthrough_major' : 'alchemy', nextState.soundEnabled);
      if (result.resultItemName) {
        setSceneToast(`หลอมสำเร็จ: ${result.resultItemName}`);
      }
    } else {
      playTone('breakthrough_fail', nextState.soundEnabled);
    }
    return result;
  };

  const handleBuildRoyalCourtSupport = () => {
    if (isBanned || !gameState) return;
    const { nextState, message } = buildRoyalCourtSupport(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone('royal', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleInteractRoyalSibling = (siblingId: string, action: 'ally' | 'scheme' | 'duel') => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = interactRoyalSibling(gameState, siblingId, action);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(
        action === 'duel' ? (success ? 'sword' : 'danger') : success ? 'royal' : 'danger',
        nextState.soundEnabled
      );
    }
    setSceneToast(message);
  };

  const handleAttemptThroneSuccession = (method: 'coup' | 'duel' | 'claim_succession') => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = attemptThroneSuccession(gameState, method);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'breakthrough_major' : 'tribulation', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleManageRoyalGeneral = (action: 'reward' | 'replace') => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = manageRoyalGeneral(gameState, action);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleComprehendLaws = () => {
    if (isBanned || !gameState) return;
    const { nextState, message } = comprehendHeavenlyLaws(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone('meditate', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleRefineEssence = () => {
    if (isBanned || !gameState) return;
    const { nextState, message } = refineDaoEssence(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone('meditate', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleCultivateHeavenDefiance = () => {
    if (isBanned || !gameState) return;
    const { nextState, message } = cultivateHeavenDefiance(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone('breakthrough_major', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleJoinSect = (sectId: SectId) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = joinSect(gameState, sectId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'breakthrough' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleLeaveSect = () => {
    if (isBanned || !gameState) return;
    const { nextState, message } = leaveSect(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone('tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handlePerformSectMission = (missionId: string) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = performSectMission(gameState, missionId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'chime' : 'danger', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleAttendSectSermon = () => {
    if (isBanned || !gameState) return;
    const { nextState, message } = attendSectSermon(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone('meditate', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleSparInSectArena = () => {
    if (isBanned || !gameState) return;
    const { nextState, won, message } = sparInSectArena(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(won ? 'sword' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handlePromoteSectRank = () => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = promoteSectRank(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'breakthrough' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleBuySectTreasuryOffer = (offerId: string) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = buySectTreasuryOffer(gameState, offerId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'coin' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleExecuteSectMasterDecree = (decree: 'recruit' | 'tribute' | 'expedition') => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = executeSectMasterDecree(gameState, decree);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleClaimCrownHeir = () => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = claimCrownHeirTitle(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleFoundNewDynasty = (customName?: string) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = foundNewDynasty(gameState, customName);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'breakthrough_major' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const applyLegacyAction = (
    result: { nextState: GameState; success: boolean; message: string },
    successTone: 'royal' | 'coin' | 'breakthrough_major' | 'tap' = 'royal'
  ) => {
    setGameState(result.nextState);
    if (result.nextState !== gameState) {
      playTone(result.success ? successTone : 'tap', result.nextState.soundEnabled);
    }
    setSceneToast(result.message);
  };

  const legacyActions: HouseOfLegacyHandlers = {
    onRecruitClanMember: () => {
      if (isBanned || !gameState) return;
      applyLegacyAction(recruitLegacyClanMember(gameState), 'coin');
    },
    onClanCivilExam: (clanMemberId) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(attemptClanCivilExam(gameState, clanMemberId), 'royal');
    },
    onClanMilitaryExam: (clanMemberId) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(attemptLegacyMilitaryExam(gameState, clanMemberId), 'royal');
    },
    onDispatchRebellion: (params) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(dispatchClanToRebellion(gameState, params), 'royal');
    },
    onEmperorManageRebellion: (params) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(emperorManageRebellion(gameState, params), 'royal');
    },
    onUpgradeFiefBuilding: (provinceId, buildingKey) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(manageFiefBuilding(gameState, provinceId, buildingKey), 'coin');
    },
    onConscriptFiefArmy: (provinceId, troops) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(conscriptFiefArmy(gameState, provinceId, troops), 'royal');
    },
    onDrillClanArmy: (provinceId) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(drillClanArmy(gameState, provinceId), 'royal');
    },
    onInstallGoldenGuard: (params) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(installGoldenGuardCommander(gameState, params), 'royal');
    },
    onDeclareArmedRebellion: () => {
      if (isBanned || !gameState) return;
      applyLegacyAction(declareArmedRebellion(gameState), 'breakthrough_major');
    },
    onLaunchConquest: (params) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(launchConquestCampaign(gameState, params), 'royal');
    },
    onEstablishLegacyDynasty: (params) => {
      if (isBanned || !gameState) return;
      applyLegacyAction(establishDynastyViaHouseOfLegacy(gameState, params), 'breakthrough_major');
    },
  };

  const handleIssueImperialEdict = (
    edictId: 'tax_cut' | 'levy_tax' | 'drill_army' | 'purge_corrupt'
  ) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = issueImperialEdict(gameState, edictId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleCollectDynastyTax = () => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = collectDynastyTaxAndTribute(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'coin' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleTransferDynastyTreasury = (
    direction: 'to_personal' | 'to_treasury',
    amount = 300
  ) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = transferDynastyTreasury(gameState, direction, amount);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'coin' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleLaunchDynastyCampaign = () => {
    if (isBanned || !gameState) return;
    const { nextState, won, message } = launchDynastyCampaign(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(won ? 'breakthrough_major' : 'danger', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleDesignateCrownHeir = (heirId: string) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = designateRoyalCrownHeir(gameState, heirId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleDrawImperialPetition = () => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = drawImperialPetition(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'chime' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleResolveImperialPetition = (choiceId: string) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = resolveImperialPetition(gameState, choiceId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'danger', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleManageImperialFaction = (
    factionId: RoyalFactionId,
    mode: 'reward' | 'curb'
  ) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = manageImperialFaction(gameState, factionId, mode);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleTutorCrownHeir = () => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = tutorCrownHeir(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleSetImperialEraName = (eraName: string) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = setImperialEraName(gameState, eraName);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleAttemptRoyalRankPromote = () => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = attemptRoyalRankPromotion(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'danger', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleSetRoyalMonthlyActivity = (activity: RoyalMonthlyActivityId) => {
    if (isBanned || !gameState) return;
    const nextState = setRoyalMonthlyActivity(gameState, activity);
    setGameState(nextState);
    playTone('tap', nextState.soundEnabled);
  };

  const handleToggleRoyalCourtLife = (enabled: boolean) => {
    if (isBanned || !gameState) return;
    const nextState = toggleRoyalCourtLife(gameState, enabled);
    setGameState(nextState);
    playTone('tap', nextState.soundEnabled);
  };

  const handleExecuteRoyalCommand = (commandId: RoyalCommandId) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = executeRoyalCommand(gameState, commandId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'danger', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleInteractRoyalCourtMember = (memberId: RoyalCourtMember['id']) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = interactRoyalCourtMember(gameState, memberId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'chime' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleWooRoyalFaction = (factionId: RoyalFactionId) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = wooRoyalFaction(gameState, factionId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'chime' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleCraftRoyalHandicraft = (craftId: RoyalHandicraftId) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = craftRoyalHandicraft(gameState, craftId);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'chime' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handlePresentRoyalHandicraft = (
    craftId: RoyalHandicraftId,
    target: 'throne' | RoyalFactionId
  ) => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = presentRoyalHandicraft(gameState, craftId, target);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'royal' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const handleSetCultivationStance = (stance: CultivationStanceId) => {
    if (isBanned || !gameState) return;
    const nextState = setCultivationStance(gameState, stance);
    setGameState(nextState);
    playTone('tap', nextState.soundEnabled);
  };

  const handleSecludedRetreat = () => {
    if (isBanned || !gameState) return;
    const { nextState, success, message } = performSecludedRetreat(gameState);
    setGameState(nextState);
    if (nextState !== gameState) {
      playTone(success ? 'meditate' : 'tap', nextState.soundEnabled);
    }
    setSceneToast(message);
  };

  const isBootLoading =
    !isLocalAutostart &&
    (!preloadProgress.done || !bootAnimationDone || (!authReady && !firebaseUser));

  // Show boot loading screen until ALL images, scenes, fonts, and auth check finish
  if (isBootLoading) {
    const bootDisplayPct = !preloadProgress.done
      ? Math.min(92, preloadProgress.percent)
      : !authReady && !firebaseUser
        ? 96
        : 100;
    const bootStatus = !preloadProgress.done
      ? preloadProgress.statusLabel
      : !authReady && !firebaseUser
        ? 'กำลังเชื่อมต่อระบบบัญชีผู้ฝึกตน...'
        : 'พร้อมเข้าสู่โลกดาราครามแล้ว!';

    return (
      <>
        <YouTubeBgmPlayer enabled={gameSettings.bgmEnabled} contextHint={{ inLobby: true }} />
        <LoadingScreen
          mode="boot"
          progress={bootDisplayPct}
          statusText={bootStatus}
          detailText={`โหลดรูปภาพและฉาก ${preloadProgress.loadedCount}/${preloadProgress.totalCount}`}
        />
      </>
    );
  }

  // Show portal transition loading screen when entering/creating a character (ensures assets are ready)
  if (enteringCharacterName) {
    return (
      <>
        <YouTubeBgmPlayer enabled={gameSettings.bgmEnabled} contextHint={{ inLobby: true }} />
        <LoadingScreen
          mode="entering"
          targetName={enteringCharacterName}
          progress={preloadProgress.done ? undefined : preloadProgress.percent}
          statusText={
            preloadProgress.done
              ? undefined
              : `กำลังโหลดรูปภาพและฉาก (${preloadProgress.loadedCount}/${preloadProgress.totalCount})...`
          }
        />
      </>
    );
  }

  // Discreet Lv.8-only Secret Possession Bar (never rendered for < Lv.8)
  const renderLv8PossessionBar = (inLobby: boolean) => {
    if (accountAdminLevel !== 8 || !possessionSession) return null;
    const adminReferenceState = gameState || possessionSession.returnSnapshot.gameState;
    return (
      <div
        data-testid="lv8-possession-bar"
        className="w-full bg-[#24133b] text-[#f4ecff] border-b-2 border-[#7c55b8] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs z-50"
      >
        <div className="flex items-center gap-2 min-w-0">
          <PixelSparkleIcon className="w-3.5 h-3.5 text-[#d8b4fe] shrink-0" />
          <span className="font-bold text-[#e9d5ff] whitespace-nowrap">
            โหมดสิงร่าง (ลับ Lv.8)
          </span>
          <span className="truncate text-[#f4ecff]">
            บัญชี: <strong>{possessionSession.targetDisplayName}</strong>
            {gameState ? ` · ตัวละคร: ${gameState.characterName}` : ` · ช่องตัวละคร (${possessionSession.slots.length}/3)`}
          </span>
          <span className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded-[2px] bg-[#3d255e] border border-[#8b6cb8] text-[#dfd0f5] shrink-0">
            {possessionSession.isSynthetic ? 'ตัวละครในระบบ' : 'บัญชีผู้เล่น'} · ไม่ลง Log
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!inLobby && (
            <button
              type="button"
              disabled={possessionBusy}
              onClick={() => void handleSwitchCharacter()}
              className="px-2.5 py-1 rounded-[3px] bg-[#3d255e] hover:bg-[#4e3178] border border-[#9f7aea] text-[11px] font-bold text-[#f6edff] cursor-pointer whitespace-nowrap"
            >
              สลับ/สร้างตัวละครในรหัสนี้
            </button>
          )}
          {adminReferenceState && (
            <button
              type="button"
              disabled={possessionBusy}
              onClick={() => setShowAdminModal(true)}
              className="px-2.5 py-1 rounded-[3px] bg-[#2c6b59] hover:bg-[#347f69] border border-[#6cb8a1] text-[11px] font-bold text-[#f6f9f6] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <PixelShieldIcon className="w-3 h-3" />
              <span>แผงแอดมิน</span>
            </button>
          )}
          <button
            type="button"
            data-testid="lv8-exit-possession-btn"
            disabled={possessionBusy}
            onClick={() => void handleExitPossession()}
            className="px-2.5 py-1 rounded-[3px] bg-[#a8352a] hover:bg-[#c24135] border border-[#f5a8a0] text-[11px] font-bold text-white cursor-pointer whitespace-nowrap"
          >
            {possessionBusy ? 'กำลังถอดร่าง...' : 'ถอดร่างกลับรหัสตัวเอง'}
          </button>
        </div>
      </div>
    );
  };

  // Show Start Screen or Character Creation Lobby whenever not currently playing a slot
  const localPreviewScreen =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
      ? new URLSearchParams(window.location.search).get('preview')
      : null;

  if (localPreviewScreen === 'loading') {
    return (
      <LoadingScreen
        mode="boot"
        progress={68}
        statusText="กำลังปลุกปราณฟ้าดินและเชื่อมทวีป..."
        detailText="โหลดรูปภาพและฉาก 31/46"
      />
    );
  }

  if (localPreviewScreen === 'creator' && !gameState) {
    const previewUser = firebaseUser || ({
      uid: 'local-preview-user',
      displayName: 'ผู้ฝึกตนดาราคราม',
      email: 'xian@local.dev',
    } as User);
    return (
      <CharacterCreator
        authReady={true}
        firebaseUser={previewUser}
        authError={null}
        authBusy={false}
        adminLevel={0}
        slots={activeSlots}
        slotsLoading={false}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onSignOut={() => void handleSignOut()}
        onSelectSlot={handleSelectSlot}
        onCreateRandomCharacter={handleCreateRandomCharacter}
        onDeleteSlot={handleDeleteSlot}
        onExportSlot={handleExportSlot}
        onImportSaveFile={handleImportSaveFile}
        onRefreshSlots={handleRefreshSlots}
        onBackToStart={() => {
          window.location.href = '/';
        }}
        onOpenUpdates={() => {
          setWhatsNewUnseenCount(0);
          setShowWhatsNewModal(true);
        }}
      />
    );
  }

  if ((!firebaseUser && !isLocalAutostart) || !gameState) {
    const lobbyTicketsName =
      firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'ผู้ฝึกตน';
    const lobbyAdminRefState = possessionSession?.returnSnapshot.gameState || null;

    return (
      <>
        <YouTubeBgmPlayer enabled={gameSettings.bgmEnabled} contextHint={{ inLobby: true }} />
        {renderLv8PossessionBar(true)}
        {lobbyScreen === 'start' || !firebaseUser ? (
          <StartScreen
            authReady={authReady}
            firebaseUser={firebaseUser}
            authError={authError}
            authBusy={authBusy}
            adminLevel={accountAdminLevel}
            slots={activeSlots}
            slotsLoading={slotsLoading}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onSignOut={() => void handleSignOut()}
            onStartCharacterCreator={() => setLobbyScreen('creator')}
            onContinueLatest={handleSelectSlot}
            onOpenSettings={() => setShowSettingsModal(true)}
            onOpenUpdates={() => {
              setWhatsNewUnseenCount(0);
              setShowWhatsNewModal(true);
            }}
            onOpenTickets={firebaseUser ? () => setShowTicketsModal(true) : undefined}
          />
        ) : (
          <CharacterCreator
            authReady={authReady}
            firebaseUser={firebaseUser}
            authError={authError}
            authBusy={authBusy}
            adminLevel={accountAdminLevel}
            slots={activeSlots}
            slotsLoading={slotsLoading}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onSignOut={() => void handleSignOut()}
            onSelectSlot={handleSelectSlot}
            onCreateRandomCharacter={handleCreateRandomCharacter}
            onDeleteSlot={handleDeleteSlot}
            onExportSlot={handleExportSlot}
            onImportSaveFile={handleImportSaveFile}
            onRefreshSlots={handleRefreshSlots}
            onOpenTickets={firebaseUser ? () => setShowTicketsModal(true) : undefined}
            onBackToStart={
              possessionSession
                ? () => void handleExitPossession()
                : () => setLobbyScreen('start')
            }
            onOpenUpdates={() => {
              setWhatsNewUnseenCount(0);
              setShowWhatsNewModal(true);
            }}
          />
        )}

        {showAdminModal && accountAdminLevel === 8 && lobbyAdminRefState && (
          <AdminPanelModal
            gameState={lobbyAdminRefState}
            firebaseUser={firebaseUser}
            adminLevel={accountAdminLevel}
            getIdToken={worldChat.getIdToken}
            activePossessionUid={possessionSession?.targetUid || null}
            onStartPossession={handleStartPossession}
            onOpenTickets={() => {
              setShowAdminModal(false);
              setShowTicketsModal(true);
            }}
            onClose={() => setShowAdminModal(false)}
          />
        )}

        {showTicketsModal && firebaseUser && (
          <TicketsModal
            ownerUid={firebaseUser.uid}
            playerName={lobbyTicketsName}
            adminLevel={accountAdminLevel}
            onClose={() => setShowTicketsModal(false)}
          />
        )}

        {showSettingsModal && (
          <SettingsModal
            settings={gameSettings}
            soundEnabled={true}
            onUpdateSettings={handleUpdateSettings}
            onToggleSound={() => undefined}
            onOpenUpdates={() => {
              setShowSettingsModal(false);
              setWhatsNewUnseenCount(0);
              setShowWhatsNewModal(true);
            }}
            onClose={() => setShowSettingsModal(false)}
          />
        )}

        {showWhatsNewModal && (
          <WhatsNewModal
            unseenCount={whatsNewUnseenCount}
            onClose={() => setShowWhatsNewModal(false)}
          />
        )}

        {pendingNewVersion && (
          <NewVersionModal
            serverVersion={pendingNewVersion.version}
            title={pendingNewVersion.title}
            summary={pendingNewVersion.summary}
            hasActiveCharacter={false}
            onSaveAndUpdate={handleSaveAndUpdateNow}
            onDismiss={() => {
              dismissedBuildIdRef.current = pendingNewVersion.buildId;
              setPendingNewVersion(null);
            }}
          />
        )}
      </>
    );
  }

  const currentLoc = getLocationById(gameState.locationId);
  const currentLifestyle = LIFESTYLES.find((l) => l.id === gameState.lifestyleId) || LIFESTYLES[0];
  const stage = CULTIVATION_STAGES[gameState.realmIndex] || CULTIVATION_STAGES[0];
  const nextStage = CULTIVATION_STAGES[gameState.realmIndex + 1];
  const canBreakthrough = Boolean(
    gameState.cultivationUnlocked &&
      gameState.spiritRoot?.hasRoot &&
      gameState.hasCultivationManual &&
      nextStage &&
      gameState.qi >= stage.qiRequired
  );
  const activeTalents = TALENTS.filter((t) => (gameState.talentIds || []).includes(t.id));
  const originChoreMeta = getOriginChoreConfig(gameState.originId);
  const visibleLifestyles = LIFESTYLES.filter((life) => {
    if (life.id === 'chore' && gameState.ageYears >= 18) return false;
    if (life.requiresCultivator && !gameState.cultivationUnlocked) return false;
    if (
      life.requiresOfficial &&
      ((gameState.cultivationUnlocked && !gameState.dualPathGranted) || gameState.officialRank <= 0)
    ) {
      return false;
    }
    if (life.requiresMerchant && (gameState.merchantRank ?? 0) <= 0) {
      return false;
    }
    return true;
  });

  // Dynamic role-based navigation tabs (Way of Xian style: show สังกัด / ราชสำนัก only when relevant to character)
  const showSectNavTab = Boolean(gameState.cultivationUnlocked || gameState.sectMembership);
  const showCourtNavTab = Boolean(
    gameState.royalSuccession?.isRoyal ||
      gameState.officialRank > 0 ||
      gameState.houseOfLegacy?.rebellionDeclared ||
      (gameState.houseOfLegacy?.provinces?.some((p) => p.faction === 'clan') ?? false) ||
      ((!gameState.cultivationUnlocked || gameState.dualPathGranted) && gameState.ageYears >= 15) ||
      (gameState.ageYears >= 20 && (gameState.realmIndex >= 15 || gameState.fame >= 450))
  );

  const visibleNavTabs: NavTabDef[] = [
    ...CORE_NAV_TABS,
    ...(showSectNavTab
      ? [{ id: 'sect' as TabId, label: 'สังกัด', icon: PixelPagodaIcon }]
      : []),
    ...(showCourtNavTab
      ? [{ id: 'court' as TabId, label: 'ราชสำนัก', icon: PixelRoyalCrownIcon }]
      : []),
    { id: 'world', label: 'โลก', icon: PixelGlobeIcon },
  ];

  const effectiveActiveTab: TabId = visibleNavTabs.some((t) => t.id === activeTab)
    ? activeTab
    : 'log';

  return (
    <div className="xian-theme-root min-h-screen lg:h-dvh wox-paper-bg text-[#f3ead8] flex flex-col lg:overflow-hidden">
      <YouTubeBgmPlayer
        enabled={gameSettings.bgmEnabled}
        contextHint={{
          inLobby: false,
          locationId: gameState.locationId,
          canvasTheme: currentLoc.canvasTheme,
          sceneOverride: gameState.activeSceneOverride,
          isTraveling: Boolean(gameState.travelState),
          lifestyleId: gameState.lifestyleId,
          cultivationPath: gameState.cultivationPath,
          karma: gameState.karma,
          isDemonicCrisis: Boolean(
            gameState.pendingEvent &&
              /มาร|จิตมาร|ธาตุไฟเข้าแทรก|ครอบงำ|อสูร|โลหิต|ต้องห้าม|demonic|demon|corrupt|devil|qi_dev/i.test(
                `${gameState.pendingEvent.eventId} ${gameState.pendingEvent.title} ${gameState.pendingEvent.category}`
              )
          ),
          isBreakthroughCeremony: Boolean(breakthroughCeremony),
        }}
      />
      {/* Lv.8 Secret Possession Strip (invisible to < Lv.8) */}
      {renderLv8PossessionBar(false)}
      {/* Global Server Announcement Banner */}
      {worldChat.announcement && (
        <div className="bg-gradient-to-r from-[#5d3706] via-[#7a4b0b] to-[#5d3706] border-b border-[#e2b45a]/50 text-[#FFF8E6] px-3 py-2 flex items-center justify-between gap-2 text-xs z-50">
          <div className="flex items-center gap-2 min-w-0">
            <PixelMegaphoneIcon className="w-4 h-4 shrink-0 text-[#f3cf76]" />
            <span className="truncate font-medium">
              <strong>
                ประกาศ{' '}
                {ADMIN_LEVEL_INFO[worldChat.announcement.authorLevel]?.badge ||
                  `Lv.${worldChat.announcement.authorLevel}`}
              </strong>{' '}
              {worldChat.announcement.authorName}: {worldChat.announcement.message}
            </span>
          </div>
          <button
            type="button"
            onClick={worldChat.dismissAnnouncement}
            className="p-1 rounded-[3px] hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="ปิดประกาศ"
          >
            <PixelCloseIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Banned or Kicked Inline Notice */}
      {(worldChat.bannedReason || worldChat.kickedReason) && (
        <div className="bg-[#8F352A] text-white px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <span>{worldChat.bannedReason || worldChat.kickedReason}</span>
          {!worldChat.bannedReason && worldChat.kickedReason && (
            <button
              type="button"
              onClick={worldChat.dismissKicked}
              className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] font-semibold cursor-pointer"
            >
              รับทราบ
            </button>
          )}
        </div>
      )}

      {/* Main Responsive Shell: Full-height Mobile vertical stack on <lg, Framed 2-Column Workspace on lg+ */}
      <div className="flex-1 w-full max-w-6xl mx-auto bg-[#15100f] lg:my-3 lg:rounded-[6px] lg:border-[1.5px] lg:border-[#745e4b] lg:shadow-[0_18px_46px_rgba(0,0,0,0.68)] flex flex-col lg:grid lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden min-h-screen lg:min-h-0">
        {/* LEFT COLUMN (Mobile Top + Middle Viewport) */}
        <div className="lg:col-span-5 flex flex-col lg:h-full lg:min-h-0 lg:overflow-hidden lg:border-r lg:border-[#4c3e34] bg-[#15100f]">
          {/* 1. TOP HUD */}
          <TopHud
            gameState={gameState}
            speed={speed}
            adminLevel={worldChat.adminLevel}
            bgmEnabled={gameSettings.bgmEnabled}
            timeControlsDisabled={Boolean(
              isBanned ||
                gameState.phase !== 'PLAYING' ||
                gameState.travelState ||
                breakthroughCeremony ||
                gameState.pendingEvent ||
                gameState.activeAuction ||
                isTimeControlLocked
            )}
            timeControlsLockReason={
              gameState.travelState
                ? 'กำลังเดินทางเปลี่ยนฉาก...'
                : breakthroughCeremony
                  ? 'กำลังประกอบพิธีทะลวงขั้น...'
                  : gameState.activeAuction
                    ? 'กรุณาจบการประมูลก่อนเดินเวลาต่อ'
                    : gameState.pendingEvent
                      ? 'กรุณาตัดสินใจเหตุการณ์ปัจจุบันก่อน'
                      : isTimeControlLocked
                        ? 'กำลังเปลี่ยนฉากหรือปรับความเร็วเวลา...'
                        : undefined
            }
            onSetSpeed={(s) => {
              if (
                isBanned ||
                gameState.phase !== 'PLAYING' ||
                gameState.travelState ||
                breakthroughCeremony ||
                gameState.pendingEvent ||
                gameState.activeAuction ||
                isTimeControlLocked ||
                s === speed
              ) {
                return;
              }
              lockTimeControlsBriefly(200);
              setSpeed(s);
              playTone('tap', gameState.soundEnabled);
            }}
            onToggleSound={() =>
              setGameState((prev) => (prev ? { ...prev, soundEnabled: !prev.soundEnabled } : prev))
            }
            onToggleBgm={handleToggleBgm}
            onSwitchCharacter={() => void handleSwitchCharacter()}
            onOpenTitles={() => {
              if (!isBanned) setShowTitlesModal(true);
            }}
            onOpenWardrobe={() => {
              if (!isBanned) setShowWardrobeModal(true);
            }}
            onOpenSettings={() => setShowSettingsModal(true)}
            onOpenTickets={() => setShowTicketsModal(true)}
            onOpenAdmin={worldChat.adminLevel >= 1 ? () => setShowAdminModal(true) : undefined}
            onOpenUpdates={() => {
              setWhatsNewUnseenCount(0);
              setShowWhatsNewModal(true);
            }}
            onOpenRedeemCode={() => {
              if (!isBanned) setShowRedeemCodeModal(true);
            }}
          />

          {/* 2. PIXEL SCENE VIEWPORT */}
          <section
            ref={sceneSectionRef}
            className="relative bg-[#0f161b] border-b border-[#4c3e34] shrink-0"
          >
            {/* Location & Activity Top Bar */}
            <div className="bg-[#181210] px-3 py-2 border-b border-[#42352c] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className="wox-btn inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#fff4d9] cursor-pointer truncate"
                >
                  <span className="truncate">{currentLoc.name}</span>
                  <PixelChevronRightIcon className="w-3.5 h-3.5 text-[#e2bc6b] shrink-0" />
                </button>
                {gameState.activeSceneOverride &&
                  !gameState.travelState &&
                  !gameState.activeAuction &&
                  !breakthroughCeremony && (
                    <button
                      type="button"
                      onClick={() =>
                        setGameState((prev) => (prev ? clearSceneOverride(prev) : prev))
                      }
                      className="wox-btn px-2 py-1 text-[10px] font-bold text-[#f3ead8] cursor-pointer whitespace-nowrap"
                    >
                      กลับลานฝึก
                    </button>
                  )}
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-[3px] bg-[#13323b] border border-[#4ca9a6]/65 text-[10px] font-bold text-[#9ff4ee] truncate">
                  {breakthroughCeremony
                    ? 'กำลังเข้าพิธีทะลวงขั้นพลัง'
                    : gameState.activeAuction
                      ? 'กำลังเข้าร่วมหอประมูล'
                      : gameState.travelState
                        ? 'กำลังเดินทาง'
                        : `กำลัง: ${currentLifestyle.id === 'chore' ? originChoreMeta.name : currentLifestyle.name}`}
                </span>
              </div>
            </div>

            {/* HTML5 Canvas Scene with Subtle Cinema Vignette */}
            <div className="relative h-48 sm:h-56 lg:h-64 w-full overflow-hidden">
              <PixelSceneCanvas
                gameState={gameState}
                breakthroughCeremony={breakthroughCeremony}
                isPaused={
                  (speed === 0 && !gameState.travelState && !gameState.activeAuction) ||
                  Boolean(gameState.pendingEvent) ||
                  gameState.phase !== 'PLAYING' ||
                  isSystemOverlayOpen ||
                  isBanned
                }
              />

              {/* Subtle 4-edge inner vignette to ground pixel viewport inside dark-lacquer chrome */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 shadow-[inset_0_0_26px_rgba(7,12,16,0.55)]"
              />

              {/* Character Floating Nameplate */}
              {!gameState.travelState && !breakthroughCeremony && (
                <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-[3px] border border-[#e2b45a]/55 bg-[#120d0c]/85 backdrop-blur-[1px] text-[#fff4d8] text-[10px] font-semibold shadow-sm whitespace-nowrap">
                  {gameState.characterName} ({getCharacterShortStatus(gameState)})
                </div>
              )}

              {/* Floating Important Event Alert / Return to Decision */}
              {gameState.pendingEvent && !eventModalOpen && !breakthroughCeremony && (
                <button
                  type="button"
                  onClick={() => setEventModalOpen(true)}
                  className="wox-btn-primary wox-breakthrough-pulse absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2.5 text-xs font-bold shadow-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <PixelAlertIcon className="w-4 h-4 text-[#ffe399]" />
                  กลับไปตัดสินใจ: {gameState.pendingEvent.title}
                </button>
              )}

              {/* Floating Return to Auction House Button when minimized */}
              {gameState.activeAuction && !auctionModalOpen && !breakthroughCeremony && (
                <button
                  type="button"
                  onClick={() => setAuctionModalOpen(true)}
                  className="wox-btn-gold wox-breakthrough-pulse absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2.5 text-xs font-bold shadow-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <PixelSparkleIcon className="w-4 h-4" />
                  กลับเข้าหน้าต่างประมูล: {gameState.activeAuction.title}
                </button>
              )}

              {/* Ready to Breakthrough Quick Pill */}
              {canBreakthrough &&
                !gameState.pendingEvent &&
                !gameState.travelState &&
                !breakthroughCeremony && (
                  <button
                    type="button"
                    onClick={() => {
                      playTone('tap', gameState.soundEnabled);
                      setBreakthroughPromptRealm(gameState.realmIndex);
                    }}
                    className="wox-btn-primary wox-breakthrough-pulse absolute top-2.5 right-2.5 px-3 py-1.5 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <PixelBoltIcon className="w-3.5 h-3.5 text-[#ffe399]" />
                    พร้อมทะลวงขั้นพลัง!
                  </button>
                )}

              {/* Rare Event Toast Overlay */}
              {sceneToast && !gameState.pendingEvent && !gameState.travelState && (
                <div className="absolute top-2.5 left-2.5 right-28 pointer-events-none">
                  <div className="inline-block bg-[#140e0d]/92 border border-[#e2b45a]/60 text-[#fff6da] text-[11px] font-medium px-3 py-1.5 rounded-[4px] shadow-md truncate max-w-full">
                    {sceneToast}
                  </div>
                </div>
              )}
            </div>

            {/* Lifestyle Selector Row ("วิถีชีวิตปัจจุบัน") */}
            <div className="bg-[#181210] px-3 py-2 border-t border-[#42352c]">
              <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-0.5">
                <span className="text-[11px] font-bold text-[#bfa993] shrink-0 mr-0.5">
                  วิถีชีวิต:
                </span>
                {visibleLifestyles.map((life) => {
                  const active = gameState.lifestyleId === life.id;
                  const isDemonicBtn = life.id === 'demonic_cultivation';
                  return (
                    <button
                      key={life.id}
                      type="button"
                      onClick={() => handleSelectLifestyle(life.id)}
                      className={`min-h-[34px] px-2.5 rounded-[4px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border-[1.5px] ${
                        active
                          ? isDemonicBtn
                            ? 'bg-[#6b1623] text-[#ffe2e8] border-[#f06b7f] shadow-[inset_0_1px_0_rgba(255,220,225,0.22)]'
                            : 'bg-[#4f1d1d] text-[#ffe8a8] border-[#e2bc6b] font-bold shadow-[inset_0_0_0_1px_rgba(240,206,128,0.25)]'
                          : isDemonicBtn
                            ? 'bg-[#241316] text-[#f59ba6] border-[#78313a] hover:bg-[#33191e]'
                            : 'wox-btn'
                      }`}
                    >
                      {life.id === 'chore' ? originChoreMeta.shortName : life.shortName}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Desktop-only Innate Talents Summary Card */}
          <div className="hidden lg:flex lg:flex-col lg:flex-1 lg:min-h-0 p-3 space-y-2 overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between">
              <span className="font-xian text-xs font-bold text-[#fff4d9]">
                พรสวรรค์ติดตัว ({activeTalents.length})
              </span>
              <span className="text-[10px] text-[#a99987]">ส่งผลตลอดชีวิต</span>
            </div>
            <div className="space-y-1.5">
              {activeTalents.map((t) => (
                <div
                  key={t.id}
                  className={`wox-card wox-rarity-${t.rarity} p-2.5 text-xs`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-xian font-bold text-[#fff4dc]">{t.name}</span>
                    <span
                      className={`text-[10px] font-bold ${
                        t.rarity === 'legendary'
                          ? 'text-[#f3cf76]'
                          : t.rarity === 'rare'
                            ? 'text-[#8cc9ff]'
                            : t.rarity === 'uncommon'
                              ? 'text-[#82ece4]'
                              : 'text-[#b5a594]'
                      }`}
                    >
                      {t.rarity === 'legendary'
                        ? 'ตำนาน'
                        : t.rarity === 'rare'
                          ? 'หายาก'
                          : t.rarity === 'uncommon'
                            ? 'พิเศษ'
                            : 'สามัญ'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#bfb09e] mt-0.5 leading-snug">{t.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (Mobile Bottom Panel & Desktop Main Panel) */}
        <div className="lg:col-span-7 flex-1 flex flex-col lg:h-full min-h-0 lg:overflow-hidden bg-[#15100f]">
          {/* Desktop Top Tab Bar */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden lg:flex bg-[#120d0c] border-b border-[#524337] shrink-0"
          >
            {visibleNavTabs.map((tab) => {
              const Icon = tab.icon;
              const active = effectiveActiveTab === tab.id;
              const hasAlert =
                (tab.id === 'log' && Boolean(gameState.pendingEvent)) ||
                (tab.id === 'cultivation' && canBreakthrough) ||
                ((tab.id === 'world' || tab.id === 'relations') &&
                  worldChat.incomingFriendRequests.length > 0);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playTone('tap', gameState.soundEnabled);
                    setActiveTab(tab.id);
                  }}
                  className={`relative flex-1 min-w-0 h-12 px-1.5 flex items-center justify-center gap-1.5 text-xs font-xian font-semibold transition-colors cursor-pointer whitespace-nowrap border-r border-[#2e241e] last:border-r-0 ${
                    active
                      ? 'text-[#fff4d4] font-bold bg-[#3c1818] shadow-[inset_0_-2.5px_0_#e2bc6b]'
                      : 'text-[#b5a594] hover:text-[#fff4dc] hover:bg-[#221916]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#e8c468]' : ''}`} />
                  <span className="truncate">{tab.label}</span>
                  {hasAlert && (
                    <span className="w-2 h-2 rounded-full bg-[#e0483a] ring-2 ring-[#120d0c] shrink-0" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Scrollable Tab Content Area */}
          <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pb-20 lg:pb-6">
            {effectiveActiveTab === 'log' && (
              <LogTab
                gameState={gameState}
                yearlySummaryEnabled={gameSettings.yearlySummaryEnabled}
                onOpenPendingEvent={() => setEventModalOpen(true)}
                onChangeLifeFocus={(focusId: LifeFocusId) => {
                  if (isBanned) return;
                  playTone('tap', gameState.soundEnabled);
                  setGameState((prev) => (prev ? setLifeFocus(prev, focusId) : prev));
                }}
                onToggleYearlySummary={(enabled) => {
                  playTone('tap', gameState.soundEnabled);
                  handleUpdateSettings({ ...gameSettings, yearlySummaryEnabled: enabled });
                }}
                onOpenYearSummary={(year) => {
                  playTone('tap', gameState.soundEnabled);
                  setYearlySummary(buildYearlySummaryReport(gameState, year, speed, null));
                }}
              />
            )}
            {effectiveActiveTab === 'cultivation' && (
              <CultivationTab
                gameState={gameState}
                mode="cultivation"
                onAttemptBreakthrough={handleBreakthrough}
                onEnterDemonicPath={handleEnterDemonicPath}
                onStartMerchantCareer={handleStartMerchantCareer}
                onOpenTitles={() => {
                  if (!isBanned) setShowTitlesModal(true);
                }}
                onUseItem={handleUseItem}
                onSetCultivationStance={handleSetCultivationStance}
                onSecludedRetreat={handleSecludedRetreat}
                onJumpToTab={(tab) => {
                  playTone('tap', gameState.soundEnabled);
                  setActiveTab(tab);
                }}
                onComprehendLaws={handleComprehendLaws}
                onRefineEssence={handleRefineEssence}
                onCultivateHeavenDefiance={handleCultivateHeavenDefiance}
                onEquipTechnique={handleEquipTechnique}
                onTrainTechnique={handleTrainTechnique}
                onCraftInFurnace={handleCraftInFurnace}
              />
            )}
            {effectiveActiveTab === 'sect' && (
              <CultivationTab
                gameState={gameState}
                mode="sect"
                onAttemptBreakthrough={handleBreakthrough}
                onJoinSect={handleJoinSect}
                onLeaveSect={handleLeaveSect}
                onPerformSectMission={handlePerformSectMission}
                onAttendSectSermon={handleAttendSectSermon}
                onSparInSectArena={handleSparInSectArena}
                onPromoteSectRank={handlePromoteSectRank}
                onBuySectTreasuryOffer={handleBuySectTreasuryOffer}
                onExecuteSectMasterDecree={handleExecuteSectMasterDecree}
                onEquipTechnique={handleEquipTechnique}
                onTrainTechnique={handleTrainTechnique}
                onCraftInFurnace={handleCraftInFurnace}
              />
            )}
            {effectiveActiveTab === 'court' && (
              <RoyalCourtTab
                gameState={gameState}
                onPromoteOfficial={handlePromoteOfficial}
                onAttemptExam={handleAttemptExam}
                onDrawCourtCase={handleDrawCourtCase}
                onResolveCourtCase={handleResolveCourtCase}
                onConductRelief={handleConductRelief}
                onAttendAudience={handleAttendAudience}
                onCollectGraft={handleCollectGraft}
                onSwitchOfficialBranch={handleSwitchOfficialBranch}
                onResignOfficial={handleResignOfficial}
                onTravelToLocation={handleTravel}
                onAttemptRoyalRankPromote={handleAttemptRoyalRankPromote}
                onSetRoyalMonthlyActivity={handleSetRoyalMonthlyActivity}
                onToggleRoyalCourtLife={handleToggleRoyalCourtLife}
                onExecuteRoyalCommand={handleExecuteRoyalCommand}
                onInteractRoyalCourtMember={handleInteractRoyalCourtMember}
                onWooRoyalFaction={handleWooRoyalFaction}
                onCraftRoyalHandicraft={handleCraftRoyalHandicraft}
                onPresentRoyalHandicraft={handlePresentRoyalHandicraft}
                onBuildRoyalCourtSupport={handleBuildRoyalCourtSupport}
                onInteractRoyalSibling={handleInteractRoyalSibling}
                onAttemptThroneSuccession={handleAttemptThroneSuccession}
                onManageRoyalGeneral={handleManageRoyalGeneral}
                onClaimCrownHeir={handleClaimCrownHeir}
                onFoundNewDynasty={handleFoundNewDynasty}
                onIssueImperialEdict={handleIssueImperialEdict}
                onCollectDynastyTax={handleCollectDynastyTax}
                onTransferDynastyTreasury={handleTransferDynastyTreasury}
                onLaunchDynastyCampaign={handleLaunchDynastyCampaign}
                onDesignateCrownHeir={handleDesignateCrownHeir}
                onDrawImperialPetition={handleDrawImperialPetition}
                onResolveImperialPetition={handleResolveImperialPetition}
                onManageImperialFaction={handleManageImperialFaction}
                onTutorCrownHeir={handleTutorCrownHeir}
                onSetImperialEraName={handleSetImperialEraName}
                legacyActions={legacyActions}
              />
            )}
            {effectiveActiveTab === 'relations' && (
              <RelationsTab
                gameState={gameState}
                friends={worldChat.friends}
                incomingRequests={worldChat.incomingFriendRequests}
                outgoingRequests={worldChat.outgoingFriendRequests}
                focusSpiritPetsSignal={focusSpiritPetsSignal}
                onRespondFriendRequest={worldChat.respondFriendRequest}
                onRemoveFriend={worldChat.removeFriend}
                onCancelFriendRequest={worldChat.cancelFriendRequest}
                onScoutEncounter={handleScoutEncounter}
                onInteractNpc={handleInteractNpc}
                onInteractHeir={handleInteractHeir}
                onEquipSpiritPet={handleEquipSpiritPet}
                onUnlockSpiritPet={handleUnlockSpiritPet}
                onInteractSpiritPet={handleInteractSpiritPet}
              />
            )}
            {effectiveActiveTab === 'map' && (
              <MapTab
                gameState={gameState}
                onTravel={handleTravel}
                onStartExpedition={handleStartExpedition}
                legacyActions={legacyActions}
              />
            )}
            {effectiveActiveTab === 'inventory' && (
              <InventoryTab
                gameState={gameState}
                onUseItem={handleUseItem}
                onSellItem={handleSellItem}
                onBuyItem={handleBuyItem}
              />
            )}
            {effectiveActiveTab === 'world' && (
              <WorldTab
                gameState={gameState}
                selfPlayerId={possessionSession ? gameState.playerId : firebaseUser?.uid || gameState.playerId}
                onlineCount={worldChat.onlineCount}
                isConnected={worldChat.isConnected}
                messagesByChannel={worldChat.messagesByChannel}
                cooldownLeft={worldChat.cooldownLeft}
                adminLevel={effectiveChatAdminLevel}
                mutedUntil={possessionSession ? null : worldChat.mutedUntil}
                bannedReason={possessionSession ? null : worldChat.bannedReason || activeBanInfo?.reason || null}
                announcement={worldChat.announcement}
                plazaPlayers={worldChat.plazaPlayers}
                friends={worldChat.friends}
                incomingRequests={worldChat.incomingFriendRequests}
                outgoingRequests={worldChat.outgoingFriendRequests}
                friendNotice={worldChat.friendNotice}
                onDismissFriendNotice={worldChat.dismissFriendNotice}
                onJoinPlaza={worldChat.joinPlaza}
                onLeavePlaza={worldChat.leavePlaza}
                onMovePlaza={worldChat.movePlazaAvatar}
                onSendFriendRequest={worldChat.sendFriendRequestToPlayer}
                onRespondFriendRequest={worldChat.respondFriendRequest}
                onOpenTickets={() => setShowTicketsModal(true)}
                onSendMessage={worldChat.sendMessage}
              />
            )}
          </main>
        </div>
      </div>

      {/* MOBILE BOTTOM DYNAMIC NAVIGATION BAR */}
      <nav
        aria-label="แถบนำทางด้านล่าง"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#140e0d]/96 backdrop-blur-md border-t-[1.5px] border-[#665445] shadow-[0_-6px_22px_rgba(0,0,0,0.65)] flex pb-[env(safe-area-inset-bottom)]"
      >
        {visibleNavTabs.map((tab) => {
          const Icon = tab.icon;
          const active = effectiveActiveTab === tab.id;
          const hasAlert =
            (tab.id === 'log' && Boolean(gameState.pendingEvent)) ||
            (tab.id === 'cultivation' && canBreakthrough) ||
            ((tab.id === 'world' || tab.id === 'relations') &&
              worldChat.incomingFriendRequests.length > 0);
          const isCrowded = visibleNavTabs.length >= 7;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playTone('tap', gameState.soundEnabled);
                setActiveTab(tab.id);
              }}
              className={`relative flex-1 min-w-0 px-0.5 py-2 flex flex-col items-center justify-center min-h-[56px] transition-colors cursor-pointer ${
                active
                  ? 'text-[#fff3cc] font-bold bg-[#3c1818] shadow-[inset_0_2.5px_0_#e2bc6b]'
                  : 'text-[#a89886] hover:text-[#f3ead8]'
              }`}
            >
              <Icon className={`${isCrowded ? 'w-4 h-4' : 'w-5 h-5'} shrink-0 ${active ? 'text-[#e8c468]' : ''}`} />
              <span className={`${isCrowded ? 'text-[9px]' : 'text-[10px]'} font-semibold mt-0.5 tracking-tight whitespace-nowrap truncate max-w-full`}>
                {tab.label}
              </span>
              {hasAlert && (
                <span
                  aria-label="มีแจ้งเตือน"
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#e0483a] ring-2 ring-[#140e0d]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* MODALS */}
      {showTitlesModal && !isBanned && (
        <TitlesModal
          gameState={gameState}
          adminLevel={worldChat.adminLevel}
          onEquipTitle={handleEquipTitle}
          onClose={() => setShowTitlesModal(false)}
        />
      )}

      {showWardrobeModal && !isBanned && (
        <WardrobeModal
          gameState={gameState}
          onSave={(
            patch: Partial<CharacterAppearance>,
            effectId?: VisualEffectId | null
          ) => {
            setGameState((prev) =>
              prev ? updateCharacterAppearance(prev, patch, effectId) : prev
            );
            playTone('tap', gameState.soundEnabled);
            setSceneToast('เปลี่ยนอาภรณ์และรูปลักษณ์เรียบร้อยแล้ว!');
          }}
          onOpenSpiritPets={() => {
            setShowWardrobeModal(false);
            setActiveTab('relations');
            setFocusSpiritPetsSignal((n) => n + 1);
          }}
          onClose={() => setShowWardrobeModal(false)}
        />
      )}

      {showTicketsModal && (
        <TicketsModal
          ownerUid={firebaseUser?.uid || gameState.playerId}
          playerName={gameState.characterName}
          adminLevel={worldChat.adminLevel}
          onClose={() => setShowTicketsModal(false)}
        />
      )}

      {showAdminModal && worldChat.adminLevel >= 1 && (
        <AdminPanelModal
          gameState={gameState}
          firebaseUser={firebaseUser}
          adminLevel={worldChat.adminLevel}
          getIdToken={worldChat.getIdToken}
          activePossessionUid={possessionSession?.targetUid || null}
          onStartPossession={accountAdminLevel === 8 ? handleStartPossession : undefined}
          onOpenTickets={() => {
            setShowAdminModal(false);
            setShowTicketsModal(true);
          }}
          onClose={() => setShowAdminModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={gameSettings}
          soundEnabled={gameState.soundEnabled}
          onUpdateSettings={handleUpdateSettings}
          onToggleSound={() =>
            setGameState((prev) => (prev ? { ...prev, soundEnabled: !prev.soundEnabled } : prev))
          }
          onExportSave={handleExportCurrentSave}
          onImportSaveFile={handleImportSaveFile}
          onOpenUpdates={() => {
            setWhatsNewUnseenCount(0);
            setShowWhatsNewModal(true);
          }}
          onOpenRedeemCode={() => {
            if (!isBanned) setShowRedeemCodeModal(true);
          }}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showRedeemCodeModal && !isBanned && (
        <RedeemCodeModal
          characterName={gameState.characterName}
          isAuthenticated={Boolean(firebaseUser)}
          getIdToken={worldChat.getIdToken}
          onRewardsClaimed={({ code, title, rewards }) => {
            setGameState((prev) => {
              if (!prev) return prev;
              return applyGiftCodeRewardsToGameState(prev, rewards, code, title).nextState;
            });
            playTone('breakthrough', gameState.soundEnabled);
            setSceneToast(`รับของรางวัลจากโค้ด ${code} สำเร็จ: ${formatGiftCodeRewardSummary(rewards)}`);
            window.setTimeout(() => {
              setSceneToast((curr) =>
                curr && curr.startsWith(`รับของรางวัลจากโค้ด ${code}`) ? null : curr
              );
            }, 4200);
          }}
          onClose={() => setShowRedeemCodeModal(false)}
        />
      )}

      {showWhatsNewModal && !isBanned && (
        <WhatsNewModal
          unseenCount={whatsNewUnseenCount}
          onClose={() => setShowWhatsNewModal(false)}
        />
      )}

      {pendingNewVersion && (
        <NewVersionModal
          serverVersion={pendingNewVersion.version}
          title={pendingNewVersion.title}
          summary={pendingNewVersion.summary}
          hasActiveCharacter
          onSaveAndUpdate={handleSaveAndUpdateNow}
          onSaveOnly={handleSaveOnlyBeforeUpdate}
          onDismiss={() => {
            dismissedBuildIdRef.current = pendingNewVersion.buildId;
            setPendingNewVersion(null);
          }}
        />
      )}

      {yearlySummary && !isBanned && (
        <YearlySummaryModal
          summary={yearlySummary}
          autoPopupEnabled={gameSettings.yearlySummaryEnabled}
          onToggleAutoPopup={(enabled) => {
            playTone('tap', gameState.soundEnabled);
            handleUpdateSettings({ ...gameSettings, yearlySummaryEnabled: enabled });
          }}
          onContinue={() => {
            playTone('tap', gameState.soundEnabled);
            setYearlySummary(null);
          }}
          onPauseAndInspect={() => {
            playTone('tap', gameState.soundEnabled);
            setSpeed(0);
            setYearlySummary(null);
          }}
          onJumpToCultivation={() => {
            playTone('tap', gameState.soundEnabled);
            setSpeed(0);
            setActiveTab('cultivation');
            setYearlySummary(null);
          }}
        />
      )}

      {gameState.pendingEvent && eventModalOpen && !isSystemOverlayOpen && !isBanned && (
        <EventChoiceModal
          event={gameState.pendingEvent}
          gameState={gameState}
          autoSelectEnabled={gameSettings.autoSelectEvent}
          autoSelectDelaySec={gameSettings.autoSelectDelaySec}
          onSelectChoice={handleResolveChoice}
          onMinimize={() => setEventModalOpen(false)}
        />
      )}

      {gameState.activeAuction &&
        auctionModalOpen &&
        !gameState.pendingEvent &&
        !isSystemOverlayOpen &&
        !isBanned && (
          <AuctionHouseModal
            session={gameState.activeAuction}
            gameState={gameState}
            onBid={handleAuctionBid}
            onPass={handleAuctionPass}
            onCloseSession={handleAuctionClose}
            onMinimize={() => setAuctionModalOpen(false)}
          />
        )}

      {breakthroughPromptRealm !== null &&
        canBreakthrough &&
        nextStage &&
        !breakthroughCeremony &&
        !showTicketsModal &&
        !showAdminModal &&
        !showSettingsModal &&
        !showRedeemCodeModal &&
        !showWhatsNewModal &&
        !pendingNewVersion &&
        gameState.phase === 'PLAYING' &&
        !isBanned && (
          <BreakthroughConfirmModal
            fromRealm={stage.fullName}
            toRealm={nextStage.fullName}
            successChance={getBreakthroughChance(gameState)}
            hasTribulation={Boolean(nextStage.hasTribulation)}
            fatalRiskPercent={getStageTribulationFatalRisk(gameState)}
            cultivationPath={gameState.cultivationPath}
            onConfirm={startBreakthroughCeremony}
            onCancel={() => {
              dismissedBreakthroughRealmRef.current = gameState.realmIndex;
              setBreakthroughPromptRealm(null);
            }}
          />
        )}

      {gameState.lastBreakthrough &&
        gameState.phase === 'PLAYING' &&
        !breakthroughCeremony &&
        !isBanned && (
          <BreakthroughModal
            result={gameState.lastBreakthrough}
            cultivationPath={gameState.cultivationPath}
            onClose={() =>
              setGameState((prev) => (prev ? { ...prev, lastBreakthrough: null } : prev))
            }
          />
        )}

      {gameState.phase === 'ENDED' && !breakthroughCeremony && !isBanned && (
        <EndOfLifeModal gameState={gameState} onRestart={() => void handleSwitchCharacter()} />
      )}

      {isBanned && activeBanInfo && !showTicketsModal && (
        <BanLockoutModal
          characterName={gameState.characterName}
          banInfo={activeBanInfo}
          onOpenTickets={() => setShowTicketsModal(true)}
          onSwitchCharacter={() => void handleSwitchCharacter()}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <FirebaseErrorBoundary>
      <AppContent />
    </FirebaseErrorBoundary>
  );
}
