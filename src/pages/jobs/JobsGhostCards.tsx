import React from 'react';
import './jobs.css';

export interface JobsGhostCardsProps {
  count?: number;
  faded?: boolean;
  columnsClass?: string;
}

/**
 * Pure visual placeholder cards matching real vacancy card geometry.
 * Contains ONLY shimmer bars — zero fake text, zero fake numbers.
 */
export const JobsGhostCards: React.FC<JobsGhostCardsProps> = ({
  count = 6,
  faded = false,
  columnsClass = 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3',
}) => {
  return (
    <div
      aria-hidden="true"
      className={`grid ${columnsClass} gap-5 ${faded ? 'opacity-65' : ''}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="jf-jobs-glass rounded-[20px] p-6 min-h-[236px] flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="jf-ghost-bar w-10 h-10 !rounded-[10px] shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="jf-ghost-bar h-3 w-2/3" />
                <div className="jf-ghost-bar h-2.5 w-1/3" />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="jf-ghost-bar h-5 w-4/5" />
              <div className="jf-ghost-bar h-4 w-3/5" />
            </div>

            <div className="flex gap-2 pt-1">
              <div className="jf-ghost-bar h-6 w-20" />
              <div className="jf-ghost-bar h-6 w-16" />
              <div className="jf-ghost-bar h-6 w-24" />
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div className="jf-ghost-bar h-3.5 w-24" />
            <div className="jf-ghost-bar h-10 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default JobsGhostCards;
