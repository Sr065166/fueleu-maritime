import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.route.deleteMany();

  const routes = [
    { routeId: 'R001', vesselType: 'Container',   fuelType: 'HFO', year: 2024, ghgIntensity: 91.0, fuelConsumption: 5000, distance: 12000, totalEmissions: 4500, isBaseline: true },
    { routeId: 'R002', vesselType: 'BulkCarrier',  fuelType: 'LNG', year: 2024, ghgIntensity: 88.0, fuelConsumption: 4800, distance: 11500, totalEmissions: 4200, isBaseline: false },
    { routeId: 'R003', vesselType: 'Tanker',       fuelType: 'MGO', year: 2024, ghgIntensity: 93.5, fuelConsumption: 5100, distance: 12500, totalEmissions: 4700, isBaseline: false },
    { routeId: 'R004', vesselType: 'RoRo',         fuelType: 'HFO', year: 2025, ghgIntensity: 89.2, fuelConsumption: 4900, distance: 11800, totalEmissions: 4300, isBaseline: false },
    { routeId: 'R005', vesselType: 'Container',    fuelType: 'LNG', year: 2025, ghgIntensity: 90.5, fuelConsumption: 4950, distance: 11900, totalEmissions: 4400, isBaseline: false },
  ];

  for (const route of routes) {
    await prisma.route.create({ data: route });
  }

  // Seed some ship compliance records
  await prisma.shipCompliance.deleteMany();
  const complianceRecords = [
    { shipId: 'R001', year: 2024, cbGco2eq: -6970000 },
    { shipId: 'R002', year: 2024, cbGco2eq: 27144000 },
    { shipId: 'R003', year: 2024, cbGco2eq: -86955000 },
    { shipId: 'R004', year: 2025, cbGco2eq: 6929800 },
    { shipId: 'R005', year: 2025, cbGco2eq: -47029500 },
  ];
  for (const rec of complianceRecords) {
    await prisma.shipCompliance.create({ data: rec });
  }

  console.log('✅ Seed complete');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
