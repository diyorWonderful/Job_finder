export type RiskLevel = 'low' | 'medium' | 'high';

export interface ScanFinding {
  id: 'prepayment' | 'remote_access' | 'secrets' | 'off_platform' | 'pressure';
  severity: 'medium' | 'high';
  titleRu: string;
  titleUz: string;
  adviceRu: string;
  adviceUz: string;
}

export interface ScanResult {
  score: number;
  level: RiskLevel;
  blockedForBoard: boolean;
  findings: ScanFinding[];
}

interface RuleDef {
  id: ScanFinding['id'];
  severity: ScanFinding['severity'];
  weight: number;
  blocksBoard: boolean;
  patterns: readonly RegExp[];
  titleRu: string;
  titleUz: string;
  adviceRu: string;
  adviceUz: string;
}

const RULES: readonly RuleDef[] = [
  {
    id: 'prepayment',
    severity: 'high',
    weight: 45,
    blocksBoard: true,
    patterns: [
      /предоплат/i,
      /залог/i,
      /впер[её]д\s*денег/i,
      /на\s*карту/i,
      /скин[ьу].*ден[ьи]г/i,
      /комисси[яю]\s*за\s*доступ/i,
      /oldindan\s*to['‘’`]?lov/i,
      /garov/i,
      /kartaga\s*tashla/i,
    ],
    titleRu: 'Просьба о предоплате, залоге или переводе на карту',
    titleUz: 'Oldindan to‘lov, garov yoki kartaga pul o‘tkazish so‘ralgan',
    adviceRu: 'Убери упоминание залога и переводов «вперёд денег». На стадии обучения задания проходят без денежных взносов.',
    adviceUz: 'Garov va oldindan pul o‘tkazish haqidagi talablarni olib tashlang. O‘quv bosqichida topshiriqlar badalsiz bajariladi.',
  },
  {
    id: 'remote_access',
    severity: 'high',
    weight: 45,
    blocksBoard: true,
    patterns: [
      /anydesk/i,
      /teamviewer/i,
      /rustdesk/i,
      /удаленн\w*\s*доступ/i,
      /удалённ\w*\s*доступ/i,
      /подключ\w*\s*к\s*экрану/i,
      /masofaviy\s*kirish/i,
      /ekranga\s*ulan/i,
    ],
    titleRu: 'Запрос удалённого доступа к устройству',
    titleUz: 'Qurilmaga masofaviy kirish so‘ralgan',
    adviceRu: 'Никогда не проси и не давай удалённый доступ (AnyDesk, TeamViewer). Опиши, какие файлы нужно передать через платформу.',
    adviceUz: 'Hech qachon masofaviy kirish (AnyDesk, TeamViewer) so‘ramang. Fayllarni faqat platforma ichida almashishni yozing.',
  },
  {
    id: 'secrets',
    severity: 'high',
    weight: 50,
    blocksBoard: true,
    patterns: [
      /парол[ьяеи]/i,
      /код\s*из\s*смс/i,
      /смс[\s-]*код/i,
      /пин[\s-]*код/i,
      /\bcvv\b/i,
      /\bpin\b/i,
      /parol/i,
      /sms[\s-]*kod/i,
      /tasdiqlash\s*kodi/i,
    ],
    titleRu: 'Запрос паролей, пин-кодов или кодов из СМС',
    titleUz: 'Parol, PIN-kod yoki SMS-kod so‘ralgan',
    adviceRu: 'Пароли, CVV и коды подтверждения строго запрещены. Переформулируй задачу без доступа к чужим аккаунтам.',
    adviceUz: 'Parollar, CVV va tasdiqlash kodlari qat’iyan taqiqlanadi. Vazifani begona akkauntga kirishsiz yozing.',
  },
  {
    id: 'off_platform',
    severity: 'medium',
    weight: 30,
    blocksBoard: true,
    patterns: [
      /whatsapp/i,
      /ватсап/i,
      /вотсап/i,
      /вайбер/i,
      /viber/i,
      /в\s*личк[уе]\s*в\s*друг/i,
      /уйд[иё]м\s*в\s*друг/i,
      /пиши\s*(мне\s*)?(в|на)\s*(телегу|тг|whatsapp|личку)/i,
      /boshqa\s*messenjer/i,
      /shaxsiy\s*chatga\s*yoz/i,
      /t\.me\/[a-z0-9_]{4,}/i,
    ],
    titleRu: 'Попытка увести общение за пределы платформы',
    titleUz: 'Muloqotni platformadan tashqariga olib chiqish urinishi',
    adviceRu: 'Оставь общение внутри JobFinder — убери ссылки на сторонние мессенджеры и личные чаты.',
    adviceUz: 'Muloqotni JobFinder ichida qoldiring — tashqi messenjerlar va shaxsiy chatlarga havolalarni olib tashlang.',
  },
  {
    id: 'pressure',
    severity: 'medium',
    weight: 20,
    blocksBoard: false,
    patterns: [
      /срочно\s*сегодня/i,
      /прямо\s*сейчас\s*без\s*обсужд/i,
      /л[её]гкие\s*деньги/i,
      /гарантированн\w*\s*(доход|заработок)/i,
      /shoshilinch/i,
      /katta\s*daromad/i,
      /oson\s*pul/i,
    ],
    titleRu: 'Давление по срокам или обещание «лёгкого/гарантированного дохода»',
    titleUz: 'Shoshilinch bosim yoki «oson/kafolatlangan daromad» va’dasi',
    adviceRu: 'Указывай реалистичный срок и конкретный результат вместо обещаний быстрого заработка.',
    adviceUz: 'Tez daromad va’dalari o‘rniga aniq natija va xotirjam muddatni yozing.',
  },
];

export function analyzeTextSafety(rawText: string): ScanResult {
  const text = rawText.trim();
  if (!text) {
    return { score: 0, level: 'low', blockedForBoard: false, findings: [] };
  }

  const findings: ScanFinding[] = [];
  let score = 0;
  let blockedForBoard = false;

  for (const rule of RULES) {
    const matched = rule.patterns.some((rx) => rx.test(text));
    if (matched) {
      findings.push({
        id: rule.id,
        severity: rule.severity,
        titleRu: rule.titleRu,
        titleUz: rule.titleUz,
        adviceRu: rule.adviceRu,
        adviceUz: rule.adviceUz,
      });
      score += rule.weight;
      if (rule.blocksBoard) {
        blockedForBoard = true;
      }
    }
  }

  const clampedScore = Math.min(100, score);
  const level: RiskLevel =
    clampedScore >= 60 ? 'high' : clampedScore >= 25 ? 'medium' : 'low';

  return {
    score: clampedScore,
    level,
    blockedForBoard,
    findings,
  };
}
