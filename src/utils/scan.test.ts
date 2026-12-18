import { describe, expect, it } from 'vitest';
import { analyzeTextSafety } from './scan';
import { ru } from '../i18n/ru';
import { uz } from '../i18n/uz';

describe('safety pre-check and Offer Scanner rules', () => {
  it('passes clean educational task with low risk', () => {
    const res = analyzeTextSafety(
      'Нужна помощь с переводом 15 описаний товаров на узбекский. Общение в чате JobFinder.'
    );
    expect(res.blockedForBoard).toBe(false);
    expect(res.level).toBe('low');
    expect(res.score).toBe(0);
  });

  it('blocks prepayment and deposit requests', () => {
    const res = analyzeTextSafety('Для старта нужна небольшая предоплата на карту как залог.');
    expect(res.blockedForBoard).toBe(true);
    expect(res.findings.some((f) => f.id === 'prepayment')).toBe(true);
  });

  it('blocks remote access tools (AnyDesk / TeamViewer)', () => {
    const res = analyzeTextSafety('Установи AnyDesk и дай удалённый доступ к экрану.');
    expect(res.blockedForBoard).toBe(true);
    expect(res.findings.some((f) => f.id === 'remote_access')).toBe(true);
  });

  it('blocks passwords and SMS codes', () => {
    const res = analyzeTextSafety('Пришли пароль и код из смс для входа.');
    expect(res.blockedForBoard).toBe(true);
    expect(res.findings.some((f) => f.id === 'secrets')).toBe(true);
  });

  it('blocks off-platform messenger redirects (WhatsApp / external chats)', () => {
    const res = analyzeTextSafety('Пиши мне в личку в WhatsApp, уйдём в другой мессенджер.');
    expect(res.blockedForBoard).toBe(true);
    expect(res.findings.some((f) => f.id === 'off_platform')).toBe(true);
  });

  it('keeps RU and UZ translation keys strictly aligned', () => {
    const collectKeys = (obj: unknown, prefix = ''): string[] => {
      if (Array.isArray(obj)) {
        return [`${prefix}[]=${obj.length}`];
      }
      if (obj && typeof obj === 'object') {
        return Object.entries(obj).flatMap(([k, v]) =>
          collectKeys(v, prefix ? `${prefix}.${k}` : k)
        );
      }
      return [prefix];
    };

    expect(collectKeys(ru).filter((k) => k !== 'langCode' && k !== 'langLabel')).toEqual(
      collectKeys(uz).filter((k) => k !== 'langCode' && k !== 'langLabel')
    );
  });
});
