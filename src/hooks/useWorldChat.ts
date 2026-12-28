import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { getCharacterStatusLabel } from '../engine/gameEngine';
import {
  cancelFriendRequest,
  fetchFriendRequests,
  fetchFriends,
  removeFriend,
  respondFriendRequest,
  sendFriendRequest,
} from '../firebase';
import {
  AdminLevel,
  AdminMutationPayload,
  BanInfo,
  FriendEntry,
  FriendRequestEntry,
  GameState,
  PlazaAvatarState,
  WorldChatChannel,
  WorldChatMessage,
} from '../types/game';
import { resolveTitleDefinition } from '../utils/titleStyles';

export interface ServerAnnouncement {
  id: string;
  authorName: string;
  authorLevel: AdminLevel;
  message: string;
  createdAt: string;
}

export interface ServerVersionInfo {
  version: string;
  buildId: string;
  title: string;
  summary: string;
  announcedAt?: string;
}

export function useWorldChat(
  gameState: GameState | null,
  firebaseUser: User | null,
  accountAdminLevel: AdminLevel,
  onAdminMutation?: (mutation: AdminMutationPayload) => void,
  impersonateUid?: string | null
) {
  const [onlineCount, setOnlineCount] = useState<number>(0);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [messagesByChannel, setMessagesByChannel] = useState<
    Record<WorldChatChannel, WorldChatMessage[]>
  >({
    world: [],
    gathering: [],
    rumors: [],
  });
  const [cooldownLeft, setCooldownLeft] = useState<number>(0);
  const [adminLevel, setAdminLevel] = useState<AdminLevel>(accountAdminLevel);
  const [mutedUntil, setMutedUntil] = useState<number | null>(null);
  const [bannedReason, setBannedReason] = useState<string | null>(null);
  const [banInfo, setBanInfo] = useState<BanInfo | null>(null);
  const [kickedReason, setKickedReason] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<ServerAnnouncement | null>(null);

  const [plazaPlayers, setPlazaPlayers] = useState<PlazaAvatarState[]>([]);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<FriendRequestEntry[]>([]);
  const [outgoingFriendRequests, setOutgoingFriendRequests] = useState<FriendRequestEntry[]>([]);
  const [friendsLoading, setFriendsLoading] = useState<boolean>(false);
  const [friendNotice, setFriendNotice] = useState<string | null>(null);
  const [serverVersionInfo, setServerVersionInfo] = useState<ServerVersionInfo | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const lastSyncedBodyRef = useRef<string>('');
  const lastSyncSentAtRef = useRef<number>(0);
  const syncThrottleTimerRef = useRef<number | null>(null);
  const plazaActiveRef = useRef<{
    active: boolean;
    x: number;
    y: number;
    facing: 'left' | 'right';
    flyingSword: boolean;
  }>({ active: false, x: 480, y: 360, facing: 'right', flyingSword: false });
  const mutationCbRef = useRef(onAdminMutation);
  mutationCbRef.current = onAdminMutation;
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const firebaseUserRef = useRef(firebaseUser);
  firebaseUserRef.current = firebaseUser;
  const impersonateUidRef = useRef<string | null>(impersonateUid || null);
  impersonateUidRef.current = impersonateUid || null;

  // Keep synced with latest Firestore role
  useEffect(() => {
    setAdminLevel(accountAdminLevel);
  }, [accountAdminLevel]);

  // Reset server-side moderation flags when signing out
  useEffect(() => {
    if (!firebaseUser) {
      setBannedReason(null);
      setBanInfo(null);
      setMutedUntil(null);
      setKickedReason(null);
    }
  }, [firebaseUser?.uid]);

  // Spam cooldown timer
  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownLeft((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownLeft]);

  // Clear expired mute automatically
  useEffect(() => {
    if (!mutedUntil) return;
    const remaining = mutedUntil - Date.now();
    if (remaining <= 0) {
      setMutedUntil(null);
      return;
    }
    const t = window.setTimeout(() => setMutedUntil(null), remaining + 200);
    return () => window.clearTimeout(t);
  }, [mutedUntil]);

  // Auto-dismiss announcement after 12s
  useEffect(() => {
    if (!announcement) return;
    const t = window.setTimeout(() => setAnnouncement(null), 12000);
    return () => window.clearTimeout(t);
  }, [announcement?.id]);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    const u = firebaseUserRef.current;
    if (!u) return null;
    try {
      return await u.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const refreshFriends = useCallback(async () => {
    const user = firebaseUserRef.current;
    if (!user) {
      setFriends([]);
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      return;
    }
    setFriendsLoading(true);
    try {
      const [friendList, reqs] = await Promise.all([
        fetchFriends(user.uid),
        fetchFriendRequests(user.uid),
      ]);
      setFriends(friendList);
      setIncomingFriendRequests(reqs.incoming);
      setOutgoingFriendRequests(reqs.outgoing);
    } catch (err) {
      console.error('Failed to load friends:', err);
    } finally {
      setFriendsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!firebaseUser?.uid) {
      setFriends([]);
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      return;
    }
    void refreshFriends();
  }, [firebaseUser?.uid, refreshFriends]);

  useEffect(() => {
    if (!friendNotice) return;
    const t = window.setTimeout(() => setFriendNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [friendNotice]);

  const buildSyncBody = useCallback((st: GameState) => {
    const statusLabel = getCharacterStatusLabel(st);
    return {
      playerId: st.playerId,
      characterName: st.characterName,
      realmIndex: st.realmIndex,
      realmName: statusLabel,
      cultivationUnlocked: st.cultivationUnlocked,
      cultivationPath: st.cultivationPath,
      officialRank: st.officialRank,
      titleId: st.equippedTitleId || '',
      title: st.title || '',
      stats: st.stats,
      silver: st.silver,
      spiritStones: st.spiritStones,
      fame: st.fame,
      health: st.health,
      maxHealth: st.maxHealth,
      qi: Math.round(st.qi),
      locationId: st.locationId,
      activeEffectId: st.activeEffectId,
      equippedWeaponId: st.equippedWeaponId,
      originId: st.originId,
      royalRole: st.royalSuccession?.royalRole,
      visualAge: st.lockedAppearanceAge !== null ? st.lockedAppearanceAge : st.ageYears,
      outfitIndex: st.appearance?.outfitIndex,
      appearance: st.appearance,
    };
  }, []);

  const sendPlayerSync = useCallback(
    async (ws: WebSocket, st: GameState, force = false) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      const body = buildSyncBody(st);
      const serializedBody = JSON.stringify(body);
      if (!force && serializedBody === lastSyncedBodyRef.current) return;

      const idToken = await getIdToken();
      if (!idToken || ws.readyState !== WebSocket.OPEN) return;

      lastSyncedBodyRef.current = serializedBody;
      lastSyncSentAtRef.current = Date.now();
      const activeImpUid = impersonateUidRef.current;
      ws.send(
        JSON.stringify({
          type: 'player:sync',
          idToken,
          ...(activeImpUid ? { impersonateUid: activeImpUid } : {}),
          ...body,
        })
      );
    },
    [buildSyncBody, getIdToken]
  );

  // Connect to Express WebSocket server when signed in
  useEffect(() => {
    if (!gameState || !firebaseUser) {
      setOnlineCount(0);
      setIsConnected(false);
      return;
    }

    let closedByUnmount = false;
    let reconnectTimer: number | null = null;
    let heartbeatTimer: number | null = null;

    const connect = () => {
      if (closedByUnmount) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (closedByUnmount) return;
        setIsConnected(true);
        lastSyncedBodyRef.current = '';
        if (gameStateRef.current) {
          void sendPlayerSync(ws, gameStateRef.current, true).then(() => {
            if (plazaActiveRef.current.active && ws.readyState === WebSocket.OPEN) {
              ws.send(
                JSON.stringify({
                  type: 'plaza:join',
                  x: plazaActiveRef.current.x,
                  y: plazaActiveRef.current.y,
                  facing: plazaActiveRef.current.facing,
                  flyingSword: plazaActiveRef.current.flyingSword,
                })
              );
            }
          });
        }
        heartbeatTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        if (closedByUnmount) return;
        try {
          const payload = JSON.parse(event.data as string) as Record<string, unknown>;
          if (payload.type === 'init') {
            if (typeof payload.onlineCount === 'number') {
              setOnlineCount(payload.onlineCount);
            }
            if (payload.serverVersion && typeof payload.serverVersion === 'object') {
              setServerVersionInfo(payload.serverVersion as ServerVersionInfo);
            }
            const channels = payload.channels as
              | Record<WorldChatChannel, Array<Record<string, unknown>>>
              | undefined;
            if (channels) {
              setMessagesByChannel((prev) => {
                const mapList = (
                  ch: WorldChatChannel,
                  arr: Array<Record<string, unknown>> | undefined
                ): WorldChatMessage[] => {
                  if (!Array.isArray(arr)) return prev[ch];
                  return arr.map((item) => ({
                    id: String(item.id || ''),
                    channel: ch,
                    playerId: typeof item.playerId === 'string' ? item.playerId : undefined,
                    playerName: String(item.playerName || 'ผู้ฝึกตน'),
                    realmIndex: 0,
                    realmTier: '',
                    titleId: typeof item.titleId === 'string' ? item.titleId : '',
                    title: typeof item.title === 'string' ? item.title : '',
                    titleRarity:
                      resolveTitleDefinition(
                        typeof item.titleId === 'string' ? item.titleId : '',
                        typeof item.title === 'string' ? item.title : ''
                      )?.rarity || 'common',
                    adminLevel:
                      typeof item.adminLevel === 'number'
                        ? (item.adminLevel as AdminLevel)
                        : 0,
                    message: String(item.message || ''),
                    createdAt: String(item.createdAt || new Date().toISOString()),
                    sharedBadge: item.sharedBadge as WorldChatMessage['sharedBadge'],
                  }));
                };

                return {
                  world: mapList('world', channels.world),
                  gathering: mapList('gathering', channels.gathering),
                  rumors: mapList('rumors', channels.rumors),
                };
              });
            }
          } else if (payload.type === 'presence' || payload.type === 'pong') {
            if (typeof payload.onlineCount === 'number') {
              setOnlineCount(payload.onlineCount);
            }
          } else if (payload.type === 'chat:message' && payload.data) {
            const raw = payload.data as Record<string, unknown>;
            const ch = raw.channel as WorldChatChannel;
            if (ch !== 'world' && ch !== 'gathering' && ch !== 'rumors') return;

            const msg: WorldChatMessage = {
              id: String(raw.id || ''),
              channel: ch,
              playerId: typeof raw.playerId === 'string' ? raw.playerId : undefined,
              playerName: String(raw.playerName || 'ผู้ฝึกตน'),
              realmIndex: 0,
              realmTier: '',
              titleId: typeof raw.titleId === 'string' ? raw.titleId : '',
              title: typeof raw.title === 'string' ? raw.title : '',
              titleRarity:
                resolveTitleDefinition(
                  typeof raw.titleId === 'string' ? raw.titleId : '',
                  typeof raw.title === 'string' ? raw.title : ''
                )?.rarity || 'common',
              adminLevel:
                typeof raw.adminLevel === 'number' ? (raw.adminLevel as AdminLevel) : 0,
              message: String(raw.message || ''),
              createdAt: String(raw.createdAt || new Date().toISOString()),
              sharedBadge: raw.sharedBadge as WorldChatMessage['sharedBadge'],
            };

            setMessagesByChannel((prev) => {
              if (prev[ch].some((m) => m.id === msg.id)) return prev;
              return {
                ...prev,
                [ch]: [...prev[ch], msg].slice(-50),
              };
            });
          } else if (payload.type === 'admin:role_sync') {
            const lvl = (typeof payload.adminLevel === 'number'
              ? payload.adminLevel
              : 0) as AdminLevel;
            setAdminLevel(lvl);
          } else if (payload.type === 'admin:apply' && payload.mutation) {
            mutationCbRef.current?.(payload.mutation as AdminMutationPayload);
          } else if (payload.type === 'admin:announce' && payload.announcement) {
            setAnnouncement(payload.announcement as ServerAnnouncement);
          } else if (payload.type === 'version:update' && payload.serverVersion) {
            setServerVersionInfo(payload.serverVersion as ServerVersionInfo);
          } else if (payload.type === 'moderation:status') {
            if (typeof payload.adminLevel === 'number') {
              setAdminLevel(payload.adminLevel as AdminLevel);
            }
            setMutedUntil(typeof payload.mutedUntil === 'number' ? payload.mutedUntil : null);
            if (payload.banned === false) {
              setBannedReason(null);
              setBanInfo(null);
            }
          } else if (payload.type === 'moderation:banned') {
            if (impersonateUidRef.current) return;
            const rawBan = payload.banInfo as BanInfo | undefined;
            const reason =
              rawBan?.reason ||
              (typeof payload.reason === 'string'
                ? payload.reason
                : 'บัญชีผู้ฝึกตนของท่านถูกระงับการใช้งาน');
            setBannedReason(reason);
            setBanInfo(
              rawBan && rawBan.banned
                ? rawBan
                : {
                    banned: true,
                    reason,
                    durationLabel: 'ถาวร',
                    bannedAt: new Date().toISOString(),
                    expiresAt: null,
                  }
            );
          } else if (payload.type === 'moderation:kicked') {
            if (impersonateUidRef.current) return;
            setKickedReason(
              typeof payload.reason === 'string'
                ? payload.reason
                : 'ท่านถูกเชิญออกจากเซิร์ฟเวอร์ชั่วคราว'
            );
          } else if (payload.type === 'plaza:state' && Array.isArray(payload.players)) {
            setPlazaPlayers(payload.players as PlazaAvatarState[]);
          } else if (payload.type === 'plaza:update' && payload.player) {
            const incoming = payload.player as PlazaAvatarState;
            setPlazaPlayers((prev) => {
              const idx = prev.findIndex((p) => p.playerId === incoming.playerId);
              if (idx === -1) return [...prev, incoming];
              const next = [...prev];
              next[idx] = incoming;
              return next;
            });
          } else if (payload.type === 'plaza:left' && typeof payload.playerId === 'string') {
            const leftId = payload.playerId;
            setPlazaPlayers((prev) => prev.filter((p) => p.playerId !== leftId));
          } else if (payload.type === 'friend:notify') {
            const fromName =
              typeof payload.fromName === 'string' ? payload.fromName : 'สหายยุทธภพ';
            const kind = payload.kind;
            if (kind === 'request') {
              setFriendNotice(`${fromName} ส่งคำขอเป็นเพื่อนถึงท่าน`);
            } else if (kind === 'accepted') {
              setFriendNotice(`${fromName} ตอบรับคำขอเป็นเพื่อนแล้ว`);
            }
            void refreshFriends();
          }
        } catch {
          // Ignore malformed packet
        }
      };

      ws.onclose = () => {
        if (heartbeatTimer !== null) {
          window.clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
        wsRef.current = null;
        if (!closedByUnmount) {
          setIsConnected(false);
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      closedByUnmount = true;
      if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [Boolean(gameState), firebaseUser?.uid, sendPlayerSync]);

  // Immediate sync on identity/realm/location/appearance changes; throttled sync on rapid stat ticks
  const appearanceSyncKey = gameState?.appearance ? JSON.stringify(gameState.appearance) : '';
  const structuralSyncKey = gameState
    ? JSON.stringify([
        firebaseUser?.uid || '',
        impersonateUid || '',
        gameState.playerId,
        gameState.characterName,
        gameState.originId,
        gameState.royalSuccession?.royalRole || '',
        gameState.lockedAppearanceAge,
        appearanceSyncKey,
        gameState.equippedTitleId,
        gameState.title,
        gameState.cultivationUnlocked,
        gameState.cultivationPath,
        gameState.officialRank,
        gameState.realmIndex,
        gameState.equippedWeaponId,
        gameState.locationId,
        gameState.activeEffectId,
      ])
    : '';
  const lastStructuralKeyRef = useRef<string>('');

  useEffect(() => {
    if (!gameState || !firebaseUser || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return;
    }

    const structuralChanged = structuralSyncKey !== lastStructuralKeyRef.current;
    const elapsed = Date.now() - lastSyncSentAtRef.current;
    const THROTTLE_MS = 3500;

    if (structuralChanged || elapsed >= THROTTLE_MS) {
      lastStructuralKeyRef.current = structuralSyncKey;
      if (syncThrottleTimerRef.current !== null) {
        window.clearTimeout(syncThrottleTimerRef.current);
        syncThrottleTimerRef.current = null;
      }
      void sendPlayerSync(wsRef.current, gameState, structuralChanged);
      return;
    }

    if (syncThrottleTimerRef.current === null) {
      const waitMs = Math.max(250, THROTTLE_MS - elapsed);
      syncThrottleTimerRef.current = window.setTimeout(() => {
        syncThrottleTimerRef.current = null;
        if (wsRef.current && gameStateRef.current && firebaseUserRef.current) {
          lastStructuralKeyRef.current = structuralSyncKey;
          void sendPlayerSync(wsRef.current, gameStateRef.current);
        }
      }, waitMs);
    }
  }, [
    firebaseUser?.uid,
    structuralSyncKey,
    gameState?.ageYears,
    gameState?.silver,
    gameState?.spiritStones,
    gameState?.fame,
    gameState?.health,
    gameState?.maxHealth,
    gameState?.qi,
    gameState?.stats.body,
    gameState?.stats.wisdom,
    gameState?.stats.mind,
    gameState?.stats.charm,
    gameState?.stats.luck,
    sendPlayerSync,
  ]);

  useEffect(() => {
    return () => {
      if (syncThrottleTimerRef.current !== null) {
        window.clearTimeout(syncThrottleTimerRef.current);
        syncThrottleTimerRef.current = null;
      }
    };
  }, []);

  const sendMessage = useCallback(
    async (
      channel: WorldChatChannel,
      rawText: string,
      sharedBadge?: WorldChatMessage['sharedBadge']
    ): Promise<boolean> => {
      if (!gameState || !firebaseUser) return false;
      if (!impersonateUidRef.current && (bannedReason || gameState.banInfo?.banned)) return false;
      if (!impersonateUidRef.current && mutedUntil && mutedUntil > Date.now()) return false;

      const trimmed = rawText.trim();
      if ((!trimmed && !sharedBadge) || cooldownLeft > 0) return false;

      setCooldownLeft(3);

      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        const clientId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        ws.send(
          JSON.stringify({
            type: 'chat:send',
            id: clientId,
            channel,
            playerId: gameState.playerId,
            playerName: gameState.characterName,
            titleId: gameState.equippedTitleId || '',
            title: gameState.title?.trim() || '',
            message: trimmed,
            sharedBadge,
          })
        );
        return true;
      }

      return false;
    },
    [gameState, bannedReason, mutedUntil, cooldownLeft, firebaseUser]
  );

  const joinPlaza = useCallback(
    (x: number, y: number, facing: 'left' | 'right', flyingSword: boolean) => {
      plazaActiveRef.current = { active: true, x, y, facing, flyingSword };
      const ws = wsRef.current;
      if (firebaseUserRef.current && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'plaza:join',
            x,
            y,
            facing,
            flyingSword,
          })
        );
      }
    },
    []
  );

  const leavePlaza = useCallback(() => {
    plazaActiveRef.current.active = false;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'plaza:leave' }));
    }
    setPlazaPlayers([]);
  }, []);

  const movePlazaAvatar = useCallback(
    (x: number, y: number, facing: 'left' | 'right', flyingSword: boolean) => {
      plazaActiveRef.current = { active: true, x, y, facing, flyingSword };
      const ws = wsRef.current;
      if (firebaseUserRef.current && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'plaza:move',
            x,
            y,
            facing,
            flyingSword,
          })
        );
      }
    },
    []
  );

  const notifyFriendWs = useCallback(
    (targetUid: string, kind: 'request' | 'accepted' | 'declined' | 'removed') => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'friend:notify', targetUid, kind }));
      }
    },
    []
  );

  const handleSendFriendRequest = useCallback(
    async (target: {
      playerId: string;
      characterName: string;
    }): Promise<{ ok: boolean; message: string }> => {
      const user = firebaseUserRef.current;
      const st = gameStateRef.current;
      if (!user || !st) {
        return {
          ok: false,
          message: 'ต้องเข้าสู่ระบบด้วยบัญชี Google เพื่อเพิ่มเพื่อนออนไลน์',
        };
      }
      if (target.playerId === user.uid) {
        return { ok: false, message: 'ไม่สามารถแอดตนเองเป็นเพื่อนได้' };
      }
      try {
        const res = await sendFriendRequest({
          fromUid: user.uid,
          fromName: st.characterName,
          fromTitle: st.title || '',
          fromRealm: getCharacterStatusLabel(st),
          toUid: target.playerId,
          toName: target.characterName,
        });
        if (res === 'already_friends') {
          return { ok: false, message: `${target.characterName} เป็นเพื่อนกันอยู่แล้ว` };
        }
        if (res === 'already_pending') {
          return { ok: false, message: `ส่งคำขอเป็นเพื่อนถึง ${target.characterName} ไปแล้ว` };
        }
        if (res === 'incoming_exists') {
          await refreshFriends();
          return {
            ok: false,
            message: `${target.characterName} ส่งคำขอมาหาท่านอยู่แล้ว กรุณากดยอมรับในรายการคำขอ`,
          };
        }
        if (res === 'sent') {
          notifyFriendWs(target.playerId, 'request');
          await refreshFriends();
          return { ok: true, message: `ส่งคำขอเป็นเพื่อนถึง ${target.characterName} แล้ว` };
        }
        return { ok: false, message: 'ไม่สามารถส่งคำขอได้' };
      } catch (err) {
        console.error(err);
        return { ok: false, message: 'เกิดข้อผิดพลาดในการส่งคำขอเป็นเพื่อน' };
      }
    },
    [notifyFriendWs, refreshFriends]
  );

  const handleRespondFriendRequest = useCallback(
    async (request: FriendRequestEntry, accept: boolean): Promise<boolean> => {
      const user = firebaseUserRef.current;
      const st = gameStateRef.current;
      if (!user || !st) return false;
      try {
        await respondFriendRequest({
          request,
          accept,
          responderName: st.characterName,
          responderTitle: st.title || '',
          responderRealm: getCharacterStatusLabel(st),
        });
        notifyFriendWs(request.fromUid, accept ? 'accepted' : 'declined');
        setFriendNotice(
          accept
            ? `เพิ่ม ${request.fromName} เป็นเพื่อนเรียบร้อยแล้ว`
            : `ปฏิเสธคำขอของ ${request.fromName} แล้ว`
        );
        await refreshFriends();
        return true;
      } catch (err) {
        console.error(err);
        return false;
      }
    },
    [notifyFriendWs, refreshFriends]
  );

  const handleRemoveFriend = useCallback(
    async (friendUid: string): Promise<boolean> => {
      const user = firebaseUserRef.current;
      if (!user) return false;
      try {
        await removeFriend(user.uid, friendUid);
        notifyFriendWs(friendUid, 'removed');
        await refreshFriends();
        return true;
      } catch (err) {
        console.error(err);
        return false;
      }
    },
    [notifyFriendWs, refreshFriends]
  );

  const handleCancelFriendRequest = useCallback(
    async (requestId: string): Promise<boolean> => {
      if (!firebaseUserRef.current) return false;
      try {
        await cancelFriendRequest(requestId);
        await refreshFriends();
        return true;
      } catch (err) {
        console.error(err);
        return false;
      }
    },
    [refreshFriends]
  );

  return {
    onlineCount,
    isConnected,
    messagesByChannel,
    cooldownLeft,
    adminLevel,
    mutedUntil,
    bannedReason,
    banInfo,
    kickedReason,
    announcement,
    plazaPlayers,
    friends,
    incomingFriendRequests,
    outgoingFriendRequests,
    friendsLoading,
    friendNotice,
    serverVersionInfo,
    getIdToken,
    dismissKicked: () => setKickedReason(null),
    dismissAnnouncement: () => setAnnouncement(null),
    dismissFriendNotice: () => setFriendNotice(null),
    sendMessage,
    joinPlaza,
    leavePlaza,
    movePlazaAvatar,
    refreshFriends,
    sendFriendRequestToPlayer: handleSendFriendRequest,
    respondFriendRequest: handleRespondFriendRequest,
    removeFriend: handleRemoveFriend,
    cancelFriendRequest: handleCancelFriendRequest,
  };
}
