import { Outlet, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { signOut } from "firebase/auth";
import { useAuth } from "./AuthProvider";
import { auth, DEMO_MODE } from "@/config/firebaseConfig";
import { getUserPermissions } from "@/services/userPermissionService";
import { useUserStore } from "@/stores/userStore";
import { Button } from "@/components/ui/button";

/**
 * El API niega todo a una cuenta sin módulos asignados. Aquí se revisa al
 * entrar para mostrar un aviso claro en lugar de pantallas vacías.
 */
export default function ProtectedLayout() {
  const { user, loading } = useAuth();
  const isSuperAdmin = useUserStore((s) => s.isSuperAdmin);
  const checkAccess = !!user && !DEMO_MODE && !isSuperAdmin;

  const perms = useQuery({
    queryKey: ["mis-permisos", user?.uid],
    queryFn: () => getUserPermissions(user!.uid),
    enabled: checkAccess,
    staleTime: 60_000,
  });

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (checkAccess && perms.isLoading) return null;

  const hasAccess =
    !checkAccess || perms.isError || Object.values(perms.data?.modules ?? {}).some((v) => v === true);

  if (!hasAccess) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div role="alert" className="max-w-md w-full rounded-xl border bg-card p-6 space-y-3 text-center">
          <h1 className="text-xl font-semibold text-foreground">Tu cuenta aún no tiene acceso</h1>
          <p className="text-sm text-muted-foreground">
            Iniciaste sesión como {user.email}. Pide al administrador del salón que te asigne las secciones que vas a usar.
          </p>
          <Button variant="outline" onClick={() => signOut(auth)}>
            Cerrar sesión
          </Button>
        </div>
      </main>
    );
  }

  return <Outlet />;
}
