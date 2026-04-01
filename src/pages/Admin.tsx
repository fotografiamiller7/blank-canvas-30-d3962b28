import { lazy, Suspense, useState, useEffect } from "react";
import SEOHead from "@/components/SEOHead";
import { 
  ArrowLeft, Zap, RefreshCw, Users, Key, CreditCard, Settings, 
  Upload, Eye, MessageSquare, Gift, DollarSign, BarChart3, 
  Mail, ChevronRight, LogOut, LayoutDashboard, Search,
  Bell, HelpCircle, User, CheckCircle2, AlertCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  SidebarProvider, Sidebar, SidebarContent, SidebarMenu, SidebarMenuItem,
  SidebarMenuButton, SidebarHeader, SidebarTrigger, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarGroupContent, SidebarSeparator, SidebarRail
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const lazyLoad = (importFn: () => Promise<any>) =>
  lazy(() => importFn().catch((error) => {
    console.warn("Error loading lazy tab:", error);
    
    const isChunkError = error.message?.includes("chunk") || 
                        error.name === "ChunkLoadError" ||
                        error.message?.includes("Loading chunk");
                        
    if (navigator.onLine && isChunkError) {
      const now = Date.now();
      const lastReload = sessionStorage.getItem("last_chunk_reload");
      
      if (!lastReload || now - parseInt(lastReload) > 30000) {
        sessionStorage.setItem("last_chunk_reload", now.toString());
        window.location.reload();
        return new Promise(() => {});
      }
    }
    return importFn();
  }));

const DashboardMetrics = lazyLoad(() => import("@/components/DashboardMetrics"));
const AdminUsersTab = lazyLoad(() => import("@/components/admin/AdminUsersTab"));
const AdminKeysTab = lazyLoad(() => import("@/components/admin/AdminKeysTab"));
const AdminPaymentsTab = lazyLoad(() => import("@/components/admin/AdminPaymentsTab"));
const AdminSettingsTab = lazyLoad(() => import("@/components/admin/AdminSettingsTab"));
const AdminAffiliatesTab = lazyLoad(() => import("@/components/admin/AdminAffiliatesTab"));
const AdminWithdrawalsTab = lazyLoad(() => import("@/components/admin/AdminWithdrawalsTab"));
const AdminExtensionTab = lazyLoad(() => import("@/components/admin/AdminExtensionTab"));
const ExtensionPreview = lazyLoad(() => import("@/components/ExtensionPreview"));
const AdminSupportTab = lazyLoad(() => import("@/components/admin/AdminSupportTab"));
const AdminEmailMarketingTab = lazyLoad(() => import("@/components/admin/AdminEmailMarketingTab"));

const menuSections = [
  {
    label: "Principal",
    items: [
      { key: "metrics", label: "Métricas", icon: BarChart3 },
    ],
  },
  {
    label: "Gestão",
    items: [
      { key: "users", label: "Usuários", icon: Users },
      { key: "keys", label: "Chaves", icon: Key },
      { key: "payments", label: "Pagamentos", icon: CreditCard },
      { key: "withdrawals", label: "Saques", icon: DollarSign },
    ],
  },
  {
    label: "Marketing",
    items: [
      { key: "affiliates", label: "Afiliados", icon: Gift },
      { key: "email_marketing", label: "Email Mkt", icon: Mail },
    ],
  },
  {
    label: "Sistema",
    items: [
      { key: "settings", label: "Config", icon: Settings },
      { key: "extension", label: "Extensão", icon: Upload },
      { key: "preview", label: "Preview", icon: Eye },
      { key: "support", label: "Suporte", icon: MessageSquare },
    ],
  },
];

const tabComponents: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  metrics: DashboardMetrics,
  users: AdminUsersTab,
  keys: AdminKeysTab,
  payments: AdminPaymentsTab,
  settings: AdminSettingsTab,
  affiliates: AdminAffiliatesTab,
  withdrawals: AdminWithdrawalsTab,
  extension: AdminExtensionTab,
  preview: ExtensionPreview,
  support: AdminSupportTab,
  email_marketing: AdminEmailMarketingTab,
};

const TabFallback = () => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-9 w-32" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
    <Skeleton className="h-[400px] w-full rounded-xl" />
  </div>
);

