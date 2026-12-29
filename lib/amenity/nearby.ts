import { prisma } from '@/lib/db';
import { PropertyType } from '@prisma/client';
import { buildInfraCategories, INFRA_FETCH_LIMIT, type InfraCategory } from '@/lib/amenity/infra';

export interface NearbyEvCharger {
  id: bigint;
  name: string;
  address: string;
  chargeSpeed: string;
  chargerCount: number;
  operatorName: string | null;
  distanceMeters: number;
}

export interface NearbyTraditionalMarket {
  id: bigint;
  name: string;
  address: string;
  marketType: string | null;
  distanceMeters: number;
}

export interface NearbyStore {
  id: bigint;
  name: string;
  address: string;
  industryCode: string | null;
  industryName: string | null;
  branchName: string | null;
  distanceMeters: number;
}

export async function getNearbyEvChargers(
  lat: number,
  lng: number,
  radiusMeters = 500,
  limit = 10,
  excludeId: bigint | null = null,
): Promise<NearbyEvCharger[]> {
  const rows = await prisma.$queryRaw<NearbyEvCharger[]>`
    SELECT
      id,
      name,
      address,
      "chargeSpeed",
      "chargerCount",
      "operatorName",
      ROUND(ST_Distance(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )::numeric)::int AS "distanceMeters"
    FROM "EvCharger"
    WHERE ST_DWithin(
      location::geography,
      ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
      ${radiusMeters}
    )
    ORDER BY "distanceMeters"
    LIMIT ${limit + 1}
  `;
  return rows.filter((r) => excludeId == null || r.id !== excludeId).slice(0, limit);
}

export async function getNearbyTraditionalMarkets(
  lat: number,
  lng: number,
  radiusMeters = 1000,
  limit = 5,
): Promise<NearbyTraditionalMarket[]> {
  return prisma.$queryRaw<NearbyTraditionalMarket[]>`
    SELECT
      id,
      name,
      address,
      "marketType",
      ROUND(ST_Distance(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )::numeric)::int AS "distanceMeters"
    FROM "TraditionalMarket"
    WHERE ST_DWithin(
      location::geography,
      ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
      ${radiusMeters}
    )
    ORDER BY "distanceMeters"
    LIMIT ${limit}
  `;
}

export async function getNearbyStores(
  lat: number,
  lng: number,
  radiusMeters = 300,
  limit = 10,
): Promise<NearbyStore[]> {
  return prisma.$queryRaw<NearbyStore[]>`
    SELECT
      id,
      name,
      address,
      "industryCode",
      "industryName",
      "branchName",
      ROUND(ST_Distance(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )::numeric)::int AS "distanceMeters"
    FROM "Store"
    WHERE ST_DWithin(
      location::geography,
      ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
      ${radiusMeters}
    )
    ORDER BY "distanceMeters"
    LIMIT ${limit}
  `;
}

export async function getNearbyAmenities(lat: number, lng: number) {
  const [chargers, markets, stores] = await Promise.all([
    getNearbyEvChargers(lat, lng),
    getNearbyTraditionalMarkets(lat, lng),
    getNearbyStores(lat, lng),
  ]);
  return { chargers, markets, stores };
}

export interface NearbyApartment {
  id: bigint;
  name: string;
  region: string;
  builtYear: number | null;
  households: number | null;
  saleLastPrice: number | null;
  jeonseLastDeposit: number | null;
  distanceMeters: number;
}

export async function getNearbyApartments(
  lat: number,
  lng: number,
  radiusMeters = 1000,
  limit = 10,
): Promise<NearbyApartment[]> {
  return prisma.$queryRaw<NearbyApartment[]>`
    SELECT
      p.id, p.name, r."fullName" AS region, p."builtYear", p.households,
      p."saleLastPrice"::float AS "saleLastPrice",
      p."jeonseLastDeposit"::float AS "jeonseLastDeposit",
      ROUND(ST_Distance(
        p.location,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )::numeric)::int AS "distanceMeters"
    FROM "Property" p
    JOIN "Region" r ON r.code = p."regionCode"
    WHERE p."propertyType" = ${PropertyType.APARTMENT}::"PropertyType"
      AND p.location IS NOT NULL
      AND p."txCount12m" > 0
      AND ST_DWithin(
        p.location,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${radiusMeters}
      )
    ORDER BY "distanceMeters"
    LIMIT ${limit}
  `;
}

