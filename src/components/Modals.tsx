import React, { useState } from 'react';
import { Award, CheckCircle2, Lock, RotateCcw, Star, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS, LEVELS } from '../game/data';
import type { SaveProgress } from '../game/types';

interface PauseModalProps {
  levelName: string;
  onResume: () => void;
  onRestart: () => void;
  onExitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  levelName,
  onResume,
  onRestart,
  onExitToTitle,
}) => (
  <div className="fixed inset-0 z-30 bg-[#0b0d10]/75 flex items-center justify-center p-4">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="w-full max-w-sm bg-[#161a1e] border border-[#d4a756]/40 rounded-xl p-6 shadow-2xl text-center"
    >
      <h2 id="pause-title" className="font-display text-2xl font-bold text-[#f7f2e8]">
        Пауза
      </h2>
      <p className="text-xs text-[#a89f8d] mt-1">{levelName}</p>

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-2.5 px-4 rounded-lg bg-[#d4a756] hover:bg-[#e5b968] text-[#14171a] font-bold text-sm cursor-pointer"
        >
          Продолжить бой
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-2.5 px-4 rounded-lg bg-[#20262d] hover:bg-[#2a323b] border border-[#363e48] text-[#f3efe6] font-semibold text-sm cursor-pointer"
        >
          Начать уровень заново
        </button>
        <button
          type="button"
          onClick={onExitToTitle}
          className="w-full py-2.5 px-4 rounded-lg bg-[#191d22] hover:bg-[#23282f] border border-[#2d333b] text-[#c4bba8] font-medium text-sm cursor-pointer"
        >
          В главное меню
        </button>
      </div>
    </div>
  </div>
);

interface OutcomeModalProps {
  victory: boolean;
  levelId: number;
  levelName: string;
  score: number;
  bestScore: number;
  wavesCleared: number;
  totalWaves: number;
  kills: number;
  livesRemaining: number;
  maxLives: number;
  unlockedInRun: string[];
  onReplay: () => void;
  onNextLevel: () => void;
  onOpenLeaderboard: () => void;
  onExitToTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  victory,
  levelId,
  levelName,
  score,
  bestScore,
  wavesCleared,
  totalWaves,
  kills,
  livesRemaining,
  maxLives,
  unlockedInRun,
  onReplay,
  onNextLevel,
  onOpenLeaderboard,
  onExitToTitle,
}) => {
  const hasNextLevel = victory && levelId < LEVELS.length;
  const stars = victory
    ? livesRemaining >= maxLives
      ? 3
      : livesRemaining >= Math.ceil(maxLives * 0.6)
        ? 2
        : 1
    : 0;

  return (
    <div className="fixed inset-0 z-30 bg-[#0b0d10]/80 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="outcome-title"
        className="w-full max-w-md bg-[#161a1e] border border-[#d4a756]/45 rounded-xl p-6 shadow-2xl"
      >
        <div className="text-center">
          <div
            className={`text-xs font-semibold tracking-wider uppercase ${
              victory ? 'text-[#e6b85c]' : 'text-[#f87171]'
            }`}
          >
            Уровень {levelId} · {levelName}
          </div>
          <h2 id="outcome-title" className="font-display text-3xl font-bold text-[#f7f2e8] mt-1">
            {victory ? 'Победа!' : 'Крепость пала'}
          </h2>

          {victory && (
            <div className="flex items-center justify-center gap-2 mt-3" aria-label={`Рейтинг: ${stars} из 3 звёзд`}>
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-7 h-7 ${
                    s <= stars ? 'text-[#e6b85c] fill-[#e6b85c]' : 'text-[#313740]'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-lg bg-[#111417] border border-[#2a3038]">
            <div className="text-[11px] text-[#9ca3af]">Счёт</div>
            <div className="font-mono-tabular text-lg font-bold text-[#f0c76e]">{score}</div>
            <div className="text-[10px] text-[#7a828c] font-mono-tabular">Рекорд: {bestScore}</div>
          </div>
          <div className="p-3 rounded-lg bg-[#111417] border border-[#2a3038]">
            <div className="text-[11px] text-[#9ca3af]">Волны</div>
            <div className="font-mono-tabular text-lg font-bold text-[#f3efe6]">
              {wavesCleared} / {totalWaves}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#111417] border border-[#2a3038]">
            <div className="text-[11px] text-[#9ca3af]">Побеждено врагов</div>
            <div className="font-mono-tabular text-lg font-bold text-[#f3efe6]">{kills}</div>
          </div>
        </div>

        {unlockedInRun.length > 0 && (
          <div className="mt-4 p-3 rounded-lg bg-[#19211b] border border-[#3d6347]">
            <div className="text-xs font-semibold text-[#86efac] mb-1">
              Новые достижения ({unlockedInRun.length}):
            </div>
            <div className="text-xs text-[#e2ece5]">
              {unlockedInRun
                .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title)
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {hasNextLevel ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="w-full py-2.5 px-4 rounded-lg bg-[#d4a756] hover:bg-[#e5b968] text-[#14171a] font-bold text-sm cursor-pointer"
            >
              Следующий уровень
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onReplay}
              className="w-full py-2.5 px-4 rounded-lg bg-[#d4a756] hover:bg-[#e5b968] text-[#14171a] font-bold text-sm cursor-pointer"
            >
              Играть снова
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {hasNextLevel && (
              <button
                type="button"
                onClick={onReplay}
                className="py-2 px-3 rounded-lg bg-[#20262d] hover:bg-[#2a323b] border border-[#363e48] text-xs font-semibold text-[#f3efe6] cursor-pointer"
              >
                Переиграть
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className={`py-2 px-3 rounded-lg bg-[#20262d] hover:bg-[#2a323b] border border-[#363e48] text-xs font-semibold text-[#f3efe6] cursor-pointer ${
                hasNextLevel ? '' : 'col-span-1'
              }`}
            >
              Таблица лидеров
            </button>
            <button
              type="button"
              onClick={onExitToTitle}
              className={`py-2 px-3 rounded-lg bg-[#191d22] hover:bg-[#23282f] border border-[#2d333b] text-xs font-medium text-[#c4bba8] cursor-pointer ${
                hasNextLevel ? 'col-span-2' : ''
              }`}
            >
              В главное меню
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface AchievementsModalProps {
  save: SaveProgress;
  onClose: () => void;
}

const CATEGORY_RU: Record<string, string> = {
  combat: 'Бой',
  economy: 'Экономика',
  mastery: 'Тактика',
  boss: 'Боссы',
};

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ save, onClose }) => {
  const unlockedSet = new Set(save.unlockedAchievements);
  const totalPoints = ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).reduce(
    (sum, a) => sum + a.points,
    0,
  );

  return (
    <div className="fixed inset-0 z-40 bg-[#0b0d10]/80 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ach-title"
        className="w-full max-w-2xl bg-[#161a1e] border border-[#d4a756]/40 rounded-xl p-6 shadow-2xl flex flex-col max-h-[85vh]"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#2a3038]">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-[#d4a756]" />
            <div>
              <h2 id="ach-title" className="font-display text-2xl font-bold text-[#f7f2e8]">
                Достижения
              </h2>
              <p className="text-xs text-[#a89f8d] font-mono-tabular">
                Открыто {unlockedSet.size} из {ACHIEVEMENTS.length} · Очки славы: {totalPoints}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно достижений"
            className="w-9 h-9 rounded-lg bg-[#20252b] hover:bg-[#2c333b] text-[#d9d2c3] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 overflow-y-auto custom-scroll pr-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`p-3.5 rounded-lg border ${
                  unlocked
                    ? 'bg-[#1f241d] border-[#5f804c]'
                    : 'bg-[#111418] border-[#272c33] opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#a89f8d]">
                      {CATEGORY_RU[ach.category]} · {ach.points} очк.
                    </div>
                    <h3 className="text-sm font-bold text-[#f7f2e8] mt-0.5">{ach.title}</h3>
                  </div>
                  {unlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-[#86efac] shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#5b626c] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[#b7b0a1] mt-1.5 leading-relaxed">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface LeaderboardModalProps {
  save: SaveProgress;
  onResetProgress: () => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  save,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-40 bg-[#0b0d10]/80 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lb-title"
        className="w-full max-w-2xl bg-[#161a1e] border border-[#d4a756]/40 rounded-xl p-6 shadow-2xl flex flex-col max-h-[85vh]"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#2a3038]">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-[#d4a756]" />
            <div>
              <h2 id="lb-title" className="font-display text-2xl font-bold text-[#f7f2e8]">
                Таблица лидеров
              </h2>
              <p className="text-xs text-[#a89f8d] font-mono-tabular">
                Всего побеждено врагов: {save.totalKills} · Боссов повержено: {save.totalBossesKilled}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть таблицу лидеров"
            className="w-9 h-9 rounded-lg bg-[#20252b] hover:bg-[#2c333b] text-[#d9d2c3] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 overflow-y-auto custom-scroll">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#2a3038] text-[11px] uppercase tracking-wider text-[#9ca3af]">
                <th className="py-2 px-2">#</th>
                <th className="py-2 px-2">Командир</th>
                <th className="py-2 px-2 text-right">Уровень</th>
                <th className="py-2 px-2 text-right">Боссы</th>
                <th className="py-2 px-2 text-right">Счёт</th>
                <th className="py-2 px-2 text-right">Дата</th>
              </tr>
            </thead>
            <tbody>
              {save.leaderboard.map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={`border-b border-[#21262d] text-sm ${
                    entry.isPlayer ? 'bg-[#262117] text-[#fef3c7]' : 'text-[#e5e0d5]'
                  }`}
                >
                  <td className="py-2.5 px-2 font-mono-tabular font-bold text-[#d4a756]">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-2 font-semibold">
                    {entry.commander}
                    {entry.isPlayer ? ' (Вы)' : ''}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular">
                    {entry.levelReached}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular">
                    {entry.bossesDefeated}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular font-bold text-[#f0c76e]">
                    {entry.score}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular text-xs text-[#9ca3af]">
                    {entry.dateIso}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 pt-3 border-t border-[#2a3038] flex items-center justify-between gap-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs text-[#9ca3af] hover:text-[#fca5a5] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сбросить локальный прогресс</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#fca5a5]">Точно сбросить сохранения?</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded bg-[#7f1d1d] text-xs font-semibold text-white cursor-pointer"
              >
                Да, сбросить
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded bg-[#242a31] text-xs text-[#d1d5db] cursor-pointer"
              >
                Отмена
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#d4a756] hover:bg-[#e5b968] text-[#14171a] text-xs font-bold cursor-pointer"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
