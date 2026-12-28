import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PixelBookIcon,
  PixelCloseIcon,
  PixelMegaphoneIcon,
  PixelPouchIcon,
  PixelSendIcon,
  PixelShareIcon,
  PixelTicketIcon,
} from '../PixelIcons';
import { ADMIN_LEVEL_INFO, getItemById, getTechniqueById } from '../../data/lore';
import { ServerAnnouncement } from '../../hooks/useWorldChat';
import {
  getAdminRankVisualStyle,
  getTitleVisualStyle,
  resolveTitleDefinition,
} from '../../utils/titleStyles';
import { TitleBadge } from '../TitleBadge';
import { AdminRankBadge } from '../AdminRankBadge';
import { GatheringPlazaView } from '../GatheringPlazaView';
import { ChatPlayerInspectModal } from '../ChatPlayerInspectModal';
import {
  AdminLevel,
  FriendEntry,
  FriendRequestEntry,
  GameState,
  PlazaAvatarState,
  WorldChatChannel,
  WorldChatMessage,
} from '../../types/game';

interface WorldTabProps {
  gameState: GameState;
  selfPlayerId: string;
  onlineCount: number;
  isConnected: boolean;
  messagesByChannel: Record<WorldChatChannel, WorldChatMessage[]>;
  cooldownLeft: number;
  adminLevel: AdminLevel;
  mutedUntil: number | null;
  bannedReason: string | null;
  announcement: ServerAnnouncement | null;
  plazaPlayers: PlazaAvatarState[];
  friends: FriendEntry[];
  incomingRequests: FriendRequestEntry[];
  outgoingRequests: FriendRequestEntry[];
  friendNotice: string | null;
  onDismissFriendNotice: () => void;
  onJoinPlaza: (x: number, y: number, facing: 'left' | 'right', flyingSword: boolean) => void;
  onLeavePlaza: () => void;
  onMovePlaza: (x: number, y: number, facing: 'left' | 'right', flyingSword: boolean) => void;
  onSendFriendRequest: (target: {
    playerId: string;
    characterName: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onRespondFriendRequest: (request: FriendRequestEntry, accept: boolean) => Promise<boolean>;
  onOpenTickets: () => void;
  onSendMessage: (
    channel: WorldChatChannel,
    rawText: string,
    sharedBadge?: WorldChatMessage['sharedBadge']
  ) => Promise<boolean>;
}

const CHANNEL_TABS: { id: WorldChatChannel; label: string }[] = [
  { id: 'world', label: 'แชทโลก' },
  { id: 'gathering', label: 'ลานชุมนุม' },
  { id: 'rumors', label: 'ข่าวลือยุทธภพ' },
];

function formatChatTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '--:--';
  }
}

