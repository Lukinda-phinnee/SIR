import "dotenv/config";

import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import {
  AuthorizationError,
  BusinessRuleError,
  ConflictError,
} from "@/lib/errors";
import type { Actor } from "@/types/domain";
import {
  createCategory,
  deleteCategory,
  getCategoryDetails,
  listCategories,
  listSelectableCategories,
  setCategoryActive,
  updateCategory,
} from "@/features/violation-categories/category.service";
import {
  createDriver,
  getDriverDetails,
  listDrivers,
  updateDriver,
} from "@/features/drivers/driver.service";
import {
  createVehicle,
  getVehicleDetails,
  listVehicles,
  updateVehicle,
} from "@/features/vehicles/vehicle.service";
import {
  lookupVehicleByPlate,
  searchVehiclesByPlate,
} from "@/features/vehicles/vehicle-lookup";

const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);

describe.skipIf(!hasTestDatabase)(
  "opérations CRUD et règles métier",
  () => {
    const suffix = randomUUID().slice(0, 8);
    const licenceSuffix = suffix.toUpperCase();
    const createdUserIds: string[] = [];

    let admin: Actor;
    let officer: Actor;
    let finance: Actor;
    let adminUser: { id: string };
    let officerUser: { id: string };

    async function createUser(input: {
      role: "ADMIN" | "OFFICER" | "FINANCE";
      firstName: string;
      lastName: string;
    }) {
      const id = `op-${input.role.toLowerCase()}-${suffix}-${randomUUID().slice(0, 4)}`;
      const user = await prisma.user.create({
        data: {
          id,
          name: `${input.firstName} ${input.lastName}`,
          firstName: input.firstName,
          lastName: input.lastName,
          email: `${id}@sigsir.test`,
          role: input.role,
          isActive: true,
        },
        select: { id: true },
      });
      createdUserIds.push(user.id);
      return user;
    }

    beforeAll(async () => {
      await prisma.$connect();
      adminUser = await createUser({
        role: "ADMIN",
        firstName: "Admin",
        lastName: "Opérations",
      });
      officerUser = await createUser({
        role: "OFFICER",
        firstName: "Agent",
        lastName: "Opérations",
      });
      const financeUser = await createUser({
        role: "FINANCE",
        firstName: "Finance",
        lastName: "Opérations",
      });

      admin = {
        id: adminUser.id,
        firstName: "Admin",
        lastName: "Opérations",
        email: `${adminUser.id}@sigsir.test`,
        role: "ADMIN",
        isActive: true,
      };
      officer = {
        id: officerUser.id,
        firstName: "Agent",
        lastName: "Opérations",
        email: `${officerUser.id}@sigsir.test`,
        role: "OFFICER",
        isActive: true,
      };
      finance = {
        id: financeUser.id,
        firstName: "Finance",
        lastName: "Opérations",
        email: `${financeUser.id}@sigsir.test`,
        role: "FINANCE",
        isActive: true,
      };
    });

    afterAll(async () => {
      await prisma.violation.deleteMany({
        where: {
          OR: [
            { referenceNumber: { contains: suffix } },
            { driver: { driverLicenseNumber: { contains: licenceSuffix } } },
          ],
        },
      });
      await prisma.vehicle.deleteMany({
        where: { registrationNumber: { contains: licenceSuffix } },
      });
      await prisma.driver.deleteMany({
        where: { driverLicenseNumber: { contains: licenceSuffix } },
      });
      await prisma.violationCategory.deleteMany({
        where: { name: { contains: suffix } },
      });
      await prisma.activityLog.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
      await prisma.$disconnect();
    });

    it("crée, recherche et désactive une catégorie avec audit", async () => {
      const name = `Catégorie opérations ${suffix}`;
      const result = await createCategory(admin, {
        name,
        description: "Catégorie de test",
        fineAmount: "150.00",
      });

      const details = await getCategoryDetails(admin, result.id);
      expect(details?.name).toBe(name);
      expect(details?.isActive).toBe(true);

      const search = await listCategories(admin, {
        q: suffix,
        statut: "all",
        page: 1,
      });
      expect(search.items.some((item) => item.id === result.id)).toBe(true);

      const audit = await prisma.activityLog.findFirst({
        where: {
          action: "CATEGORY_CREATED",
          entityId: result.id,
          userId: admin.id,
        },
      });
      expect(audit).not.toBeNull();

      await setCategoryActive(admin, result.id, false);
      const selectable = await listSelectableCategories(admin);
      expect(selectable.some((item) => item.id === result.id)).toBe(false);

      const inactive = await listCategories(admin, {
        q: suffix,
        statut: "inactive",
        page: 1,
      });
      expect(inactive.items.some((item) => item.id === result.id)).toBe(true);
    });

    it("refuse un nom de catégorie en double sans tenir compte de la casse", async () => {
      const name = `Catégorie doublon ${suffix}`;
      await createCategory(admin, {
        name,
        description: null,
        fineAmount: "40.00",
      });

      await expect(
        createCategory(admin, {
          name: name.toUpperCase(),
          description: null,
          fineAmount: "45.00",
        }),
      ).rejects.toBeInstanceOf(ConflictError);
    });

    it("crée un conducteur, refuse un permis en double et le retrouve par recherche", async () => {
      const licence = `TEST-${licenceSuffix}`;
      const result = await createDriver(admin, {
        firstName: "Amina",
        lastName: `Kasa${suffix}`,
        driverLicenseNumber: licence,
        phone: "+243 81 111 22 33",
        address: "Lubumbashi",
        dateOfBirth: "1990-05-04",
      });

      const details = await getDriverDetails(admin, result.id);
      expect(details?.driverLicenseNumber).toBe(licence);

      await expect(
        createDriver(admin, {
          firstName: "Autre",
          lastName: "Conducteur",
          driverLicenseNumber: licence.toLowerCase(),
          phone: "+243 81 111 22 34",
          address: null,
          dateOfBirth: null,
        }),
      ).rejects.toBeInstanceOf(ConflictError);

      const search = await listDrivers(admin, {
        q: `Kasa${suffix}`,
        compte: "unlinked",
        page: 1,
      });
      expect(search.items.some((item) => item.id === result.id)).toBe(true);

      const audit = await prisma.activityLog.findFirst({
        where: {
          action: "DRIVER_CREATED",
          entityId: result.id,
          userId: admin.id,
        },
      });
      expect(audit).not.toBeNull();
    });

    it("modifie un conducteur sans perdre son historique de relation", async () => {
      const result = await createDriver(admin, {
        firstName: "Patrick",
        lastName: `Ilunga${suffix}`,
        driverLicenseNumber: `MOD-${licenceSuffix}`,
        phone: "+243 81 222 33 44",
        address: null,
        dateOfBirth: null,
      });

      await updateDriver(admin, result.id, {
        firstName: "Patrick",
        lastName: `Ilunga${suffix}`,
        driverLicenseNumber: `MOD-${licenceSuffix}`,
        phone: "+243 81 222 33 45",
        address: "Kolwezi",
        dateOfBirth: "1985-02-03",
      });

      const details = await getDriverDetails(admin, result.id);
      expect(details?.phone).toBe("+243 81 222 33 45");
      expect(details?.address).toBe("Kolwezi");
    });

    it("conserve un dossier conducteur sans compte applicatif", async () => {
      const driverA = await createDriver(admin, {
        firstName: "Sarah",
        lastName: `Liaison${suffix}`,
        driverLicenseNumber: `LNK-A-${licenceSuffix}`,
        phone: "+243 81 333 44 55",
        address: null,
        dateOfBirth: null,
      });
      expect((await getDriverDetails(admin, driverA.id))?.account).toBeNull();
    });

    it("crée un véhicule au nom de son propriétaire et refuse un doublon", async () => {
      const registration = `TST ${licenceSuffix}`;
      const result = await createVehicle(admin, {
        registrationNumber: registration,
        make: "Toyota",
        model: "Corolla",
        color: "Gris",
        vehicleType: "CAR",
        ownerName: "Test Owner",
        ownerPhone: "+243 81 000 00 00",
      });

      const search = await listVehicles(admin, {
        q: registration,
        type: "CAR",
        proprietaire: "Test Owner",
        page: 1,
      });
      expect(search.items.some((item) => item.id === result.id)).toBe(true);

      const exact = await lookupVehicleByPlate(
        admin,
        `  tst   ${licenceSuffix.toLowerCase()}  `,
      );
      expect(exact?.id).toBe(result.id);
      expect(
        (await lookupVehicleByPlate(admin, registration.toLowerCase()))?.id,
      ).toBe(result.id);

      const partial = await searchVehiclesByPlate(admin, licenceSuffix);
      expect(partial.some((item) => item.id === result.id && item.matchType === "partial")).toBe(true);
      expect(await lookupVehicleByPlate(admin, "   ")).toBeNull();
      expect(await searchVehiclesByPlate(admin, "   ")).toEqual([]);

      await expect(
        createVehicle(admin, {
          registrationNumber: registration.toLowerCase(),
          make: "Honda",
          model: "Civic",
          color: "Blanc",
          vehicleType: "CAR",
          ownerName: "Test Owner",
          ownerPhone: "+243 81 000 00 00",
        }),
      ).rejects.toBeInstanceOf(ConflictError);

      const audit = await prisma.activityLog.findFirst({
        where: {
          action: "VEHICLE_CREATED",
          entityId: result.id,
          userId: admin.id,
        },
      });
      expect(audit).not.toBeNull();
    });

    it("préserve le montant historique et empêche la suppression d'une catégorie utilisée", async () => {
      const category = await createCategory(admin, {
        name: `Catégorie historique ${suffix}`,
        description: null,
        fineAmount: "90.00",
      });
      const driver = await createDriver(admin, {
        firstName: "Awa",
        lastName: `Historique${suffix}`,
        driverLicenseNumber: `HIS-${licenceSuffix}`,
        phone: "+243 81 555 66 77",
        address: null,
        dateOfBirth: null,
      });
      const vehicle = await createVehicle(admin, {
        registrationNumber: `HIS ${licenceSuffix}`,
        make: "Honda",
        model: "Civic",
        color: "Noir",
        vehicleType: "CAR",
        ownerName: "Test Owner",
        ownerPhone: "+243 81 000 00 00",
      });

      const violation = await prisma.violation.create({
        data: {
          referenceNumber: `OPS-${suffix}-HIST`,
          driverId: driver.id,
          vehicleId: vehicle.id,
          categoryId: category.id,
          officerId: officerUser.id,
          violationDate: new Date(),
          location: "Lubumbashi",
          fineAmountSnapshot: "90.00",
        },
      });

      await updateCategory(admin, category.id, {
        name: `Catégorie historique ${suffix}`,
        description: "Tarif modifié",
        fineAmount: "500.00",
      });
      await setCategoryActive(admin, category.id, false);

      const after = await prisma.violation.findUniqueOrThrow({
        where: { id: violation.id },
        select: { fineAmountSnapshot: true },
      });
      expect(after.fineAmountSnapshot.toFixed(2)).toBe("90.00");

      await expect(
        deleteCategory(admin, category.id),
      ).rejects.toBeInstanceOf(BusinessRuleError);
    });

    it("interdit les écritures aux rôles non autorisés", async () => {
      await expect(
        createCategory(officer, {
          name: `Interdit ${suffix}`,
          description: null,
          fineAmount: "10.00",
        }),
      ).rejects.toBeInstanceOf(AuthorizationError);

      await expect(
        createVehicle(finance, {
          registrationNumber: `NO ${licenceSuffix}`,
          make: "Test",
          model: "Test",
          color: "Test",
          vehicleType: "CAR",
          ownerName: "Test Owner",
          ownerPhone: "+243 81 000 00 00",
        }),
      ).rejects.toBeInstanceOf(AuthorizationError);
    });

    it("refuse la lecture et l'écriture véhicule à FINANCE côté service", async () => {
      const query = { q: "", type: "all" as const, page: 1 };
      const input = {
        registrationNumber: `NO ${licenceSuffix}`,
        make: "Test",
        model: "Test",
        color: "Gris",
        vehicleType: "CAR" as const,
        ownerName: "Test Owner",
        ownerPhone: "+243 81 000 00 00",
      };

      await expect(listVehicles(finance, query)).rejects.toBeInstanceOf(AuthorizationError);
      await expect(listVehicles(undefined as unknown as Actor, query)).rejects.toThrow();
      await expect(
        listVehicles({ ...admin, role: "DRIVER" } as unknown as Actor, query),
      ).rejects.toThrow();
      await expect(getVehicleDetails(finance, "inaccessible")).rejects.toBeInstanceOf(AuthorizationError);
      await expect(createVehicle(finance, input)).rejects.toBeInstanceOf(AuthorizationError);
      await expect(updateVehicle(finance, "inaccessible", input)).rejects.toBeInstanceOf(AuthorizationError);
      await expect(lookupVehicleByPlate(finance, "AB-123-CD")).rejects.toBeInstanceOf(AuthorizationError);
      await expect(searchVehiclesByPlate(finance, "AB-123-CD")).rejects.toBeInstanceOf(AuthorizationError);
    });
  },
);
