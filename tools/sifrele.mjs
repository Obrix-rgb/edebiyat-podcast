// Şifreleme: <açık dosya> <.bin çıktı> <parola>
// Sabit tuz (UYGULAMA.js ile birebir aynı) -> tek parola = tek anahtar, tüm bölümler için geçerli.
// Biçim: [1B sürüm][12B IV][AES-256-GCM şifre + 16B tag]
import { readFileSync, writeFileSync } from 'node:fs';
globalThis.TextEncoder ??= (await import('node:util')).TextEncoder;
const [,, inPath, outPath, pw] = process.argv;
if (!inPath || !outPath || !pw) { console.error('kullanım: node tools/sifrele.mjs <girdi> <çıktı> <parola>'); process.exit(2); }
const ITER = 210000;
const TUZ = new Uint8Array([111,98,114,105,122,45,107,97,112,45,116,117,122,45,49,57]); // "obrix-kap-tuz-19"
const data = readFileSync(inPath);
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: TUZ, iterations: ITER, hash: 'SHA-256' },
  base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
const out = new Uint8Array(13 + ct.length);
out[0] = 1; out.set(iv, 1); out.set(ct, 13);
writeFileSync(outPath, out);
console.log(JSON.stringify({ girdi: inPath, girdi_boyut: data.length, cikti: outPath, cikti_boyut: out.length }));
