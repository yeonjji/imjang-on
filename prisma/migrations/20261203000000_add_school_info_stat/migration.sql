-- CreateTable
CREATE TABLE "SchoolInfoStat" (
    "schoolId" BIGINT NOT NULL,
    "year" INTEGER NOT NULL,
    "schulCode" VARCHAR(20) NOT NULL,
    "students" INTEGER,
    "classes" INTEGER,
    "teachers" INTEGER,
    "perClass" DOUBLE PRECISION,
    "perTeacher" DOUBLE PRECISION,
    "grades" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "fetchedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolInfoStat_pkey" PRIMARY KEY ("schoolId","year")
);

-- AddForeignKey
ALTER TABLE "SchoolInfoStat" ADD CONSTRAINT "SchoolInfoStat_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
