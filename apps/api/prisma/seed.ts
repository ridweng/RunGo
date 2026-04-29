import { PrismaClient, UsageEventType } from "@prisma/client";
import { gridCenterForKey, gridKeyForPoint, hexLikePolygon } from "@rungo/shared";
import argon2 from "argon2";

const prisma = new PrismaClient();
const pepper = process.env.PASSWORD_PEPPER ?? "local-dev-password-pepper";
const seedMode = process.env.SEED_MODE ?? "append";
const nodeEnv = process.env.NODE_ENV ?? "development";
const defaultDevGpsSimulatorEmail = nodeEnv === "production" ? "" : "alex.runner@example.com";
const devGpsSimulatorEmail = (process.env.DEV_GPS_SIMULATOR_EMAIL ?? defaultDevGpsSimulatorEmail).trim().toLowerCase();

const hashPassword = (password: string) => argon2.hash(`${password}${pepper}`);
const canUseDevGpsSimulatorForEmail = (email: string) => devGpsSimulatorEmail.length > 0 && email.trim().toLowerCase() === devGpsSimulatorEmail;

const line = (coordinates: [number, number][]) => ({
  type: "LineString",
  coordinates,
});

const polygon = (coordinates: [number, number][]) => ({
  type: "Polygon",
  coordinates: [coordinates],
});

