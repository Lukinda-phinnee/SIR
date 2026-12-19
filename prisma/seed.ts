import "dotenv/config";



import { PrismaPg } from "@prisma/adapter-pg";

import { hashPassword } from "better-auth/crypto";

import { PrismaClient } from "../src/generated/prisma/client";



const databaseUrl =

  process.env.DIRECT_URL ??

  process.env.DATABASE_URL_UNPOOLED ??

  process.env.DATABASE_URL;



if (!databaseUrl) {

  throw new Error(

    "DIRECT_URL, DATABASE_URL_UNPOOLED ou DATABASE_URL est requis pour exécuter le seed.",

  );

}



if (

  process.env.NODE_ENV === "production" &&

  process.env.ALLOW_SEED_IN_PRODUCTION !== "true"

) {

  throw new Error(

    "Seed refusé en production. Aucun administrateur n'est créé automatiquement en environnement déployé.",

  );

}



const prisma = new PrismaClient({

  adapter: new PrismaPg({

    connectionString: databaseUrl,

    application_name: "sigsir-seed",

    max: 2,

  }),

});



const DEV_PASSWORD = "SigsirDemo!2026";

const now = new Date();



function daysAgo(days: number, hour = 9): Date {

  const date = new Date(now);

  date.setUTCDate(date.getUTCDate() - days);

  date.setUTCHours(hour, 0, 0, 0);

  return date;

}



async function upsertUser(input: {

  id: string;

  firstName: string;

  lastName: string;

  email: string;

  role: "ADMIN" | "OFFICER" | "FINANCE";

  passwordHash: string;

}) {

  const user = await prisma.user.upsert({

    where: { email: input.email },

    update: {

      firstName: input.firstName,

      lastName: input.lastName,

      name: `${input.firstName} ${input.lastName}`,

      role: input.role,

      isActive: true,

    },

    create: {

      id: input.id,

      firstName: input.firstName,

      lastName: input.lastName,

      name: `${input.firstName} ${input.lastName}`,

      email: input.email,

      role: input.role,

      isActive: true,

      emailVerified: true,

    },

  });



  await prisma.account.upsert({

    where: {

      providerId_accountId: {

        providerId: "credential",

        accountId: user.id,

      },

    },

    update: { password: input.passwordHash },

    create: {

      id: `account-${input.id}`,

      accountId: user.id,

      providerId: "credential",

      userId: user.id,

      password: input.passwordHash,

    },

  });



  return user;

}



