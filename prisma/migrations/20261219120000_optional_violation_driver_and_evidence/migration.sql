ALTER TABLE "Driver" ALTER COLUMN "driverLicenseNumber" DROP NOT NULL;

ALTER TABLE "Violation"
ADD COLUMN "evidencePhotoData" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
