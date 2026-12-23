import { initializeApp, getApps } from "firebase/app";
import { getMessaging, getToken, onMessage, isSupported } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyDwK5CJM5X5MwRWSpTTFjBoq5O6YuYGUYo",
  authDomain: "savoryops-notification.firebaseapp.com",
  projectId: "savoryops-notification",
  storageBucket: "savoryops-notification.firebasestorage.app",
  messagingSenderId: "166494710636",
  appId: "1:166494710636:web:dceb6ddbdbb326daf1e149"
};

// Initialize Firebase App singleton
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

let messagingInstance = null;

const getFirebaseMessaging = async () => {
  if (typeof window === "undefined") return null;
  const supported = await isSupported();
  if (!supported) {
    console.warn("[FCM] Firebase messaging is not supported in this browser environment.");
    return null;
  }
  if (!messagingInstance) {
    messagingInstance = getMessaging(app);
  }
  return messagingInstance;
};

/**
 * Request notification permission, register service worker, and send FCM token to backend.
 *
 * @param {string} token - Admin JWT token
 * @returns {Promise<string|null>} - FCM device token
 */
export const requestAdminNotificationPermission = async (token) => {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    console.warn("[FCM] Push notifications are not supported in this browser.");
    return null;
  }

  try {
    const messaging = await getFirebaseMessaging();
    if (!messaging) return null;

    // Request browser permission
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("[FCM] Notification permission denied or dismissed:", permission);
      return null;
    }

    // Register service worker explicitly for reliability
    const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
      scope: "/"
    });
    try {
      await registration.update();
    } catch {
      // Ignore
    }

    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || undefined;
    const tokenOptions = { serviceWorkerRegistration: registration };
    if (vapidKey) tokenOptions.vapidKey = vapidKey;

    const fcmToken = await getToken(messaging, tokenOptions);
    if (!fcmToken) {
      console.warn("[FCM] No registration token returned by Firebase.");
      return null;
    }

    // Check if this token was already saved in this browser session
    const lastSavedToken = localStorage.getItem("SAVORYOPS_ADMIN_FCM_TOKEN");
    if (lastSavedToken === fcmToken) {
      return fcmToken;
    }

    // Send token to backend
    const backendUrl = import.meta.env.VITE_BACKEND_URL;
    if (token && backendUrl) {
      const response = await fetch(`${backendUrl}/General/admin/save-fcm-token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "x-user": "admin"
        },
        body: JSON.stringify({
          fcmToken,
          device: "Web Browser"
        })
      });

      if (response.ok) {
        localStorage.setItem("SAVORYOPS_ADMIN_FCM_TOKEN", fcmToken);
        console.log("✅ Admin FCM token registered successfully with server.");
      } else {
        console.warn("[FCM] Failed to save token on backend:", response.status);
      }
    }

    return fcmToken;
  } catch (err) {
    console.error("[FCM] Error requesting notification permission:", err);
    return null;
  }
};

/**
 * Remove FCM token from backend upon logout.
 *
 * @param {string} token - Admin JWT token
 */
export const removeAdminFcmToken = async (token) => {
  const fcmToken = localStorage.getItem("SAVORYOPS_ADMIN_FCM_TOKEN");
  if (!fcmToken) return;

  const backendUrl = import.meta.env.VITE_BACKEND_URL;
  if (backendUrl) {
    try {
      const headers = {
        "Content-Type": "application/json",
        "x-user": "admin"
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      await fetch(`${backendUrl}/General/admin/remove-fcm-token`, {
        method: "POST",
        headers,
        body: JSON.stringify({ fcmToken })
      });
    } catch (err) {
      console.error("[FCM] Error removing admin FCM token:", err);
    } finally {
      localStorage.removeItem("SAVORYOPS_ADMIN_FCM_TOKEN");
    }
  }
};

let foregroundListenerRegistered = false;

/**
 * Setup foreground notification listener.
 *
 * @param {Function} [onReceive] - Optional custom handler
 */
export const setupForegroundNotificationListener = async (onReceive) => {
  const messaging = await getFirebaseMessaging();
  if (!messaging) return;

  if (foregroundListenerRegistered) {
    return;
  }
  foregroundListenerRegistered = true;

  onMessage(messaging, (payload) => {
    console.log("[FCM] Foreground notification received:", payload);
    const title = payload.notification?.title || payload.data?.title || "SavoryOps Notification";
    const body = payload.notification?.body || payload.data?.body || "";
    const icon = payload.notification?.icon || payload.data?.icon || "/logo.png";
    const tag = payload.data?.tag || payload.data?.type || `${title}_${body}`;

    // Show native desktop notification ONLY IF the current document is visible/focused!
    // When the tab is in the background or hidden, the Service Worker has ALREADY displayed it.
    if (document.visibilityState === "visible" && Notification.permission === "granted") {
      try {
        new Notification(title, { body, icon, tag });
      } catch (e) {
        console.warn("[FCM] Desktop notification error:", e);
      }
    }

    // Dispatch custom window event for in-app real-time notification list refresh
    try {
      window.dispatchEvent(new CustomEvent("savoryops_notification_received", { detail: payload }));
    } catch {
      // Ignore
    }

    if (typeof onReceive === "function") {
      onReceive(payload);
    }
  });
};