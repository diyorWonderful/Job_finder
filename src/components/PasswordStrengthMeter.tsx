import React from 'react';
import type { AuthDict } from '../i18n/auth';
import { evaluatePasswordStrength } from '../lib/passwordPolicy';

const BAR_COLORS = [
  'bg-[var(--border-subtle)]',
  'bg-[#FF5C7A]',
  'bg-[#F59E0B]',
  'bg-[#17BEFF]',
  'bg-[#10B981]',
];

export const PasswordStrengthMeter: React.FC<{
  password: string;
  email?: string;
  dict: AuthDict;
}> = ({ password, email, dict }) => {
  const result = evaluatePasswordStrength(password, email);
  const label = dict.common.strengthLabels[result.score];

  return (
    <div className="mt-2 space-y-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={`h-1.5 rounded-full transition-colors ${
              result.score >= level ? BAR_COLORS[result.score] : 'bg-[var(--border-subtle)]'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>{dict.common.passwordHint}</span>
        <span className="font-bold whitespace-nowrap ml-2 text-[var(--text-secondary)]">
          {label}
        </span>
      </div>
      {password.length > 0 && result.issues.length > 0 && (
        <ul className="text-xs font-semibold text-[#FF5C7A] space-y-0.5">
          {result.issues.includes('too_short') && <li>{dict.common.issueTooShort}</li>}
          {result.issues.includes('too_common') && <li>{dict.common.issueTooCommon}</li>}
          {result.issues.includes('contains_email') && <li>{dict.common.issueContainsEmail}</li>}
        </ul>
      )}
    </div>
  );
};
