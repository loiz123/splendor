'use client';

import { useState, useEffect } from 'react';
import { TURN_TIME_LIMIT } from '@/constants/config';

interface TurnTimerProps {
  turnStartTime: number;
  isMyTurn: boolean;
}

export default function TurnTimer({ turnStartTime, isMyTurn }: TurnTimerProps) {
  const [remaining, setRemaining] = useState(() => {
    const elapsed = Date.now() - turnStartTime;
    return Math.max(0, Math.ceil((TURN_TIME_LIMIT - elapsed) / 1000));
  });

  useEffect(() => {
    const update = () => {
      const elapsed = Date.now() - turnStartTime;
      setRemaining(Math.max(0, Math.ceil((TURN_TIME_LIMIT - elapsed) / 1000)));
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [turnStartTime]);

  const total = TURN_TIME_LIMIT / 1000;
  const progress = remaining / total;
  const isUrgent = remaining <= 10;
  const isCritical = remaining <= 5;

  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="flex items-center gap-2">
      <div className="relative w-11 h-11 flex items-center justify-center">
        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
          <circle cx="22" cy="22" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="3" />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={isCritical ? '#ef4444' : isUrgent ? '#f59e0b' : '#6366f1'}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-linear"
          />
        </svg>
        <span
          className={`absolute text-sm font-bold tabular-nums ${
            isCritical
              ? 'text-red-500 animate-pulse'
              : isUrgent
                ? 'text-amber-500'
                : isMyTurn
                  ? 'text-indigo-600'
                  : 'text-slate-500'
          }`}
        >
          {remaining}
        </span>
      </div>
    </div>
  );
}