async function main() {

  console.log("→ Seed SIGSIR (données fictives)…");

  const passwordHash = await hashPassword(DEV_PASSWORD);



  const admin = await upsertUser({

    id: "seed-admin-marc",

    firstName: "Marc",

    lastName: "Delacroix",

    email: "admin@sigsir.local",

    role: "ADMIN",

    passwordHash,

  });



  const officerBernard = await upsertUser({

    id: "seed-officer-nadia",

    firstName: "Nadia",

    lastName: "Bernard",

    email: "agent.bernard@sigsir.local",

    role: "OFFICER",

    passwordHash,

  });



  const officerTazi = await upsertUser({

    id: "seed-officer-karim",

    firstName: "Karim",

    lastName: "Tazi",

    email: "agent.tazi@sigsir.local",

    role: "OFFICER",

    passwordHash,

  });



  const driverUsers = [

    {

      id: "seed-driver-sarah",

      license: "AA000123KN",

      userId: null,

      firstName: "Sarah",
      nationalIdNumber: "ID-RDC-000123",

      lastName: "Martin",

      phone: "+243 81 000 00 01",

      address: "Av. Lumumba 12, Lubumbashi",

      birth: "1992-04-18",

    },

    {

      id: "seed-driver-jean",

      license: "AA000456KN",

      userId: null,

      firstName: "Jean",
      nationalIdNumber: "ID-RDC-000456",

      lastName: "Kabasele",

      phone: "+243 81 000 00 02",

      address: "Av. Kasa-Vubu 45, Lubumbashi",

      birth: "1987-11-02",

    },

    {

      id: "seed-driver-awa",

      license: "AA000789KN",

      userId: null,

      firstName: "Awa",
      nationalIdNumber: "ID-RDC-000789",

      lastName: "Diallo",

      phone: "+243 81 000 00 03",

      address: "Av. Mobutu 8, Likasi",

      birth: "1995-07-25",

    },

    {

      id: "seed-driver-patrick",

      license: "AA000987KN",

      userId: null,

      firstName: "Patrick",
      nationalIdNumber: "ID-RDC-000987",

      lastName: "Ilunga",

      phone: "+243 81 000 00 04",

      address: "Av. Sendwe 101, Kolwezi",

      birth: "1980-01-14",

    },

  ];



  const drivers = [];

  for (const driver of driverUsers) {

    drivers.push(

      await prisma.driver.upsert({

        where: { id: driver.id },

        update: {

          // Preserve any existing historical account link on reruns.

          firstName: driver.firstName,

          lastName: driver.lastName,

          phone: driver.phone,

          address: driver.address,

          dateOfBirth: new Date(`${driver.birth}T00:00:00.000Z`),

        },

        create: {

          id: driver.id,

          driverLicenseNumber: driver.license,

          userId: driver.userId,

          firstName: driver.firstName,

          lastName: driver.lastName,

          phone: driver.phone,

          address: driver.address,

          dateOfBirth: new Date(`${driver.birth}T00:00:00.000Z`),

        },

      }),

    );

  }



  // Données de démonstration fictives, sans consultation du registre DGI.

  const vehicleData = [

    ["4821 AB 01", "Toyota", "Corolla", "Gris", "CAR", "Kinshasa, Gombe"],

    ["7312 CD 01", "Toyota", "Land Cruiser", "Blanc", "CAR", "Kinshasa, Limete"],

    ["2904 EF 01", "Toyota", "Hilux", "Bleu", "VAN", "Haut-Katanga"],

    ["6153 GH 01", "Toyota", "Hiace", "Blanc", "BUS", "Kinshasa, Matete"],

    ["AB 482", "Yamaha", "XTZ 125", "Noir", "MOTORCYCLE", "Lualaba"],

    ["1742 JK 01", "Mitsubishi", "Pajero", "Vert", "CAR", "Nord-Kivu"],

    ["8530 LM 01", "Nissan", "Patrol", "Gris", "CAR", "Sud-Kivu"],

    ["4206 NP 01", "Hyundai", "Accent", "Bleu", "CAR", "Kasaï-Oriental"],

    ["3561 QR 01", "Suzuki", "Vitara", "Rouge", "CAR", "Tshopo"],

    ["9031 ST 01", "Mercedes-Benz", "Actros", "Blanc", "TRUCK", "Kongo Central"],

    ["2186 UV 01", "Schmitz", "Remorque", "Gris", "OTHER", "Kasaï-Central"],

  ] as const;

  const vehicles = [];

  for (const [index, [registrationNumber, make, model, color, vehicleType, registrationPlace]] of vehicleData.entries()) {

    const id = `seed-vehicle-${index + 1}`;

    vehicles.push(await prisma.vehicle.upsert({

      where: { id },

      // Update only the demonstration plate, keeping vehicle IDs and linked history.
      update: { registrationNumber, plateType: vehicleType === "MOTORCYCLE" ? "DRC_MOTO" : "DRC_AUTO" },

      create: {

        id, registrationNumber, make, model, color, vehicleType, registrationPlace,

        plateType: vehicleType === "MOTORCYCLE" ? "DRC_MOTO" : "DRC_AUTO",

        ownerName: ["Mbuyi Kalala", "Mado Kabeya", "Patrick Ilunga"][index % 3] + " (démo)",

        habitualDriverId: index < 4 ? drivers[index].id : null,

        documentNotes: "Données fictives de démonstration",

      },

    }));

  }



  const categoryData = [

    {

      id: "seed-category-speed",

      name: "Excès de vitesse",

      description: "Dépassement de la vitesse maximale autorisée.",

      fineAmount: "135000.00",

    },

    {

      id: "seed-category-parking",

      name: "Stationnement interdit",

      description: "Démonstration, tarif fictif. Stationnement en zone interdite ou gênante.",

      fineAmount: "35000.00",

    },

    {

      id: "seed-category-redlight",

      name: "Feu rouge franchi",

      description: "Démonstration, tarif fictif. Non-respect d'un signal lumineux rouge.",

      fineAmount: "90000.00",

    },

    {

      id: "seed-category-phone",

      name: "Téléphone au volant",

      description: "Démonstration, tarif fictif. Usage d'un téléphone tenu en main pendant la conduite.",

      fineAmount: "135000.00",

    },

    {

      id: "seed-category-inspection",

      name: "Défaut de contrôle technique",

      description: "Contrôle technique absent ou expiré.",

      fineAmount: "68000.00",

    },

  ];



  const categories = [];

  for (const category of categoryData) {

    categories.push(

      await prisma.violationCategory.upsert({

        where: { name: category.name },

        update: {},

        create: {

          id: category.id,

          name: category.name,

          description: category.description,

          fineAmount: category.fineAmount,

          isActive: true,

        },

      }),

    );

  }



  const violationData = [

    { days: 160, driver: 0, vehicle: 0, category: 0, officer: 0, location: "Av. Lumumba, Lubumbashi", status: "PAID" },

    { days: 140, driver: 1, vehicle: 1, category: 4, officer: 1, location: "Route Kipushi, Lubumbashi", status: "PAID" },

    { days: 125, driver: 2, vehicle: 2, category: 1, officer: 0, location: "Centre-ville, Likasi", status: "PENDING" },

    { days: 115, driver: 3, vehicle: 3, category: 2, officer: 1, location: "Rond-point Kanda, Lubumbashi", status: "PAID" },

    { days: 100, driver: 0, vehicle: 0, category: 3, officer: 0, location: "Boulevard Kamanyola", status: "CANCELLED" },

    { days: 90, driver: 1, vehicle: 1, category: 0, officer: 1, location: "Av. Kasa-Vubu, Lubumbashi", status: "PAID" },

    { days: 75, driver: 2, vehicle: 2, category: 2, officer: 0, location: "Carrefour Mobutu, Likasi", status: "PENDING" },

    { days: 60, driver: 3, vehicle: 3, category: 4, officer: 1, location: "Route Kolwezi, Lubumbashi", status: "PAID" },

    { days: 50, driver: 0, vehicle: 4, category: 3, officer: 0, location: "Av. Sendwe, Lubumbashi", status: "PAID" },

    { days: 40, driver: 1, vehicle: 1, category: 1, officer: 1, location: "Av. Tabora, Lubumbashi", status: "PENDING" },

    { days: 30, driver: 2, vehicle: 2, category: 0, officer: 0, location: "Boulevard M'Siri", status: "DISPUTED" },

    { days: 20, driver: 3, vehicle: 3, category: 2, officer: 1, location: "Rond-point Kanda, Lubumbashi", status: "PAID" },

    { days: 12, driver: 0, vehicle: 0, category: 1, officer: 0, location: "Centre-ville, Lubumbashi", status: "PENDING" },

    { days: 7, driver: 1, vehicle: 1, category: 0, officer: 1, location: "Route Kipushi, Lubumbashi", status: "PENDING" },

    { days: 3, driver: 2, vehicle: 2, category: 3, officer: 0, location: "Av. Lumumba, Likasi", status: "PAID" },

  ] as const;



  const officers = [officerBernard, officerTazi];

  const paymentMethods = ["CARD", "CASH", "MOBILE_MONEY", "BANK_TRANSFER"] as const;



  let paymentIndex = 1;

  for (let index = 0; index < violationData.length; index += 1) {

    const item = violationData[index];

    const reference = `INF-2026-${String(index + 1).padStart(4, "0")}`;

    const category = categories[item.category];

    const violationDate = daysAgo(item.days, 8 + (index % 9));



    const violation = await prisma.violation.upsert({

      where: { referenceNumber: reference },

      update: {},

      create: {

        referenceNumber: reference,

        idempotencyKey: `seed-idempotency-${String(index + 1).padStart(4, "0")}`,

        driverId: drivers[item.driver].id,

        vehicleId: vehicles[item.vehicle].id,

        categoryId: category.id,

        officerId: officers[item.officer].id,

        violationDate,

        location: item.location,

        description: `Constat ${category.name.toLowerCase()} — dossier fictif de démonstration.`,

        fineAmountSnapshot: category.fineAmount,

        status: item.status,

        cancellationReason:

          item.status === "CANCELLED"

            ? "Annulation de démonstration après vérification du constat."

            : null,

        disputeReason:

          item.status === "DISPUTED"

            ? "Contestation fictive du conducteur, justificatif en cours d'examen."

            : null,

      },

    });



    await prisma.activityLog.upsert({

      where: { id: `seed-violation-created-${index + 1}` },

      update: {

        userId: officers[item.officer].id,

        action: "VIOLATION_CREATED",

        entityType: "Violation",

        entityId: violation.id,

        description: `Enregistrement du procès-verbal ${reference} (${category.name}).`,

        createdAt: new Date(violationDate.getTime() + 5 * 60 * 1000),

      },

      create: {

        id: `seed-violation-created-${index + 1}`,

        userId: officers[item.officer].id,

        action: "VIOLATION_CREATED",

        entityType: "Violation",

        entityId: violation.id,

        description: `Enregistrement du procès-verbal ${reference} (${category.name}).`,

        createdAt: new Date(violationDate.getTime() + 5 * 60 * 1000),

      },

    });



    if (item.status === "CANCELLED") {

      await prisma.activityLog.upsert({

        where: { id: `seed-violation-cancelled-${index + 1}` },

        update: {

          userId: admin.id,

          action: "VIOLATION_CANCELLED",

          entityType: "Violation",

          entityId: violation.id,

          description: `Annulation du procès-verbal ${reference}. Motif : vérification administrative de démonstration.`,

          createdAt: new Date(violationDate.getTime() + 24 * 60 * 60 * 1000),

        },

        create: {

          id: `seed-violation-cancelled-${index + 1}`,

          userId: admin.id,

          action: "VIOLATION_CANCELLED",

          entityType: "Violation",

          entityId: violation.id,

          description: `Annulation du procès-verbal ${reference}. Motif : vérification administrative de démonstration.`,

          createdAt: new Date(violationDate.getTime() + 24 * 60 * 60 * 1000),

        },

      });

    }



    if (item.status === "DISPUTED") {

      await prisma.activityLog.upsert({

        where: { id: `seed-violation-disputed-${index + 1}` },

        update: {

          userId: admin.id,

          action: "VIOLATION_DISPUTED",

          entityType: "Violation",

          entityId: violation.id,

          description: `Procès-verbal ${reference} contesté. Motif : contestation fictive en cours d'examen.`,

          createdAt: new Date(violationDate.getTime() + 24 * 60 * 60 * 1000),

        },

        create: {

          id: `seed-violation-disputed-${index + 1}`,

          userId: admin.id,

          action: "VIOLATION_DISPUTED",

          entityType: "Violation",

          entityId: violation.id,

          description: `Procès-verbal ${reference} contesté. Motif : contestation fictive en cours d'examen.`,

          createdAt: new Date(violationDate.getTime() + 24 * 60 * 60 * 1000),

        },

      });

    }



    if (item.status === "PAID") {

      const paymentReference = `PAY-2026-${String(paymentIndex).padStart(4, "0")}`;

      const paymentDate = new Date(violationDate);

      paymentDate.setUTCDate(paymentDate.getUTCDate() + 2);

      paymentDate.setUTCHours(11, 30, 0, 0);



      await prisma.payment.upsert({

        where: { paymentReference },

        update: {},

        create: {

          violationId: violation.id,

          amount: category.fineAmount,

          paymentReference,

          notes: "Paiement fictif de démonstration en CDF",

          paymentMethod: paymentMethods[paymentIndex % paymentMethods.length],

          status: "COMPLETED",

          paymentDate,

          recordedById: officers[item.officer].id,

        },

      });



      await prisma.activityLog.upsert({

        where: { id: `seed-violation-paid-${index + 1}` },

        update: {

          userId: admin.id,

          action: "VIOLATION_STATUS_CHANGED",

          entityType: "Violation",

          entityId: violation.id,

          description: `Paiement simulé ${paymentReference} enregistré : procès-verbal ${reference} passé au statut Payée.`,

          createdAt: paymentDate,

        },

        create: {

          id: `seed-violation-paid-${index + 1}`,

          userId: admin.id,

          action: "VIOLATION_STATUS_CHANGED",

          entityType: "Violation",

          entityId: violation.id,

          description: `Paiement simulé ${paymentReference} enregistré : procès-verbal ${reference} passé au statut Payée.`,

          createdAt: paymentDate,

        },

      });



      paymentIndex += 1;

    }

  }



  const activityData = [

    {

      id: "seed-activity-login-admin",

      userId: admin.id,

      action: "AUTH_LOGIN",

      entityType: "User",

      entityId: admin.id,

      description: "Connexion de Marc Delacroix.",

      createdAt: new Date(now.getTime() - 12 * 60 * 1000),

    },

    {

      id: "seed-activity-payment",

      userId: admin.id,

      action: "PAYMENT_RECORDED",

      entityType: "Payment",

      entityId: "PAY-2026-0008",

      description: "Paiement simulé enregistré · INF-2026-0015.",

      createdAt: new Date(now.getTime() - 48 * 60 * 1000),

    },

    {

      id: "seed-activity-violation",

      userId: officerBernard.id,

      action: "VIOLATION_CREATED",

      entityType: "Violation",

      entityId: "INF-2026-0014",

      description: "Nouvelle infraction saisie par Nadia Bernard · INF-2026-0014.",

      createdAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),

    },

    {

      id: "seed-activity-register",

      userId: officerBernard.id,

      action: "USER_REGISTERED",

      entityType: "User",

      entityId: "seed-driver-1",

      description: "Création du dossier conducteur de Sarah Martin.",

      createdAt: new Date(now.getTime() - 26 * 60 * 60 * 1000),

    },

    {

      id: "seed-activity-vehicle",

      userId: officerTazi.id,

      action: "VEHICLE_CREATED",

      entityType: "Vehicle",

      entityId: "seed-vehicle-3",

      description: "Véhicule ajouté · 2904 EF 01.",

      createdAt: new Date(now.getTime() - 30 * 60 * 60 * 1000),

    },

    {

      id: "seed-activity-login-officer",

      userId: officerTazi.id,

      action: "AUTH_LOGIN",

      entityType: "User",

      entityId: officerTazi.id,

      description: "Connexion de Karim Tazi.",

      createdAt: new Date(now.getTime() - 50 * 60 * 60 * 1000),

    },

  ];



  for (const activity of activityData) {

    await prisma.activityLog.upsert({

      where: { id: activity.id },

      update: {

        userId: activity.userId,

        action: activity.action,

        entityType: activity.entityType,

        entityId: activity.entityId,

        description: activity.description,

        createdAt: activity.createdAt,

      },

      create: activity,

    });

  }



  const [userCount, driverCount, vehicleCount, violationCount, paymentCount] =

    await Promise.all([

      prisma.user.count(),

      prisma.driver.count(),

      prisma.vehicle.count(),

      prisma.violation.count(),

      prisma.payment.count(),

    ]);



  console.log(

    `→ Seed terminé : ${userCount} utilisateurs, ${driverCount} conducteurs, ${vehicleCount} véhicules, ${violationCount} infractions, ${paymentCount} paiements.`,

  );

  console.log(

    "→ Comptes de démonstration documentés dans docs/DEVELOPMENT.md.",

  );

}



main()

  .catch((error) => {

    console.error("Seed SIGSIR échoué :", error);

    process.exitCode = 1;

  })

  .finally(async () => {

    await prisma.$disconnect();

  });

