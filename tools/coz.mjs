// Doğrulama: <.bin> <parola> <beklenen-sha256>  (dosyaya yazmaz, yalnız kontrol)
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [,, binPath, pw, beklenen] = process.argv;
const ITER = 210000;
const TUZ = new Uint8Array([111,98,114,105,122,45,107,97,112,45,116,117,122,45,49,57]);
const buf = readFileSync(binPath);
const iv = buf.subarray(1, 13), ct = buf.subarray(13);
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: TUZ, iterations: ITER, hash: 'SHA-256' },
  base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
try {
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct));
  const sha = createHash('sha256').update(plain).digest('hex');
  console.log(JSON.stringify({ durum: 'OK', dosya: binPath, boyut: plain.length, sha256: sha,
    uyusuyor: beklenen ? sha === beklenen : null, imza: Buffer.from(plain.slice(4, 12)).toString('latin1') }));
} catch (e) { console.log(JSON.stringify({ durum: 'PAROLA_HATALI', dosya: binPath })); }
