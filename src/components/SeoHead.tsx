import { useEffect } from 'react';
import {
  INDEXING_ENABLED,
  LEGAL_REVIEWED,
  SITE_CONFIG,
  SITE_URL,
  SUPPORT_EMAIL,
  type AppRoute,
} from '../config';
import { useI18n } from '../i18n';

function upsertMeta(selector: string, attrName: 'name' | 'property', attrVal: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeDynamicLink(selector: string) {
  if (typeof document === 'undefined') return;
  document.head.querySelectorAll(selector).forEach((el) => el.remove());
}

function upsertLink(rel: string, href: string, hreflang?: string) {
  if (typeof document === 'undefined') return;
  const el = document.createElement('link');
  el.setAttribute('rel', rel);
  el.setAttribute('href', href);
  if (hreflang) {
    el.setAttribute('hreflang', hreflang);
  }
  el.setAttribute('data-jf-seo', 'true');
  document.head.appendChild(el);
}

const JOB_POSTING_SCRIPT_ID = 'jf-jsonld-jobposting';

export function setJobPostingJsonLd(payload: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(JOB_POSTING_SCRIPT_ID);
  if (!payload || !INDEXING_ENABLED) {
    existing?.remove();
    return;
  }
  const script = (existing as HTMLScriptElement | null) ?? document.createElement('script');
  script.id = JOB_POSTING_SCRIPT_ID;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    ...payload,
  });
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function setDynamicMeta(title: string, description: string): void {
  if (typeof document === 'undefined') return;
  document.title = title;
  upsertMeta('meta[name="description"]', 'name', 'description', description);
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', title);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
}

