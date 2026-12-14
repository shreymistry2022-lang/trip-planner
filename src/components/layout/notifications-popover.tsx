"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { loadStore, updateStore } from "@/lib/local-store";
import type { NotificationItem } from "@/types/database";

export function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);

  useEffect(() => {
    const store = loadStore();
    setItems(store.notifications);
  }, [open]);

  const unreadCount = items.filter((n) => !n.is_read).length;

  function markAllRead() {
    const next = updateStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
    }));
    setItems(next.notifications);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-white text-text-primary hover:bg-bg-primary cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D18A70] px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
              <span className="text-sm font-semibold text-text-primary">
                Notifications
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent-primary hover:underline cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[#E7EAE8]">
              {items.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-text-secondary">
                  You&apos;re all caught up. No notifications yet.
                </p>
              ) : (
                items.map((n) => (
                  <div
                    key={n.id}
                    className={`px-4 py-3 text-sm ${
                      n.is_read ? "bg-white" : "bg-accent-soft/40"
                    }`}
                  >
                    <p className="font-medium text-text-primary">{n.title}</p>
                    <p className="mt-0.5 text-xs text-text-secondary">{n.message}</p>
                    {n.link_url && (
                      <Link
                        href={n.link_url}
                        onClick={() => setOpen(false)}
                        className="mt-1 inline-block text-xs font-medium text-accent-primary hover:underline"
                      >
                        View details →
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