export interface NearbyPark {
  id: bigint;
  name: string;
  address: string;
  parkType: string | null;
  area: number | null;
  distanceMeters: number;
}

export async function getNearbyParks(
  lat: number,
  lng: number,
  radiusMeters = 1000,
  limit = 5,
  excludeId: bigint | null = null,
): Promise<NearbyPark[]> {
  const rows = await prisma.$queryRaw<NearbyPark[]>`
    SELECT id, name, address, "parkType", area,
      ROUND(ST_Distance(
        location, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )::numeric)::int AS "distanceMeters"
    FROM "Park"
    WHERE ST_DWithin(
      location, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${radiusMeters}
    )
    ORDER BY "distanceMeters"
    LIMIT ${limit + 1}
  `;
  return rows.filter((r) => excludeId == null || r.id !== excludeId).slice(0, limit);
}

export interface NearbyChildcare {
  id: bigint;
  name: string;
  address: string;
  sigunguCode: string | null;
  crType: string | null;
  capacity: number | null;
  distanceMeters: number;
}

export async function getNearbyChildcare(
  lat: number,
  lng: number,
  radiusMeters = 1000,
  limit = 5,
  excludeId: bigint | null = null,
): Promise<NearbyChildcare[]> {
  const rows = await prisma.$queryRaw<NearbyChildcare[]>`
    SELECT
      id, name, address, "sigunguCode", "crType", capacity,
      ROUND(ST_Distance(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )::numeric)::int AS "distanceMeters"
    FROM "Childcare"
    WHERE location IS NOT NULL
      AND ("status" IN ('정상', '재개') OR "status" IS NULL)
      AND ST_DWithin(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${radiusMeters}
      )
    ORDER BY "distanceMeters"
    LIMIT ${limit + 1}
  `;
  return rows.filter((r) => excludeId == null || r.id !== excludeId).slice(0, limit);
}

export interface NearbyPharmacy {
  id: bigint;
  name: string;
  address: string;
  tel: string | null;
  sigunguCode: string | null;
  distanceMeters: number;
}

export async function getNearbyPharmacies(
  lat: number,
  lng: number,
  radiusMeters = 500,
  limit = 5,
  excludeId: bigint | null = null,
): Promise<NearbyPharmacy[]> {
  const rows = await prisma.$queryRaw<NearbyPharmacy[]>`
    SELECT
      id, name, address, tel, "sigunguCode",
      ROUND(ST_Distance(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )::numeric)::int AS "distanceMeters"
    FROM "Pharmacy"
    WHERE location IS NOT NULL
      AND ST_DWithin(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${radiusMeters}
      )
    ORDER BY "distanceMeters"
    LIMIT ${limit + 1}
  `;
  return rows.filter((r) => excludeId == null || r.id !== excludeId).slice(0, limit);
}

export interface NearbyHospital {
  id: bigint;
  name: string;
  typeName: string;
  address: string;
  sigunguCode: string | null;
  distanceMeters: number;
}

export async function getNearbyHospitals(
  lat: number,
  lng: number,
  radiusMeters = 500,
  limit = 5,
  excludeId: bigint | null = null,
): Promise<NearbyHospital[]> {
  const rows = await prisma.$queryRaw<NearbyHospital[]>`
    SELECT
      id, name, "typeName", address, "sigunguCode",
      ROUND(ST_Distance(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )::numeric)::int AS "distanceMeters"
    FROM "Hospital"
    WHERE location IS NOT NULL
      AND ST_DWithin(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${radiusMeters}
      )
    ORDER BY "distanceMeters"
    LIMIT ${limit + 1}
  `;
  return rows.filter((r) => excludeId == null || r.id !== excludeId).slice(0, limit);
}

