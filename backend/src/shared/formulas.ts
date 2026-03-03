export const TARGET_GHG_INTENSITY = 89.3368; // gCO2e/MJ (2% below 91.16)
export const MJ_PER_TONNE = 41000;           // MJ per tonne of fuel

export function computeEnergyMJ(fuelConsumptionTonnes: number): number {
  return fuelConsumptionTonnes * MJ_PER_TONNE;
}

export function computeComplianceBalance(
  actualGhgIntensity: number,
  fuelConsumptionTonnes: number
): number {
  const energyMJ = computeEnergyMJ(fuelConsumptionTonnes);
  return (TARGET_GHG_INTENSITY - actualGhgIntensity) * energyMJ;
}

export function computePercentDiff(baseline: number, comparison: number): number {
  return ((comparison / baseline) - 1) * 100;
}

export function isCompliant(ghgIntensity: number): boolean {
  return ghgIntensity <= TARGET_GHG_INTENSITY;
}
