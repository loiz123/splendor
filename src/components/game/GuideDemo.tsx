'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useTranslations } from 'next-intl';

interface GuideDemoProps {
  step: number;
}

// Shared gem color palette matching the game
const gemColors: Record<string, string> = {
  diamond: '#e2e8f0',
  sapphire: '#3b82f6',
  emerald: '#10b981',
  ruby: '#f43f5e',
  onyx: '#1e293b',
  gold: '#f59e0b',
};

/** A mini card representation */
function MiniCard({ level = 1, score = 1, color = 'sapphire', delay = 0 }: { level?: number; score?: number; color?: string; delay?: number }) {
  return (
    <motion.div
      className="rounded-lg bg-white border-2 flex flex-col items-center justify-center shadow-lg shrink-0"
      style={{
        width: 56,
        height: 76,
        borderColor: gemColors[color],
        backgroundColor: `${gemColors[color]}20`,
      }}
      initial={{ scale: 0, opacity: 0, rotateY: 90 }}
      animate={{ scale: 1, opacity: 1, rotateY: 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20, delay }}
    >
      <span className="text-lg font-black text-slate-800">{score > 0 ? score : ''}</span>
      <div
        className="w-4 h-4 rounded-sm mt-1"
        style={{ backgroundColor: gemColors[color] }}
      />
      <div className="flex gap-0.5 mt-1">
        {Array.from({ length: level }).map((_, i) => (
          <div key={i} className="w-1 h-1 rounded-full bg-slate-300" />
        ))}
      </div>
    </motion.div>
  );
}

/** A mini noble tile */
function MiniNoble({ delay = 0 }: { delay?: number }) {
  const t = useTranslations('Guide.demo');
  return (
    <motion.div
      className="rounded-lg bg-white border-2 border-amber-300 flex flex-col items-center justify-center shadow-lg shrink-0"
      style={{ width: 56, height: 68 }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20, delay }}
    >
      <span className="text-lg font-black text-amber-600">3</span>
      <span className="text-[8px] font-bold text-amber-400">{t('nobleTag')}</span>
    </motion.div>
  );
}

// ─── Individual step demos ──────────────────────────────────────────

function Step1Goal() {
  const t = useTranslations('Guide.demo');
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{t('gemFlow')}</p>
      <div className="flex items-center gap-3">
        {/* Gem sparkle */}
        <motion.div
          className="flex gap-1"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          {['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'].map((c, i) => (
            <motion.div
              key={c}
              className="rounded-full shadow-inner"
              style={{ width: 16, height: 16, backgroundColor: gemColors[c] }}
              animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }}
            />
          ))}
        </motion.div>

        {/* Arrow */}
        <motion.span
          className="text-lg text-slate-300"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.8, type: 'spring' }}
        >
          →
        </motion.span>

        {/* Card */}
        <MiniCard level={3} score={4} color="ruby" delay={1.0} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.8 }}
        className="flex items-center gap-2"
      >
        <MiniNoble delay={0} />
        <motion.span
          className="text-sm"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 2, repeat: Infinity, delay: 2.5 }}
        >
          ✨
        </motion.span>
        <motion.div
          className="bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded-full"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 2.2, type: 'spring' }}
        >
          15🏆
        </motion.div>
      </motion.div>
    </div>
  );
}

function Step2Chips() {
  const t = useTranslations('Guide.demo');
  const colors = ['diamond', 'sapphire', 'emerald', 'ruby', 'onyx'];
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('bank')}</p>
      <div className="flex gap-2">
        {colors.map((c, i) => (
          <motion.div
            key={c}
            className="rounded-full shadow-md border-2 border-white/50 flex items-center justify-center cursor-pointer"
            style={{ width: 32, height: 32, backgroundColor: gemColors[c] }}
            initial={{ y: 0 }}
            animate={
              i < 3
                ? {
                    y: [0, -8, 0],
                    scale: [1, 1.15, 1],
                    boxShadow: [
                      '0 2px 8px rgba(0,0,0,0.15)',
                      '0 8px 20px rgba(99,102,241,0.3)',
                      '0 2px 8px rgba(0,0,0,0.15)',
                    ],
                  }
                : {}
            }
            transition={
              i < 3
                ? { duration: 1.8, repeat: Infinity, delay: i * 0.3, ease: 'easeInOut' }
                : {}
            }
          >
            <motion.div
              className="text-[8px] font-bold text-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: i < 3 ? 1 : 0.3 }}
            >
              {i < 3 ? '+1' : ''}
            </motion.div>
          </motion.div>
        ))}
      </div>

      {/* Slide to player */}
      <div className="relative w-full h-10 mt-1">
        <div className="absolute left-2 flex gap-0.5">
          {colors.slice(0, 3).map((c, i) => (
            <motion.div
              key={c}
              className="rounded-full border border-white/50"
              style={{ width: 12, height: 12, backgroundColor: gemColors[c] }}
              initial={{ x: 80 }}
              animate={{ x: [80, 0] }}
              transition={{ duration: 0.8, delay: 0.8 + i * 0.2, ease: 'easeOut' }}
            />
          ))}
        </div>
        <div className="absolute right-2 flex items-center gap-1">
          <span className="text-[9px] font-bold text-indigo-500">{t('toPlayer')}</span>
        </div>
      </div>
    </div>
  );
}

