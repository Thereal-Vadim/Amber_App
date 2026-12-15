"use client";

import { useEffect, useRef } from "react";
import { getToken } from "firebase/messaging";
import { profileFromUser, listenAuth } from "@/lib/auth";
import { getFirebaseMessaging } from "@/lib/firebase";
import {
  fetchEventRecord,
  pushEventFields,
  updateMemberFields,
  saveDeviceToken,
  subscribeActivity,
  subscribeEvent,
  subscribeUserMemberships,
} from "@/lib/eventsApi";
import { showNotification } from "@/notifications";
import { useEmbersStore } from "@/store/useEmbersStore";

export function FirebaseBridge() {
  const eventUnsubs = useRef<Array<() => void>>([]);
  const activitySince = useRef(Date.now());

  useEffect(() => {
    let stopMemberships: (() => void) | undefined;
    const stopAuth = listenAuth(async (user) => {
      eventUnsubs.current.forEach((stop) => stop());
      eventUnsubs.current = [];
      stopMemberships?.();
      stopMemberships = undefined;

      const store = useEmbersStore.getState();
      if (!user) {
        store.setCurrentUser(null);
        store.setAuthReady(true);
        if (store.screen !== "auth") store.clearSession();
        else store.replaceEvents([]);
        return;
      }

      const profile = profileFromUser(user);
      store.setCurrentUser(profile);
      store.setAuthReady(true);
      if (store.screen === "auth") store.setScreen("hub");
      const pendingCode = typeof window !== "undefined" ? window.sessionStorage.getItem("amber_pending_join_code") : null;
      if (pendingCode) {
        window.sessionStorage.removeItem("amber_pending_join_code");
        void useEmbersStore.getState().joinEventRemote(pendingCode);
      }

      stopMemberships = subscribeUserMemberships(user.uid, (ids) => {
        eventUnsubs.current.forEach((stop) => stop());
        eventUnsubs.current = [];
        if (!ids.length) {
          useEmbersStore.getState().replaceEvents([]);
          return;
        }
        for (const eventId of ids) {
          eventUnsubs.current.push(
            subscribeEvent(eventId, user.uid, (record) => {
              useEmbersStore.getState().upsertRemoteEvent(record);
            }),
          );
          eventUnsubs.current.push(
            subscribeActivity(eventId, activitySince.current, (item) => {
              const state = useEmbersStore.getState();
              if (item.actorId === state.currentUser?.uid) return;
              if (!state.accountPrefs.notifications || !state.accountPrefs.notifyChanges) return;
              void showNotification("Изменение в событии", item.text);
            }),
          );
        }
        void Promise.all(ids.map((id) => fetchEventRecord(id, user.uid))).then((records) => {
          const list = records.filter(Boolean) as NonNullable<(typeof records)[number]>[];
          const active = useEmbersStore.getState().activeEventId;
          if (list.length) useEmbersStore.getState().replaceEvents(list, active || list[0]?.id);
        });
      });

      void (async () => {
        try {
          const messaging = await getFirebaseMessaging();
          const vapid = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
          if (!messaging || !vapid) return;
          await navigator.serviceWorker?.register("/sw.js");
          const registration = await navigator.serviceWorker.ready;
          const token = await getToken(messaging, { vapidKey: vapid, serviceWorkerRegistration: registration });
          if (token) await saveDeviceToken(user.uid, token);
        } catch {
          /* FCM optional until VAPID is set */
        }
      })();
    });

    return () => {
      stopAuth();
      stopMemberships?.();
      eventUnsubs.current.forEach((stop) => stop());
      eventUnsubs.current = [];
    };
  }, []);


  const editingEventId = useEmbersStore((s) => s.editingEventId);
  const currentUser = useEmbersStore((s) => s.currentUser);

  useEffect(() => {
    if (!editingEventId || !currentUser?.uid) return;
    const renew = () => {
      void pushEventFields(editingEventId, {
        editingLock: {
          uid: currentUser.uid,
          name: currentUser.name || "Организатор",
          expiresAt: Date.now() + 10 * 60 * 1000,
        },
      }).catch(() => undefined);
    };
    const timer = window.setInterval(renew, 2 * 60 * 1000);
    const release = () => {
      void pushEventFields(editingEventId, { editingLock: null }).catch(() => undefined);
    };
    window.addEventListener("pagehide", release);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", release);
    };
  }, [editingEventId, currentUser]);


  const activeEventId = useEmbersStore((s) => s.activeEventId);
  const activeEvent = useEmbersStore((s) => s.events.find((e) => e.id === s.activeEventId));
  const shareLocation = activeEvent?.shareLocation ?? false;

  useEffect(() => {
    if (!currentUser?.uid || !activeEventId || !activeEvent || !shareLocation) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    let lastSentAt = 0;
    let lastLat: number | null = null;
    let lastLng: number | null = null;
    const movedMeters = (lat1: number, lng1: number, lat2: number, lng2: number) => {
      const dLat = (lat1 - lat2) * 111320;
      const dLng = (lng1 - lng2) * 111320 * Math.cos(((lat1 + lat2) / 2) * Math.PI / 180);
      return Math.hypot(dLat, dLng);
    };
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        const dist = lastLat !== null && lastLng !== null ? movedMeters(lastLat, lastLng, nextLat, nextLng) : Infinity;
        if (now - lastSentAt < 12000 && dist < 12) return;
        lastSentAt = now;
        lastLat = nextLat;
        lastLng = nextLng;
        void updateMemberFields(activeEventId, currentUser.uid, {
          shareLocation: true,
          liveLat: nextLat,
          liveLng: nextLng,
          locationUpdatedAt: now,
        }).catch(() => undefined);
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [currentUser, activeEventId, activeEvent, shareLocation]);

  return null;
}
