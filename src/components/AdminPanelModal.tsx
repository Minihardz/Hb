import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  PixelAlertIcon,
  PixelBanIcon,
  PixelBoltIcon,
  PixelCheckIcon,
  PixelCloseIcon,
  PixelCrownIcon,
  PixelGiftIcon,
  PixelMegaphoneIcon,
  PixelRefreshIcon,
  PixelScrollIcon,
  PixelShieldIcon,
  PixelSparkleIcon,
  PixelTaijiIcon,
  PixelTicketIcon,
  PixelUsersIcon,
} from './PixelIcons';
import { Terminal } from 'lucide-react';
import { StaffRosterTab } from './StaffRosterTab';
import { BotQaReportsTab } from './BotQaReportsTab';
import { ServerCmdConsoleTab } from './ServerCmdConsoleTab';
import { AdminGiftCodesTab } from './AdminGiftCodesTab';
import { AdminRankBadge } from './AdminRankBadge';
import {
  ADMIN_LEVEL_INFO,
  CULTIVATION_STAGES,
  ELEMENT_COLORS,
  ELEMENT_LABELS,
  ELEMENT_LIST,
  ITEMS,
  OFFICIAL_RANKS,
  ORIGINS,
  SPIRIT_ROOT_MULTIPLIER_BY_COUNT,
  STAT_LABELS,
  TECHNIQUES,
  TITLES,
  VISUAL_EFFECTS,
  getSpiritRootTierLabel,
} from '../data/lore';
import {
  OUTFIT_ARCHETYPES,
  OUTFIT_COLOR_PRESETS,
} from '../data/appearancePresets';
import {
  appointAdminRoleInFirestore,
  deleteAccountDocsInFirestoreAsLv8,
  deleteCharacterSlotInFirestoreAsLv8,
  fetchAdminAuditLogsFromFirestore,
  fetchRegisteredAccountsForAdmin,
  recordAdminAuditLogInFirestore,
} from '../firebase';
import { getCharacterStatusLabel } from '../engine/gameEngine';
import {
  AdminLevel,
  AuditLogEntry,
  ConnectedPlayerSummary,
  ElementType,
  GameState,
  OfficialRankLevel,
  SlotId,
  StatKey,
  Stats,
  UserAccountSummary,
  VisualEffectId,
} from '../types/game';

interface AdminPanelModalProps {
  gameState: GameState;
  firebaseUser: User | null;
  adminLevel: AdminLevel;
  getIdToken: () => Promise<string | null>;
  activePossessionUid?: string | null;
  onStartPossession?: (target: {
    targetUid: string;
    targetDisplayName: string;
    targetAdminLevel?: AdminLevel;
    isSynthetic?: boolean;
    autoEnterFirstSlot?: boolean;
  }) => Promise<void> | void;
  onRoleUpdated?: (targetUid: string, newLevel: AdminLevel) => void;
  onOpenTickets: () => void;
  onClose: () => void;
}

type AdminTab = 'players' | 'staff' | 'gift_codes' | 'cmd' | 'bot_qa' | 'appoint' | 'announce' | 'logs' | 'stealth';
type PlayerSubSection = 'stats' | 'moderation' | 'supreme';

interface AccountSlotSummary {
  slotId: SlotId;
  characterName: string;
  realmIndex: number;
  realmName: string;
  ageYears: number;
  title: string;
}

interface StealthPuppetSummary {
  uid: string;
  characterName: string;
  gender: 'male' | 'female';
  realmIndex: number;
  realmName: string;
  cultivationUnlocked: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  online: boolean;
  inPlaza: boolean;
  flyingSword: boolean;
  health: number;
  maxHealth: number;
  qi: number;
  silver: number;
  spiritStones: number;
  equippedWeaponId: string | null;
  titleId: string;
  title: string;
  unlockedTitleIds: string[];
  outfitId: string;
  outfitPrimaryColor: string;
  outfitSecondaryColor: string;
  inventory: Array<{ itemId: string; quantity: number }>;
  techniques: Array<{ id: string; level: number }>;
  lastSpokeAt: number;
}

