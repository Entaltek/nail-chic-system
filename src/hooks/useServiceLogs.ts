import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { authFetch } from "@/lib/apiClient";
import { useBusinessConfig, type ServiceLog } from "@/stores/businessConfig";

const API_URL =
  (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL) ??
  "https://us-central1-entaltek-manicura.cloudfunctions.net/api";

export const SERVICE_LOGS_KEY = ["sesiones-finalizadas"] as const;

interface SesionFinalizada {
  id: string;
  servicio_id: string;
  servicio_nombre: string;
  trabajador_id: string;
  trabajador_nombre: string;
  adicionales: string[];
  precio_cobrado: number;
  costo_material: number;
  tiempo_estimado_min: number;
  duracion_real_min: number;
  metodo_pago: "efectivo" | "tarjeta" | "transfer" | null;
  fin: string | null;
}

const PAGO: Record<string, ServiceLog["paymentMethod"]> = {
  efectivo: "cash",
  tarjeta: "card",
  transfer: "transfer",
};

/**
 * Servicios finalizados desde el API (fuente única para Dashboard y Reportes).
 * Por defecto, el mes en curso en la hora local del dispositivo (el servidor
 * corre en UTC). La utilidad se calcula con el costo por minuto actual.
 */
export function useServiceLogs(desdeParam?: Date, hastaParam?: Date) {
  const costPerMinute = useBusinessConfig((s) => s.costPerMinute);
  const now = new Date();
  const desde = desdeParam ?? new Date(now.getFullYear(), now.getMonth(), 1);
  const hasta = hastaParam ?? new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const query = useQuery({
    queryKey: [...SERVICE_LOGS_KEY, desde.toISOString(), hasta.toISOString()],
    queryFn: async (): Promise<SesionFinalizada[]> => {
      const params = new URLSearchParams({ desde: desde.toISOString(), hasta: hasta.toISOString() });
      const res = await authFetch(`${API_URL}/sesiones?${params}`);
      const body = await res.json();
      if (!res.ok || body.status !== 1) throw new Error(body.message || "No se pudieron cargar los servicios");
      return body.data;
    },
  });

  const logs: ServiceLog[] = useMemo(() => (query.data ?? []).map((s) => {
    const calculatedCost = s.duracion_real_min * costPerMinute + s.costo_material;
    return {
      id: s.id,
      date: s.fin ? new Date(s.fin) : new Date(),
      serviceId: s.servicio_id,
      serviceName: s.servicio_nombre,
      estimatedMinutes: s.tiempo_estimado_min,
      realMinutes: s.duracion_real_min,
      chargedAmount: s.precio_cobrado,
      materialCost: s.costo_material,
      calculatedCost,
      profit: s.precio_cobrado - calculatedCost,
      teamMemberId: s.trabajador_id,
      teamMemberName: s.trabajador_nombre,
      paymentMethod: PAGO[s.metodo_pago ?? ""] ?? "cash",
      addOns: s.adicionales,
    };
  }), [query.data, costPerMinute]);

  return { logs, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}
