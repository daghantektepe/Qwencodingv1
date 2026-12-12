import { describe, expect, it } from 'vitest';
import { foldForSearch } from '../../src/components/Search.jsx';

// Faz B: katlama tek geçişe indirildi; sonuç eski (karakter karakter) uygulamayla birebir aynı kalmalı.
function legacyFold(str: string) {
  const TR_MAP: Record<string, string> = { İ: 'i', I: 'ı', Ş: 'ş', S: 's', C: 'c', Ç: 'ç', Ö: 'ö', O: 'o', Ü: 'ü', U: 'u', G: 'ğ', Ğ: 'ğ' };
  const lower = String(str ?? '').split('').map((ch) => (TR_MAP[ch] !== undefined ? TR_MAP[ch] : ch)).join('').toLowerCase();
  const map: Record<string, string> = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u', ô: 'o' };
  return lower.replace(/[ışğüöçâîûô]/g, (ch) => map[ch] || ch);
}

describe('foldForSearch', () => {
  it.each([
    'İSTANBUL ışığı',
    'ÇOCUK ŞEKER ÖĞRETMEN ÜZÜM',
    'Kâğıt, hâlâ îmân, Ûmit, Ôzel',
    'Iğdır GÜNEŞ — "tırnak" & semboller 123',
    '',
  ])('eski uygulamayla aynı sonucu verir: %s', (s) => {
    expect(foldForSearch(s)).toBe(legacyFold(s));
  });

  it('büyük/küçük harf ve Türkçe karakterden bağımsız eşleştirir', () => {
    expect(foldForSearch('ŞEHİR IŞIKLARI')).toBe(foldForSearch('şehir ışıkları'));
    expect(foldForSearch('şehir')).toBe('sehir');
  });
});
