import fs from 'node:fs';
import path from 'node:path';

const siteConfigPath = path.resolve(process.cwd(), 'src/config/site.ts');
const siteConfigSrc = fs.readFileSync(siteConfigPath, 'utf8');

const readBoolFlag = (name, fallback = false) => {
  const m = siteConfigSrc.match(new RegExp(`export const ${name}\\s*=\\s*(true|false)`));
  return m ? m[1] === 'true' : fallback;
};

const readStringFlag = (name, fallback = '') => {
  const m = siteConfigSrc.match(new RegExp(`export const ${name}\\s*=\\s*['"]([^'"]*)['"]`));
  return m ? m[1] : fallback;
};

const LEGAL_REVIEWED = readBoolFlag('LEGAL_REVIEWED', false);
const INDEXING_ENABLED = readBoolFlag('INDEXING_ENABLED', false);
const SITE_URL = readStringFlag('SITE_URL', '').trim().replace(/\/+$/, '');

const publicDir = path.resolve(process.cwd(), 'public');

const robotsContent =
  INDEXING_ENABLED && SITE_URL
    ? [
        'User-agent: *',
        'Allow: /',
        'Allow: /support',
        ...(LEGAL_REVIEWED ? [] : ['Disallow: /rules', 'Disallow: /safety', 'Disallow: /privacy']),
        `Sitemap: ${SITE_URL}/sitemap.xml`,
        '',
      ].join('\n')
    : ['User-agent: *', 'Disallow: /', ''].join('\n');

fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsContent, 'utf8');

const routes = [];
if (INDEXING_ENABLED && SITE_URL) {
  routes.push('/', '/support');
  if (LEGAL_REVIEWED) {
    routes.push('/rules', '/safety', '/privacy');
  }
}

const urlEntries = routes
  .map((r) => `  <url>\n    <loc>${SITE_URL}${r === '/' ? '' : r}</loc>\n  </url>`)
  .join('\n');

const sitemapContent = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  urlEntries,
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapContent, 'utf8');
console.log(`SEO files generated: robots.txt (INDEXING_ENABLED=${INDEXING_ENABLED}), sitemap.xml (${routes.length} urls).`);
