"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";

const mobileRoutes: Record<string, string> = {
  "/": "home",
  "/inventory": "inventory",
  "/sales": "sales",
};

const attemptStorageKey = "myinventory.mobile-app-launch-attempted";
const androidPackage = "com.yahya93551.myinventory";

function isMobileDevice() {
  const userAgent = navigator.userAgent;
  return /Android|iPhone|iPad|iPod/i.test(userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export default function MobileAppAutoLaunch() {
  const pathname = usePathname();

  useEffect(() => {
    const mobileRoute = mobileRoutes[pathname];
    if (!mobileRoute || !isMobileDevice()) return;
    if (
      window.matchMedia("(display-mode: standalone)").matches
      || ("standalone" in navigator && navigator.standalone === true)
    ) return;

    try {
      if (window.sessionStorage.getItem(attemptStorageKey)) return;
    } catch (error) {
      console.warn("[MOBILE APP LINK] Could not record the launch attempt:", error);
      return;
    }

    let active = true;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        console.warn("[MOBILE APP LINK] Could not verify the web session:", error);
        return;
      }
      if (!data.session) return;

      try {
        if (window.sessionStorage.getItem(attemptStorageKey)) return;
        window.sessionStorage.setItem(attemptStorageKey, "true");
      } catch (storageError) {
        console.warn("[MOBILE APP LINK] Could not record the launch attempt:", storageError);
        return;
      }

      const appUrl = `inventorymobile://${mobileRoute}`;
      if (/Android/i.test(navigator.userAgent)) {
        const fallbackUrl = encodeURIComponent(window.location.href);
        const intentUrl = `intent://${mobileRoute}#Intent;scheme=inventorymobile;package=${androidPackage};S.browser_fallback_url=${fallbackUrl};end`;
        window.location.assign(intentUrl);
        return;
      }

      const frame = document.createElement("iframe");
      frame.setAttribute("aria-hidden", "true");
      frame.tabIndex = -1;
      frame.style.display = "none";
      frame.src = appUrl;
      document.body.appendChild(frame);

      window.setTimeout(() => frame.remove(), 1500);
    }).catch((error: unknown) => {
      if (active) {
        console.warn("[MOBILE APP LINK] Could not check the web session:", error);
      }
    });

    return () => {
      active = false;
    };
  }, [pathname]);

  return null;
}
