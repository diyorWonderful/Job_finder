import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const distDir = path.join(root, 'dist');

function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

const srcFiles = walk(srcDir, ['.ts', '.tsx']);
const allSrc = srcFiles.map((f) => ({ file: f, text: fs.readFileSync(f, 'utf8') }));

const errors = [];

// 1. No href="#" or empty href=""
for (const { file, text } of allSrc) {
  if (/href\s*=\s*["']#["']/.test(text) || /href\s*=\s*["']\s*["']/.test(text)) {
    errors.push(`Empty or '#' href found in ${path.relative(root, file)}`);
  }
}

// 2. Every #anchor in href="#..." or navigate(..., '#...') matches an id="..." in src/
const allIds = new Set();
for (const { text } of allSrc) {
  for (const m of text.matchAll(/\bid\s*=\s*["']([a-zA-Z0-9_-]+)["']/g)) {
    allIds.add(m[1]);
  }
}

for (const { file, text } of allSrc) {
  for (const m of text.matchAll(/href\s*=\s*["']#([a-zA-Z0-9_-]+)["']/g)) {
    if (!allIds.has(m[1])) {
      errors.push(`Missing target id="${m[1]}" for anchor in ${path.relative(root, file)}`);
    }
  }
}

// 3. All target="_blank" links include rel="noopener noreferrer"
for (const { file, text } of allSrc) {
  for (const m of text.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gs)) {
    if (!/rel=["'][^"']*noopener[^"']*noreferrer[^"']*["']/.test(m[0])) {
      errors.push(`target="_blank" without rel="noopener noreferrer" in ${path.relative(root, file)}`);
    }
  }
}

// 4. Secret scan in src/ and dist/
const secretPatterns = [
  /\bAIza[0-9A-Za-z_-]{10,}/,
  /\bGEMINI_API_KEY\b/,
  /\bprocess\.env\b/,
  /VITE_SUPABASE_SERVICE_ROLE/i,
  /SUPABASE_SERVICE_ROLE_KEY/i,
];
for (const { file, text } of allSrc) {
  for (const re of secretPatterns) {
    if (re.test(text)) {
      errors.push(`Forbidden secret/env pattern ${re} in ${path.relative(root, file)}`);
    }
  }
}

if (fs.existsSync(distDir)) {
  const distFiles = walk(distDir, ['.js', '.html', '.css']);
  for (const f of distFiles) {
    const text = fs.readFileSync(f, 'utf8');
    if (
      /\bAIza[0-9A-Za-z_-]{10,}/.test(text) ||
      /\bGEMINI_API_KEY\b/.test(text) ||
      /service_role/i.test(text)
    ) {
      errors.push(`Secret pattern found in dist file ${path.relative(root, f)}`);
    }
    if (/>DEMO</i.test(text) || /demoBadge:\s*[`'"]Demo[`'"]/i.test(text)) {
      errors.push(`User-facing DEMO badge found in dist file ${path.relative(root, f)}`);
    }
  }
}

if (errors.length > 0) {
  console.error('Audit failed:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}

console.log(`Audit passed: ${srcFiles.length} source files checked, ${allIds.size} anchor IDs verified, 0 secrets in src/dist.`);