async function applyDevGpsSimulatorFixture() {
  if (!devGpsSimulatorEmail) return;
  await prisma.user.updateMany({ data: { canUseDevGpsSimulator: false } });
  await prisma.user.updateMany({
    where: { email: devGpsSimulatorEmail },
    data: {
      canUseDevGpsSimulator: true,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });
}

async function main() {
  if (nodeEnv === "production" && process.env.ALLOW_PRODUCTION_SEED !== "true") {
    throw new Error("Refusing to run seed in production without ALLOW_PRODUCTION_SEED=true.");
  }

  if (seedMode === "reset") {
    if (nodeEnv === "production") {
      throw new Error("SEED_MODE=reset is blocked in production.");
    }
    await prisma.usageEvent.deleteMany();
    await prisma.healthSyncLog.deleteMany();
    await prisma.healthConnection.deleteMany();
    await prisma.suspiciousActivity.deleteMany();
    await prisma.territoryEvent.deleteMany();
    await prisma.territoryCell.deleteMany();
    await prisma.captureRuleConfig.deleteMany();
    await prisma.conquest.deleteMany();
    await prisma.run.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();
    await prisma.territory.deleteMany();
    await prisma.trail.deleteMany();
    await prisma.team.deleteMany();
    await prisma.city.deleteMany();
  } else {
    const existingCities = await prisma.city.count();
    if (existingCities > 0) {
      await applyDevGpsSimulatorFixture();
      console.info("Seed skipped: database already contains city records. Use SEED_MODE=reset in development to rebuild fixtures.");
      return;
    }
  }

  const london = await prisma.city.create({
    data: {
      name: "London",
      country: "United Kingdom",
      latitude: 51.5072,
      longitude: -0.1276,
    },
  });

  const santiago = await prisma.city.create({
    data: {
      name: "Santiago",
      country: "Chile",
      latitude: -33.4489,
      longitude: -70.6693,
    },
  });

  const teams = await prisma.$transaction([
    prisma.team.create({
      data: { name: "Neon Striders", color: "#38BDF8", city: "London", country: "United Kingdom" },
    }),
    prisma.team.create({
      data: { name: "Crimson Pacers", color: "#F43F5E", city: "London", country: "United Kingdom" },
    }),
    prisma.team.create({
      data: { name: "Andes Volt", color: "#A3E635", city: "Santiago", country: "Chile" },
    }),
    prisma.team.create({
      data: { name: "Mapocho Blaze", color: "#F97316", city: "Santiago", country: "Chile" },
    }),
  ]);

  const [neonStriders, crimsonPacers, andesVolt, mapochoBlaze] = teams;
  await prisma.captureRuleConfig.createMany({
    data: [
      { cityId: london.id, hexClaimRadiusMeters: 100, zoneHoldSeconds: 30, trailCompletionThreshold: 0.7, stealThreshold: 60, cooldownMinutes: 15, vulnerabilityHours: 72, decayHours: 24 },
      { cityId: santiago.id, hexClaimRadiusMeters: 100, zoneHoldSeconds: 30, trailCompletionThreshold: 0.7, stealThreshold: 60, cooldownMinutes: 15, vulnerabilityHours: 72, decayHours: 24 },
    ],
  });

  const [admin, londonUser, santiagoUser] = await prisma.$transaction([
    prisma.user.create({
      data: {
        email: process.env.ADMIN_EMAIL ?? "admin@rungo.local",
        name: "RunGo Admin",
        username: "admin",
        passwordHash: await hashPassword(process.env.ADMIN_PASSWORD ?? "ChangeMe123!"),
        role: "ADMIN",
        country: "United Kingdom",
        city: "London",
        teamId: neonStriders.id,
        canUseDevGpsSimulator: canUseDevGpsSimulatorForEmail(process.env.ADMIN_EMAIL ?? "admin@rungo.local"),
        emailVerified: true,
        emailVerifiedAt: new Date(),
        lastLoginAt: new Date(),
      },
    }),
    prisma.user.create({
      data: {
        email: "alex.runner@example.com",
        name: "Alex Morgan",
        username: "alexrunner",
        passwordHash: await hashPassword("Runner123!"),
        country: "United Kingdom",
        city: "London",
        teamId: neonStriders.id,
        canUseDevGpsSimulator: canUseDevGpsSimulatorForEmail("alex.runner@example.com"),
        emailVerified: true,
        emailVerifiedAt: new Date(),
        lastLoginAt: new Date(Date.now() - 1000 * 60 * 60 * 8),
      },
    }),
    prisma.user.create({
      data: {
        email: "sofia.runner@example.com",
        name: "Sofia Reyes",
        username: "sofiaruns",
        passwordHash: await hashPassword("Runner123!"),
        country: "Chile",
        city: "Santiago",
        teamId: andesVolt.id,
        canUseDevGpsSimulator: canUseDevGpsSimulatorForEmail("sofia.runner@example.com"),
        emailVerified: true,
        emailVerifiedAt: new Date(),
        lastLoginAt: new Date(Date.now() - 1000 * 60 * 60 * 30),
      },
    }),
  ]);

  const trails = await prisma.$transaction([
    prisma.trail.create({
      data: {
        cityId: london.id,
        name: "Thames Pulse Loop",
        description: "A central London river run from Westminster toward South Bank with strong city visibility.",
        difficulty: "EASY",
        distanceMeters: 2450,
        estimatedDurationMinutes: 18,
        source: "manual-seed",
        geoJsonPath: line([
          [-0.1246, 51.5007],
          [-0.1195, 51.5033],
          [-0.1135, 51.5063],
          [-0.1088, 51.508],
          [-0.1028, 51.5082],
        ]),
      },
    }),
    prisma.trail.create({
      data: {
        cityId: london.id,
        name: "Hyde Park Crown",
        description: "A green loop through Hyde Park territory, built for short competitive sessions.",
        difficulty: "MEDIUM",
        distanceMeters: 3650,
        estimatedDurationMinutes: 27,
        source: "manual-seed",
        geoJsonPath: line([
          [-0.1734, 51.5072],
          [-0.168, 51.5093],
          [-0.1587, 51.5107],
          [-0.1539, 51.5051],
          [-0.1632, 51.5026],
          [-0.1734, 51.5072],
        ]),
      },
    }),
    prisma.trail.create({
      data: {
        cityId: santiago.id,
        name: "Mapocho Spark",
        description: "A flat riverside trail connecting parks and urban checkpoints along the Mapocho.",
        difficulty: "EASY",
        distanceMeters: 2800,
        estimatedDurationMinutes: 20,
        source: "manual-seed",
        geoJsonPath: line([
          [-70.6695, -33.4375],
          [-70.6603, -33.4356],
          [-70.6501, -33.4345],
          [-70.6423, -33.4333],
        ]),
      },
    }),
    prisma.trail.create({
      data: {
        cityId: santiago.id,
        name: "Santa Lucia Climb",
        description: "A short punchy route around Cerro Santa Lucia for high-intensity conquest attempts.",
        difficulty: "HARD",
        distanceMeters: 1650,
        estimatedDurationMinutes: 16,
        source: "manual-seed",
        geoJsonPath: line([
          [-70.6452, -33.4425],
          [-70.6435, -33.4418],
          [-70.6418, -33.4408],
          [-70.6429, -33.4392],
          [-70.6452, -33.4425],
        ]),
      },
    }),
  ]);

  await prisma.trail.updateMany({
    where: { cityId: london.id, name: { in: ["Thames Pulse Loop"] } },
    data: { ownerTeamId: neonStriders.id, controlStrength: 64, status: "PROTECTED_COOLDOWN", lastCapturedAt: new Date(), lastReinforcedAt: new Date(), protectionExpiresAt: new Date(Date.now() + 1000 * 60 * 15) },
  });
  await prisma.trail.updateMany({
    where: { cityId: santiago.id, name: { in: ["Mapocho Spark"] } },
    data: { ownerTeamId: andesVolt.id, controlStrength: 58, status: "NEUTRAL", lastCapturedAt: new Date(Date.now() - 1000 * 60 * 90), lastReinforcedAt: new Date(Date.now() - 1000 * 60 * 60) },
  });

  const territories = await prisma.$transaction([
    prisma.territory.create({
      data: {
        cityId: london.id,
        name: "South Bank Grid",
        controlledByTeamId: neonStriders.id,
        geoJsonPolygon: polygon([
          [-0.1229, 51.5034],
          [-0.1063, 51.5092],
          [-0.1037, 51.5052],
          [-0.1193, 51.4994],
          [-0.1229, 51.5034],
        ]),
      },
    }),
    prisma.territory.create({
      data: {
        cityId: london.id,
        name: "Hyde Park Sector",
        controlledByTeamId: crimsonPacers.id,
        geoJsonPolygon: polygon([
          [-0.1812, 51.5114],
          [-0.151, 51.5132],
          [-0.1483, 51.5004],
          [-0.1765, 51.4992],
          [-0.1812, 51.5114],
        ]),
      },
    }),
    prisma.territory.create({
      data: {
        cityId: santiago.id,
        name: "Mapocho Corridor",
        controlledByTeamId: andesVolt.id,
        geoJsonPolygon: polygon([
          [-70.672, -33.4394],
          [-70.6414, -33.4362],
          [-70.6409, -33.4315],
          [-70.673, -33.4345],
          [-70.672, -33.4394],
        ]),
      },
    }),
    prisma.territory.create({
      data: {
        cityId: santiago.id,
        name: "Santa Lucia Core",
        controlledByTeamId: mapochoBlaze.id,
        geoJsonPolygon: polygon([
          [-70.648, -33.4444],
          [-70.64, -33.444],
          [-70.6401, -33.4382],
          [-70.6485, -33.4387],
          [-70.648, -33.4444],
        ]),
      },
    }),
  ]);

  const [thamesTrail, , mapochoTrail] = trails;
  const [southBank, , mapochoCorridor] = territories;

  await prisma.territory.update({
    where: { id: southBank.id },
    data: { controlStrength: 70, status: "PROTECTED_COOLDOWN", lastCapturedAt: new Date(), lastReinforcedAt: new Date(), protectionExpiresAt: new Date(Date.now() + 1000 * 60 * 15) },
  });
  await prisma.territory.update({
    where: { id: mapochoCorridor.id },
    data: { controlStrength: 54, status: "NEUTRAL", lastCapturedAt: new Date(Date.now() - 1000 * 60 * 90), lastReinforcedAt: new Date(Date.now() - 1000 * 60 * 60) },
  });

  const seededCellInputs = [
    { cityId: london.id, teamId: neonStriders.id, point: { latitude: 51.5033, longitude: -0.1195 }, strength: 62 },
    { cityId: london.id, teamId: crimsonPacers.id, point: { latitude: 51.5072, longitude: -0.168 }, strength: 38 },
    { cityId: london.id, teamId: null, point: { latitude: 51.508, longitude: -0.1088 }, strength: 0 },
    { cityId: santiago.id, teamId: andesVolt.id, point: { latitude: -33.4356, longitude: -70.6603 }, strength: 55 },
    { cityId: santiago.id, teamId: mapochoBlaze.id, point: { latitude: -33.4425, longitude: -70.6452 }, strength: 44 },
    { cityId: santiago.id, teamId: null, point: { latitude: -33.4333, longitude: -70.6423 }, strength: 0 },
  ];
  const territoryCells = await Promise.all(seededCellInputs.map((input) => {
    const gridKey = gridKeyForPoint(input.point);
    const center = gridCenterForKey(gridKey, input.point.latitude);
    return prisma.territoryCell.create({
      data: {
        cityId: input.cityId,
        gridKey,
        centerLat: center.latitude,
        centerLng: center.longitude,
        polygonGeoJson: hexLikePolygon(center),
        ownerTeamId: input.teamId,
        controlStrength: input.strength,
        status: "NEUTRAL",
        lastCapturedAt: input.teamId ? new Date(Date.now() - 1000 * 60 * 60) : null,
        lastReinforcedAt: input.teamId ? new Date(Date.now() - 1000 * 60 * 30) : null,
      },
    });
  }));

  const londonRun = await prisma.run.create({
    data: {
      userId: londonUser.id,
      cityId: london.id,
      startedAt: new Date(Date.now() - 1000 * 60 * 45),
      endedAt: new Date(Date.now() - 1000 * 60 * 20),
      distanceMeters: 2520,
      durationSeconds: 1500,
      averagePace: 595,
      status: "COMPLETED",
      externalProvider: "APPLE_HEALTH",
      externalWorkoutId: "seed-apple-health-thames-pulse",
      externalSyncStatus: "SYNCED",
      syncedToHealthAt: new Date(Date.now() - 1000 * 60 * 15),
      heartRateAvg: 143,
      heartRateMax: 171,
      caloriesBurned: 238,
      steps: 3150,
      sourceDevice: "Apple Watch",
      gpsTrace: [
        { latitude: 51.5007, longitude: -0.1246, timestamp: new Date(Date.now() - 1000 * 1500).toISOString() },
        { latitude: 51.5033, longitude: -0.1195, timestamp: new Date(Date.now() - 1000 * 1200).toISOString() },
        { latitude: 51.5063, longitude: -0.1135, timestamp: new Date(Date.now() - 1000 * 800).toISOString() },
        { latitude: 51.508, longitude: -0.1088, timestamp: new Date(Date.now() - 1000 * 400).toISOString() },
        { latitude: 51.5082, longitude: -0.1028, timestamp: new Date(Date.now() - 1000 * 100).toISOString() },
      ],
    },
  });

  const santiagoRun = await prisma.run.create({
    data: {
      userId: santiagoUser.id,
      cityId: santiago.id,
      startedAt: new Date(Date.now() - 1000 * 60 * 90),
      endedAt: new Date(Date.now() - 1000 * 60 * 60),
      distanceMeters: 2910,
      durationSeconds: 1800,
      averagePace: 618,
      status: "COMPLETED",
      externalProvider: "ANDROID_HEALTH_CONNECT",
      externalWorkoutId: "seed-health-connect-mapocho-spark",
      externalSyncStatus: "IMPORTED",
      importedFromHealthAt: new Date(Date.now() - 1000 * 60 * 55),
      heartRateAvg: 151,
      heartRateMax: 178,
      caloriesBurned: 260,
      steps: 3400,
      sourceDevice: "Pixel Watch",
      gpsTrace: [
        { latitude: -33.4375, longitude: -70.6695, timestamp: new Date(Date.now() - 1000 * 1800).toISOString() },
        { latitude: -33.4356, longitude: -70.6603, timestamp: new Date(Date.now() - 1000 * 1200).toISOString() },
        { latitude: -33.4345, longitude: -70.6501, timestamp: new Date(Date.now() - 1000 * 700).toISOString() },
        { latitude: -33.4333, longitude: -70.6423, timestamp: new Date(Date.now() - 1000 * 200).toISOString() },
      ],
    },
  });

  await prisma.$transaction([
    prisma.conquest.create({
      data: {
        userId: londonUser.id,
        teamId: neonStriders.id,
        trailId: thamesTrail.id,
        territoryId: southBank.id,
        runId: londonRun.id,
        cityId: london.id,
        country: london.country,
      },
    }),
    prisma.conquest.create({
      data: {
        userId: santiagoUser.id,
        teamId: andesVolt.id,
        trailId: mapochoTrail.id,
        territoryId: mapochoCorridor.id,
        runId: santiagoRun.id,
        cityId: santiago.id,
        country: santiago.country,
      },
    }),
  ]);

  await prisma.territoryEvent.createMany({
    data: [
      {
        userId: londonUser.id,
        teamId: neonStriders.id,
        territoryCellId: territoryCells[0]?.id,
        trailId: thamesTrail.id,
        territoryId: southBank.id,
        runId: londonRun.id,
        type: "CLAIM",
        previousOwnerTeamId: null,
        newOwnerTeamId: neonStriders.id,
        pointsAwarded: 100,
      },
      {
        userId: santiagoUser.id,
        teamId: andesVolt.id,
        territoryCellId: territoryCells[3]?.id,
        trailId: mapochoTrail.id,
        territoryId: mapochoCorridor.id,
        runId: santiagoRun.id,
        type: "REINFORCE",
        previousOwnerTeamId: andesVolt.id,
        newOwnerTeamId: andesVolt.id,
        pointsAwarded: 56,
      },
    ],
  });

  await prisma.$transaction([
    prisma.healthConnection.create({
      data: {
        userId: londonUser.id,
        provider: "APPLE_HEALTH",
        platform: "ios",
        permissionsGranted: true,
        importEnabled: true,
        exportEnabled: true,
        lastSyncAt: new Date(),
      },
    }),
    prisma.healthConnection.create({
      data: {
        userId: santiagoUser.id,
        provider: "ANDROID_HEALTH_CONNECT",
        platform: "android",
        permissionsGranted: true,
        importEnabled: true,
        exportEnabled: false,
        lastSyncAt: new Date(Date.now() - 1000 * 60 * 45),
      },
    }),
    prisma.healthSyncLog.create({
      data: {
        userId: londonUser.id,
        provider: "APPLE_HEALTH",
        direction: "EXPORT",
        status: "SUCCESS",
        message: "Seed Apple Health export",
      },
    }),
    prisma.healthSyncLog.create({
      data: {
        userId: santiagoUser.id,
        provider: "ANDROID_HEALTH_CONNECT",
        direction: "IMPORT",
        status: "SUCCESS",
        message: "Seed Health Connect import",
      },
    }),
  ]);

  await prisma.usageEvent.createMany({
    data: [
      { type: UsageEventType.USER_REGISTERED, userId: admin.id, country: admin.country, city: admin.city },
      { type: UsageEventType.USER_REGISTERED, userId: londonUser.id, country: londonUser.country, city: londonUser.city },
      { type: UsageEventType.USER_REGISTERED, userId: santiagoUser.id, country: santiagoUser.country, city: santiagoUser.city },
      { type: UsageEventType.APP_OPEN, userId: londonUser.id, country: london.country, city: london.name },
      { type: UsageEventType.APP_OPEN, userId: santiagoUser.id, country: santiago.country, city: santiago.name },
      { type: UsageEventType.RUN_STARTED, userId: londonUser.id, country: london.country, city: london.name },
      { type: UsageEventType.RUN_COMPLETED, userId: londonUser.id, country: london.country, city: london.name },
      { type: UsageEventType.TRAIL_CONQUERED, userId: londonUser.id, country: london.country, city: london.name },
      { type: UsageEventType.TERRITORY_CONQUERED, userId: londonUser.id, country: london.country, city: london.name },
      { type: UsageEventType.RUN_STARTED, userId: santiagoUser.id, country: santiago.country, city: santiago.name },
      { type: UsageEventType.RUN_COMPLETED, userId: santiagoUser.id, country: santiago.country, city: santiago.name },
      { type: UsageEventType.TRAIL_CONQUERED, userId: santiagoUser.id, country: santiago.country, city: santiago.name },
      { type: UsageEventType.TERRITORY_CONQUERED, userId: santiagoUser.id, country: santiago.country, city: santiago.name },
      { type: UsageEventType.HEALTH_CONNECTED, userId: londonUser.id, country: london.country, city: london.name, metadata: { provider: "APPLE_HEALTH" } },
      { type: UsageEventType.HEALTH_SYNCED, userId: londonUser.id, country: london.country, city: london.name, metadata: { provider: "APPLE_HEALTH" } },
      { type: UsageEventType.HEALTH_CONNECTED, userId: santiagoUser.id, country: santiago.country, city: santiago.name, metadata: { provider: "ANDROID_HEALTH_CONNECT" } },
      { type: UsageEventType.HEALTH_SYNCED, userId: santiagoUser.id, country: santiago.country, city: santiago.name, metadata: { provider: "ANDROID_HEALTH_CONNECT" } },
    ],
  });

  await applyDevGpsSimulatorFixture();

  console.info("Seeded RunGo with admin, users, teams, cities, trails, zones, territory cells, capture rules, events, runs, conquests, health connections, and usage events.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