export const WorldTab: React.FC<WorldTabProps> = ({
  gameState,
  selfPlayerId,
  onlineCount,
  isConnected,
  messagesByChannel,
  cooldownLeft,
  adminLevel,
  mutedUntil,
  bannedReason,
  announcement,
  plazaPlayers,
  friends,
  incomingRequests,
  outgoingRequests,
  friendNotice,
  onDismissFriendNotice,
  onJoinPlaza,
  onLeavePlaza,
  onMovePlaza,
  onSendFriendRequest,
  onRespondFriendRequest,
  onOpenTickets,
  onSendMessage,
}) => {
  const [channel, setChannel] = useState<WorldChatChannel>('world');
  const [input, setInput] = useState<string>('');
  const [showShareDrawer, setShowShareDrawer] = useState<boolean>(false);
  const [inspectedBadge, setInspectedBadge] = useState<WorldChatMessage['sharedBadge'] | null>(
    null
  );
  const [inspectedSender, setInspectedSender] = useState<{
    playerId: string;
    playerName: string;
    title?: string;
    titleId?: string;
    adminLevel?: AdminLevel;
  } | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const activeMessages = messagesByChannel[channel];
  const isMuted = Boolean(mutedUntil && mutedUntil > Date.now());
  const mutedSec = isMuted && mutedUntil ? Math.ceil((mutedUntil - Date.now()) / 1000) : 0;

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeMessages.length, channel]);

  const handleSubmit = async (
    text: string,
    sharedBadge?: WorldChatMessage['sharedBadge']
  ) => {
    const ok = await onSendMessage(channel, text, sharedBadge);
    if (ok) {
      if (!sharedBadge) setInput('');
      setShowShareDrawer(false);
    }
  };

  const shareableItems = useMemo(() => {
    return gameState.inventory
      .map((entry) => ({
        entry,
        item: getItemById(entry.itemId),
      }))
      .filter((x) => Boolean(x.item));
  }, [gameState.inventory]);

  const shareableTechs = useMemo(() => {
    return gameState.techniques
      .map((lt) => ({
        learned: lt,
        tech: getTechniqueById(lt.id),
      }))
      .filter((x) => Boolean(x.tech));
  }, [gameState.techniques]);

  return (
    <div className="flex flex-col h-full min-h-[380px] bg-[#FAF7F0]">
      {/* Top Row: Real Online Count + Ticket & Share Buttons */}
      <div className="px-3.5 py-2.5 bg-[#FAF7F0] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 text-xs text-[#4A534E] font-num">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isConnected ? 'bg-[#1E5B45]' : 'bg-[#A69F91]'
            }`}
          />
          <span>
            {isConnected ? `${onlineCount} คนออนไลน์` : 'กำลังเชื่อมต่อ...'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenTickets}
            className="wox-btn min-h-[36px] px-3 text-[#1D2420] text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <PixelTicketIcon className="w-3.5 h-3.5" />
            {adminLevel >= 1 ? 'จัดการตั๋ว' : 'รายงาน / ตั๋ว'}
          </button>

          <button
            type="button"
            onClick={() => setShowShareDrawer((v) => !v)}
            className="wox-btn min-h-[36px] px-3 text-[#1D2420] text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <PixelShareIcon className="w-3.5 h-3.5 text-[#2C6B59]" />
            แชร์
          </button>
        </div>
      </div>

      {/* Sub-channel Tabs */}
      <div className="px-3 bg-[#FAF7F0] border-b border-[#E5DEC9] flex items-center gap-2 shrink-0">
        {CHANNEL_TABS.map((tab) => {
          const active = channel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setChannel(tab.id)}
              className={`min-h-[38px] px-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                active
                  ? 'border-[#1E5B45] text-[#1D2420]'
                  : 'border-transparent text-[#6B736E] hover:text-[#1D2420]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.id === 'gathering' && incomingRequests.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#B34B2E] text-white text-[10px] font-bold">
                  {incomingRequests.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Interactive Online World when "ลานชุมนุม" is selected */}
      {channel === 'gathering' && (
        <GatheringPlazaView
          gameState={gameState}
          selfPlayerId={selfPlayerId}
          adminLevel={adminLevel}
          isConnected={isConnected}
          plazaPlayers={plazaPlayers}
          friends={friends}
          incomingRequests={incomingRequests}
          outgoingRequests={outgoingRequests}
          friendNotice={friendNotice}
          onDismissFriendNotice={onDismissFriendNotice}
          onJoinPlaza={onJoinPlaza}
          onLeavePlaza={onLeavePlaza}
          onMovePlaza={onMovePlaza}
          onSendFriendRequest={onSendFriendRequest}
          onRespondFriendRequest={onRespondFriendRequest}
        />
      )}

      {/* Active Server Announcement inside Chat */}
      {announcement && (
        <div className="mx-3 mt-2 p-2.5 rounded-[4px] bg-[#FDF5E2] border border-[#D9B15F] text-xs text-[#6B430B] flex items-start gap-2 shrink-0">
          <PixelMegaphoneIcon className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span className="font-bold">ประกาศ ({announcement.authorName}): </span>
            <span>{announcement.message}</span>
          </div>
        </div>
      )}

      {/* Inspected Shared Item/Technique Detail */}
      {inspectedBadge && (
        <div className="mx-3 mt-2 p-2.5 rounded-[4px] bg-white border-2 border-[#c9d6cf] flex items-start justify-between gap-2 text-xs shrink-0">
          <div className="min-w-0">
            <div className="font-bold text-[#1D2420]">[{inspectedBadge.name}]</div>
            <p className="text-[11px] text-[#55605A] mt-0.5">{inspectedBadge.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => setInspectedBadge(null)}
            className="p-1 text-[#55605A] hover:text-[#1D2420] cursor-pointer"
          >
            <PixelCloseIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Clean Player-Only Chat Feed */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-3.5 py-2.5 space-y-2.5 min-h-[160px]">
        {activeMessages.length === 0 ? (
          <div className="h-full min-h-[180px] flex items-center justify-center text-center text-xs text-[#7B837D]">
            ยังไม่มีข้อความจากผู้เล่นในช่องนี้
          </div>
        ) : (
          activeMessages.map((msg) => {
            const lvl = (msg.adminLevel || 0) as AdminLevel;
            const staffLabel = lvl >= 1 ? ADMIN_LEVEL_INFO[lvl]?.badge || '' : '';
            const adminStyle = getAdminRankVisualStyle(lvl);
            const showTitle = msg.title && msg.title !== staffLabel ? msg.title : '';
            const titleDef = showTitle
              ? resolveTitleDefinition(msg.titleId, showTitle)
              : undefined;
            const titleStyle = showTitle
              ? getTitleVisualStyle(titleDef, msg.titleRarity)
              : null;
            const msgNameColor = titleStyle
              ? titleStyle.nameColorClass
              : lvl >= 1
                ? adminStyle.nameColorClass
                : 'text-[#1D2420]';

            return (
              <div
                key={msg.id}
                className="flex items-baseline justify-between gap-2.5 text-[13px] leading-relaxed"
              >
                <div className="min-w-0 break-words text-[#1D2420]">
                  {staffLabel && (
                    <AdminRankBadge
                      level={lvl}
                      label={staffLabel}
                      size="sm"
                      className="mr-1.5"
                    />
                  )}
                  {showTitle && titleStyle && (
                    <TitleBadge
                      label={titleDef?.name || showTitle}
                      style={titleStyle}
                      className="mr-1 text-[11px]"
                    />
                  )}
                  {msg.playerId ? (
                    <button
                      type="button"
                      onClick={() =>
                        setInspectedSender({
                          playerId: msg.playerId!,
                          playerName: msg.playerName,
                          title: msg.title,
                          titleId: msg.titleId,
                          adminLevel: lvl,
                        })
                      }
                      aria-label={`ดูหน้าตัวละคร ${msg.playerName}`}
                      title="คลิกเพื่อดูตัวละครและการแต่งกาย"
                      className={`font-bold mr-1.5 hover:underline decoration-dotted underline-offset-2 cursor-pointer inline ${msgNameColor}`}
                    >
                      {msg.playerName}:
                    </button>
                  ) : (
                    <span className={`font-bold mr-1.5 ${msgNameColor}`}>
                      {msg.playerName}:
                    </span>
                  )}
                  {msg.message && <span>{msg.message} </span>}
                  {msg.sharedBadge && (
                    <button
                      type="button"
                      onClick={() => setInspectedBadge(msg.sharedBadge || null)}
                      className="inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-[#D4CBB8] text-[11px] font-semibold text-[#1E5B45] hover:bg-[#EEF4F0] cursor-pointer align-baseline"
                    >
                      [{msg.sharedBadge.name}]
                    </button>
                  )}
                </div>
                <span className="text-[11px] font-num text-[#8C938D] shrink-0">
                  {formatChatTime(msg.createdAt)}
                </span>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* Share Item / Technique Drawer */}
      {showShareDrawer && (
        <div className="mx-3 mb-2 p-3 rounded-xl bg-white border border-[#D4CBB8] shadow-sm max-h-48 overflow-y-auto custom-scrollbar shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#1D2420]">
              เลือกไอเทมหรือเคล็ดวิชาเพื่อแชร์
            </span>
            <button
              type="button"
              onClick={() => setShowShareDrawer(false)}
              className="p-1 text-[#55605A] hover:text-[#1D2420] cursor-pointer"
            >
              <PixelCloseIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            {shareableItems.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold text-[#55605A] flex items-center gap-1 mb-1">
                  <PixelPouchIcon className="w-3 h-3" /> ไอเทมในกระเป๋า
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {shareableItems.map(({ item }) =>
                    item ? (
                      <button
                        key={item.id}
                        type="button"
                        disabled={cooldownLeft > 0 || !isConnected || isMuted || Boolean(bannedReason)}
                        onClick={() =>
                          void handleSubmit('', {
                            kind: 'item',
                            id: item.id,
                            name: item.name,
                            rarity: item.rarity,
                            summary: item.description,
                          })
                        }
                        className="wox-btn px-2.5 py-1 text-[11px] font-bold text-[#1D2420] cursor-pointer"
                      >
                        {item.name}
                      </button>
                    ) : null
                  )}
                </div>
              </div>
            )}

            {shareableTechs.length > 0 && (
              <div>
                <div className="text-[10px] font-semibold text-[#55605A] flex items-center gap-1 mb-1">
                  <PixelBookIcon className="w-3 h-3" /> เคล็ดวิชา
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {shareableTechs.map(({ learned, tech }) =>
                    tech ? (
                      <button
                        key={tech.id}
                        type="button"
                        disabled={cooldownLeft > 0 || !isConnected || isMuted || Boolean(bannedReason)}
                        onClick={() =>
                          void handleSubmit('', {
                            kind: 'technique',
                            id: tech.id,
                            name: tech.name,
                            rarity: tech.rarity,
                            summary: `${tech.description} (ระดับ ${learned.level}/${tech.maxLevel})`,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#FAF7F0] hover:bg-[#EFEAE0] border border-[#D4CBB8] text-[11px] font-semibold text-[#1D2420] cursor-pointer disabled:opacity-50"
                      >
                        {tech.name}
                      </button>
                    ) : null
                  )}
                </div>
              </div>
            )}

            {shareableItems.length === 0 && shareableTechs.length === 0 && (
              <div className="text-xs text-[#6A736D]">ยังไม่มีไอเทมหรือเคล็ดวิชาให้แชร์</div>
            )}
          </div>
        </div>
      )}

      {/* Message Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit(input);
        }}
        className="p-2.5 bg-[#FAF7F0] border-t border-[#E5DEC9] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          maxLength={200}
          disabled={isMuted || Boolean(bannedReason)}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            bannedReason
              ? 'บัญชีถูกระงับการส่งข้อความ'
              : isMuted
                ? `ถูกหมดเวลาแชท (${mutedSec} วินาที)`
                : 'พิมพ์ข้อความ...'
          }
          className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-[#D4CBB8] text-xs text-[#1D2420] placeholder:text-[#8E9690] focus:outline-none focus:border-[#1E5B45] disabled:bg-[#EFEAE0]"
        />
        <button
          type="submit"
          disabled={
            !input.trim() ||
            cooldownLeft > 0 ||
            !isConnected ||
            isMuted ||
            Boolean(bannedReason)
          }
          className="wox-btn-primary min-h-[42px] px-4 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <PixelSendIcon className="w-3.5 h-3.5" />
          {cooldownLeft > 0 ? `${cooldownLeft}วิ` : 'ส่ง'}
        </button>
      </form>
      {/* Inspect Player Character & Outfit Modal */}
      {inspectedSender && (
        <ChatPlayerInspectModal
          playerId={inspectedSender.playerId}
          fallbackName={inspectedSender.playerName}
          fallbackTitle={inspectedSender.title}
          fallbackTitleId={inspectedSender.titleId}
          fallbackAdminLevel={inspectedSender.adminLevel}
          selfPlayerId={selfPlayerId}
          selfGameState={gameState}
          plazaPlayers={plazaPlayers}
          friends={friends}
          incomingRequests={incomingRequests}
          outgoingRequests={outgoingRequests}
          isConnected={isConnected}
          onSendFriendRequest={onSendFriendRequest}
          onRespondFriendRequest={onRespondFriendRequest}
          onClose={() => setInspectedSender(null)}
        />
      )}
    </div>
  );
};
