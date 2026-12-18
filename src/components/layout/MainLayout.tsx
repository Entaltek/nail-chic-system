import { ReactNode, useEffect, useRef, useState } from "react";
import { AppSidebar } from "./AppSidebar";
import { BottomNav } from "./BottomNav";
import { SimulationBanner } from "./SimulationBanner";
import { useUserStore } from "@/stores/userStore";

interface MainLayoutProps {
  children: ReactNode;
}

const isMobile = () => typeof window !== "undefined" && window.innerWidth < 768;

export function MainLayout({ children }: MainLayoutProps) {
  const simulatingAs = useUserStore((s) => s.simulatingAs);
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Si la pantalla crece a escritorio con el menú abierto, se cierra.
  useEffect(() => {
    const onResize = () => { if (!isMobile()) setMenuOpen(false); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Con el menú abierto en celular, el resto queda inerte; al cerrar, el foco vuelve a "Más".
  useEffect(() => {
    const inert = menuOpen && isMobile();
    for (const el of [mainRef.current, navRef.current]) {
      if (el) (el as HTMLElement & { inert: boolean }).inert = inert;
    }
    if (!menuOpen && wasOpen.current) moreRef.current?.focus();
    wasOpen.current = menuOpen;
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-background">
      <SimulationBanner />
      <AppSidebar open={menuOpen} onOpenChange={setMenuOpen} />
      <main ref={mainRef} className={cn("md:ml-64 min-h-screen", simulatingAs && "pt-10")}>
        <div className="p-4 md:p-8 pt-6 md:pt-8 pb-28 md:pb-8">
          {children}
        </div>
      </main>
      <BottomNav ref={navRef} moreRef={moreRef} onMore={() => setMenuOpen(true)} moreOpen={menuOpen} />
    </div>
  );
}

function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