export const SeoHead: React.FC<{ route: AppRoute; pathname?: string }> = ({ route, pathname }) => {
  const { lang, t } = useI18n();

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const isLegal = route === '/rules' || route === '/safety' || route === '/privacy';
    const isPrivateRoute =
      route === '/login' ||
      route === '/register' ||
      route === '/verify-email' ||
      route === '/forgot-password' ||
      route === '/reset-password' ||
      route === '/account' ||
      route === '/deals' ||
      route === '/admin';
    const isJobs = route === '/jobs';
    const is404 = route === '/404';
    const allowIndex =
      INDEXING_ENABLED && !is404 && !isPrivateRoute && (!isLegal || LEGAL_REVIEWED) && (!isJobs || INDEXING_ENABLED);

    let title =
      lang === 'uz'
        ? 'JobFinder — Ish top. Karyerangni boshla.'
        : 'JobFinder — Найди работу. Начни карьеру.';
    let description =
      lang === 'uz'
        ? 'JobFinder — Telegramdagi mikrofrilans-platforma va So‘rovlar doskasi. 18+ yopiq beta, L0–L3 xavfsiz o‘sish.'
        : 'JobFinder — микрофриланс-платформа и Доска запросов в Telegram. Закрытая бета 18+, безопасный рост по ступеням L0–L3.';

    if (route === '/support') {
      title = t.pages.support.metaTitle;
      description = t.pages.support.metaDescription;
    } else if (route === '/rules') {
      title = `${t.pages.rules.title} — JobFinder`;
      description = t.pages.rules.subtitle;
    } else if (route === '/safety') {
      title = `${t.pages.safety.title} — JobFinder`;
      description = t.pages.safety.subtitle;
    } else if (route === '/privacy') {
      title = `${t.pages.privacy.title} — JobFinder`;
      description = t.pages.privacy.subtitle;
    } else if (route === '/jobs') {
      title = lang === 'uz' ? 'Vakansiyalar — JobFinder' : 'Вакансии — JobFinder';
      description =
        lang === 'uz'
          ? 'JobFinder platformasida e’lon qilingan dolzarb vakansiyalar va topshiriqlar.'
          : 'Актуальные опубликованные вакансии и задачи на платформе JobFinder.';
    } else if (route === '/login') {
      title = lang === 'uz' ? 'Kirish — JobFinder' : 'Вход — JobFinder';
      description =
        lang === 'uz'
          ? 'Vakansiyalarga ariza yuborish va bitimlar uchun JobFinder akkauntiga kiring.'
          : 'Вход в аккаунт JobFinder для откликов и сделок внутри платформы.';
    } else if (route === '/register') {
      title = lang === 'uz' ? 'Ro‘yxatdan o‘tish — JobFinder' : 'Регистрация — JobFinder';
      description =
        lang === 'uz'
          ? 'JobFinder akkauntini yaratish.'
          : 'Создание аккаунта JobFinder для откликов и сделок внутри платформы.';
    } else if (route === '/verify-email') {
      title = lang === 'uz' ? 'Pochtani tasdiqlash — JobFinder' : 'Подтверждение почты — JobFinder';
      description =
        lang === 'uz'
          ? 'Elektron pochtani tasdiqlash ko‘rsatmasi.'
          : 'Инструкция по подтверждению адреса электронной почты.';
    } else if (route === '/forgot-password') {
      title = lang === 'uz' ? 'Parolni tiklash — JobFinder' : 'Восстановление пароля — JobFinder';
      description =
        lang === 'uz'
          ? 'Parolni tiklash havolasini so‘rash.'
          : 'Запрос ссылки для смены пароля аккаунта JobFinder.';
    } else if (route === '/reset-password') {
      title = lang === 'uz' ? 'Yangi parol — JobFinder' : 'Новый пароль — JobFinder';
      description =
        lang === 'uz'
          ? 'Yangi parol o‘rnatish.'
          : 'Установка нового пароля для аккаунта JobFinder.';
    } else if (route === '/account') {
      title = lang === 'uz' ? 'Kabinet — JobFinder' : 'Кабинет — JobFinder';
      description =
        lang === 'uz'
          ? 'JobFinder profili, xavfsizlik va 2FA sozlamalari.'
          : 'Управление профилем, безопасностью и 2FA аккаунта JobFinder.';
    } else if (route === '/deals') {
      title = lang === 'uz' ? 'Bitimlar va arizalar — JobFinder' : 'Сделки и отклики — JobFinder';
      description =
        lang === 'uz'
          ? 'Muddatlarni kelishish va platforma ichidagi yozishma.'
          : 'Согласование сроков и переписка по сделкам внутри платформы.';
    } else if (route === '/admin') {
      title = 'Admin — JobFinder';
      description = 'JobFinder Admin Panel';
    } else if (route === '/404') {
      title = t.pages.notFound.metaTitle;
      description = t.pages.notFound.metaDescription;
    }

    document.documentElement.lang = lang;
    document.title = title;
    upsertMeta('meta[name="description"]', 'name', 'description', description);
    upsertMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      allowIndex ? 'index, follow' : 'noindex, nofollow'
    );

    const ogImage = lang === 'uz' ? '/brand/og-image-uz.png' : '/brand/og-image-ru.png';
    const baseSiteUrl = SITE_URL.trim().replace(/\/+$/, '');
    const fullOgImage = baseSiteUrl ? `${baseSiteUrl}${ogImage}` : ogImage;

    upsertMeta('meta[property="og:title"]', 'property', 'og:title', title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
    upsertMeta('meta[property="og:locale"]', 'property', 'og:locale', lang === 'uz' ? 'uz_UZ' : 'ru_RU');
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', fullOgImage);

    // Clear JobPosting LD when leaving /jobs/:slug
    if (!pathname?.startsWith('/jobs/')) {
      setJobPostingJsonLd(null);
    }

    // Canonical and hreflang ONLY when SITE_URL is configured
    removeDynamicLink('link[data-jf-seo="true"]');
    if (baseSiteUrl && !is404 && !isPrivateRoute) {
      const targetPath = pathname || (route === '/' ? '' : route);
      const pathPart = targetPath === '/' ? '' : targetPath;
      const canonical = `${baseSiteUrl}${pathPart}`;
      upsertLink('canonical', canonical);
      upsertLink('alternate', canonical, 'ru');
      upsertLink('alternate', canonical, 'uz');
      upsertLink('alternate', canonical, 'x-default');
    }

    // JSON-LD Organization + WebSite with strictly verifiable fields
    const scriptId = 'jf-jsonld-seo';
    let ldScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = scriptId;
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }

    const org: Record<string, unknown> = {
      '@type': 'Organization',
      name: SITE_CONFIG.brandName,
      email: SUPPORT_EMAIL,
    };
    const website: Record<string, unknown> = {
      '@type': 'WebSite',
      name: SITE_CONFIG.brandName,
      inLanguage: ['ru', 'uz'],
    };
    if (baseSiteUrl) {
      org.url = baseSiteUrl;
      org.logo = `${baseSiteUrl}/brand/logo-square.svg`;
      website.url = baseSiteUrl;
    }

    ldScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [org, website],
    });
  }, [route, pathname, lang, t]);

  return null;
};
