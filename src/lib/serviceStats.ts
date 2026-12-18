import type { ServiceLog } from "@/stores/businessConfig";

export interface MonthlyStats {
  totalRevenue: number;
  totalMaterialCost: number;
  totalTimeValue: number;
  netProfit: number;
  servicesCount: number;
}

/** Indicadores del periodo a partir de los servicios finalizados. */
export function computeStats(logs: ServiceLog[], costPerMinute: number): MonthlyStats {
  return {
    totalRevenue: logs.reduce((sum, l) => sum + l.chargedAmount, 0),
    totalMaterialCost: logs.reduce((sum, l) => sum + l.materialCost, 0),
    totalTimeValue: logs.reduce((sum, l) => sum + l.realMinutes * costPerMinute, 0),
    netProfit: logs.reduce((sum, l) => sum + l.profit, 0),
    servicesCount: logs.length,
  };
}
