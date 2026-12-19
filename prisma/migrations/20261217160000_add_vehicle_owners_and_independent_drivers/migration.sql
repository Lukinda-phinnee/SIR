-- Keep the former driver association for existing vehicles as legacy data.
-- New vehicle registrations record the vehicle owner instead.
ALTER TABLE "Vehicle" RENAME COLUMN "driverId" TO "legacyDriverId";
ALTER TABLE "Vehicle" ALTER COLUMN "legacyDriverId" DROP NOT NULL;
ALTER TABLE "Vehicle" RENAME CONSTRAINT "Vehicle_driverId_fkey" TO "Vehicle_legacyDriverId_fkey";
ALTER INDEX "Vehicle_driverId_idx" RENAME TO "Vehicle_legacyDriverId_idx";
ALTER TABLE "Vehicle"
  ADD COLUMN "ownerName" TEXT,
  ADD COLUMN "ownerPhone" TEXT;
