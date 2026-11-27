import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');

const errors = [];

function walkFiles(dir, extFilter) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extFilter));
    } else if (extFilter(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function extractServiceMethods(filePath, exportName) {
  const content = fs.readFileSync(filePath, 'utf8');
  const exportIdx = content.indexOf(`export const ${exportName}`);
  if (exportIdx === -1) {
    errors.push(`Service export "${exportName}" tidak ditemukan di ${path.relative(rootDir, filePath)}`);
    return new Set();
  }
  const body = content.slice(exportIdx);
  const methods = new Set();
  const methodRegex = /^\s{2}(?:async\s+)?([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/gm;
  let match;
  while ((match = methodRegex.exec(body)) !== null) {
    methods.add(match[1]);
  }
  return methods;
}

const serviceDefinitions = {
  authService: extractServiceMethods(path.join(srcDir, 'services', 'authService.js'), 'authService'),
  stateService: extractServiceMethods(path.join(srcDir, 'services', 'stateService.js'), 'stateService'),
};

const sourceFiles = walkFiles(srcDir, (name) => /\.(js|jsx)$/.test(name));
for (const file of sourceFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const rel = path.relative(rootDir, file);
  for (const [serviceName, definedMethods] of Object.entries(serviceDefinitions)) {
    const callRegex = new RegExp(`\\b${serviceName}\\.([a-zA-Z_$][a-zA-Z0-9_$]*)\\b`, 'g');
    let match;
    while ((match = callRegex.exec(content)) !== null) {
      const methodName = match[1];
      if (!definedMethods.has(methodName)) {
        errors.push(`Method ${serviceName}.${methodName} dipanggil di ${rel} tetapi tidak didefinisikan.`);
      }
    }
  }
}

function flattenKeys(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const keyPath = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out.push(...flattenKeys(v, keyPath));
    } else {
      out.push(keyPath);
    }
  }
  return out;
}

function checkLocaleFolder(folderRel) {
  const folderPath = path.join(srcDir, folderRel);
  const files = fs.readdirSync(folderPath).filter((f) => f.endsWith('.json')).sort();
  if (!files.includes('id.json')) {
    errors.push(`File referensi id.json tidak ditemukan di ${folderRel}`);
    return 0;
  }

  const parsedMap = {};
  for (const file of files) {
    const full = path.join(folderPath, file);
    try {
      parsedMap[file] = JSON.parse(fs.readFileSync(full, 'utf8'));
    } catch (err) {
      errors.push(`JSON tidak valid di ${folderRel}/${file}: ${err.message}`);
    }
  }

  if (parsedMap['id.json']) {
    const refKeys = flattenKeys(parsedMap['id.json']).sort();
    const refKeySet = new Set(refKeys);
    for (const [file, data] of Object.entries(parsedMap)) {
      const keys = flattenKeys(data).sort();
      const keySet = new Set(keys);
      const missing = refKeys.filter((k) => !keySet.has(k));
      const extra = keys.filter((k) => !refKeySet.has(k));
      if (missing.length > 0 || extra.length > 0) {
        errors.push(
          `Struktur key ${folderRel}/${file} tidak konsisten dengan id.json`
          + (missing.length ? ` (kurang: ${missing.join(', ')})` : '')
          + (extra.length ? ` (lebih: ${extra.join(', ')})` : '')
        );
      }
    }
  }

  return files.length;
}

const localeCount = checkLocaleFolder('i18n/locales');
const appLocaleCount = checkLocaleFolder('i18n/appLocales');

if (errors.length > 0) {
  console.error('Frontend static check gagal:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `Frontend check lulus: ${sourceFiles.length} file JS/JSX dipindai, `
  + `${localeCount} locales + ${appLocaleCount} appLocales valid & konsisten.`
);