function Step3Purchase() {
  const t = useTranslations('Guide.demo');
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3">
      <div className="flex items-center gap-4">
        {/* Player chips */}
        <motion.div
          className="flex gap-1 p-2 bg-indigo-50 rounded-xl border border-indigo-100"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          {['ruby', 'ruby', 'diamond', 'gold'].map((c, i) => (
            <motion.div
              key={`${c}-${i}`}
              className="rounded-full border border-white/50"
              style={{ width: 14, height: 14, backgroundColor: gemColors[c] }}
              animate={{ x: [0, -60] }}
              transition={{ duration: 0.6, delay: 1.0 + i * 0.15, ease: 'easeIn' }}
            />
          ))}
          {/* Ghost remaining chips */}
          <motion.div
            className="text-[9px] font-bold text-indigo-400 flex items-center ml-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.0 }}
          >
            {t('paid')}
          </motion.div>
        </motion.div>

        {/* Card */}
        <MiniCard level={2} score={2} color="ruby" delay={0.3} />
      </div>

      {/* Card flips to show bonus */}
      <motion.div
        className="flex items-center gap-2 mt-1"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 2.2 }}
      >
        <motion.span
          className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded-full"
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.1, 1] }}
          transition={{ delay: 2.5, type: 'tween', ease: 'easeOut' }}
        >
          {t('permanentBonus')}
        </motion.span>
      </motion.div>
    </div>
  );
}

function Step4Discount() {
  const t = useTranslations('Guide.demo');
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3">
      {/* Stack of owned cards */}
      <div className="flex gap-1">
        {['sapphire', 'sapphire'].map((c, i) => (
          <motion.div
            key={i}
            className="rounded border-2 flex items-center justify-center"
            style={{
              width: 40,
              height: 50,
              backgroundColor: `${gemColors[c]}20`,
              borderColor: gemColors[c],
            }}
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: i * 0.3, type: 'spring', stiffness: 250 }}
          >
            <div
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: gemColors[c] }}
            />
          </motion.div>
        ))}
      </div>

      <motion.div
        className="text-[10px] font-bold bg-slate-100 px-3 py-1 rounded-full text-slate-600"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        {t('discountExample')}
      </motion.div>

      {/* New card with reduced cost */}
      <motion.div
        className="flex items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
      >
        <div className="flex flex-col gap-1">
          <p className="text-[8px] font-bold text-slate-400 text-center">{t('cost')}</p>
          <div className="flex gap-1">
            {['sapphire', 'sapphire', 'ruby'].map((c, i) => (
              <motion.div
                key={i}
                className="rounded-full border border-white/50 relative"
                style={{ width: 16, height: 16, backgroundColor: gemColors[c] }}
                animate={
                  c === 'sapphire'
                    ? { opacity: [1, 0.3, 0], scale: [1, 0.8, 0] }
                    : {}
                }
                transition={{ duration: 0.8, delay: 2.2 + (i === 0 ? 0 : 0.2), ease: 'easeOut' }}
              >
                {/* Strike-through line */}
                {c === 'sapphire' && (
                  <motion.div
                    className="absolute inset-0 flex items-center justify-center"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 2.4 }}
                  >
                    <div className="w-full h-0.5 bg-red-500 rotate-45" />
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
        <motion.span
          className="text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.8 }}
        >
          →
        </motion.span>
        <div className="flex flex-col items-center">
          <p className="text-[8px] font-bold text-emerald-500">{t('discounted')}</p>
          <motion.div
            className="rounded-full"
            style={{ width: 16, height: 16, backgroundColor: gemColors.ruby }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 3.0, type: 'spring' }}
          />
          <span className="text-[8px] font-bold text-slate-500">{t('oneRuby')}</span>
        </div>
      </motion.div>
    </div>
  );
}

