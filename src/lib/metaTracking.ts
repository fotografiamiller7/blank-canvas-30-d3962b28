// Meta Pixel & Conversions API Tracking Layer
// Handles client-side pixel + server-side CAPI with deduplication

const DEFAULT_PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID || '';

// Get active pixel: affiliate pixel takes priority
const getActivePixelId = (): string => {
  return localStorage.getItem('affiliate_pixel_id') || DEFAULT_PIXEL_ID;
};

// Consent helpers (kept for API compatibility but pixel now loads automatically)
export const hasConsent = (): boolean => true;
export const grantConsent = () => { initPixel(); };
export const revokeConsent = () => {};

// Generate unique event ID for deduplication
const generateEventId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
};

// Get fbp cookie
const getFbp = (): string | null => {
  const match = document.cookie.match(/(?:^|;\s*)_fbp=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
};

// Get fbc from URL or cookie
const getFbc = (): string | null => {
  const urlParams = new URLSearchParams(window.location.search);
  const fbclid = urlParams.get('fbclid');
  if (fbclid) {
    return `fb.1.${Date.now()}.${fbclid}`;
  }
  const match = document.cookie.match(/(?:^|;\s*)_fbc=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
};

// Initialize Meta Pixel
export const initPixel = () => {
  if (typeof window === 'undefined') return;

  const pixelId = getActivePixelId();
  if (!pixelId) return;

  // If pixel already loaded with a different ID, re-init
  if ((window as any).fbq) {
    (window as any).fbq('init', pixelId);
    (window as any).fbq('track', 'PageView');
    return;
  }

  /* eslint-disable */
  (function(f: any, b: any, e: any, v: any, n?: any, t?: any, s?: any) {
    if (f.fbq) return;
    n = f.fbq = function() {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */

  (window as any).fbq('init', pixelId);
  (window as any).fbq('track', 'PageView');
};

// Send event to CAPI via edge function
const sendToCAPI = async (
  eventName: string,
  eventId: string,
  eventData?: Record<string, any>,
  userData?: { email?: string; phone?: string }
) => {
  try {
    const activePixelId = getActivePixelId();
    const isAffiliatePixel = !!localStorage.getItem('affiliate_pixel_id');

    // CAPI only works for default pixel (requires access token)
    if (isAffiliatePixel) return;

    const { supabase } = await import('@/integrations/supabase/client');

    const payload: Record<string, any> = {
      event_name: eventName,
      event_id: eventId,
      event_source_url: window.location.href,
      fbp: getFbp(),
      fbc: getFbc(),
      user_agent: navigator.userAgent,
      ...eventData,
    };

    if (userData?.email) payload.email = userData.email;
    if (userData?.phone) payload.phone = userData.phone;

    await supabase.functions.invoke('meta-capi', { body: payload });
  } catch (err) {
    console.warn('[Meta CAPI] Failed to send event:', err);
  }
};

// Main tracking function
export const trackEvent = (
  eventName: string,
  eventData?: Record<string, any>,
  userData?: { email?: string; phone?: string }
) => {
  const eventId = generateEventId();

  // Client-side pixel
  if ((window as any).fbq) {
    if (eventData) {
      (window as any).fbq('track', eventName, eventData, { eventID: eventId });
    } else {
      (window as any).fbq('track', eventName, {}, { eventID: eventId });
    }
  }

  // Server-side CAPI (fire and forget, only for default pixel)
  sendToCAPI(eventName, eventId, eventData, userData);
};

// Ensure affiliate pixel is resolved even after navigation (fixes race condition)
export const ensureAffiliatePixel = async () => {
  const ref = localStorage.getItem('affiliate_ref');
  const existingPixel = localStorage.getItem('affiliate_pixel_id');
  if (!ref || existingPixel) return;

  try {
    const { supabase } = await import('@/integrations/supabase/client');
    const { data } = await supabase.functions.invoke('resolve-affiliate-pixel', {
      body: { affiliate_code: ref },
    });
    if (data?.pixel_id) {
      localStorage.setItem('affiliate_pixel_id', data.pixel_id);
      initPixel();
    }
  } catch {
    // silently fail
  }
};

// Convenience functions for standard events
export const trackPageView = () => trackEvent('PageView');
export const trackViewContent = (data?: Record<string, any>) => trackEvent('ViewContent', data);
export const trackLead = (userData?: { email?: string; phone?: string }) => trackEvent('Lead', undefined, userData);
export const trackCompleteRegistration = (userData?: { email?: string; phone?: string }) =>
  trackEvent('CompleteRegistration', undefined, userData);
export const trackAddToCart = (data?: { value?: number; currency?: string; content_name?: string }) =>
  trackEvent('AddToCart', data);
export const trackInitiateCheckout = (data?: { value?: number; currency?: string }) =>
  trackEvent('InitiateCheckout', data);
export const trackPurchase = (data: { value: number; currency: string; content_name?: string }) =>
  trackEvent('Purchase', data);
