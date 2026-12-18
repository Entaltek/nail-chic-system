import { useEffect, useRef, useState } from "react";
import { signOut } from "firebase/auth";
import { auth, DEMO_MODE } from "@/config/firebaseConfig";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Timer,
  Package,
  Settings2,
  X,
  Palette,
  BarChart3,
  MenuSquare,
  DollarSign,
  FolderOpen,
  Users,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/useTheme";
import { useUserStore, selectActivePermissions, isModuleAllowed, type AppModuleId } from "@/stores/userStore";
import logoEntaltek from "@/assets/logo_entaltek.png";

const navItems: { title: string; url: string; icon: typeof LayoutDashboard; moduleId: AppModuleId }[] = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard, moduleId: "dashboard" },
  { title: "Servicio en Curso", url: "/servicio", icon: Timer, moduleId: "servicio" },
  { title: "Menú Servicios", url: "/menu-servicios", icon: MenuSquare, moduleId: "menu-servicios" },
  { title: "Inventario", url: "/inventario", icon: Package, moduleId: "inventario" },
  { title: "Categorías", url: "/gestion-categorias", icon: FolderOpen, moduleId: "categorias" },
  { title: "Extras y Arte", url: "/extras", icon: Palette, moduleId: "extras" },
  { title: "Catálogo Diseños", url: "/catalogo", icon: Palette, moduleId: "catalogo" },
  { title: "Reportes", url: "/reportes", icon: BarChart3, moduleId: "reportes" },
  { title: "Clientes", url: "/clientes", icon: Users, moduleId: "clientes" },
  { title: "Costos y Gastos", url: "/costos-gastos", icon: DollarSign, moduleId: "costos-gastos" },
  { title: "Configuración", url: "/configuracion", icon: Settings2, moduleId: "configuracion" },
];

interface AppSidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AppSidebar({ open: isOpen, onOpenChange: setIsOpen }: AppSidebarProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsOpen(false); };
    document.addEventListener("keydown", onKey);
    // El panel recibe foco al terminar su animación de entrada (300 ms).
    const id = isMobile ? window.setTimeout(() => closeRef.current?.focus(), 320) : undefined;
    return () => { document.removeEventListener("keydown", onKey); if (id) window.clearTimeout(id); };
  }, [isOpen, isMobile, setIsOpen]);
  const location = useLocation();
  const navigate = useNavigate();
  const { theme } = useTheme();

  const visibleItems = navItems; // ← muestra todo sin filtrar

  const handleLogout = async () => {
    // Antes solo cambiaba de página y la sesión de Firebase seguía abierta.
    if (!DEMO_MODE) await signOut(auth);
    navigate("/login");
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-foreground/20 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Menú principal"
        role={isOpen && isMobile ? "dialog" : undefined}
        aria-modal={isOpen && isMobile ? true : undefined}
        className={cn(
          "fixed left-0 top-0 z-40 h-screen w-64 gradient-sidebar transition-transform duration-300 ease-in-out md:translate-x-0 md:visible",
          isOpen ? "translate-x-0" : "-translate-x-full invisible"
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex items-center gap-3 px-6 py-6 border-b border-sidebar-border">
            <Button
              ref={closeRef}
              variant="ghost"
              size="icon"
              aria-label="Cerrar menú"
              className="md:hidden order-last ml-auto text-sidebar-foreground hover:bg-sidebar-accent"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
            {theme === 'corporate' ? (
              <img src={logoEntaltek} alt="Entaltek" className="h-10 w-10 object-contain" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-button">
                <span className="text-lg">💅</span>
              </div>
            )}
            <div>
              <h1 className="text-lg font-bold text-sidebar-foreground tracking-tight">
                Entaltek
              </h1>
              <p className="text-xs text-sidebar-foreground/70">
                {theme === 'corporate' ? 'Business Suite' : 'Nail Studio'}
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {visibleItems.map((item) => {
              const isActive = location.pathname === item.url;
              return (
                <Link
                  key={item.title}
                  to={item.url}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-button"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="px-4 py-4 border-t border-sidebar-border space-y-3">
            {DEMO_MODE ? (
              <p className="px-4 py-2 text-xs text-sidebar-foreground/70">Modo demo · datos ficticios</p>
            ) : (
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all duration-200"
            >
              <LogOut className="h-5 w-5" />
              <span>Cerrar sesión</span>
            </button>
            )}
            <p className="text-xs text-sidebar-foreground/50 text-center">
              © 2025 Entaltek
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
