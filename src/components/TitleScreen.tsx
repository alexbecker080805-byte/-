import React from 'react';
import { Award, Lock, Play, Star, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, LEVELS } from '../game/data';
import type { SaveProgress } from '../game/types';
import { BastionCrestSvg } from './Icons';

interface TitleScreenProps {
  save: SaveProgress;
  selectedLevelId: number;
  onSelectLevel: (levelId: number) => void;
  onCommanderNameChange: (name: string) => void;
  onStartGame: (levelId: number) => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  selectedLevelId,
  onSelectLevel,
  onCommanderNameChange,
  onStartGame,
  onOpenLeaderboard,
  onOpenAchievements,
}) => {
  const selectedLevel = LEVELS.find((l) => l.id === selectedLevelId) ?? LEVELS[0];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6 md:p-10">
      {/* Asymmetric Left-Third Composition over calm sky/terrain negative space */}
      <div className="pointer-events-auto w-full max-w-[490px] max-h-[88vh] overflow-y-auto custom-scroll bg-[#161a1e]/92 border border-[#d4a756]/30 rounded-xl p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center gap-4">
          <BastionCrestSvg className="w-14 h-14 shrink-0" />
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-wide text-[#f7f2e8] leading-none">
              Бастион: Рубежи
            </h1>
            <p className="text-sm text-[#c4bba8] mt-1.5">
              Тактическая 3D оборона цитадели · 10 рубежей · 2 босса
            </p>
          </div>
        </div>

        {/* Commander Name Input */}
        <div className="mt-5">
          <label
            htmlFor="commander-name-input"
            className="block text-xs font-medium text-[#b9af9b] mb-1.5"
          >
            Имя командира (для таблицы лидеров)
          </label>
          <input
            id="commander-name-input"
            type="text"
            maxLength={24}
            value={save.commanderName}
            onChange={(e) => onCommanderNameChange(e.target.value)}
            placeholder="Введите имя..."
            className="w-full px-3.5 py-2 rounded-lg bg-[#0f1215] border border-[#3a4047] text-sm text-[#f7f2e8] focus:outline-none focus:border-[#d4a756]"
          />
        </div>

        {/* Campaign Level Grid (1-10) */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-[#b9af9b] mb-2">
            <span>Выбор уровня кампании</span>
            <span className="font-mono-tabular">
              Открыто {save.highestUnlockedLevel} / {LEVELS.length}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {LEVELS.map((lvl) => {
              const locked = lvl.id > save.highestUnlockedLevel;
              const isSelected = lvl.id === selectedLevel.id;
              const stars = save.levelStars[lvl.id] ?? 0;

              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={locked}
                  onClick={() => onSelectLevel(lvl.id)}
                  aria-label={`Уровень ${lvl.id}: ${lvl.name}${lvl.hasBoss ? ' (Босс)' : ''}${locked ? ' — заблокирован' : ''}`}
                  className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-lg border text-center transition-colors ${
                    locked
                      ? 'bg-[#111417]/70 border-[#262b31] text-[#5e646c] cursor-not-allowed'
                      : isSelected
                        ? 'bg-[#2a2419] border-[#e6b85c] text-[#fff6e0]'
                        : 'bg-[#1c2127] border-[#323840] text-[#d9d2c3] hover:border-[#8f723b]'
                  }`}
                >
                  <span className="font-mono-tabular text-sm font-bold leading-tight">
                    {locked ? <Lock className="w-3.5 h-3.5 mx-auto" /> : lvl.id}
                  </span>
                  <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">
                    {lvl.hasBoss ? 'Босс' : `Ур. ${lvl.id}`}
                  </span>
                  {!locked && (
                    <div className="flex items-center gap-0.5 mt-1" aria-hidden="true">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-2.5 h-2.5 ${
                            s <= stars ? 'text-[#e6b85c] fill-[#e6b85c]' : 'text-[#3d434c]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Level Summary */}
          <div className="mt-3 p-3 rounded-lg bg-[#111519] border border-[#2a3038]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-lg font-semibold text-[#f3efe6]">
                {selectedLevel.id}. {selectedLevel.name}
              </span>
              <span className="text-xs text-[#d4a756] whitespace-nowrap">
                {selectedLevel.waves.length} волн · {selectedLevel.biome === 'obsidian' ? 'Обсидиановый каньон' : 'Зелёные рубежи'}
              </span>
            </div>
            <p className="text-xs text-[#9ca3af] mt-0.5">
              {selectedLevel.hasBoss
                ? `В финальной волне выходит босс: ${selectedLevel.bossName}`
                : selectedLevel.subtitle}
            </p>
          </div>
        </div>

        {/* Primary CTA + Secondary Modals */}
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={() => onStartGame(selectedLevel.id)}
            className="w-full py-3 px-5 rounded-lg bg-[#d4a756] hover:bg-[#e3b868] text-[#14171a] font-display text-lg font-bold tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Начать сражение</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenAchievements}
              className="py-2.5 px-3 rounded-lg bg-[#1e242a] hover:bg-[#283038] border border-[#343b44] text-xs font-semibold text-[#e6dfd1] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Award className="w-4 h-4 text-[#d4a756]" />
              <span>
                Достижения ({save.unlockedAchievements.length}/{ACHIEVEMENTS.length})
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="py-2.5 px-3 rounded-lg bg-[#1e242a] hover:bg-[#283038] border border-[#343b44] text-xs font-semibold text-[#e6dfd1] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 text-[#d4a756]" />
              <span>Таблица лидеров</span>
            </button>
          </div>
        </div>
      </div>

      {/* Flat bottom control hint line */}
      <div className="text-xs text-[#e8e1d3]/85 hud-text-stroke tracking-wide">
        ЛКМ Выбор и постройка · ПКМ Вращение камеры · Колесо Масштаб · WASD Обзор · Пробел Волна · P Пауза
      </div>
    </div>
  );
};
