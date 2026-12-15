import React from 'react';
import {
  Award,
  FastForward,
  Hammer,
  Pause,
  Play,
  ShieldAlert,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, TOWERS, TOWER_LIST } from '../game/data';
import { getSellValue, getTowerStats, getUpgradeCost } from '../game/engine';
import type { LevelDefinition, PlacedTower, TargetingMode, TowerTypeId } from '../game/types';
import type { HudSnapshot } from '../three/GameCanvas';
import { GoldCoinIcon, HeartShieldIcon, TowerIconSvg } from './Icons';

interface GameHudProps {
  hud: HudSnapshot;
  level: LevelDefinition;
  simSpeed: 1 | 2;
  muted: boolean;
  selectedShopTower: TowerTypeId | null;
  selectedTower: PlacedTower | null;
  toastAchievementIds: string[];
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  onSelectShopTower: (typeId: TowerTypeId) => void;
  onBuildOnSelectedPad: (typeId: TowerTypeId) => void;
  onStartWave: () => void;
  onUpgradeTower: (towerUid: string) => void;
  onSellTower: (towerUid: string) => void;
  onChangeTargeting: (towerUid: string, mode: TargetingMode) => void;
  onClearSelection: () => void;
}

const TARGETING_LABELS: Array<{ id: TargetingMode; label: string }> = [
  { id: 'first', label: 'Первый' },
  { id: 'strongest', label: 'Сильный' },
  { id: 'closest', label: 'Ближний' },
];

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  level,
  simSpeed,
  muted,
  selectedShopTower,
  selectedTower,
  toastAchievementIds,
  onToggleSpeed,
  onToggleMute,
  onPause,
  onOpenLeaderboard,
  onOpenAchievements,
  onSelectShopTower,
  onBuildOnSelectedPad,
  onStartWave,
  onUpgradeTower,
  onSellTower,
  onChangeTargeting,
  onClearSelection,
}) => {
  const canLaunchWave = !hud.waveActive && hud.waveIndex < hud.totalWaves;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 md:p-5">
      {/* Top Row: Left Resource Cluster + Center Boss Bar + Right Utility Controls */}
      <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left Compact Corner Cluster */}
        <div className="pointer-events-auto bg-[#161a1e]/92 border border-[#d4a756]/30 rounded-xl px-3 py-1.5 sm:px-4 sm:py-2.5 shadow-lg flex items-center gap-3 sm:gap-5 max-w-full">
          <div className="flex items-center gap-1.5 sm:gap-2" title="Здоровье крепости">
            <HeartShieldIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#a89f8d]">
                Крепость
              </div>
              <div
                data-testid="hud-lives"
                className="font-mono-tabular text-sm sm:text-lg font-bold text-[#f7f2e8] leading-none"
              >
                {hud.lives}
              </div>
            </div>
          </div>

          <div className="h-6 sm:h-7 w-px bg-[#2f363e]" aria-hidden="true" />

          <div className="flex items-center gap-1.5 sm:gap-2" title="Золото в казне">
            <GoldCoinIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#a89f8d]">
                Золото
              </div>
              <div
                data-testid="hud-gold"
                className="font-mono-tabular text-sm sm:text-lg font-bold text-[#f0c76e] leading-none"
              >
                {hud.gold}
              </div>
            </div>
          </div>

          <div className="h-6 sm:h-7 w-px bg-[#2f363e]" aria-hidden="true" />

          <div className="min-w-0">
            <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#a89f8d] truncate max-w-[110px] sm:max-w-[200px]">
              Ур. {level.id} · {level.name}
            </div>
            <div
              data-testid="hud-wave"
              className="font-mono-tabular text-xs sm:text-sm font-semibold text-[#f3efe6] leading-tight whitespace-nowrap"
            >
              Волна {Math.min(hud.waveIndex + (hud.waveActive ? 1 : 0), hud.totalWaves)} / {hud.totalWaves}
            </div>
          </div>

          <div className="hidden sm:block h-7 w-px bg-[#2f363e]" aria-hidden="true" />

          <div className="hidden sm:block">
            <div className="text-[10px] uppercase tracking-wider text-[#a89f8d]">Счёт</div>
            <div
              data-testid="hud-score"
              className="font-mono-tabular text-base font-bold text-[#d8e2dc] leading-none"
            >
              {hud.score}
            </div>
          </div>
        </div>

        {/* Center Boss HP Banner (only when Boss is active) */}
        {hud.activeBoss && (
          <div
            data-testid="boss-banner"
            className="pointer-events-auto order-3 sm:order-2 bg-[#1e1315]/95 border border-[#e05252]/60 rounded-xl px-4 py-2 shadow-xl w-full sm:w-auto sm:min-w-[280px] sm:max-w-[420px] sm:flex-1"
          >
            <div className="flex items-center justify-between gap-3 mb-1">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#f87171]" />
                <span className="font-display text-sm sm:text-base font-bold text-[#fee2e2]">
                  БОСС: {hud.activeBoss.name}
                </span>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[#fca5a5]">
                {hud.activeBoss.shielded ? 'Щит · ' : ''}
                {hud.activeBoss.hp} / {hud.activeBoss.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#0f0a0b] rounded-sm overflow-hidden border border-[#542424]">
              <div
                className="h-full bg-[#dc2626] transition-[width] duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Top-Right Utility Controls */}
        <div className="pointer-events-auto order-2 sm:order-3 flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSpeed();
            }}
            aria-label={`Скорость игры: ${simSpeed}x`}
            className={`h-8 sm:h-10 px-2 sm:px-3 rounded-lg border text-xs font-mono-tabular font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              simSpeed === 2
                ? 'bg-[#d4a756] border-[#f0c76e] text-[#14171a]'
                : 'bg-[#161a1e]/92 border-[#343b44] text-[#e6dfd1] hover:border-[#d4a756]/60'
            }`}
          >
            <FastForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{simSpeed}x</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Включить звук [M]' : 'Выключить звук [M]'}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#161a1e]/92 border border-[#343b44] hover:border-[#d4a756]/60 text-[#e6dfd1] flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAchievements();
            }}
            aria-label="Достижения"
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#161a1e]/92 border border-[#343b44] hover:border-[#d4a756]/60 text-[#e6dfd1] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Award className="w-4 h-4 text-[#d4a756]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLeaderboard();
            }}
            aria-label="Таблица лидеров"
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#161a1e]/92 border border-[#343b44] hover:border-[#d4a756]/60 text-[#e6dfd1] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#d4a756]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Пауза [P]"
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#161a1e]/92 border border-[#343b44] hover:border-[#d4a756]/60 text-[#e6dfd1] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Achievement Toast Notifications */}
      {toastAchievementIds.length > 0 && (
        <div className="self-end flex flex-col gap-2 max-w-xs">
          {toastAchievementIds.map((id) => {
            const ach = ACHIEVEMENTS.find((a) => a.id === id);
            if (!ach) return null;
            return (
              <div
                key={id}
                className="pointer-events-auto bg-[#1b221e]/95 border border-[#d4a756] rounded-lg px-4 py-2.5 shadow-xl flex items-center gap-3"
              >
                <Award className="w-5 h-5 text-[#f0c76e] shrink-0" />
                <div>
                  <div className="text-[11px] text-[#f0c76e] font-semibold">
                    Достижение открыто · +{ach.points}
                  </div>
                  <div className="text-sm font-bold text-[#f7f2e8]">{ach.title}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unified Bottom-Center Perimeter Dock (Shop OR Selected Tower Inspector) */}
      <div className="flex justify-center">
        {selectedTower ? (
          <TowerInspectorPanel
            tower={selectedTower}
            gold={hud.gold}
            onUpgrade={() => onUpgradeTower(selectedTower.uid)}
            onSell={() => onSellTower(selectedTower.uid)}
            onChangeTargeting={(mode) => onChangeTargeting(selectedTower.uid, mode)}
            onClose={onClearSelection}
          />
        ) : (
          <div className="pointer-events-auto bg-[#161a1e]/94 border border-[#d4a756]/35 rounded-xl p-2 shadow-2xl flex flex-col md:flex-row items-stretch md:items-center gap-2 max-w-[98vw]">
            {/* 5 Buildable Tower Cards */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 md:pb-0">
              {TOWER_LIST.map((tower) => {
                const cost = tower.tiers[0].upgradeCost;
                const affordable = hud.gold >= cost;
                const isSelected = selectedShopTower === tower.id;

                return (
                  <button
                    key={tower.id}
                    type="button"
                    data-testid={`shop-tower-${tower.id}`}
                    title={`${tower.name} (${cost} зол.) — ${tower.role}`}
                    onClick={() => {
                      if (hud.selectedPadId) {
                        onBuildOnSelectedPad(tower.id);
                      } else {
                        onSelectShopTower(tower.id);
                      }
                    }}
                    className={`group relative flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer shrink-0 ${
                      isSelected
                        ? 'bg-[#2a2318] border-[#e6b85c]'
                        : affordable
                          ? 'bg-[#1d2228] border-[#313842] hover:border-[#8f723b]'
                          : 'bg-[#14171b] border-[#242930] opacity-65'
                    }`}
                  >
                    <div className="w-7 h-7 rounded-md bg-[#111417] border border-[#2d333b] flex items-center justify-center shrink-0">
                      <TowerIconSvg typeId={tower.id} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-[#f3efe6] whitespace-nowrap">
                          {tower.name}
                        </span>
                        <span className="font-mono-tabular text-[10px] text-[#9ca3af]">
                          [{tower.hotkey}]
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                        <span
                          className={`font-mono-tabular font-bold ${
                            affordable ? 'text-[#f0c76e]' : 'text-[#ef4444]'
                          }`}
                        >
                          {cost} зол.
                        </span>
                        <span className="text-[#8e96a0] whitespace-nowrap hidden xl:inline">
                          · {tower.tiers[0].damage} ур.
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hidden md:block h-9 w-px bg-[#2f363e] mx-0.5" aria-hidden="true" />

            {/* Launch Wave Button / Status */}
            <button
              type="button"
              data-testid="launch-wave-btn"
              disabled={!canLaunchWave}
              onClick={onStartWave}
              className={`px-4 py-2 rounded-lg font-display text-sm sm:text-base font-bold tracking-wide flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                canLaunchWave
                  ? 'bg-[#d4a756] hover:bg-[#e5b968] text-[#14171a] cursor-pointer'
                  : 'bg-[#20262d] text-[#9ca3af] border border-[#323942] cursor-default'
              }`}
            >
              {canLaunchWave ? (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {hud.waveIndex === 0 ? 'Начать 1 волну' : `Волна ${hud.waveIndex + 1}`} [Пробел]
                  </span>
                </>
              ) : (
                <span className="font-mono-tabular text-xs sm:text-sm">
                  Врагов на пути: {hud.enemiesRemaining}
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface TowerInspectorPanelProps {
  tower: PlacedTower;
  gold: number;
  onUpgrade: () => void;
  onSell: () => void;
  onChangeTargeting: (mode: TargetingMode) => void;
  onClose: () => void;
}

const TowerInspectorPanel: React.FC<TowerInspectorPanelProps> = ({
  tower,
  gold,
  onUpgrade,
  onSell,
  onChangeTargeting,
  onClose,
}) => {
  const def = TOWERS[tower.typeId];
  const stats = getTowerStats(tower);
  const upgradeCost = getUpgradeCost(tower);
  const sellValue = getSellValue(tower);
  const canUpgrade = upgradeCost !== null && gold >= upgradeCost;

  return (
    <div
      data-testid="tower-inspector"
      className="pointer-events-auto bg-[#161a1e]/95 border border-[#d4a756]/45 rounded-xl px-4 py-3 shadow-2xl flex flex-wrap items-center gap-4 max-w-[94vw]"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#111417] border border-[#d4a756]/40 flex items-center justify-center">
          <TowerIconSvg typeId={tower.typeId} className="w-7 h-7" />
        </div>
        <div>
          <div className="font-display text-base font-bold text-[#f7f2e8] whitespace-nowrap">
            {def.name} · Ур. {tower.tier}/3
          </div>
          <div className="text-xs text-[#a89f8d] font-mono-tabular whitespace-nowrap">
            Урон {stats.damage} · Дальн. {stats.range.toFixed(1)} · Убито {tower.kills}
          </div>
        </div>
      </div>

      {/* Targeting Priority */}
      <div className="flex items-center gap-1 p-1 bg-[#101316] rounded-lg border border-[#2a3038]">
        {TARGETING_LABELS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeTargeting(item.id)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tower.targeting === item.id
                ? 'bg-[#d4a756] text-[#14171a] font-bold'
                : 'text-[#a89f8d] hover:text-[#f3efe6]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Upgrade & Sell Actions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid="upgrade-tower-btn"
          disabled={!canUpgrade}
          onClick={onUpgrade}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            upgradeCost === null
              ? 'bg-[#1f2429] text-[#848d96] border border-[#2f353d] cursor-default'
              : canUpgrade
                ? 'bg-[#d4a756] hover:bg-[#e5b968] text-[#14171a] cursor-pointer'
                : 'bg-[#22272d] text-[#848d96] border border-[#313842] cursor-not-allowed'
          }`}
        >
          <Hammer className="w-3.5 h-3.5" />
          <span>
            {upgradeCost === null ? 'Макс. уровень' : `Улучшить · ${upgradeCost} зол.`}
          </span>
        </button>

        <button
          type="button"
          data-testid="sell-tower-btn"
          onClick={onSell}
          className="px-3 py-2 rounded-lg bg-[#2a1a1c] hover:bg-[#3d2326] border border-[#7f3338] text-xs font-semibold text-[#fca5a5] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Продать +{sellValue}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть инспектор башни"
          className="w-8 h-8 rounded-lg bg-[#1d2228] hover:bg-[#283038] text-[#b9af9b] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
