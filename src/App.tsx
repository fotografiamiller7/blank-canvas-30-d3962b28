import { useEffect, lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import { usePageTracking } from "./hooks/usePageTracking";
import { useAffiliateCapture } from "./hooks/useAffiliateCapture";
import { initPixel, trackPageView, ensureAffiliatePixel } from "@/lib/metaTracking";

// Lazy-loaded pages with error boundary handling
const lazyLoad = (importFn: () => Promise<any>) =>
  lazy(() => importFn().catch((error) => {
    console.warn("Error loading lazy route:", error);
    
    // Check if it's a chunk load error
    const isChunkError = error.message?.includes("chunk") || 
                        error.name === "ChunkLoadError" ||
                        error.message?.includes("Loading chunk");
                        
    if (navigator.onLine && isChunkError) {
      const now = Date.now();
      const lastReload = sessionStorage.getItem("last_chunk_reload");
      
      // Only reload if we haven't reloaded in the last 30 seconds to avoid loops
      if (!lastReload || now - parseInt(lastReload) > 30000) {
        sessionStorage.setItem("last_chunk_reload", now.toString());
        window.location.reload();
        return new Promise(() => {}); // Stop execution
      }
    }
    
    // If not a chunk error or we already reloaded recently, just try one more time
    // without a full page reload, or let it fail naturally
    return importFn();
  }));

const Index = lazyLoad(() => import("./pages/Index"));
const Auth = lazyLoad(() => import("./pages/Auth"));
const Dashboard = lazyLoad(() => import("./pages/Dashboard"));
const Admin = lazyLoad(() => import("./pages/Admin"));
const Affiliates = lazyLoad(() => import("./pages/Affiliates"));
const ResetPassword = lazyLoad(() => import("./pages/ResetPassword"));
const Support = lazyLoad(() => import("./pages/Support"));
const Recovery = lazyLoad(() => import("./pages/Recovery"));
const Campaign = lazyLoad(() => import("./pages/Campaign"));
const Reseller = lazyLoad(() => import("./pages/Reseller"));
const NotFound = lazyLoad(() => import("./pages/NotFound"));

// Route prefetch map — preload chunks on demand
const prefetchMap: Record<string, () => Promise<unknown>> = {
  "/dashboard": () => import("./pages/Dashboard"),
  "/auth": () => import("./pages/Auth"),
  "/admin": () => import("./pages/Admin"),
  "/affiliates": () => import("./pages/Affiliates"),
  "/support": () => import("./pages/Support"),
};

const prefetched = new Set<string>();

export const prefetchRoute = (path: string) => {
  if (prefetched.has(path)) return;
  const loader = prefetchMap[path];
  if (loader) {
    prefetched.add(path);
    loader();
  }
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

const PageTracker = () => {
  usePageTracking();
  useAffiliateCapture();
  const location = useLocation();
  useEffect(() => {
    initPixel();
    ensureAffiliatePixel();
  }, []);
  useEffect(() => {
    trackPageView();
    if (typeof window.gtag === "function") {
      window.gtag("config", "AW-17977446760", {
        page_path: location.pathname,
      });
    }
  }, [location.pathname]);
  return null;
};

const PageFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const App = () => (
  <HelmetProvider>
  <ThemeProvider attribute="class" defaultTheme="light" storageKey="nexus-theme">
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <PageTracker />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute requireAdmin><Admin /></ProtectedRoute>} />
              <Route path="/affiliates" element={<ProtectedRoute><Affiliates /></ProtectedRoute>} />
              <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
              <Route path="/reseller" element={<ProtectedRoute><Reseller /></ProtectedRoute>} />
              <Route path="/recovery" element={<Recovery />} />
              <Route path="/promo" element={<Campaign />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
  </HelmetProvider>
);

export default App;