const PixelSearchSvg: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`shrink-0 pixelated ${className}`}
    aria-hidden="true"
  >
    <rect x="4" y="2" width="5" height="2" fill="currentColor" />
    <rect x="2" y="4" width="2" height="5" fill="currentColor" />
    <rect x="9" y="4" width="2" height="5" fill="currentColor" />
    <rect x="4" y="9" width="5" height="2" fill="currentColor" />
    <rect x="10" y="10" width="2" height="2" fill="currentColor" />
    <rect x="12" y="12" width="2" height="2" fill="currentColor" />
  </svg>
);

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  gameState,
  firebaseUser,
  adminLevel,
  getIdToken,
  activePossessionUid,
  onStartPossession,
  onRoleUpdated,
  onOpenTickets,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>(adminLevel >= 2 ? 'players' : 'staff');
  const [playerSubSection, setPlayerSubSection] = useState<PlayerSubSection>('stats');

  const [players, setPlayers] = useState<ConnectedPlayerSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [logSearchQuery, setLogSearchQuery] = useState<string>('');
  const [logsLoading, setLogsLoading] = useState<boolean>(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(gameState.playerId);

  // Registered Google accounts list for Lv.6-8 appointment
  const [accounts, setAccounts] = useState<UserAccountSummary[]>([]);
  const [accountQuery, setAccountQuery] = useState<string>('');
  const [selectedAccountUid, setSelectedAccountUid] = useState<string>('');
  const [appointLevel, setAppointLevel] = useState<AdminLevel>(1);

  // Edit profile draft
  const [editStats, setEditStats] = useState<Stats>({ ...gameState.stats });
  const [editSilver, setEditSilver] = useState<number>(gameState.silver);
  const [editStones, setEditStones] = useState<number>(gameState.spiritStones);
  const [editFame, setEditFame] = useState<number>(gameState.fame);
  const [editHealth, setEditHealth] = useState<number>(gameState.health);
  const [editMaxHealth, setEditMaxHealth] = useState<number>(gameState.maxHealth);
  const [editQi, setEditQi] = useState<number>(Math.round(gameState.qi));

  // Spawn & Moderation drafts
  const [spawnItemId, setSpawnItemId] = useState<string>(ITEMS[0]?.id || 'pill_qi_gathering');
  const [spawnQty, setSpawnQty] = useState<number>(1);
  const [customAgeInput, setCustomAgeInput] = useState<number>(gameState.ageYears || 22);
  const [muteMinutes, setMuteMinutes] = useState<number>(15);
  const [banReason, setBanReason] = useState<string>('ละเมิดกติกาการเล่นในยุทธภพ');
  const [banDurationHours, setBanDurationHours] = useState<number>(24);

  // Level 7-8 Supreme drafts
  const [spawnRealmIdx, setSpawnRealmIdx] = useState<number>(gameState.realmIndex);
  const [spawnOfficialRank, setSpawnOfficialRank] = useState<OfficialRankLevel>(
    gameState.officialRank || 9
  );
  const [spawnTechId, setSpawnTechId] = useState<string>(TECHNIQUES[0]?.id || '');
  const [spawnTitleId, setSpawnTitleId] = useState<string>(TITLES[0]?.id || '');
  const [spawnEffectId, setSpawnEffectId] = useState<VisualEffectId>(
    VISUAL_EFFECTS[0]?.id || 'effect_celestial_lightning'
  );
  const [spawnOriginId, setSpawnOriginId] = useState<string>(
    gameState.originId || 'imperial_royal'
  );

  // Level 7-8 Spirit Root Spawner draft
  const [rootHasRoot, setRootHasRoot] = useState<boolean>(
    gameState.spiritRoot?.hasRoot ?? true
  );
  const [rootElements, setRootElements] = useState<ElementType[]>(
    gameState.spiritRoot?.elements && gameState.spiritRoot.elements.length > 0
      ? [...gameState.spiritRoot.elements]
      : ['fire']
  );

  // Global Announce & Logs
  const [announceMsg, setAnnounceMsg] = useState<string>('');
  const [versionSummary, setVersionSummary] = useState<string>('');
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [logsDetailed, setLogsDetailed] = useState<boolean>(false);

  // Level 8 ONLY: Database slot/account deletion state
  const [accountSlots, setAccountSlots] = useState<AccountSlotSummary[]>([]);
  const [accountSlotsLoading, setAccountSlotsLoading] = useState<boolean>(false);
  const [confirmDeleteAccountUid, setConfirmDeleteAccountUid] = useState<string | null>(null);
  const [confirmDeleteSlotKey, setConfirmDeleteSlotKey] = useState<string | null>(null);

  // Level 8 ONLY: Secret Puppet Control state (never fetched or rendered for < Lv.8)
  const [stealthRoster, setStealthRoster] = useState<StealthPuppetSummary[]>([]);
  const [stealthLoading, setStealthLoading] = useState<boolean>(false);
  const [stealthQuery, setStealthQuery] = useState<string>('');
  const [selectedStealthUid, setSelectedStealthUid] = useState<string>('');
  const [stealthChannel, setStealthChannel] = useState<'world' | 'gathering' | 'rumors'>('world');
  const [stealthChatText, setStealthChatText] = useState<string>('');
  const [stealthShareMode, setStealthShareMode] = useState<'none' | 'item' | 'technique'>('none');
  const [stealthShareItemId, setStealthShareItemId] = useState<string>(ITEMS[0]?.id || 'pill_qi_gathering');
  const [stealthShareTechId, setStealthShareTechId] = useState<string>(TECHNIQUES[0]?.id || 'tech_morning_breath');
  const [stealthUseItemId, setStealthUseItemId] = useState<string>('pill_qi_gathering');
  const [stealthWeaponId, setStealthWeaponId] = useState<string>('weapon_starlight_blade');
  const [stealthOutfitId, setStealthOutfitId] = useState<string>('cultivator');
  const [stealthColorPresetIdx, setStealthColorPresetIdx] = useState<number>(0);
  const [stealthTitleId, setStealthTitleId] = useState<string>('');

  const levelMeta = ADMIN_LEVEL_INFO.find((m) => m.level === adminLevel) || ADMIN_LEVEL_INFO[0];
  const actorUid = firebaseUser?.uid || gameState.playerId;

  const loadPlayers = useCallback(async () => {
    if (adminLevel < 2 || !firebaseUser) return;
    const token = await getIdToken();
    if (!token) return;
    try {
      const res = await fetch('/api/admin/players', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        players?: ConnectedPlayerSummary[];
      };
      if (res.ok && Array.isArray(data.players)) {
        setPlayers(data.players);
        if (data.players.length > 0 && !data.players.some((p) => p.playerId === selectedPlayerId)) {
          setSelectedPlayerId(data.players[0].playerId);
        }
      }
    } catch {
      // ignore network error
    }
  }, [adminLevel, firebaseUser, getIdToken, selectedPlayerId]);

  const loadAccounts = useCallback(async () => {
    if (adminLevel < 6 || !firebaseUser) return;
    try {
      const mergedMap = new Map<string, UserAccountSummary>();

      // 1. Primary accounts from Cloud SQL
      const token = await getIdToken();
      if (token) {
        try {
          const res = await fetch('/api/admin/accounts', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = (await res.json()) as { accounts?: UserAccountSummary[] };
          if (res.ok && Array.isArray(data.accounts)) {
            for (const acc of data.accounts) {
              mergedMap.set(acc.uid, acc);
            }
          }
        } catch {
          // Fallback to Firestore accounts below
        }
      }

      // 2. Merge Firestore registered accounts & authoritative RBAC levels
      try {
        const fsList = await fetchRegisteredAccountsForAdmin();
        for (const acc of fsList) {
          const existing = mergedMap.get(acc.uid);
          if (existing) {
            mergedMap.set(acc.uid, {
              ...existing,
              displayName: acc.displayName || existing.displayName,
              slotCount: Math.max(existing.slotCount, acc.slotCount),
              adminLevel: acc.adminLevel || existing.adminLevel,
            });
          } else {
            mergedMap.set(acc.uid, acc);
          }
        }
      } catch {
        // Keep Cloud SQL accounts if Firestore list unavailable
      }

      const list = Array.from(mergedMap.values());
      setAccounts(list);
      const maxLevelForActor = (adminLevel === 6 ? 5 : adminLevel === 7 ? 6 : adminLevel === 8 ? 7 : 0) as AdminLevel;
      const firstOther = list.find((a) => a.uid !== firebaseUser.uid);
      if (firstOther && !selectedAccountUid) {
        setSelectedAccountUid(firstOther.uid);
        setAppointLevel(Math.min(firstOther.adminLevel, maxLevelForActor) as AdminLevel);
      }
    } catch {
      setFeedback({ ok: false, text: 'ไม่สามารถโหลดรายชื่อบัญชีผู้ใช้จากฐานข้อมูลได้' });
    }
  }, [adminLevel, firebaseUser, getIdToken, selectedAccountUid]);

  const loadLogs = useCallback(async () => {
    if (adminLevel < 4 || !firebaseUser) return;
    setLogsLoading(true);
    try {
      const mergedMap = new Map<string, AuditLogEntry>();

      // 1. Primary permanent cloud history from Firestore (survives logouts, offline periods, & server restarts)
      try {
        const cloudLogs = await fetchAdminAuditLogsFromFirestore(adminLevel);
        for (const entry of cloudLogs) {
          mergedMap.set(entry.id, entry);
        }
      } catch {
        // Fallback to server logs if Firestore temporarily unreachable
      }

      // 2. Merge live server logs (includes any recent entries in current runtime)
      const token = await getIdToken();
      if (token) {
        try {
          const res = await fetch('/api/admin/logs', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = (await res.json()) as {
            logs?: AuditLogEntry[];
            detailed?: boolean;
          };
          if (res.ok && Array.isArray(data.logs)) {
            for (const entry of data.logs) {
              if (!mergedMap.has(entry.id)) {
                mergedMap.set(entry.id, entry);
              }
            }
          }
        } catch {
          // ignore server fetch error when cloud succeeded
        }
      }

      const merged = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      setLogs(merged);
      setLogsDetailed(adminLevel >= 5);
    } finally {
      setLogsLoading(false);
    }
  }, [adminLevel, firebaseUser, getIdToken]);

  const loadSelectedAccountSlots = useCallback(
    async (uid: string) => {
      if (adminLevel !== 8 || !firebaseUser || !uid) {
        setAccountSlots([]);
        return;
      }
      const token = await getIdToken();
      if (!token) return;
      setAccountSlotsLoading(true);
      try {
        const res = await fetch(`/api/admin/accounts/${encodeURIComponent(uid)}/slots`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as { slots?: AccountSlotSummary[] };
        if (res.ok && Array.isArray(data.slots)) {
          setAccountSlots(data.slots);
        } else {
          setAccountSlots([]);
        }
      } catch {
        setAccountSlots([]);
      } finally {
        setAccountSlotsLoading(false);
      }
    },
    [adminLevel, firebaseUser, getIdToken]
  );

  const loadStealthRoster = useCallback(async () => {
    if (adminLevel !== 8 || !firebaseUser) return;
    const token = await getIdToken();
    if (!token) return;
    setStealthLoading(true);
    try {
      const res = await fetch('/api/admin/stealth/roster', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { roster?: StealthPuppetSummary[] };
      if (res.ok && Array.isArray(data.roster)) {
        setStealthRoster(data.roster);
        if (data.roster.length > 0 && !data.roster.some((m) => m.uid === selectedStealthUid)) {
          setSelectedStealthUid(data.roster[0].uid);
        }
      }
    } catch {
      // ignore network error
    } finally {
      setStealthLoading(false);
    }
  }, [adminLevel, firebaseUser, getIdToken, selectedStealthUid]);

  useEffect(() => {
    if (adminLevel === 1 && activeTab !== 'staff') {
      setActiveTab('staff');
    } else if (adminLevel < 5 && (activeTab === 'cmd' || activeTab === 'gift_codes')) {
      setActiveTab(adminLevel >= 2 ? 'players' : 'staff');
    } else if (adminLevel !== 8 && (activeTab === 'bot_qa' || activeTab === 'stealth')) {
      setActiveTab(adminLevel >= 2 ? 'players' : 'staff');
    }
  }, [adminLevel, activeTab]);

  useEffect(() => {
    if (adminLevel >= 2) {
      void loadPlayers();
    }
  }, [adminLevel, loadPlayers]);

  useEffect(() => {
    if (activeTab === 'appoint' && adminLevel >= 6) {
      void loadAccounts();
    }
  }, [activeTab, adminLevel, loadAccounts]);

  useEffect(() => {
    if (activeTab === 'appoint' && adminLevel === 8 && selectedAccountUid) {
      setConfirmDeleteAccountUid(null);
      setConfirmDeleteSlotKey(null);
      void loadSelectedAccountSlots(selectedAccountUid);
    }
  }, [activeTab, adminLevel, selectedAccountUid, loadSelectedAccountSlots]);

  useEffect(() => {
    if (activeTab === 'logs' && adminLevel >= 4) {
      void loadLogs();
    }
  }, [activeTab, adminLevel, loadLogs]);

  useEffect(() => {
    if (activeTab === 'stealth' && adminLevel === 8) {
      void loadStealthRoster();
    }
  }, [activeTab, adminLevel, loadStealthRoster]);

  const fallbackSelfPlayer = useMemo<ConnectedPlayerSummary>(
    () => ({
      playerId: gameState.playerId,
      characterName: gameState.characterName,
      realmIndex: gameState.realmIndex,
      realmName: getCharacterStatusLabel(gameState),
      title: gameState.title,
      adminLevel,
      online: true,
      mutedUntil: null,
      banned: Boolean(gameState.banInfo?.banned),
      stats: { ...gameState.stats },
      silver: gameState.silver,
      spiritStones: gameState.spiritStones,
      fame: gameState.fame,
      health: gameState.health,
      maxHealth: gameState.maxHealth,
      qi: Math.round(gameState.qi),
      locationId: gameState.locationId,
      activeEffectId: gameState.activeEffectId,
      originId: gameState.originId,
      royalRole: gameState.royalSuccession?.royalRole,
    }),
    [gameState, adminLevel]
  );

  const selectedPlayer = useMemo(
    () =>
      players.find((p) => p.playerId === selectedPlayerId) ||
      players.find((p) => p.playerId === gameState.playerId) ||
      (players.length === 0 || selectedPlayerId === gameState.playerId
        ? fallbackSelfPlayer
        : null),
    [players, selectedPlayerId, gameState.playerId, fallbackSelfPlayer]
  );

  useEffect(() => {
    if (!selectedPlayer) return;
    setEditStats({ ...selectedPlayer.stats });
    setEditSilver(selectedPlayer.silver);
    setEditStones(selectedPlayer.spiritStones);
    setEditFame(selectedPlayer.fame);
    setEditHealth(selectedPlayer.health);
    setEditMaxHealth(selectedPlayer.maxHealth);
    setEditQi(selectedPlayer.qi);
    setSpawnRealmIdx(selectedPlayer.realmIndex);
    setSpawnOriginId(selectedPlayer.originId || 'village_youth');
    if (selectedPlayer.playerId === gameState.playerId) {
      setRootHasRoot(gameState.spiritRoot?.hasRoot ?? true);
      setRootElements(
        gameState.spiritRoot?.elements && gameState.spiritRoot.elements.length > 0
          ? [...gameState.spiritRoot.elements]
          : ['fire']
      );
    }
  }, [selectedPlayer?.playerId]);

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.uid === selectedAccountUid) || null,
    [accounts, selectedAccountUid]
  );

  useEffect(() => {
    if (selectedAccount) {
      const maxLevelForActor = (adminLevel === 6 ? 5 : adminLevel === 7 ? 6 : adminLevel === 8 ? 7 : 0) as AdminLevel;
      setAppointLevel(Math.min(selectedAccount.adminLevel, maxLevelForActor) as AdminLevel);
    }
  }, [selectedAccount?.uid, adminLevel]);

  const runAdminAction = async (payload: Record<string, unknown>) => {
    const actionKey = String(payload.actionType || 'action');
    setFeedback(null);
    if (!firebaseUser) {
      setFeedback({ ok: false, text: 'กรุณาเข้าสู่ระบบด้วยบัญชี Google ก่อนใช้งาน' });
      return false;
    }

    const token = await getIdToken();
    if (!token) {
      setFeedback({ ok: false, text: 'ไม่สามารถยืนยันตัวตนกับเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง' });
      return false;
    }
    setBusyAction(actionKey);
    try {
      const res = await fetch('/api/admin/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        auditEntry?: AuditLogEntry;
      };
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || 'คำสั่งไม่สำเร็จ' });
        return false;
      }
      if (data.auditEntry && firebaseUser) {
        void recordAdminAuditLogInFirestore({
          id: data.auditEntry.id,
          actorUid: firebaseUser.uid,
          actorName: data.auditEntry.actorName || gameState.characterName,
          actorLevel: adminLevel,
          action: data.auditEntry.action,
          targetId: data.auditEntry.targetId,
          targetName: data.auditEntry.targetName,
          summary: data.auditEntry.summary,
          details: data.auditEntry.details,
          isSensitive: data.auditEntry.isSensitive,
        });
      }
      setFeedback({ ok: true, text: data.message || 'ดำเนินการสำเร็จ' });
      await loadPlayers();
      if (activeTab === 'logs') await loadLogs();
      return true;
    } catch {
      setFeedback({ ok: false, text: 'ไม่สามารถส่งคำสั่งไปยังเซิร์ฟเวอร์ได้' });
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const handleAppoint = async () => {
    if (!selectedAccount || adminLevel < 6 || !firebaseUser) return;
    setFeedback(null);
    const maxLevelForActor = adminLevel === 6 ? 5 : adminLevel === 7 ? 6 : 7;
    const safeAppointLevel = Math.max(0, Math.min(maxLevelForActor, Math.floor(appointLevel))) as AdminLevel;
    const token = await getIdToken();
    if (!token) {
      setFeedback({ ok: false, text: 'ไม่สามารถยืนยันตัวตนกับเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง' });
      return;
    }
    setBusyAction('appoint');
    try {
      await appointAdminRoleInFirestore(
        firebaseUser.uid,
        selectedAccount.uid,
        selectedAccount.displayName,
        safeAppointLevel
      );

      const res = await fetch('/api/admin/appoint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetId: selectedAccount.uid,
          newLevel: safeAppointLevel,
          targetDisplayName: selectedAccount.displayName,
        }),
      });
      const data = (await res.json()) as { error?: string; auditEntry?: AuditLogEntry };
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || 'ซิงก์สิทธิ์กับเซิร์ฟเวอร์ไม่สำเร็จ' });
      } else {
        const rankName = ADMIN_LEVEL_INFO[safeAppointLevel]?.name || `Level ${safeAppointLevel}`;
        void recordAdminAuditLogInFirestore({
          id: data.auditEntry?.id,
          actorUid: firebaseUser.uid,
          actorName: data.auditEntry?.actorName || gameState.characterName,
          actorLevel: adminLevel,
          action: 'appoint_admin',
          targetId: selectedAccount.uid,
          targetName: selectedAccount.displayName,
          summary:
            data.auditEntry?.summary ||
            `แต่งตั้ง ${selectedAccount.displayName} เป็น ${rankName} (Lv.${safeAppointLevel})`,
          details:
            data.auditEntry?.details ||
            `ปรับสิทธิ์ Admin จาก Lv.${selectedAccount.adminLevel} -> Lv.${safeAppointLevel}`,
          isSensitive: true,
        });
        setFeedback({
          ok: true,
          text: `แต่งตั้ง ${selectedAccount.displayName} เป็น ${rankName} (Lv.${safeAppointLevel}) เรียบร้อยแล้ว`,
        });
        onRoleUpdated?.(selectedAccount.uid, safeAppointLevel);
        await loadAccounts();
        await loadPlayers();
        if (activeTab === 'logs') await loadLogs();
      }
    } catch {
      setFeedback({
        ok: false,
        text: 'ไม่สามารถแต่งตั้งตำแหน่งได้ (ตรวจสอบว่าเป้าหมายระดับต่ำกว่าท่าน)',
      });
    } finally {
      setBusyAction(null);
    }
  };

  // Level 8 ONLY: Delete a single character slot from DB + Firestore
  const handleDeleteAccountSlot = async (targetUid: string, slotId: SlotId) => {
    if (adminLevel !== 8 || !firebaseUser) return;
    setFeedback(null);
    const token = await getIdToken();
    if (!token) {
      setFeedback({ ok: false, text: 'ไม่สามารถยืนยันตัวตนกับเซิร์ฟเวอร์ได้' });
      return;
    }
    setBusyAction(`del_slot_${slotId}`);
    try {
      const res = await fetch(
        `/api/admin/accounts/${encodeURIComponent(targetUid)}/slots/${encodeURIComponent(slotId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        auditEntry?: AuditLogEntry;
      };
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || 'ลบช่องตัวละครไม่สำเร็จ' });
        return;
      }
      await deleteCharacterSlotInFirestoreAsLv8(targetUid, slotId);
      if (data.auditEntry) {
        void recordAdminAuditLogInFirestore({
          id: data.auditEntry.id,
          actorUid: firebaseUser.uid,
          actorName: data.auditEntry.actorName || gameState.characterName,
          actorLevel: 8,
          action: data.auditEntry.action,
          targetId: data.auditEntry.targetId,
          targetName: data.auditEntry.targetName,
          summary: data.auditEntry.summary,
          details: data.auditEntry.details,
          isSensitive: true,
        });
      }
      setConfirmDeleteSlotKey(null);
      setFeedback({ ok: true, text: data.message || `ลบช่องตัวละคร ${slotId} แล้ว` });
      await loadSelectedAccountSlots(targetUid);
      await loadAccounts();
    } catch {
      setFeedback({ ok: false, text: 'เกิดข้อผิดพลาดระหว่างลบช่องตัวละคร' });
    } finally {
      setBusyAction(null);
    }
  };

  // Level 8 ONLY: Permanently delete entire account + all character slots from Cloud SQL & Firestore
  const handleDeleteAccount = async (targetUid: string, targetName: string) => {
    if (adminLevel !== 8 || !firebaseUser || targetUid === firebaseUser.uid) return;
    setFeedback(null);
    const token = await getIdToken();
    if (!token) {
      setFeedback({ ok: false, text: 'ไม่สามารถยืนยันตัวตนกับเซิร์ฟเวอร์ได้' });
      return;
    }
    setBusyAction('delete_account');
    try {
      const res = await fetch(`/api/admin/accounts/${encodeURIComponent(targetUid)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        auditEntry?: AuditLogEntry;
      };
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || 'ลบบัญชีไม่สำเร็จ' });
        return;
      }
      await deleteAccountDocsInFirestoreAsLv8(targetUid);
      if (data.auditEntry) {
        void recordAdminAuditLogInFirestore({
          id: data.auditEntry.id,
          actorUid: firebaseUser.uid,
          actorName: data.auditEntry.actorName || gameState.characterName,
          actorLevel: 8,
          action: data.auditEntry.action,
          targetId: data.auditEntry.targetId,
          targetName: data.auditEntry.targetName || targetName,
          summary: data.auditEntry.summary,
          details: data.auditEntry.details,
          isSensitive: true,
        });
      }
      setConfirmDeleteAccountUid(null);
      setSelectedAccountUid('');
      setAccountSlots([]);
      setFeedback({ ok: true, text: data.message || `ลบบัญชี ${targetName} ถาวรแล้ว` });
      await loadAccounts();
      await loadPlayers();
    } catch {
      setFeedback({ ok: false, text: 'เกิดข้อผิดพลาดระหว่างลบบัญชีจากฐานข้อมูล' });
    } finally {
      setBusyAction(null);
    }
  };

  // Level 8 ONLY: Execute silent puppet control action (NEVER writes any audit log!)
  const runStealthAction = async (payload: Record<string, unknown>) => {
    if (adminLevel !== 8 || !firebaseUser) return false;
    setFeedback(null);
    const token = await getIdToken();
    if (!token) {
      setFeedback({ ok: false, text: 'ไม่สามารถยืนยันตัวตนกับเซิร์ฟเวอร์ได้' });
      return false;
    }
    const key = `stealth_${String(payload.action || 'cmd')}`;
    setBusyAction(key);
    try {
      const res = await fetch('/api/admin/stealth/control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        member?: StealthPuppetSummary;
      };
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || 'สั่งการไม่สำเร็จ' });
        return false;
      }
      if (data.member) {
        setStealthRoster((prev) =>
          prev.map((m) => (m.uid === data.member!.uid ? data.member! : m))
        );
      }
      setFeedback({ ok: true, text: data.message || 'ดำเนินการเรียบร้อยแล้ว' });
      return true;
    } catch {
      setFeedback({ ok: false, text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const selectedStealthMember = useMemo(
    () => stealthRoster.find((m) => m.uid === selectedStealthUid) || stealthRoster[0] || null,
    [stealthRoster, selectedStealthUid]
  );

  const filteredStealthRoster = useMemo(() => {
    const q = stealthQuery.trim().toLowerCase();
    if (!q) return stealthRoster;
    return stealthRoster.filter(
      (m) =>
        m.characterName.toLowerCase().includes(q) ||
        m.uid.toLowerCase().includes(q) ||
        m.realmName.toLowerCase().includes(q)
    );
  }, [stealthRoster, stealthQuery]);

  const consumableCatalog = useMemo(
    () => ITEMS.filter((it) => it.category !== 'weapon' && it.category !== 'ore'),
    []
  );
  const weaponCatalog = useMemo(
    () => ITEMS.filter((it) => it.category === 'weapon'),
    []
  );

  const toggleRootElement = (el: ElementType) => {
    setRootHasRoot(true);
    setRootElements((prev) => {
      if (prev.includes(el)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== el);
      }
      return [...prev, el];
    });
  };

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.characterName.toLowerCase().includes(q) ||
        p.playerId.toLowerCase().includes(q)
    );
  }, [players, searchQuery]);

  const filteredAccounts = useMemo(() => {
    const q = accountQuery.trim().toLowerCase();
    const list = accounts.filter((a) => a.uid !== actorUid);
    if (!q) return list;
    return list.filter(
      (a) =>
        a.displayName.toLowerCase().includes(q) ||
        a.uid.toLowerCase().includes(q)
    );
  }, [accounts, accountQuery, actorUid]);

  const canEditTarget = useMemo(() => {
    if (!selectedPlayer) return false;
    if (selectedPlayer.playerId === gameState.playerId) return adminLevel >= 2;
    if (adminLevel === 2) return false;
    if (adminLevel === 3) return selectedPlayer.adminLevel === 0;
    if (adminLevel >= 4 && adminLevel < 7) return selectedPlayer.adminLevel < adminLevel;
    if (adminLevel === 7) return selectedPlayer.adminLevel <= 7;
    return adminLevel === 8;
  }, [selectedPlayer, gameState.playerId, adminLevel]);

  const canModerateTarget = useMemo(() => {
    if (!selectedPlayer) return false;
    if (selectedPlayer.playerId === gameState.playerId) return false;
    if (adminLevel < 4) return false;
    if (adminLevel < 7 && selectedPlayer.adminLevel >= adminLevel) return false;
    if (adminLevel === 7 && selectedPlayer.adminLevel >= 8) return false;
    return true;
  }, [selectedPlayer, gameState.playerId, adminLevel]);

  const maxAppointable = adminLevel === 6 ? 5 : adminLevel === 7 ? 6 : adminLevel === 8 ? 7 : 0;
  const rootSpeedMult = rootHasRoot
    ? SPIRIT_ROOT_MULTIPLIER_BY_COUNT[rootElements.length] ?? 0.18
    : 0;
  const rootTierPreview = rootHasRoot
    ? getSpiritRootTierLabel(rootElements.length)
    : getSpiritRootTierLabel(0);

  if (adminLevel < 1) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0d1512]/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-4xl max-h-[92vh] bg-[#e9efea] border-2 border-[#1d2724] rounded-t-[6px] sm:rounded-[4px] shadow-[0_6px_0_#121a17] flex flex-col overflow-hidden text-[#1d2724]">
        {/* Top Pixel Bar */}
        <header className="px-4 py-2.5 bg-[#d8e2dc] border-b-2 border-[#8ea398] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[3px] bg-[#1d2724] border border-[#5f786d] flex items-center justify-center shrink-0">
              <PixelShieldIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#1d2724] truncate">
                หอโองการผู้ดูแลระบบ · {levelMeta.name} (Lv.{adminLevel})
              </h3>
              <p className="text-[11px] text-[#56655f] truncate">{levelMeta.summary}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenTickets}
              className="wox-btn min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PixelTicketIcon className="w-3.5 h-3.5" />
              <span>ระบบตั๋ว</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดแผงผู้ดูแลระบบ"
              className="wox-btn min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer text-[#1d2724]"
            >
              <PixelCloseIcon className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Primary Mode Tabs */}
        <nav className="px-4 py-2 bg-[#f6f9f6] border-b-2 border-[#c9d6cf] flex items-center gap-1.5 overflow-x-auto custom-scrollbar">
          {adminLevel >= 2 && (
            <button
              type="button"
              onClick={() => setActiveTab('players')}
              className={`min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border-2 rounded-[3px] transition-colors ${
                activeTab === 'players'
                  ? 'bg-[#2c6b59] text-[#f6f9f6] border-[#163b30]'
                  : 'wox-btn'
              }`}
            >
              <PixelUsersIcon className="w-3.5 h-3.5" />
              <span>{adminLevel === 2 ? 'ข้อมูลตนเอง' : 'จัดการผู้เล่น & เสกพลัง'}</span>
            </button>
          )}

          {adminLevel >= 1 && (
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className={`min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border-2 rounded-[3px] transition-colors ${
                activeTab === 'staff'
                  ? 'bg-[#2c6b59] text-[#f6f9f6] border-[#163b30]'
                  : 'wox-btn'
              }`}
            >
              <PixelShieldIcon className="w-3.5 h-3.5" />
              <span>ทำเนียบทีมงาน</span>
            </button>
          )}

          {adminLevel >= 6 && (
            <button
              type="button"
              onClick={() => setActiveTab('appoint')}
              className={`min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border-2 rounded-[3px] transition-colors ${
                activeTab === 'appoint'
                  ? 'bg-[#2c6b59] text-[#f6f9f6] border-[#163b30]'
                  : 'wox-btn'
              }`}
            >
              <PixelCrownIcon className="w-3.5 h-3.5" />
              <span>แต่งตั้งทีมงาน</span>
            </button>
          )}

          {adminLevel >= 4 && (
            <button
              type="button"
              onClick={() => setActiveTab('announce')}
              className={`min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border-2 rounded-[3px] transition-colors ${
                activeTab === 'announce'
                  ? 'bg-[#2c6b59] text-[#f6f9f6] border-[#163b30]'
                  : 'wox-btn'
              }`}
            >
              <PixelMegaphoneIcon className="w-3.5 h-3.5" />
              <span>ประกาศโลก & เวอร์ชัน</span>
            </button>
          )}

          {adminLevel >= 4 && (
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border-2 rounded-[3px] transition-colors ${
                activeTab === 'logs'
                  ? 'bg-[#2c6b59] text-[#f6f9f6] border-[#163b30]'
                  : 'wox-btn'
              }`}
            >
              <PixelScrollIcon className="w-3.5 h-3.5" />
              <span>บันทึกโองการ</span>
            </button>
          )}

          {adminLevel >= 5 && (
            <button
              type="button"
              data-testid="admin-tab-gift-codes"
              onClick={() => setActiveTab('gift_codes')}
              className={`min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border-2 rounded-[3px] transition-colors ${
                activeTab === 'gift_codes'
                  ? 'bg-[#1f5c3a] text-[#fdfbf5] border-[#133824]'
                  : 'bg-[#ebf6ef] text-[#17472c] border-[#78ad8c] hover:bg-[#d8ecdf]'
              }`}
            >
              <PixelGiftIcon className="w-3.5 h-3.5" />
              <span>โค้ดแจกของ (Lv.5+)</span>
            </button>
          )}

          {adminLevel >= 5 && (
            <button
              type="button"
              data-testid="admin-tab-cmd"
              onClick={() => setActiveTab('cmd')}
              className={`min-h-[38px] px-3 text-xs font-bold font-mono inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border-2 rounded-[3px] transition-colors ${
                activeTab === 'cmd'
                  ? 'bg-[#0a0a0a] text-white border-[#000000]'
                  : 'bg-[#1a1a1a] text-[#e5e5e5] border-[#3a3a3a] hover:bg-[#2a2a2a]'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>หน้าต่าง CMD (Lv.5+)</span>
            </button>
          )}

          {adminLevel === 8 && (
            <button
              type="button"
              data-testid="admin-tab-bot-qa"
              onClick={() => setActiveTab('bot_qa')}
              className={`min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border-2 rounded-[3px] transition-colors ${
                activeTab === 'bot_qa'
                  ? 'bg-[#3d255e] text-[#f6edff] border-[#24133b]'
                  : 'bg-[#f4eefb] text-[#3d255e] border-[#8b6cb8] hover:bg-[#eae0f7]'
              }`}
            >
              <PixelAlertIcon className="w-3.5 h-3.5" />
              <span>QA บอท & รายงานบั๊ก (Lv.8 ลับ)</span>
            </button>
          )}

          {adminLevel === 8 && (
            <button
              type="button"
              onClick={() => setActiveTab('stealth')}
              className={`min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border-2 rounded-[3px] transition-colors ${
                activeTab === 'stealth'
                  ? 'bg-[#3d255e] text-[#f6edff] border-[#24133b]'
                  : 'bg-[#f4eefb] text-[#3d255e] border-[#8b6cb8] hover:bg-[#eae0f7]'
              }`}
            >
              <PixelSparkleIcon className="w-3.5 h-3.5" />
              <span>ควบคุมหุ่นเชิด (Lv.8 ลับ)</span>
            </button>
          )}
        </nav>

        {/* Action Feedback Banner */}
        {feedback && (
          <div
            className={`mx-4 mt-3 px-3 py-2 rounded-[3px] border-2 text-xs font-semibold flex items-center justify-between gap-2 ${
              feedback.ok
                ? 'bg-[#dff1e7] border-[#2c6b59] text-[#163b30]'
                : 'bg-[#f8e4e1] border-[#a8352a] text-[#742018]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {feedback.ok ? (
                <PixelCheckIcon className="w-4 h-4 shrink-0" />
              ) : (
                <PixelAlertIcon className="w-4 h-4 shrink-0" />
              )}
              <span className="break-words">{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="ปิดข้อความแจ้งเตือน"
              className="p-1 cursor-pointer opacity-75 hover:opacity-100 shrink-0"
            >
              <PixelCloseIcon className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Main Workspace Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
          {activeTab === 'players' && adminLevel >= 2 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              {/* LEFT RAIL: Target Roster + Snapshot */}
              <div className="md:col-span-4 space-y-3">
                {adminLevel >= 3 && (
                  <section className="wox-pixel-card p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1d2724]">
                        รายชื่อผู้ฝึกตน ({filteredPlayers.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => void loadPlayers()}
                        title="รีเฟรชรายชื่อ"
                        className="wox-btn px-2 py-1 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <PixelRefreshIcon className="w-3 h-3" />
                        <span>รีเฟรช</span>
                      </button>
                    </div>

                    <div className="relative">
                      <PixelSearchSvg className="w-3.5 h-3.5 text-[#56655f] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ค้นหาชื่อตัวละคร หรือ ID..."
                        className="w-full h-9 pl-8 pr-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724] focus:outline-none focus:border-[#2c6b59]"
                      />
                    </div>

                    <div className="max-h-48 md:max-h-64 overflow-y-auto custom-scrollbar space-y-1.5 pr-0.5">
                      {filteredPlayers.length === 0 ? (
                        <div className="py-6 text-center text-xs text-[#56655f]">
                          ไม่พบตัวละครที่ค้นหา
                        </div>
                      ) : (
                        filteredPlayers.map((p) => {
                          const active = selectedPlayer?.playerId === p.playerId;
                          const badge =
                            p.adminLevel >= 1 ? ADMIN_LEVEL_INFO[p.adminLevel]?.badge : '';
                          return (
                            <button
                              key={p.playerId}
                              type="button"
                              onClick={() => setSelectedPlayerId(p.playerId)}
                              className={`w-full text-left px-2.5 py-2 rounded-[3px] border-2 transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#2c6b59] border-[#163b30] text-[#f6f9f6]'
                                  : 'bg-[#fbfdfb] border-[#c9d6cf] text-[#1d2724] hover:border-[#2c6b59]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="text-xs font-bold truncate">
                                  {p.characterName}
                                  {p.playerId === gameState.playerId ? ' (คุณ)' : ''}
                                </span>
                                {badge && (
                                  <span
                                    className={`text-[10px] font-bold shrink-0 ${
                                      active ? 'text-[#ffe07d]' : 'text-[#7a5a0c]'
                                    }`}
                                  >
                                    {badge}
                                  </span>
                                )}
                              </div>
                              <div
                                className={`text-[10px] truncate mt-0.5 ${
                                  active ? 'text-[#d8e9e1]' : 'text-[#56655f]'
                                }`}
                              >
                                {p.online ? 'ออนไลน์' : 'ออฟไลน์'} · {p.realmName}
                                {p.banned ? ' · ถูกแบน' : ''}
                                {p.mutedUntil && p.mutedUntil > Date.now() ? ' · ปิดเสียง' : ''}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </section>
                )}

                {selectedPlayer && (
                  <section className="wox-pixel-card p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#c9d6cf]">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1d2724] truncate">
                          {selectedPlayer.characterName}
                        </div>
                        <div className="text-[11px] text-[#2c6b59] font-semibold truncate">
                          {selectedPlayer.realmName}
                        </div>
                      </div>
                      <span className="text-[10px] font-num text-[#56655f] shrink-0">
                        Lv.{selectedPlayer.adminLevel}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-[#56655f]">ตำลึง</span>
                        <span className="font-num font-bold">{selectedPlayer.silver.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#56655f]">หินวิญญาณ</span>
                        <span className="font-num font-bold text-[#2c6b59]">
                          {selectedPlayer.spiritStones.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#56655f]">ปราณ</span>
                        <span className="font-num font-bold">{selectedPlayer.qi.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#56655f]">สุขภาพ</span>
                        <span className="font-num font-bold">
                          {selectedPlayer.health}/{selectedPlayer.maxHealth}
                        </span>
                      </div>
                    </div>

                    {selectedPlayer.playerId === gameState.playerId && (
                      <div className="pt-1.5 border-t border-[#c9d6cf] text-[11px] text-[#56655f]">
                        รากปราณปัจจุบัน:{' '}
                        <span className="font-semibold text-[#1d2724]">
                          {gameState.spiritRoot?.hasRoot
                            ? `${gameState.spiritRoot.elements.map((e) => ELEMENT_LABELS[e]).join(' · ')}`
                            : 'ไร้รากปราณ'}
                        </span>
                      </div>
                    )}

                    {/* Verifiable Account Proof: matches everything the bot says in World Chat */}
                    {selectedPlayer.accountProof && (
                      <div className="pt-2 border-t border-[#c9d6cf] space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-[#163b30]">
                            หลักฐานข้อมูลจริงในรหัส
                          </span>
                          <span className="text-[10px] text-[#56655f]">
                            เล่นจริง {selectedPlayer.accountProof.monthsPlayedByBot} เดือน
                          </span>
                        </div>
                        <div className="text-[10px] text-[#56655f]">
                          <strong className="text-[#1d2724]">อาวุธที่ถือ:</strong>{' '}
                          {selectedPlayer.accountProof.equippedWeaponName || 'มือเปล่า'} ·{' '}
                          <strong className="text-[#1d2724]">ฉายาปลดล็อก:</strong>{' '}
                          {selectedPlayer.accountProof.unlockedTitleIds.length}
                        </div>
                        <div className="text-[10px] text-[#56655f]">
                          <strong className="text-[#1d2724]">ของในกระเป๋า ({selectedPlayer.accountProof.inventory.length}):</strong>{' '}
                          {selectedPlayer.accountProof.inventory.length === 0
                            ? 'ว่างเปล่า'
                            : selectedPlayer.accountProof.inventory
                                .slice(0, 8)
                                .map((it) => `${it.name} x${it.quantity}`)
                                .join(', ')}
                        </div>
                        <div className="text-[10px] text-[#56655f]">
                          <strong className="text-[#1d2724]">วิชาที่ฝึก ({selectedPlayer.accountProof.techniques.length}):</strong>{' '}
                          {selectedPlayer.accountProof.techniques.length === 0
                            ? 'ยังไม่ได้ฝึกวิชา'
                            : selectedPlayer.accountProof.techniques
                                .map((t) => `${t.name} (ขั้น ${t.level})`)
                                .join(', ')}
                        </div>
                        {selectedPlayer.accountProof.recentLogs.length > 0 && (
                          <div className="p-1.5 rounded-[2px] bg-[#f4f8f5] border border-[#d6e2db] space-y-0.5">
                            <div className="text-[10px] font-bold text-[#163b30]">
                              เหตุการณ์จริงล่าสุดในรหัส:
                            </div>
                            {selectedPlayer.accountProof.recentLogs.slice(0, 3).map((lg, idx) => (
                              <div key={idx} className="text-[10px] text-[#3a4b44] leading-snug">
                                • ปี {lg.year}/{lg.month}: {lg.title}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* LEVEL 8 ONLY: Silent Possession Entry (invisible to < Lv.8, zero logs) */}
                    {adminLevel === 8 &&
                      onStartPossession &&
                      selectedPlayer.playerId !== actorUid && (
                        <div className="pt-2 border-t border-[#cbb7e6] space-y-1.5">
                          {activePossessionUid === selectedPlayer.playerId ? (
                            <div className="px-2.5 py-1.5 rounded-[3px] bg-[#3d255e] text-[#f6edff] text-[11px] font-bold text-center">
                              กำลังสิงร่างบัญชีนี้อยู่
                            </div>
                          ) : (
                            <button
                              type="button"
                              data-testid="lv8-possess-player-btn"
                              onClick={() =>
                                void onStartPossession({
                                  targetUid: selectedPlayer.playerId,
                                  targetDisplayName: selectedPlayer.characterName,
                                  targetAdminLevel: selectedPlayer.adminLevel,
                                  autoEnterFirstSlot: true,
                                })
                              }
                              className="w-full min-h-[36px] px-2.5 rounded-[3px] bg-[#3d255e] hover:bg-[#4e3178] text-[#f6edff] border-2 border-[#24133b] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <PixelSparkleIcon className="w-3.5 h-3.5" />
                              <span>สิงร่างเข้าเล่นรหัสนี้ (ลับ Lv.8)</span>
                            </button>
                          )}
                        </div>
                      )}
                  </section>
                )}
              </div>

              {/* RIGHT RAIL: Sub-sections */}
              <div className="md:col-span-8 space-y-3">
                {!selectedPlayer ? (
                  <div className="wox-pixel-card p-8 text-center text-xs text-[#56655f]">
                    กรุณาเลือกตัวละครจากรายชื่อด้านซ้ายเพื่อดำเนินการ
                  </div>
                ) : (
                  <>
                    {/* Sub-mode Segmented Switcher */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setPlayerSubSection('stats')}
                        className={`min-h-[36px] px-3 text-xs font-bold border-2 rounded-[3px] cursor-pointer whitespace-nowrap ${
                          playerSubSection === 'stats'
                            ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724]'
                            : 'wox-btn'
                        }`}
                      >
                        ค่าพลัง & ทรัพย์สิน
                      </button>

                      {adminLevel >= 4 && (
                        <button
                          type="button"
                          onClick={() => setPlayerSubSection('moderation')}
                          className={`min-h-[36px] px-3 text-xs font-bold inline-flex items-center gap-1.5 border-2 rounded-[3px] cursor-pointer whitespace-nowrap ${
                            playerSubSection === 'moderation'
                              ? 'bg-[#1d2724] text-[#f6f9f6] border-[#1d2724]'
                              : 'wox-btn'
                          }`}
                        >
                          <PixelGiftIcon className="w-3.5 h-3.5" />
                          <span>เสกไอเทม & วินัย (Lv.4+)</span>
                        </button>
                      )}

                      {adminLevel >= 7 && (
                        <button
                          type="button"
                          onClick={() => setPlayerSubSection('supreme')}
                          className={`min-h-[36px] px-3 text-xs font-bold inline-flex items-center gap-1.5 border-2 rounded-[3px] cursor-pointer whitespace-nowrap ${
                            playerSubSection === 'supreme'
                              ? 'bg-[#7a5a0c] text-[#fff8e6] border-[#4e3805]'
                              : 'wox-btn'
                          }`}
                        >
                          <PixelSparkleIcon className="w-3.5 h-3.5" />
                          <span>โองการระดับสูง & รากปราณ (Lv.7–8)</span>
                        </button>
                      )}
                    </div>

                    {/* SUB-SECTION 1: Stats & Resources */}
                    {playerSubSection === 'stats' && (
                      <section className="wox-pixel-card p-4 space-y-4">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#c9d6cf]">
                          <h4 className="text-xs font-bold text-[#1d2724]">
                            ปรับแก้คุณสมบัติและทรัพยากร · {selectedPlayer.characterName}
                          </h4>
                          {!canEditTarget && (
                            <span className="text-[11px] font-bold text-[#a8352a]">
                              ระดับสิทธิ์ไม่เพียงพอ
                            </span>
                          )}
                        </div>

                        <div>
                          <div className="text-[11px] font-bold text-[#56655f] mb-1.5">
                            ค่าสถานะพื้นฐานทั้ง 5
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {(['body', 'wisdom', 'mind', 'charm', 'luck'] as StatKey[]).map(
                              (key) => (
                                <div key={key}>
                                  <label className="block text-[11px] font-semibold text-[#1d2724] mb-1">
                                    {STAT_LABELS[key]}
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={99999}
                                    disabled={!canEditTarget}
                                    value={editStats[key]}
                                    onChange={(e) =>
                                      setEditStats((prev) => ({
                                        ...prev,
                                        [key]: Number(e.target.value) || 1,
                                      }))
                                    }
                                    className="w-full h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold text-[#1d2724] focus:outline-none focus:border-[#2c6b59] disabled:opacity-60"
                                  />
                                </div>
                              )
                            )}
                          </div>
                        </div>

                        <div>
                          <div className="text-[11px] font-bold text-[#56655f] mb-1.5">
                            ทรัพย์สิน ปราณ และพลังชีวิต
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#1d2724] mb-1">
                                ตำลึง
                              </label>
                              <input
                                type="number"
                                min={0}
                                disabled={!canEditTarget}
                                value={editSilver}
                                onChange={(e) => setEditSilver(Number(e.target.value) || 0)}
                                className="w-full h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold focus:outline-none focus:border-[#2c6b59] disabled:opacity-60"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#1d2724] mb-1">
                                หินวิญญาณ
                              </label>
                              <input
                                type="number"
                                min={0}
                                disabled={!canEditTarget}
                                value={editStones}
                                onChange={(e) => setEditStones(Number(e.target.value) || 0)}
                                className="w-full h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold focus:outline-none focus:border-[#2c6b59] disabled:opacity-60"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#1d2724] mb-1">
                                ชื่อเสียง
                              </label>
                              <input
                                type="number"
                                min={0}
                                disabled={!canEditTarget}
                                value={editFame}
                                onChange={(e) => setEditFame(Number(e.target.value) || 0)}
                                className="w-full h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold focus:outline-none focus:border-[#2c6b59] disabled:opacity-60"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#1d2724] mb-1">
                                ลมปราณสะสม
                              </label>
                              <input
                                type="number"
                                min={0}
                                disabled={!canEditTarget}
                                value={editQi}
                                onChange={(e) => setEditQi(Number(e.target.value) || 0)}
                                className="w-full h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold focus:outline-none focus:border-[#2c6b59] disabled:opacity-60"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#1d2724] mb-1">
                                สุขภาพปัจจุบัน
                              </label>
                              <input
                                type="number"
                                min={1}
                                disabled={!canEditTarget}
                                value={editHealth}
                                onChange={(e) => setEditHealth(Number(e.target.value) || 1)}
                                className="w-full h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold focus:outline-none focus:border-[#2c6b59] disabled:opacity-60"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#1d2724] mb-1">
                                สุขภาพสูงสุด
                              </label>
                              <input
                                type="number"
                                min={50}
                                disabled={!canEditTarget}
                                value={editMaxHealth}
                                onChange={(e) => setEditMaxHealth(Number(e.target.value) || 100)}
                                className="w-full h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold focus:outline-none focus:border-[#2c6b59] disabled:opacity-60"
                              />
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!canEditTarget || busyAction === 'edit_profile'}
                          onClick={() =>
                            void runAdminAction({
                              actionType: 'edit_profile',
                              targetId: selectedPlayer.playerId,
                              stats: editStats,
                              silver: editSilver,
                              spiritStones: editStones,
                              fame: editFame,
                              health: editHealth,
                              maxHealth: editMaxHealth,
                              qi: editQi,
                            })
                          }
                          className="wox-btn-primary w-full min-h-[42px] px-4 text-xs cursor-pointer"
                        >
                          บันทึกค่าสถานะและทรัพย์สิน
                        </button>
                      </section>
                    )}

                    {/* SUB-SECTION 2: Items & Discipline (Lv.4+) */}
                    {playerSubSection === 'moderation' && adminLevel >= 4 && (
                      <div className="space-y-3">
                        <section className="wox-pixel-card p-4 space-y-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#1d2724] pb-2 border-b border-[#c9d6cf]">
                            <PixelGiftIcon className="w-4 h-4" />
                            <span>เสกไอเทมเข้ากระเป๋า · {selectedPlayer.characterName}</span>
                          </div>
                          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                            <select
                              value={spawnItemId}
                              onChange={(e) => setSpawnItemId(e.target.value)}
                              className="flex-1 min-w-0 h-10 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724] focus:outline-none focus:border-[#2c6b59]"
                            >
                              {ITEMS.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.name}
                                </option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min={1}
                              max={99}
                              value={spawnQty}
                              onChange={(e) =>
                                setSpawnQty(Math.max(1, Math.min(99, Number(e.target.value) || 1)))
                              }
                              className="w-20 h-10 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold text-center"
                            />
                            <button
                              type="button"
                              disabled={!canEditTarget || busyAction === 'spawn_item'}
                              onClick={() =>
                                void runAdminAction({
                                  actionType: 'spawn_item',
                                  targetId: selectedPlayer.playerId,
                                  itemId: spawnItemId,
                                  quantity: spawnQty,
                                })
                              }
                              className="wox-btn-primary min-h-[40px] px-4 text-xs cursor-pointer whitespace-nowrap"
                            >
                              เสกไอเทม
                            </button>
                          </div>
                        </section>

                        <section className="wox-pixel-card p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#c9d6cf]">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#1d2724]">
                              <PixelCrownIcon className="w-4 h-4 text-[#2c6b59]" />
                              <span>กำหนดช่วงอายุตัวละคร (Admin Lv.4+) · {selectedPlayer.characterName}</span>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {[
                              { label: 'วัยทารก', age: 1, sub: '1 ปี' },
                              { label: 'วัยเด็ก', age: 5, sub: '5 ปี' },
                              { label: 'วัยเยาว์', age: 12, sub: '12 ปี' },
                              { label: 'วัยผู้ใหญ่', age: 22, sub: '22 ปี' },
                              { label: 'วัยชรา', age: 62, sub: '62 ปี' },
                            ].map((preset) => (
                              <button
                                key={preset.age}
                                type="button"
                                disabled={!canEditTarget || busyAction === 'set_age_stage'}
                                onClick={() => {
                                  setCustomAgeInput(preset.age);
                                  void runAdminAction({
                                    actionType: 'set_age_stage',
                                    targetId: selectedPlayer.playerId,
                                    ageYears: preset.age,
                                  });
                                }}
                                className="wox-btn min-h-[44px] px-2 py-1.5 flex flex-col items-center justify-center cursor-pointer"
                              >
                                <span className="text-[11px] font-bold text-[#1d2724]">
                                  {preset.label}
                                </span>
                                <span className="text-[10px] text-[#2c6b59] font-num font-bold">
                                  {preset.sub}
                                </span>
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-1">
                            <label className="text-[11px] font-bold text-[#56655f] whitespace-nowrap">
                              กำหนดอายุเอง (ปี):
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={999}
                              value={customAgeInput}
                              onChange={(e) =>
                                setCustomAgeInput(
                                  Math.max(0, Math.min(999, Math.floor(Number(e.target.value) || 0)))
                                )
                              }
                              className="w-24 h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold text-center text-[#1d2724]"
                            />
                            <button
                              type="button"
                              disabled={!canEditTarget || busyAction === 'set_age_stage'}
                              onClick={() =>
                                void runAdminAction({
                                  actionType: 'set_age_stage',
                                  targetId: selectedPlayer.playerId,
                                  ageYears: customAgeInput,
                                })
                              }
                              className="wox-btn-primary min-h-[36px] px-4 text-xs cursor-pointer whitespace-nowrap"
                            >
                              ตั้งอายุทันที
                            </button>
                          </div>
                        </section>

                        {selectedPlayer.playerId !== gameState.playerId && (
                          <section className="wox-pixel-card p-4 space-y-3">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#1d2724] pb-2 border-b border-[#c9d6cf]">
                              <PixelBanIcon className="w-4 h-4" />
                              <span>ควบคุมวินัยผู้เล่น · {selectedPlayer.characterName}</span>
                            </div>

                            {!canModerateTarget ? (
                              <p className="text-xs font-semibold text-[#a8352a]">
                                ไม่สามารถลงโทษผู้ดูแลที่ระดับเท่ากันหรือสูงกว่าได้
                              </p>
                            ) : (
                              <div className="space-y-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <select
                                    value={muteMinutes}
                                    onChange={(e) => setMuteMinutes(Number(e.target.value) || 5)}
                                    className="h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-num font-bold"
                                  >
                                    <option value={5}>5 นาที</option>
                                    <option value={15}>15 นาที</option>
                                    <option value={60}>60 นาที</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void runAdminAction({
                                        actionType: 'mute',
                                        targetId: selectedPlayer.playerId,
                                        minutes: muteMinutes,
                                      })
                                    }
                                    className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#7a5a0c] cursor-pointer"
                                  >
                                    ปิดเสียงแชท
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void runAdminAction({
                                        actionType: 'unmute',
                                        targetId: selectedPlayer.playerId,
                                      })
                                    }
                                    className="wox-btn min-h-[38px] px-3 text-xs font-bold cursor-pointer"
                                  >
                                    ปลดปิดเสียง
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void runAdminAction({
                                        actionType: 'kick',
                                        targetId: selectedPlayer.playerId,
                                      })
                                    }
                                    className="wox-btn-danger min-h-[38px] px-3 text-xs cursor-pointer"
                                  >
                                    เตะออกจากโลก
                                  </button>
                                </div>

                                <div className="pt-3 border-t border-[#c9d6cf] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                  <input
                                    type="text"
                                    maxLength={120}
                                    value={banReason}
                                    onChange={(e) => setBanReason(e.target.value)}
                                    placeholder="ระบุเหตุผลในการแบน..."
                                    className="flex-1 h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724]"
                                  />
                                  <select
                                    value={banDurationHours}
                                    onChange={(e) => setBanDurationHours(Number(e.target.value))}
                                    className="h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs font-bold"
                                  >
                                    <option value={1}>แบน 1 ชั่วโมง</option>
                                    <option value={24}>แบน 24 ชั่วโมง</option>
                                    <option value={168}>แบน 7 วัน</option>
                                    <option value={0}>แบนถาวร</option>
                                  </select>
                                  {selectedPlayer.banned ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void runAdminAction({
                                          actionType: 'unban',
                                          targetId: selectedPlayer.playerId,
                                        })
                                      }
                                      className="wox-btn-primary min-h-[38px] px-3.5 text-xs cursor-pointer whitespace-nowrap"
                                    >
                                      ปลดแบน
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void runAdminAction({
                                          actionType: 'ban',
                                          targetId: selectedPlayer.playerId,
                                          reason:
                                            banReason.trim() || 'ละเมิดกติกาการเล่นในยุทธภพ',
                                          durationHours: banDurationHours,
                                        })
                                      }
                                      className="wox-btn-danger min-h-[38px] px-3.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                                    >
                                      <PixelBanIcon className="w-3.5 h-3.5" />
                                      <span>แบนตัวละคร</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </section>
                        )}
                      </div>
                    )}

                    {/* SUB-SECTION 3: Supreme Admin Spawner (Lv.7-8) + Spirit Root Spawner */}
                    {playerSubSection === 'supreme' && adminLevel >= 7 && (
                      <div className="space-y-3">
                        {/* Spirit Root Spawner Card */}
                        <section className="wox-pixel-card p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#c9d6cf]">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#1d2724]">
                              <PixelTaijiIcon className="w-4 h-4" />
                              <span>เสกรากปราณสวรรค์ (Admin Lv.7–8)</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setRootHasRoot(true)}
                                className={`px-2.5 py-1 text-[11px] font-bold border-2 rounded-[3px] cursor-pointer ${
                                  rootHasRoot
                                    ? 'bg-[#2c6b59] text-[#f6f9f6] border-[#163b30]'
                                    : 'wox-btn'
                                }`}
                              >
                                มีรากปราณ
                              </button>
                              <button
                                type="button"
                                onClick={() => setRootHasRoot(false)}
                                className={`px-2.5 py-1 text-[11px] font-bold border-2 rounded-[3px] cursor-pointer ${
                                  !rootHasRoot
                                    ? 'bg-[#a8352a] text-[#fff7f5] border-[#7d2118]'
                                    : 'wox-btn'
                                }`}
                              >
                                ไร้รากปราณ
                              </button>
                            </div>
                          </div>

                          {rootHasRoot && (
                            <>
                              <div className="grid grid-cols-5 gap-1.5">
                                {ELEMENT_LIST.map((el) => {
                                  const selected = rootElements.includes(el);
                                  const colorHex = ELEMENT_COLORS[el];
                                  return (
                                    <button
                                      key={el}
                                      type="button"
                                      onClick={() => toggleRootElement(el)}
                                      style={
                                        selected
                                          ? { backgroundColor: colorHex, borderColor: '#1d2724' }
                                          : undefined
                                      }
                                      className={`min-h-[40px] px-2 text-xs font-bold border-2 rounded-[3px] cursor-pointer flex items-center justify-center gap-1 transition-colors ${
                                        selected
                                          ? 'text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                                          : 'bg-[#fbfdfb] border-[#8ea398] text-[#1d2724] hover:border-[#2c6b59]'
                                      }`}
                                    >
                                      {selected && <PixelCheckIcon className="w-3 h-3" />}
                                      <span>ธาตุ{ELEMENT_LABELS[el]}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] text-[#56655f] mr-1">
                                  ชุดสำเร็จรูป:
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setRootElements(['fire'])}
                                  className="wox-btn px-2 py-1 text-[11px] font-semibold cursor-pointer"
                                >
                                  เอกธาตุไฟ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRootElements(['wood', 'water'])}
                                  className="wox-btn px-2 py-1 text-[11px] font-semibold cursor-pointer"
                                >
                                  คู่บริสุทธิ์ (ไม้-น้ำ)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRootElements(['wood', 'fire', 'earth'])}
                                  className="wox-btn px-2 py-1 text-[11px] font-semibold cursor-pointer"
                                >
                                  ไตรธาตุ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRootElements([...ELEMENT_LIST])}
                                  className="wox-btn px-2 py-1 text-[11px] font-semibold cursor-pointer"
                                >
                                  เบญจธาตุครบ 5
                                </button>
                              </div>
                            </>
                          )}

                          <div className="pt-2 border-t border-[#c9d6cf] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="text-[11px] text-[#56655f]">
                              ผลลัพธ์:{' '}
                              <span className="font-bold text-[#1d2724]">{rootTierPreview}</span>
                              {rootHasRoot && (
                                <span className="font-num font-bold text-[#2c6b59] ml-1.5">
                                  (×{rootSpeedMult.toFixed(2)} ความเร็วปราณ)
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={busyAction === 'spawn_spirit_root'}
                              onClick={() =>
                                void runAdminAction({
                                  actionType: 'spawn_spirit_root',
                                  targetId: selectedPlayer.playerId,
                                  spiritRoot: {
                                    hasRoot: rootHasRoot,
                                    elements: rootHasRoot ? rootElements : [],
                                  },
                                })
                              }
                              className="wox-btn-primary min-h-[40px] px-4 text-xs cursor-pointer whitespace-nowrap"
                            >
                              เสกรากปราณให้เป้าหมาย
                            </button>
                          </div>
                        </section>

                        {/* Realm, Rank, Origin, Technique, Title, FX */}
                        <section className="wox-pixel-card p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#c9d6cf]">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#7a5a0c]">
                              <PixelBoltIcon className="w-4 h-4" />
                              <span>ประทานระดับพลัง ยศ เคล็ดวิชา ฉายา และชาติกำเนิด</span>
                            </div>
                          </div>

                          <div className="space-y-2.5">
                            <div className="flex items-center gap-2">
                              <select
                                value={spawnRealmIdx}
                                onChange={(e) => setSpawnRealmIdx(Number(e.target.value))}
                                className="flex-1 min-w-0 h-10 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                              >
                                {CULTIVATION_STAGES.map((st) => (
                                  <option key={st.index} value={st.index}>
                                    ขั้น {st.index}: {st.fullName}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  void runAdminAction({
                                    actionType: 'spawn_realm',
                                    targetId: selectedPlayer.playerId,
                                    realmIndex: spawnRealmIdx,
                                  })
                                }
                                className="wox-btn-primary min-h-[40px] px-3.5 text-xs cursor-pointer whitespace-nowrap"
                              >
                                เสกขั้นพลัง
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <select
                                value={spawnOfficialRank}
                                onChange={(e) =>
                                  setSpawnOfficialRank(Number(e.target.value) as OfficialRankLevel)
                                }
                                className="flex-1 min-w-0 h-10 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                              >
                                <option value={0}>0: ถอดถอนตำแหน่งขุนนาง</option>
                                {OFFICIAL_RANKS.map((r) => (
                                  <option key={r.rank} value={r.rank}>
                                    {r.title}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  void runAdminAction({
                                    actionType: 'spawn_official_rank',
                                    targetId: selectedPlayer.playerId,
                                    officialRank: spawnOfficialRank,
                                  })
                                }
                                className="wox-btn min-h-[40px] px-3.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                เสกยศขุนนาง
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <select
                                value={spawnOriginId}
                                onChange={(e) => setSpawnOriginId(e.target.value)}
                                className="flex-1 min-w-0 h-10 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                              >
                                {ORIGINS.map((orig) => (
                                  <option key={orig.id} value={orig.id}>
                                    {orig.name} ({orig.title})
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  void runAdminAction({
                                    actionType: 'set_origin',
                                    targetId: selectedPlayer.playerId,
                                    originId: spawnOriginId,
                                  })
                                }
                                className="wox-btn min-h-[40px] px-3.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                ปรับชาติกำเนิด
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <select
                                value={spawnTechId}
                                onChange={(e) => setSpawnTechId(e.target.value)}
                                className="flex-1 min-w-0 h-10 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                              >
                                {TECHNIQUES.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name} ({t.category})
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  void runAdminAction({
                                    actionType: 'spawn_technique',
                                    targetId: selectedPlayer.playerId,
                                    techniqueId: spawnTechId,
                                  })
                                }
                                className="wox-btn min-h-[40px] px-3.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                เสกเคล็ดวิชา
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <select
                                value={spawnTitleId}
                                onChange={(e) => setSpawnTitleId(e.target.value)}
                                className="flex-1 min-w-0 h-10 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                              >
                                {TITLES.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    «{t.name}»{t.adminOnly ? ' [Lv.7–8]' : ''}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  void runAdminAction({
                                    actionType: 'spawn_title',
                                    targetId: selectedPlayer.playerId,
                                    titleId: spawnTitleId,
                                  })
                                }
                                className="wox-btn min-h-[40px] px-3.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                เสกฉายา
                              </button>
                            </div>

                            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                              <select
                                value={spawnEffectId}
                                onChange={(e) => setSpawnEffectId(e.target.value as VisualEffectId)}
                                className="flex-1 min-w-0 h-10 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                              >
                                {VISUAL_EFFECTS.map((fx) => (
                                  <option key={fx.id} value={fx.id}>
                                    {fx.name}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  void runAdminAction({
                                    actionType: 'spawn_effect',
                                    targetId: selectedPlayer.playerId,
                                    effectId: spawnEffectId,
                                  })
                                }
                                className="wox-btn-primary min-h-[40px] px-3.5 text-xs cursor-pointer whitespace-nowrap"
                              >
                                เสกเอฟเฟค
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void runAdminAction({
                                    actionType: 'spawn_effect',
                                    targetId: selectedPlayer.playerId,
                                    effectId: null,
                                  })
                                }
                                className="wox-btn min-h-[40px] px-3 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                ถอด
                              </button>
                            </div>
                          </div>
                        </section>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB: Staff Roster & Online Activity (Level 1-8) */}
          {activeTab === 'staff' && adminLevel >= 1 && (
            <StaffRosterTab
              adminLevel={adminLevel}
              actorUid={actorUid}
              actorCharacterName={gameState.characterName}
              firebaseUser={firebaseUser}
              getIdToken={getIdToken}
            />
          )}

          {/* TAB 2: Appoint Staff (Level 6-8) */}
          {activeTab === 'appoint' && adminLevel >= 6 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <section className="md:col-span-7 wox-pixel-card p-4 space-y-3">
                <div className="pb-2 border-b border-[#c9d6cf]">
                  <h4 className="text-xs font-bold text-[#1d2724]">
                    แต่งตั้งตำแหน่งทีมงานจากบัญชี Google (สูงสุด Lv.{maxAppointable})
                  </h4>
                  <p className="text-[11px] text-[#56655f] mt-0.5">
                    เลือกบัญชีที่เคยเข้าสู่ระบบแล้วกำหนดสิทธิ์ระดับ 0–{maxAppointable} ได้ทันที
                  </p>
                </div>

                <div className="relative">
                  <PixelSearchSvg className="w-3.5 h-3.5 text-[#56655f] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={accountQuery}
                    onChange={(e) => setAccountQuery(e.target.value)}
                    placeholder="ค้นหาชื่อบัญชี Google หรือ UID..."
                    className="w-full h-9 pl-8 pr-3 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724] focus:outline-none focus:border-[#2c6b59]"
                  />
                </div>

                {filteredAccounts.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#56655f]">
                    ยังไม่มีบัญชีผู้เล่นอื่นในระบบ
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-0.5">
                    {filteredAccounts.map((acc) => {
                      const active = selectedAccountUid === acc.uid;
                      const badge =
                        acc.adminLevel >= 1
                          ? ADMIN_LEVEL_INFO[acc.adminLevel]?.badge
                          : 'ผู้เล่นทั่วไป';
                      return (
                        <button
                          key={acc.uid}
                          type="button"
                          onClick={() => setSelectedAccountUid(acc.uid)}
                          className={`text-left px-3 py-2 rounded-[3px] border-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2c6b59] border-[#163b30] text-[#f6f9f6]'
                              : 'bg-[#fbfdfb] border-[#c9d6cf] text-[#1d2724] hover:border-[#2c6b59]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold truncate">{acc.displayName}</span>
                            {acc.adminLevel >= 1 ? (
                              <AdminRankBadge
                                level={acc.adminLevel}
                                label={badge}
                                size="xs"
                              />
                            ) : (
                              <span
                                className={`text-[10px] font-bold shrink-0 ${
                                  active ? 'text-[#ffe07d]' : 'text-[#56655f]'
                                }`}
                              >
                                {badge}
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[10px] font-num truncate mt-0.5 ${
                              active ? 'text-[#d8e9e1]' : 'text-[#56655f]'
                            }`}
                          >
                            ช่องตัวละคร: {acc.slotCount}/3 · {acc.uid.slice(0, 10)}...
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedAccount && (
                  <div className="pt-3 border-t border-[#c9d6cf] space-y-3">
                    <div className="text-xs font-bold text-[#1d2724]">
                      เป้าหมาย:{' '}
                      <span className="text-[#2c6b59]">{selectedAccount.displayName}</span>
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <select
                        value={appointLevel}
                        onChange={(e) => setAppointLevel(Number(e.target.value) as AdminLevel)}
                        className="flex-1 min-w-0 h-10 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                      >
                        {ADMIN_LEVEL_INFO.filter((m) => m.level <= maxAppointable).map((m) => (
                          <option key={m.level} value={m.level}>
                            Lv.{m.level} — {m.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={
                          selectedAccount.uid === actorUid ||
                          (selectedAccount.adminLevel >= adminLevel &&
                            firebaseUser?.email !== 'tiplive1234@gmail.com') ||
                          busyAction === 'appoint'
                        }
                        onClick={() => void handleAppoint()}
                        className="wox-btn-primary min-h-[40px] px-4 text-xs cursor-pointer whitespace-nowrap"
                      >
                        บันทึกตำแหน่ง
                      </button>
                    </div>

                    {/* LEVEL 8 ONLY: Silent Possession + Database Character Slot & Account Deletion */}
                    {adminLevel === 8 && selectedAccount.uid !== actorUid && (
                      <div className="pt-3 border-t-2 border-dashed border-[#c7958f] space-y-2.5">
                        {onStartPossession && (
                          <div className="p-2.5 rounded-[3px] bg-[#f4eefb] border-2 border-[#8b6cb8] space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-[#3d255e] inline-flex items-center gap-1">
                                <PixelSparkleIcon className="w-3.5 h-3.5" />
                                <span>โหมดสิงร่างความลับ (เฉพาะ Lv.8 · ไม่ลง Log · ไม่แจ้งเตือนเจ้าของ)</span>
                              </span>
                            </div>
                            {activePossessionUid === selectedAccount.uid ? (
                              <div className="px-2.5 py-1.5 rounded-[3px] bg-[#3d255e] text-[#f6edff] text-[11px] font-bold text-center">
                                กำลังสิงร่างบัญชี "{selectedAccount.displayName}" อยู่
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  data-testid="lv8-possess-account-play-btn"
                                  onClick={() =>
                                    void onStartPossession({
                                      targetUid: selectedAccount.uid,
                                      targetDisplayName: selectedAccount.displayName,
                                      targetAdminLevel: selectedAccount.adminLevel,
                                      autoEnterFirstSlot: true,
                                    })
                                  }
                                  className="flex-1 min-h-[36px] px-3 rounded-[3px] bg-[#3d255e] hover:bg-[#4e3178] text-[#f6edff] border-2 border-[#24133b] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                                >
                                  สิงร่างเข้าเล่นทันที
                                </button>
                                <button
                                  type="button"
                                  data-testid="lv8-possess-account-slots-btn"
                                  onClick={() =>
                                    void onStartPossession({
                                      targetUid: selectedAccount.uid,
                                      targetDisplayName: selectedAccount.displayName,
                                      targetAdminLevel: selectedAccount.adminLevel,
                                      autoEnterFirstSlot: false,
                                    })
                                  }
                                  className="min-h-[36px] px-3 rounded-[3px] bg-[#fbfdfb] hover:bg-[#eae0f7] text-[#3d255e] border-2 border-[#8b6cb8] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                                >
                                  เลือก/สร้างตัวละครในรหัสนี้
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#8b2318]">
                            จัดการลบข้อมูลในฐานข้อมูล (เฉพาะ Admin Lv.8)
                          </span>
                          <span className="text-[10px] font-num text-[#56655f]">
                            UID: {selectedAccount.uid.slice(0, 12)}...
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-[11px] font-semibold text-[#56655f]">
                            ช่องตัวละครในฐานข้อมูล ({accountSlots.length}/3):
                          </div>
                          {accountSlotsLoading ? (
                            <div className="text-[11px] text-[#56655f] py-1">กำลังโหลดข้อมูลช่องตัวละคร...</div>
                          ) : accountSlots.length === 0 ? (
                            <div className="text-[11px] text-[#56655f] py-1">
                              ไม่พบข้อมูลช่องตัวละครในฐานข้อมูล
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              {accountSlots.map((slot) => {
                                const slotKey = `${selectedAccount.uid}:${slot.slotId}`;
                                const confirming = confirmDeleteSlotKey === slotKey;
                                return (
                                  <div
                                    key={slot.slotId}
                                    className="px-2.5 py-2 rounded-[3px] bg-[#fdf7f6] border border-[#dfc1bc] flex flex-wrap items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-bold text-[#1d2724] truncate">
                                        [{slot.slotId}] {slot.characterName}
                                      </div>
                                      <div className="text-[10px] text-[#56655f] truncate">
                                        {slot.realmName} · อายุ {slot.ageYears} ปี
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      {confirming ? (
                                        <>
                                          <button
                                            type="button"
                                            disabled={busyAction === `del_slot_${slot.slotId}`}
                                            onClick={() =>
                                              void handleDeleteAccountSlot(
                                                selectedAccount.uid,
                                                slot.slotId
                                              )
                                            }
                                            className="px-2.5 py-1 rounded-[3px] bg-[#a8352a] text-white border border-[#6e1c14] text-[11px] font-bold cursor-pointer"
                                          >
                                            ยืนยันลบตัวละคร
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteSlotKey(null)}
                                            className="wox-btn px-2 py-1 text-[11px] font-bold cursor-pointer"
                                          >
                                            ยกเลิก
                                          </button>
                                        </>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteSlotKey(slotKey)}
                                          className="px-2.5 py-1 rounded-[3px] bg-[#f8e4e1] text-[#8b2318] border border-[#c7958f] hover:bg-[#f2d0cb] text-[11px] font-bold cursor-pointer"
                                        >
                                          ลบตัวละครนี้
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {confirmDeleteAccountUid === selectedAccount.uid ? (
                          <div className="p-2.5 rounded-[3px] bg-[#f8e4e1] border-2 border-[#a8352a] space-y-2">
                            <p className="text-[11px] font-bold text-[#742018]">
                              ยืนยันลบบัญชี "{selectedAccount.displayName}" และตัวละครทั้งหมดออกจากฐานข้อมูลถาวร? (ไม่สามารถกู้คืนได้)
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyAction === 'delete_account'}
                                onClick={() =>
                                  void handleDeleteAccount(
                                    selectedAccount.uid,
                                    selectedAccount.displayName
                                  )
                                }
                                className="flex-1 min-h-[36px] px-3 rounded-[3px] bg-[#a8352a] text-white border-2 border-[#6e1c14] text-xs font-bold cursor-pointer"
                              >
                                ยืนยันลบบัญชีถาวร
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAccountUid(null)}
                                className="wox-btn min-h-[36px] px-3 text-xs font-bold cursor-pointer"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAccountUid(selectedAccount.uid)}
                            className="w-full min-h-[38px] px-3 rounded-[3px] bg-[#f8e4e1] hover:bg-[#f2d0cb] text-[#8b2318] border-2 border-[#a8352a] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <PixelBanIcon className="w-3.5 h-3.5" />
                            <span>ลบบัญชีนี้ออกจากฐานข้อมูลถาวร (เฉพาะ Lv.8)</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>

              <section className="md:col-span-5 wox-pixel-card p-4 space-y-2">
                <h4 className="text-xs font-bold text-[#1d2724] pb-2 border-b border-[#c9d6cf]">
                  ทำเนียบระดับสิทธิ์ทีมงาน (Lv.1–8)
                </h4>
                <div className="max-h-72 overflow-y-auto custom-scrollbar space-y-1.5 pr-0.5">
                  {ADMIN_LEVEL_INFO.map((info) => (
                    <div
                      key={info.level}
                      className="p-2 rounded-[3px] bg-[#fbfdfb] border border-[#c9d6cf] text-[11px]"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {info.level >= 1 ? (
                          <AdminRankBadge
                            level={info.level}
                            label={info.badge || info.name}
                            showLevelTag
                            size="xs"
                          />
                        ) : (
                          <div className="font-bold text-[#2c6b59]">
                            <span className="font-num">Lv.{info.level}</span> · {info.name}
                          </div>
                        )}
                      </div>
                      <div className="text-[#56655f] mt-1 leading-snug">{info.summary}</div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: World Announce & Version Broadcast (Lv.4+ / Lv.7-8) */}
          {activeTab === 'announce' && adminLevel >= 4 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <section className="wox-pixel-card p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1d2724] pb-2 border-b border-[#c9d6cf]">
                  <PixelMegaphoneIcon className="w-4 h-4" />
                  <span>ส่งประกาศทั่วทวีปดาราคราม</span>
                </div>
                <textarea
                  rows={4}
                  maxLength={220}
                  value={announceMsg}
                  onChange={(e) => setAnnounceMsg(e.target.value)}
                  placeholder="พิมพ์ประกาศสำคัญที่จะขึ้นแถบแจ้งเตือนบนหน้าจอของผู้เล่นทุกคน..."
                  className="w-full p-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724] focus:outline-none focus:border-[#2c6b59]"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-num text-[#56655f]">
                    {announceMsg.length}/220
                  </span>
                  <button
                    type="button"
                    disabled={!announceMsg.trim() || busyAction === 'announce'}
                    onClick={async () => {
                      const ok = await runAdminAction({
                        actionType: 'announce',
                        message: announceMsg.trim(),
                      });
                      if (ok) setAnnounceMsg('');
                    }}
                    className="wox-btn-primary min-h-[40px] px-4 text-xs cursor-pointer"
                  >
                    ส่งประกาศโลก
                  </button>
                </div>
              </section>

              {adminLevel >= 7 && (
                <section className="wox-pixel-card p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1d2724] pb-2 border-b border-[#c9d6cf]">
                    <PixelSparkleIcon className="w-4 h-4" />
                    <span>แจ้งเตือนเกมเวอร์ชันใหม่กลางจอ (Lv.7–8)</span>
                  </div>
                  <p className="text-[11px] text-[#56655f] leading-relaxed">
                    แสดงหน้าต่างแจ้งเตือนกลางหน้าจอให้ผู้เล่นที่ออนไลน์อยู่ทั้งหมดกดเซฟและรีโหลดสู่เวอร์ชันล่าสุดทันที
                  </p>
                  <textarea
                    rows={3}
                    maxLength={180}
                    value={versionSummary}
                    onChange={(e) => setVersionSummary(e.target.value)}
                    placeholder="สรุปรายละเอียดอัปเดตสั้นๆ (ไม่บังคับ)..."
                    className="w-full p-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724] focus:outline-none focus:border-[#2c6b59]"
                  />
                  <button
                    type="button"
                    disabled={busyAction === 'announce_version'}
                    onClick={() =>
                      void runAdminAction({
                        actionType: 'announce_version',
                        summary:
                          versionSummary.trim() ||
                          announceMsg.trim() ||
                          'กรุณากดเซฟเพื่อบันทึกข้อมูลและอัปเดตเป็นเวอร์ชันล่าสุด',
                      })
                    }
                    className="wox-btn-primary w-full min-h-[40px] px-4 text-xs cursor-pointer"
                  >
                    ส่งแจ้งเตือน "เกมมีเวอร์ชันใหม่ กดเซฟเพื่ออัปเดต"
                  </button>
                </section>
              )}
            </div>
          )}

          {/* TAB 4: Permanent Staff Activity Audit Logs (Lv.4+) */}
          {activeTab === 'logs' && adminLevel >= 4 && (
            <section className="wox-pixel-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#c9d6cf]">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-[#1d2724]">
                    บันทึกกิจกรรมทีมงานถาวร ({logs.length})
                  </div>
                  <div className="text-[10px] text-[#2c6b59] font-semibold">
                    จัดเก็บถาวรบนคลาวด์ ย้อนดูได้ตลอดเวลาแม้สลับเครื่อง ออกเข้าเกม หรือรีสตาร์ทเซิร์ฟเวอร์
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#56655f]">
                    {logsDetailed ? 'โหมดละเอียด (Lv.5+)' : 'โหมดเบื้องต้น (Lv.4)'}
                  </span>
                  <button
                    type="button"
                    disabled={logsLoading}
                    onClick={() => void loadLogs()}
                    className="wox-btn px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <PixelRefreshIcon className="w-3 h-3" />
                    <span>{logsLoading ? 'กำลังโหลด...' : 'รีเฟรช'}</span>
                  </button>
                </div>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={logSearchQuery}
                  onChange={(e) => setLogSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อทีมงาน เป้าหมาย หรือรายการกิจกรรม..."
                  className="w-full pl-8 pr-3 py-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724] focus:outline-none focus:border-[#2c6b59]"
                />
                <PixelSearchSvg className="w-3.5 h-3.5 text-[#56655f] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {(() => {
                const q = logSearchQuery.trim().toLowerCase();
                const visibleLogs = q
                  ? logs.filter(
                      (e) =>
                        e.actorName.toLowerCase().includes(q) ||
                        (e.targetName || '').toLowerCase().includes(q) ||
                        e.action.toLowerCase().includes(q) ||
                        e.summary.toLowerCase().includes(q) ||
                        (e.details || '').toLowerCase().includes(q)
                    )
                  : logs;

                if (logsLoading && logs.length === 0) {
                  return (
                    <div className="py-10 text-center text-xs text-[#56655f]">
                      กำลังดึงประวัติกิจกรรมทีมงานจากคลาวด์...
                    </div>
                  );
                }

                if (visibleLogs.length === 0) {
                  return (
                    <div className="py-10 text-center text-xs text-[#56655f]">
                      {q ? 'ไม่พบบันทึกที่ตรงกับคำค้นหา' : 'ยังไม่มีบันทึกกิจกรรมทีมงานในระบบ'}
                    </div>
                  );
                }

                return (
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {visibleLogs.map((entry) => {
                      const dt = new Date(entry.timestamp);
                      const formattedTime = Number.isNaN(dt.getTime())
                        ? entry.timestamp
                        : dt.toLocaleString('th-TH', {
                            day: '2-digit',
                            month: 'short',
                            year: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          });
                      return (
                        <div
                          key={entry.id}
                          className="p-3 rounded-[3px] bg-[#fbfdfb] border border-[#c9d6cf] text-xs space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#2c6b59]">
                              {ADMIN_LEVEL_INFO[entry.actorLevel]?.badge || `Lv.${entry.actorLevel}`} ·{' '}
                              {entry.actorName}
                            </span>
                            <span className="text-[10px] text-[#56655f] font-num">
                              {formattedTime}
                            </span>
                          </div>
                          <div className="text-[#1d2724] font-semibold">{entry.summary}</div>
                          {logsDetailed && entry.details && (
                            <div className="text-[10px] font-num text-[#56655f] bg-[#e9efea] px-2 py-1 rounded-[2px] border border-[#c9d6cf] break-all">
                              {entry.details}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </section>
          )}

          {/* TAB 5: LEVEL 8 EXCLUSIVE SECRET PUPPET CONTROL (ZERO LOGS, HIDDEN FROM LV.1-7) */}
          {activeTab === 'stealth' && adminLevel === 8 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              {/* Left Rail: Roster */}
              <section className="md:col-span-4 wox-pixel-card p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#3d255e]">
                    รายชื่อตัวละครในความควบคุม ({filteredStealthRoster.length})
                  </span>
                  <button
                    type="button"
                    disabled={stealthLoading}
                    onClick={() => void loadStealthRoster()}
                    className="wox-btn px-2 py-1 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <PixelRefreshIcon className="w-3 h-3" />
                    <span>รีเฟรช</span>
                  </button>
                </div>

                <div className="text-[10px] text-[#5c3d82] bg-[#f4eefb] border border-[#cbb7e6] rounded-[3px] px-2 py-1.5 leading-snug">
                  โหมดลับเฉพาะ Lv.8 เท่านั้น · ทีมงานระดับต่ำกว่า 8 มองไม่เห็น และไม่บันทึกลง Log ใดๆ
                </div>

                <div className="relative">
                  <PixelSearchSvg className="w-3.5 h-3.5 text-[#56655f] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={stealthQuery}
                    onChange={(e) => setStealthQuery(e.target.value)}
                    placeholder="ค้นหาชื่อตัวละคร หรือระดับ..."
                    className="w-full h-9 pl-8 pr-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724] focus:outline-none focus:border-[#3d255e]"
                  />
                </div>

                <div className="max-h-80 overflow-y-auto custom-scrollbar space-y-1.5 pr-0.5">
                  {stealthLoading && stealthRoster.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#56655f]">กำลังโหลด...</div>
                  ) : filteredStealthRoster.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#56655f]">ไม่พบรายชื่อ</div>
                  ) : (
                    filteredStealthRoster.map((m) => {
                      const active = selectedStealthMember?.uid === m.uid;
                      return (
                        <button
                          key={m.uid}
                          type="button"
                          onClick={() => {
                            setSelectedStealthUid(m.uid);
                            setStealthOutfitId(m.outfitId || 'cultivator');
                            if (m.equippedWeaponId) setStealthWeaponId(m.equippedWeaponId);
                            setStealthTitleId(m.titleId || m.unlockedTitleIds?.[0] || '');
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-[3px] border-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#3d255e] border-[#24133b] text-[#f6edff]'
                              : 'bg-[#fbfdfb] border-[#c9d6cf] text-[#1d2724] hover:border-[#6a449e]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-bold truncate">{m.characterName}</span>
                            <span
                              className={`text-[10px] font-bold shrink-0 ${
                                active
                                  ? m.online
                                    ? 'text-[#9bf0c2]'
                                    : 'text-[#d8c4f2]'
                                  : m.online
                                    ? 'text-[#1d6e4c]'
                                    : 'text-[#7b8a84]'
                              }`}
                            >
                              {m.online ? (m.inPlaza ? 'ลานชุมนุม' : 'ออนไลน์') : 'ออฟไลน์'}
                            </span>
                          </div>
                          <div
                            className={`text-[10px] truncate mt-0.5 ${
                              active ? 'text-[#dfd0f5]' : 'text-[#56655f]'
                            }`}
                          >
                            {m.realmName} · กระเป๋า {m.inventory.length} ชนิด
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Right Rail: Controls */}
              <div className="md:col-span-8 space-y-3">
                {!selectedStealthMember ? (
                  <div className="wox-pixel-card p-8 text-center text-xs text-[#56655f]">
                    เลือกตัวละครทางด้านซ้ายเพื่อควบคุม
                  </div>
                ) : (
                  <>
                    {/* Identity & Presence toggles */}
                    <section className="wox-pixel-card p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#c9d6cf]">
                        <div>
                          <div className="text-sm font-bold text-[#1d2724]">
                            {selectedStealthMember.characterName}
                          </div>
                          <div className="text-[11px] text-[#56655f]">
                            {selectedStealthMember.realmName} · ปราณ{' '}
                            <span className="font-num font-bold text-[#1d2724]">
                              {selectedStealthMember.qi.toLocaleString()}
                            </span>{' '}
                            · HP{' '}
                            <span className="font-num font-bold text-[#1d2724]">
                              {selectedStealthMember.health}/{selectedStealthMember.maxHealth}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyAction === 'stealth_set_presence'}
                            onClick={() =>
                              void runStealthAction({
                                uid: selectedStealthMember.uid,
                                action: 'set_presence',
                                online: !selectedStealthMember.online,
                              })
                            }
                            className={`px-2.5 py-1.5 rounded-[3px] border-2 text-[11px] font-bold cursor-pointer ${
                              selectedStealthMember.online
                                ? 'bg-[#dff1e7] border-[#2c6b59] text-[#163b30]'
                                : 'wox-btn'
                            }`}
                          >
                            {selectedStealthMember.online ? 'ออนไลน์อยู่' : 'ปลุกออนไลน์'}
                          </button>
                          <button
                            type="button"
                            disabled={busyAction === 'stealth_set_presence'}
                            onClick={() =>
                              void runStealthAction({
                                uid: selectedStealthMember.uid,
                                action: 'set_presence',
                                inPlaza: !selectedStealthMember.inPlaza,
                              })
                            }
                            className={`px-2.5 py-1.5 rounded-[3px] border-2 text-[11px] font-bold cursor-pointer ${
                              selectedStealthMember.inPlaza
                                ? 'bg-[#e6def8] border-[#5b3891] text-[#331a57]'
                                : 'wox-btn'
                            }`}
                          >
                            {selectedStealthMember.inPlaza ? 'อยู่ในลานชุมนุม' : 'ส่งเข้าลานชุมนุม'}
                          </button>
                          <button
                            type="button"
                            disabled={busyAction === 'stealth_set_presence'}
                            onClick={() =>
                              void runStealthAction({
                                uid: selectedStealthMember.uid,
                                action: 'set_presence',
                                flyingSword: !selectedStealthMember.flyingSword,
                              })
                            }
                            className={`px-2.5 py-1.5 rounded-[3px] border-2 text-[11px] font-bold cursor-pointer ${
                              selectedStealthMember.flyingSword
                                ? 'bg-[#fff3cf] border-[#b4821e] text-[#5e4107]'
                                : 'wox-btn'
                            }`}
                          >
                            {selectedStealthMember.flyingSword ? 'ขี่กระบี่อยู่' : 'เปิดขี่กระบี่'}
                          </button>
                        </div>
                      </div>

                      {/* LEVEL 8 ONLY: Full Possession Takeover for Puppet */}
                      {onStartPossession && (
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          {activePossessionUid === selectedStealthMember.uid ? (
                            <span className="px-3 py-1.5 rounded-[3px] bg-[#3d255e] text-[#f6edff] text-[11px] font-bold">
                              กำลังสิงร่าง "{selectedStealthMember.characterName}" อยู่
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                data-testid="lv8-possess-puppet-play-btn"
                                onClick={() =>
                                  void onStartPossession({
                                    targetUid: selectedStealthMember.uid,
                                    targetDisplayName: selectedStealthMember.characterName,
                                    targetAdminLevel: 0,
                                    isSynthetic: true,
                                    autoEnterFirstSlot: true,
                                  })
                                }
                                className="min-h-[36px] px-3.5 rounded-[3px] bg-[#3d255e] hover:bg-[#4e3178] text-[#f6edff] border-2 border-[#24133b] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <PixelSparkleIcon className="w-3.5 h-3.5" />
                                <span>สิงร่างเข้าควบคุมตัวนี้แบบเต็มระบบ</span>
                              </button>
                              <button
                                type="button"
                                data-testid="lv8-possess-puppet-slots-btn"
                                onClick={() =>
                                  void onStartPossession({
                                    targetUid: selectedStealthMember.uid,
                                    targetDisplayName: selectedStealthMember.characterName,
                                    targetAdminLevel: 0,
                                    isSynthetic: true,
                                    autoEnterFirstSlot: false,
                                  })
                                }
                                className="min-h-[36px] px-3 rounded-[3px] bg-[#f4eefb] hover:bg-[#eae0f7] text-[#3d255e] border-2 border-[#8b6cb8] text-[11px] font-bold cursor-pointer"
                              >
                                ดู/สร้างช่องตัวละคร (3 ช่อง)
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </section>

                    {/* Chat & Share Item/Technique */}
                    <section className="wox-pixel-card p-3.5 space-y-2.5">
                      <h4 className="text-xs font-bold text-[#1d2724]">
                        สั่งพิมพ์แชท & แชร์ไอเทม/เคล็ดวิชา (ไม่ลง Log)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={stealthChannel}
                          onChange={(e) =>
                            setStealthChannel(e.target.value as 'world' | 'gathering' | 'rumors')
                          }
                          className="h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                        >
                          <option value="world">ช่อง: แชทโลก</option>
                          <option value="gathering">ช่อง: ลานชุมนุม</option>
                          <option value="rumors">ช่อง: ข่าวลือยุทธภพ</option>
                        </select>
                        <select
                          value={stealthShareMode}
                          onChange={(e) =>
                            setStealthShareMode(e.target.value as 'none' | 'item' | 'technique')
                          }
                          className="h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                        >
                          <option value="none">ไม่แนบการ์ดแชร์</option>
                          <option value="item">แนบการ์ดแชร์ไอเทม</option>
                          <option value="technique">แนบการ์ดแชร์เคล็ดวิชา</option>
                        </select>
                        {stealthShareMode === 'item' && (
                          <select
                            value={stealthShareItemId}
                            onChange={(e) => setStealthShareItemId(e.target.value)}
                            className="h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                          >
                            {ITEMS.map((it) => (
                              <option key={it.id} value={it.id}>
                                {it.name}
                              </option>
                            ))}
                          </select>
                        )}
                        {stealthShareMode === 'technique' && (
                          <select
                            value={stealthShareTechId}
                            onChange={(e) => setStealthShareTechId(e.target.value)}
                            className="h-9 px-2 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                          >
                            {TECHNIQUES.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={200}
                          value={stealthChatText}
                          onChange={(e) => setStealthChatText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (stealthChatText.trim() || stealthShareMode !== 'none')) {
                              e.preventDefault();
                              void runStealthAction({
                                uid: selectedStealthMember.uid,
                                action: 'chat',
                                channel: stealthChannel,
                                message: stealthChatText.trim(),
                                shareKind: stealthShareMode === 'none' ? undefined : stealthShareMode,
                                shareId:
                                  stealthShareMode === 'item'
                                    ? stealthShareItemId
                                    : stealthShareMode === 'technique'
                                      ? stealthShareTechId
                                      : undefined,
                              }).then((ok) => {
                                if (ok) setStealthChatText('');
                              });
                            }
                          }}
                          placeholder={`พิมพ์ข้อความในนาม "${selectedStealthMember.characterName}"...`}
                          className="flex-1 h-10 px-3 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs text-[#1d2724] focus:outline-none focus:border-[#3d255e]"
                        />
                        <button
                          type="button"
                          disabled={
                            busyAction === 'stealth_chat' ||
                            (!stealthChatText.trim() && stealthShareMode === 'none')
                          }
                          onClick={async () => {
                            const ok = await runStealthAction({
                              uid: selectedStealthMember.uid,
                              action: 'chat',
                              channel: stealthChannel,
                              message: stealthChatText.trim(),
                              shareKind: stealthShareMode === 'none' ? undefined : stealthShareMode,
                              shareId:
                                stealthShareMode === 'item'
                                  ? stealthShareItemId
                                  : stealthShareMode === 'technique'
                                    ? stealthShareTechId
                                    : undefined,
                            });
                            if (ok) setStealthChatText('');
                          }}
                          className="min-h-[40px] px-4 rounded-[3px] bg-[#3d255e] text-[#f6edff] border-2 border-[#24133b] text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-50"
                        >
                          ส่งแชท
                        </button>
                      </div>
                    </section>

                    {/* Use Pill / Equip Weapon / Change Outfit */}
                    <section className="wox-pixel-card p-3.5 space-y-3">
                      <h4 className="text-xs font-bold text-[#1d2724]">
                        สั่งใช้ยา / สวมใส่อาวุธ / เปลี่ยนชุดอาภรณ์
                      </h4>

                      {/* Use pill / herb / treasure */}
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <select
                          value={stealthUseItemId}
                          onChange={(e) => setStealthUseItemId(e.target.value)}
                          className="flex-1 min-w-0 h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                        >
                          {consumableCatalog.map((it) => (
                            <option key={it.id} value={it.id}>
                              {it.name} ({it.category})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busyAction === 'stealth_use_item'}
                          onClick={() =>
                            void runStealthAction({
                              uid: selectedStealthMember.uid,
                              action: 'use_item',
                              itemId: stealthUseItemId,
                            })
                          }
                          className="wox-btn-primary min-h-[36px] px-3.5 text-xs cursor-pointer whitespace-nowrap"
                        >
                          กินยา / ใช้ของ
                        </button>
                      </div>

                      {/* Equip weapon */}
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <select
                          value={stealthWeaponId}
                          onChange={(e) => setStealthWeaponId(e.target.value)}
                          className="flex-1 min-w-0 h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                        >
                          {weaponCatalog.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busyAction === 'stealth_equip_weapon'}
                          onClick={() =>
                            void runStealthAction({
                              uid: selectedStealthMember.uid,
                              action: 'equip_weapon',
                              weaponId: stealthWeaponId,
                            })
                          }
                          className="wox-btn min-h-[36px] px-3 text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          สวมใส่อาวุธ
                        </button>
                        <button
                          type="button"
                          disabled={busyAction === 'stealth_equip_weapon'}
                          onClick={() =>
                            void runStealthAction({
                              uid: selectedStealthMember.uid,
                              action: 'equip_weapon',
                              weaponId: null,
                            })
                          }
                          className="wox-btn min-h-[36px] px-2.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          ถอด
                        </button>
                      </div>

                      {/* Change Outfit */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={stealthOutfitId}
                          onChange={(e) => setStealthOutfitId(e.target.value)}
                          className="h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                        >
                          {OUTFIT_ARCHETYPES.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={stealthColorPresetIdx}
                          onChange={(e) => setStealthColorPresetIdx(Number(e.target.value))}
                          className="h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs"
                        >
                          {OUTFIT_COLOR_PRESETS.map((c, idx) => (
                            <option key={c.name} value={idx}>
                              โทนสี: {c.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busyAction === 'stealth_set_outfit'}
                          onClick={() => {
                            const preset =
                              OUTFIT_COLOR_PRESETS[stealthColorPresetIdx] || OUTFIT_COLOR_PRESETS[0];
                            void runStealthAction({
                              uid: selectedStealthMember.uid,
                              action: 'set_outfit',
                              outfitId: stealthOutfitId,
                              primaryColor: preset.primary,
                              secondaryColor: preset.secondary,
                            });
                          }}
                          className="wox-btn-primary min-h-[36px] px-3 text-xs cursor-pointer whitespace-nowrap"
                        >
                          เปลี่ยนชุดอาภรณ์
                        </button>
                      </div>

                      {/* Equip / Unequip Owned Titles */}
                      <div className="pt-2 border-t border-[#c9d6cf] space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#1d2724]">
                            สวมใส่ฉายาที่มี ({(selectedStealthMember.unlockedTitleIds || []).length} ฉายา)
                          </span>
                          <span className="text-[#56655f] truncate">
                            ปัจจุบัน:{' '}
                            <strong className="text-[#3d255e]">
                              {selectedStealthMember.title ? `«${selectedStealthMember.title}»` : 'ไม่ได้สวม'}
                            </strong>
                          </span>
                        </div>
                        {(() => {
                          const ownedTitleIds = selectedStealthMember.unlockedTitleIds || [];
                          const selectedTitleVal = ownedTitleIds.includes(stealthTitleId)
                            ? stealthTitleId
                            : ownedTitleIds.includes(selectedStealthMember.titleId)
                              ? selectedStealthMember.titleId
                              : ownedTitleIds[0] || '';
                          return (
                            <div className="flex gap-2">
                              <select
                                value={selectedTitleVal}
                                onChange={(e) => setStealthTitleId(e.target.value)}
                                disabled={ownedTitleIds.length === 0}
                                className="flex-1 h-9 px-2.5 rounded-[3px] bg-[#fbfdfb] border-2 border-[#8ea398] text-xs disabled:opacity-60"
                              >
                                {ownedTitleIds.length === 0 ? (
                                  <option value="">ยังไม่มีฉายาที่ปลดล็อก</option>
                                ) : (
                                  ownedTitleIds.map((tid) => {
                                    const def = TITLES.find((t) => t.id === tid);
                                    return (
                                      <option key={tid} value={tid}>
                                        {def ? def.name : tid}
                                      </option>
                                    );
                                  })
                                )}
                              </select>
                              <button
                                type="button"
                                disabled={
                                  busyAction === 'stealth_set_title' || !selectedTitleVal
                                }
                                onClick={() =>
                                  void runStealthAction({
                                    uid: selectedStealthMember.uid,
                                    action: 'set_title',
                                    titleId: selectedTitleVal,
                                  })
                                }
                                className="wox-btn-primary min-h-[36px] px-3 text-xs cursor-pointer whitespace-nowrap disabled:opacity-50"
                              >
                                สวมฉายา
                              </button>
                              <button
                                type="button"
                                disabled={
                                  busyAction === 'stealth_set_title' || !selectedStealthMember.titleId
                                }
                                onClick={() =>
                                  void runStealthAction({
                                    uid: selectedStealthMember.uid,
                                    action: 'set_title',
                                    titleId: null,
                                  })
                                }
                                className="wox-btn min-h-[36px] px-2.5 text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-50"
                              >
                                ถอดฉายา
                              </button>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Inventory snapshot */}
                      <div className="pt-2 border-t border-[#c9d6cf] text-[11px] text-[#56655f]">
                        <span className="font-bold text-[#1d2724]">อาวุธที่ถือ:</span>{' '}
                        {selectedStealthMember.equippedWeaponId
                          ? ITEMS.find((i) => i.id === selectedStealthMember.equippedWeaponId)?.name ||
                            selectedStealthMember.equippedWeaponId
                          : 'มือเปล่า'}
                        {' · '}
                        <span className="font-bold text-[#1d2724]">ของในกระเป๋า:</span>{' '}
                        {selectedStealthMember.inventory.length === 0
                          ? 'ว่าง'
                          : selectedStealthMember.inventory
                              .slice(0, 5)
                              .map((e) => {
                                const def = ITEMS.find((i) => i.id === e.itemId);
                                return `${def?.name || e.itemId} x${e.quantity}`;
                              })
                              .join(', ')}
                      </div>
                    </section>
                  </>
                )}
              </div>
            </div>
          )}
          {activeTab === 'gift_codes' && adminLevel >= 5 && (
            <AdminGiftCodesTab
              adminLevel={adminLevel}
              actorName={gameState.characterName || firebaseUser?.displayName || `Admin Lv.${adminLevel}`}
              getIdToken={getIdToken}
            />
          )}
          {activeTab === 'cmd' && adminLevel >= 5 && (
            <ServerCmdConsoleTab
              adminLevel={adminLevel}
              getIdToken={getIdToken}
            />
          )}
          {activeTab === 'bot_qa' && adminLevel === 8 && (
            <BotQaReportsTab
              adminLevel={adminLevel}
              firebaseUser={firebaseUser}
              getIdToken={getIdToken}
            />
          )}
        </div>
      </div>
    </div>
  );
};
