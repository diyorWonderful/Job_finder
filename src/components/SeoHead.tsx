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

export const SeoHead: React.FC<{ route: AppRoute }> = ({ route }) => {
  const { lang, t } = useI18n();

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const isLegal = route === '/rules' || route === '/safety' || route === '/privacy';
    const is404 = route === '/404';
    const allowIndex = INDEXING_ENABLED && !is404 && (!isLegal || LEGAL_REVIEWED);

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

    // Canonical and hreflang ONLY when SITE_URL is configured
    removeDynamicLink('link[data-jf-seo="true"]');
    if (baseSiteUrl && !is404) {
      const pathPart = route === '/' ? '' : route;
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
  }, [route, lang, t]);

  return null;
};