export interface NearbyParking {
  id: bigint;
  name: string;
  address: string;
  prkplceSe: string | null;
  prkcmprt: number | null;
  distanceMeters: number;
}

export async function getNearbyParking(
  lat: number,
  lng: number,
  radiusMeters = 500,
  limit = 5,
  excludeId: bigint | null = null,
): Promise<NearbyParking[]> {
  const rows = await prisma.$queryRaw<NearbyParking[]>`
    SELECT id, name, address, "prkplceSe", "prkcmprt",
      ROUND(ST_Distance(
        location, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      )::numeric)::int AS "distanceMeters"
    FROM "Parking"
    WHERE location IS NOT NULL
      AND ST_DWithin(
        location, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${radiusMeters}
      )
    ORDER BY "distanceMeters"
    LIMIT ${limit + 1}
  `;
  return rows.filter((r) => excludeId == null || r.id !== excludeId).slice(0, limit);
}

// 상세 "주변 생활 인프라" — 카테고리를 정규화해 반환. 빈 카테고리는 제외됨. (좌표만 받는 범용)
export async function getNearbyInfra(
  lat: number,
  lng: number,
  opts: {
    excludeHospitalId?: bigint;
    excludePharmacyId?: bigint;
    excludeStoreId?: bigint;
    excludeMarketId?: bigint;
    excludeParkId?: bigint;
    excludeParkingId?: bigint;
    excludeChargerId?: bigint;
    includeChildcare?: boolean;
  } = {},
): Promise<InfraCategory[]> {
  const [stores, hospitals, pharmacies, parks, markets, chargers, parking, childcare] = await Promise.all([
    getNearbyStores(lat, lng, 500, INFRA_FETCH_LIMIT),
    getNearbyHospitals(lat, lng, 500, INFRA_FETCH_LIMIT, opts.excludeHospitalId ?? null),
    getNearbyPharmacies(lat, lng, 500, INFRA_FETCH_LIMIT, opts.excludePharmacyId ?? null),
    getNearbyParks(lat, lng, 1000, INFRA_FETCH_LIMIT, opts.excludeParkId ?? null),
    getNearbyTraditionalMarkets(lat, lng, 1000, INFRA_FETCH_LIMIT),
    getNearbyEvChargers(lat, lng, 500, INFRA_FETCH_LIMIT, opts.excludeChargerId ?? null),
    getNearbyParking(lat, lng, 500, INFRA_FETCH_LIMIT, opts.excludeParkingId ?? null),
    opts.includeChildcare
      ? getNearbyChildcare(lat, lng, 1000, INFRA_FETCH_LIMIT)
      : Promise.resolve([] as NearbyChildcare[]),
  ]);
  const filteredStores =
    opts.excludeStoreId != null ? stores.filter((s) => s.id !== opts.excludeStoreId) : stores;
  const filteredMarkets =
    opts.excludeMarketId != null ? markets.filter((m) => m.id !== opts.excludeMarketId) : markets;
  return buildInfraCategories({
    stores: filteredStores,
    hospitals,
    pharmacies,
    parks,
    markets: filteredMarkets,
    chargers,
    parking,
    childcare,
  });
}

export interface NearbySchoolCount {
  kind: string;
  count: number;
}

// 반경 내 학교를 schoolKind별로 집계(자기 자신 제외). 학군 밀도 판단용.
export async function getNearbySchoolCounts(
  lat: number,
  lng: number,
  excludeId: bigint,
  radiusMeters = 1000,
): Promise<NearbySchoolCount[]> {
  const rows = await prisma.$queryRaw<{ kind: string; count: bigint }[]>`
    SELECT "schoolKind" AS kind, COUNT(*)::bigint AS count
    FROM "School"
    WHERE location IS NOT NULL
      AND "schoolKind" IS NOT NULL
      AND id <> ${excludeId}
      AND ST_DWithin(
        location::geography,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${radiusMeters}
      )
    GROUP BY "schoolKind"
  `;
  return rows.map((r) => ({ kind: r.kind, count: Number(r.count) }));
}
