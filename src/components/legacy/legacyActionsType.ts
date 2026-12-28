import type {
  FiefBuildingKey,
  LegacyProvinceId,
  RoyalGuardSeatId,
} from '../../types/game';

export interface HouseOfLegacyHandlers {
  onRecruitClanMember: () => void;
  onClanCivilExam: (clanMemberId: string) => void;
  onClanMilitaryExam: (clanMemberId: string) => void;
  onDispatchRebellion: (params: {
    provinceId: LegacyProvinceId;
    clanMemberId: string;
    side: 'suppress' | 'aid_rebel';
    claimFief?: boolean;
  }) => void;
  onEmperorManageRebellion: (params: {
    provinceId: LegacyProvinceId;
    action: 'suppress' | 'pacify_recruit';
  }) => void;
  onUpgradeFiefBuilding: (provinceId: LegacyProvinceId, buildingKey: FiefBuildingKey) => void;
  onConscriptFiefArmy: (provinceId: LegacyProvinceId, troops?: number) => void;
  onDrillClanArmy: (provinceId: LegacyProvinceId) => void;
  onInstallGoldenGuard: (params: { seatId: RoyalGuardSeatId; clanMemberId: string }) => void;
  onDeclareArmedRebellion: () => void;
  onLaunchConquest: (params: {
    fromProvinceId: LegacyProvinceId;
    targetProvinceId: LegacyProvinceId;
    clanMemberId: string;
  }) => void;
  onEstablishLegacyDynasty: (params: {
    path: 'conquest' | 'court_coup';
    dynastyName: string;
  }) => void;
}
