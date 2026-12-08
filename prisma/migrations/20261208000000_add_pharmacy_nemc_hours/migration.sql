-- CreateTable
CREATE TABLE "PharmacyNemcHours" (
    "pharmacyId" BIGINT NOT NULL,
    "hpid" VARCHAR(20) NOT NULL,
    "openMon" INTEGER, "closeMon" INTEGER, "openTue" INTEGER, "closeTue" INTEGER,
    "openWed" INTEGER, "closeWed" INTEGER, "openThu" INTEGER, "closeThu" INTEGER,
    "openFri" INTEGER, "closeFri" INTEGER, "openSat" INTEGER, "closeSat" INTEGER,
    "openSun" INTEGER, "closeSun" INTEGER, "openHol" INTEGER, "closeHol" INTEGER,
    "note" VARCHAR(300),
    "fetchedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PharmacyNemcHours_pkey" PRIMARY KEY ("pharmacyId")
);

-- AddForeignKey
ALTER TABLE "PharmacyNemcHours" ADD CONSTRAINT "PharmacyNemcHours_pharmacyId_fkey" FOREIGN KEY ("pharmacyId") REFERENCES "Pharmacy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
