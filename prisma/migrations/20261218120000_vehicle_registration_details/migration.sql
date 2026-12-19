ALTER TABLE "Vehicle" ADD COLUMN "plateType" TEXT, ADD COLUMN "registrationPlace" TEXT,
 ADD COLUMN "chassisNumber" TEXT, ADD COLUMN "manufacturingYear" INTEGER,
 ADD COLUMN "certificateReference" TEXT, ADD COLUMN "registrationDate" DATE,
 ADD COLUMN "documentNotes" TEXT, ADD COLUMN "habitualDriverId" TEXT;
CREATE INDEX "Vehicle_habitualDriverId_idx" ON "Vehicle"("habitualDriverId");
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_habitualDriverId_fkey" FOREIGN KEY ("habitualDriverId") REFERENCES "Driver"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
