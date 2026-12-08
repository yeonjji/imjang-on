import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import { loadPharmacyHours } from '@/scripts/ingest/pharmacy-nemc/load';
import { runPharmacyCollect } from '@/scripts/ingest/pharmacy-nemc/runner';
import type { NemcHospital } from '@/lib/hospital/nemc';

const PFX = 'UT-PNEMC-';
const hours = (o: Record<string, number>) => ({
  openMon: null, closeMon: null, openTue: null, closeTue: null, openWed: null, closeWed: null,
  openThu: null, closeThu: null, openFri: null, closeFri: null, openSat: null, closeSat: null,
  openSun: null, closeSun: null, openHol: null, closeHol: null, ...o,
});
const n = (name: string, addr: string, h: Record<string, number> = { openMon: 900, closeMon: 1800 }, hpid = `C-${name}`): NemcHospital =>
  ({ hpid, name, addr, tel: '', note: '24시간 영업 / 연중무휴', hours: hours(h) });
let a: bigint; let b: bigint;

beforeAll(async () => {
  await prisma.pharmacy.deleteMany({ where: { sourceId: { startsWith: PFX } } });
  a = (await prisma.pharmacy.create({ data: { sourceId: `${PFX}A`, name: 'UT가나약국', address: 'UT도 UT시 가나로 1, 1층 (UT동)' } })).id;
  b = (await prisma.pharmacy.create({ data: { sourceId: `${PFX}B`, name: 'UT다라약국', address: 'UT도 UT시 다라로 2' } })).id;
});
afterAll(async () => {
  await prisma.pharmacy.deleteMany({ where: { sourceId: { startsWith: PFX } } });
});

describe('loadPharmacyHours', () => {
  it('매칭된 약국만 원천값 그대로 저장(잘못된 값 포함)', async () => {
    const r = await loadPharmacyHours(
      [n('UT가나약국', 'UT도 UT시 가나로 1 (UT동)', { openMon: 900, closeMon: 1900, openThu: 900, closeThu: 2900 }), n('UT없는약국', 'UT도 UT시 없는로 9')],
      { complete: false, fetchedAt: new Date() },
    );
    expect(r).toMatchObject({ received: 2, matched: 1, unmatched: 1, upserted: 1, deleted: 0 });
    expect(await prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: a } })).toMatchObject({
      openMon: 900, closeMon: 1900, openThu: 900, closeThu: 2900, note: '24시간 영업 / 연중무휴',
    });
  });
  it('두 기관이 한 약국을 잡으면 둘 다 버린다', async () => {
    const r = await loadPharmacyHours(
      [n('UT다라약국', 'UT도 UT시 다라로 2', { openMon: 900, closeMon: 1800 }, 'C-1'), n('UT다라약국', 'UT도 UT시 다라로 2', { openMon: 1000, closeMon: 1900 }, 'C-2')],
      { complete: false, fetchedAt: new Date() },
    );
    expect(r).toMatchObject({ matched: 0, duplicate: 1 });
    expect(await prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: b } })).toBeNull();
  });
  it('리뷰 I1: 완주라도 매칭이 기준(minMatched)보다 적으면 지우지 않는다', async () => {
    await loadPharmacyHours([n('UT가나약국', 'UT도 UT시 가나로 1')], { complete: false, fetchedAt: new Date() });
    const r = await loadPharmacyHours([n('UT다라약국', 'UT도 UT시 다라로 2')], { complete: true, fetchedAt: new Date(), minMatched: 2 });
    expect(r.deleted).toBe(0);
    expect(await prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: a } })).not.toBeNull();
  });
  it('완주면 이번에 못 본 행을 지운다', async () => {
    const r = await loadPharmacyHours([n('UT다라약국', 'UT도 UT시 다라로 2')], { complete: true, fetchedAt: new Date() });
    expect(r.deleted).toBeGreaterThanOrEqual(1);
    expect(await prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: a } })).toBeNull();
    expect(await prisma.pharmacyNemcHours.findUnique({ where: { pharmacyId: b } })).not.toBeNull();
  });
});

describe('runPharmacyCollect', () => {
  const item = (name: string, addr: string) =>
    `<item><hpid>C-${name}</hpid><dutyName>${name}</dutyName><dutyAddr>${addr}</dutyAddr><dutyTime1s>0900</dutyTime1s><dutyTime1c>1800</dutyTime1c></item>`;
  const xml = (items: string, total: number) =>
    `<response><header><resultCode>00</resultCode></header><body><items>${items}</items><totalCount>${total}</totalCount></body></response>`;

  it('totalCount까지 받으면 완주', async () => {
    const r = await runPharmacyCollect(async () => xml(item('UT가나약국', 'UT도 UT시 가나로 1'), 1));
    expect(r).toMatchObject({ complete: true, pages: 1 });
    expect(r.result.matched).toBe(1);
  });
  it('중간 페이지 실패면 완주 아님 → 지우지 않음', async () => {
    const before = await prisma.pharmacyNemcHours.count({ where: { pharmacyId: { in: [a, b] } } });
    const r = await runPharmacyCollect(async (p) => { if (p === 2) throw new Error('down'); return xml(item('UT가나약국', 'UT도 UT시 가나로 1'), 2); });
    expect(r.complete).toBe(false);
    expect(r.result.deleted).toBe(0);
    expect(await prisma.pharmacyNemcHours.count({ where: { pharmacyId: { in: [a, b] } } })).toBe(before);
  });
  it('0건이면 오류', async () => {
    await expect(runPharmacyCollect(async () => xml('', 0))).rejects.toThrow('0건');
  });
});