const Admin = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState("metrics");
  const [refreshKey, setRefreshKey] = useState(0);

  const ActiveComponent = tabComponents[activeTab];

  const getActiveTabLabel = () => {
    for (const section of menuSections) {
      const item = section.items.find((i) => i.key === activeTab);
      if (item) return item.label;
    }
    return "Admin";
  };

  return (
    <>
      <SEOHead title={`Admin: ${getActiveTabLabel()} — Nexxus PRO`} noindex />
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-background/95">
          <Sidebar collapsible="icon" className="border-r border-border/50 bg-card/50 backdrop-blur-sm">
            <SidebarHeader className="h-[60px] flex items-center px-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-primary" />
                </div>
                <div className="flex flex-col group-data-[collapsible=icon]:hidden">
                  <span className="text-sm font-bold leading-none text-foreground font-heading">Nexxus Admin</span>
                  <span className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wider font-medium">Dashboard PRO</span>
                </div>
              </div>
            </SidebarHeader>
            <SidebarContent className="px-3 py-4">
              {menuSections.map((section, idx) => (
                <SidebarGroup key={section.label} className={cn(idx > 0 && "mt-4")}>
                  <SidebarGroupLabel className="px-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50 mb-2 group-data-[collapsible=icon]:hidden">
                    {section.label}
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {section.items.map((item) => (
                        <SidebarMenuItem key={item.key}>
                          <SidebarMenuButton
                            isActive={activeTab === item.key}
                            onClick={() => setActiveTab(item.key)}
                            tooltip={item.label}
                            className={cn(
                              "transition-all duration-200 h-9 px-3 rounded-lg",
                              activeTab === item.key 
                                ? "bg-primary/10 text-primary hover:bg-primary/15" 
                                : "hover:bg-accent/50 text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <item.icon className={cn("w-4 h-4", activeTab === item.key ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                            <span className="font-medium">{item.label}</span>
                            {activeTab === item.key && (
                              <motion.div
                                layoutId="active-indicator"
                                className="ml-auto w-1 h-1 rounded-full bg-primary group-data-[collapsible=icon]:hidden"
                              />
                            )}
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              ))}
            </SidebarContent>
            
            <SidebarFooter className="p-4 border-t border-border/40">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-[10px] text-muted-foreground uppercase tracking-widest font-bold px-2 group-data-[collapsible=icon]:hidden">
                  <span>Versão</span>
                  <span>v2.1.0</span>
                </div>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 w-full p-2 hover:bg-accent/50 rounded-lg transition-all group-data-[collapsible=icon]:justify-center">
                      <Avatar className="w-6 h-6 border border-border/50">
                        <AvatarImage src={user?.user_metadata?.avatar_url} />
                        <AvatarFallback className="bg-primary/5 text-primary text-[10px]">
                          <User className="w-3 h-3" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden text-left overflow-hidden">
                        <span className="text-xs font-semibold truncate w-full text-foreground">{user?.email?.split('@')[0]}</span>
                        <span className="text-[10px] text-muted-foreground">Administrador</span>
                      </div>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent side="right" align="end" className="w-56 mb-2">
                    <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate("/dashboard")}>
                      <LayoutDashboard className="w-4 h-4 mr-2" />
                      Dashboard Principal
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/settings")}>
                      <Settings className="w-4 h-4 mr-2" />
                      Configurações
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => signOut()} className="text-destructive focus:text-destructive">
                      <LogOut className="w-4 h-4 mr-2" />
                      Sair da Conta
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </SidebarFooter>
            <SidebarRail />
          </Sidebar>

          <div className="flex-1 flex flex-col min-w-0">
            <header className="sticky top-0 z-30 h-[60px] border-b border-border/50 bg-background/80 backdrop-blur-md px-4 md:px-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="h-8 w-8 text-muted-foreground hover:text-foreground" />
                <div className="hidden md:flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground/60">Admin</span>
                  <ChevronRight className="w-3 h-3 text-muted-foreground/40" />
                  <span className="font-semibold text-foreground tracking-tight">{getActiveTabLabel()}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 md:gap-4">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-green-500/10 rounded-full border border-green-500/20">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] font-bold text-green-600 uppercase tracking-widest">Sistemas OK</span>
                </div>

                <div className="h-4 w-px bg-border/60 mx-1 hidden sm:block" />

                <button
                  onClick={() => setRefreshKey((k) => k + 1)}
                  className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-full transition-all"
                  title="Atualizar Dados"
                >
                  <RefreshCw className={cn("w-4.5 h-4.5 transition-transform duration-500", refreshKey > 0 && "rotate-180")} />
                </button>

                <button
                  onClick={() => navigate("/dashboard")}
                  className="flex items-center gap-2 bg-primary/5 hover:bg-primary/10 text-primary border border-primary/20 px-4 py-1.5 rounded-full transition-all text-xs font-bold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Voltar ao Dashboard</span>
                </button>
              </div>
            </header>

            <main className="flex-1 overflow-x-hidden p-4 md:p-8 max-w-7xl mx-auto w-full">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeTab}-${refreshKey}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                >
                  <Suspense fallback={<TabFallback />}>
                    {ActiveComponent && <ActiveComponent />}
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </>
  );
};

export default Admin;