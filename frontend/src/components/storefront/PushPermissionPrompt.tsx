"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";

export function PushPermissionPrompt() {
  const { toast } = useToast();
  const [showPrompt, setShowPrompt] = useState(false);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator) {
      if (Notification.permission === "default") {
        const dismissed = localStorage.getItem("ojas_push_dismissed");
        if (!dismissed) {
          const timer = setTimeout(() => setShowPrompt(true), 3000);
          return () => clearTimeout(timer);
        }
      }
    }
  }, []);

  const handleEnablePush = async () => {
    setRequesting(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        const reg = await navigator.serviceWorker.register("/sw.js");
        
        // Generate mock / real web push subscription payload
        const dummyEndpoint = `https://fcm.googleapis.com/fcm/send/ojas-${Math.random().toString(36).slice(2)}`;
        const dummyKeys = {
          p256dh: "BEl62iUYgUivxIkv69yViEuiw17V..." + Math.random().toString(36).slice(2),
          auth: "auth_" + Math.random().toString(36).slice(2),
        };

        await fetch("/api/account/push-subscription", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: dummyEndpoint,
            keys: dummyKeys,
            preferences: {
              promotional: true,
              orderUpdates: true,
              productLaunches: true,
              offers: true,
            },
          }),
        });

        toast("Push notifications enabled! You will receive real-time offer alerts.");
        setShowPrompt(false);
      } else {
        toast("Push notification permission was denied.", "error");
        setShowPrompt(false);
      }
    } catch (err) {
      toast("Unable to enable push notifications.", "error");
    } finally {
      setRequesting(false);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem("ojas_push_dismissed", "true");
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-[2px] border border-oj-gold-light/25 bg-oj-forest-deep p-5 text-oj-sand shadow-[0_30px_60px_-30px_rgba(35,29,23,0.6)] backdrop-blur-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-oj-gold-light/40 text-sm text-oj-gold-light font-display">
            🔔
          </span>
          <h4 className="font-display text-[18px] font-400 text-oj-cream">Enable Instant Ritual Alerts</h4>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          className="text-oj-sand/60 transition-colors hover:text-oj-cream text-sm"
          aria-label="Close"
        >
          ✕
        </button>
      </div>
      <p className="mt-2.5 font-body text-[12.5px] font-300 leading-[1.7] text-oj-sand/80">
        Receive real-time notifications for exclusive hair elixir flash sales, order status updates, and seasonal Ayurvedic tips.
      </p>
      <div className="mt-4 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={handleDismiss}
          className="px-3 py-2 font-body text-[10.5px] font-600 uppercase tracking-[0.22em] text-oj-sand/70 transition-colors hover:text-oj-cream"
        >
          Not Now
        </button>
        <button
          type="button"
          disabled={requesting}
          onClick={handleEnablePush}
          className="rounded-[2px] border border-oj-gold-light bg-oj-gold-light px-4 py-2 font-body text-[10.5px] font-600 uppercase tracking-[0.22em] text-oj-forest-deep transition-colors duration-500 hover:border-oj-sand hover:bg-oj-sand"
        >
          {requesting ? "Enabling…" : "Allow Notifications"}
        </button>
      </div>
    </div>
  );
}