function Step5Reserve() {
  const t = useTranslations('Guide.demo');
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3">
      {/* Board card that moves */}
      <div className="flex gap-4 items-center">
        <MiniCard level={1} score={0} color="diamond" />
        <motion.span
          className="text-lg text-slate-300"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          →
        </motion.span>
        {/* Reserved slot */}
        <motion.div
          className="rounded-lg border-2 border-dashed border-amber-300 flex items-center justify-center bg-amber-50/50"
          style={{ width: 52, height: 70 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <motion.div
            initial={{ x: -60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.8, type: 'spring', stiffness: 150, damping: 15 }}
          >
            <MiniCard level={1} score={0} color="diamond" delay={0} />
          </motion.div>
        </motion.div>
      </div>

      {/* Gold chip popup */}
      <motion.div
        className="flex items-center gap-2 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.6 }}
      >
        <motion.div
          className="rounded-full border-2 border-amber-300 flex items-center justify-center"
          style={{ width: 22, height: 22, backgroundColor: gemColors.gold }}
          animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <span className="text-[8px] font-black text-amber-800">G</span>
        </motion.div>
        <span className="text-[10px] font-bold text-amber-700">{t('plusGold')}</span>
      </motion.div>

      {/* Gold is wildcard */}
      <motion.div
        className="flex gap-1 items-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.4 }}
      >
        <span className="text-[9px] text-slate-400">{t('wildcard')}</span>
        <motion.div className="rounded-full" style={{ width: 12, height: 12, backgroundColor: gemColors.ruby }} />
        <motion.div className="rounded-full" style={{ width: 12, height: 12, backgroundColor: gemColors.sapphire }} />
        <motion.div className="rounded-full" style={{ width: 12, height: 12, backgroundColor: gemColors.emerald }} />
      </motion.div>
    </div>
  );
}

function Step6Noble() {
  const t = useTranslations('Guide.demo');
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3">
      {/* Noble tile with requirements */}
      <div className="flex items-center gap-4">
        <MiniNoble />
        <div className="flex flex-col gap-1">
          <span className="text-[8px] font-bold text-slate-400">{t('needs')}</span>
          <div className="flex gap-1">
            {['emerald', 'emerald', 'sapphire', 'sapphire', 'sapphire'].map((c, i) => (
              <motion.div
                key={i}
                className="rounded-full border border-white/50"
                style={{ width: 12, height: 12, backgroundColor: gemColors[c] }}
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.2, 1] }}
                transition={{ delay: 0.3 + i * 0.15, type: 'tween', ease: 'easeOut' }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Check marks filling up */}
      <div className="flex gap-2">
        {['emerald', 'sapphire'].map((c, i) => (
          <motion.div
            key={i}
            className="flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded-full border"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.2 + i * 0.3 }}
          >
            <div className="rounded-full" style={{ width: 10, height: 10, backgroundColor: gemColors[c] }} />
            <motion.span
              className="text-[9px]"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1.8 + i * 0.2 }}
            >
              ✅
            </motion.span>
          </motion.div>
        ))}
      </div>

      {/* Noble visits! */}
      <motion.div
        className="flex items-center gap-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.8 }}
      >
        <motion.span
          className="text-lg"
          animate={{ scale: [1, 1.3, 1] }}
          transition={{ duration: 1, repeat: Infinity, delay: 3.0 }}
        >
          ✨
        </motion.span>
        <motion.span
          className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-full"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 3.0, type: 'spring' }}
        >
          {t('nobleVisits')}
        </motion.span>
      </motion.div>
    </div>
  );
}

function Step7Winning() {
  const t = useTranslations('Guide.demo');
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3">
      {/* Two score counters racing */}
      <div className="flex gap-6 items-end">
        {/* Player 1 */}
        <div className="flex flex-col items-center gap-1">
          <div
            className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg"
          >
            <motion.span
              className="text-sm font-black text-white"
              initial={{ opacity: 1 }}
            >
              15
            </motion.span>
          </div>
          <span className="text-[8px] font-bold text-slate-400">{t('you')}</span>
        </div>

        <motion.span
          className="text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.0 }}
        >
          vs
        </motion.span>

        {/* Player 2 */}
        <div className="flex flex-col items-center gap-1">
          <motion.div
            className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center"
            animate={{ backgroundColor: ['#e2e8f0', '#93c5fd', '#e2e8f0'] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            <motion.span
              className="text-sm font-black text-slate-600"
              initial={{ opacity: 1 }}
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              12
            </motion.span>
          </motion.div>
          <span className="text-[8px] font-bold text-slate-400">{t('bot')}</span>
        </div>
      </div>

      {/* Last Round banner */}
      <motion.div
        className="bg-rose-500 text-white px-4 py-1.5 rounded-full font-black text-xs shadow-lg border-2 border-white flex items-center gap-1.5"
        initial={{ y: -30, opacity: 0, scale: 0.8 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ delay: 1.5, type: 'spring', stiffness: 200 }}
      >
        <motion.span
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
        >
          ⚠️
        </motion.span>
        {t('lastRound')}
      </motion.div>

      {/* Trophy */}
      <motion.div
        className="flex items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.8 }}
      >
        <motion.span
          className="text-xl"
          animate={{ rotate: [0, -10, 10, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: 3.0 }}
        >
          🏆
        </motion.span>
        <span className="text-[10px] font-bold text-slate-600">{t('youWin')}</span>
      </motion.div>
    </div>
  );
}

// ─── Demo variants per step ────────────────────────────────────────

const demos: Record<number, React.ReactNode> = {
  1: <Step1Goal />,
  2: <Step2Chips />,
  3: <Step3Purchase />,
  4: <Step4Discount />,
  5: <Step5Reserve />,
  6: <Step6Noble />,
  7: <Step7Winning />,
};

export default function GuideDemo({ step }: GuideDemoProps) {
  return (
    <div
      className="relative w-full rounded-2xl border bg-gradient-to-br from-slate-50 to-white dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700 shadow-inner min-h-[160px] md:min-h-[220px]"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          className="flex items-center justify-center p-4 w-full"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.25 }}
        >
          {demos[step] || <Step1Goal />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
