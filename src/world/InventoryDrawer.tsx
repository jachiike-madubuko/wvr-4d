"use client";

import { useEffect } from "react";
import { CollectibleSvg } from "./components/CollectibleSvg";
import {
  COLLECTIBLE_TILES,
  countEquippedSlots,
  itemKey,
  loadoutFromInventory,
  SLOT_LABEL,
  SLOTS,
} from "./inventory";
import type { InventoryItemRecord } from "./types";

interface InventoryDrawerProps {
  inventory: readonly InventoryItemRecord[];
  showingBack: boolean;
  flushTop?: boolean;
  onToggleSpin: () => void;
  onToggleEquip: (itemId: string, variant: string) => void;
  onUnequipAll: () => void;
  onClose: () => void;
}

/**
 * Slide-over 5-Slot Trophy Bag Drawer.
 * Uses a clean solid translucent surface (zero CSS backdrop-filter over active WebGL)
 * and lets the student watch their live 3D avatar swap procedural gear in real time.
 */
export function InventoryDrawer({
  inventory,
  showingBack,
  flushTop = false,
  onToggleSpin,
  onToggleEquip,
  onUnequipAll,
  onClose,
}: InventoryDrawerProps) {
  const loadout = loadoutFromInventory(inventory);
  const equippedCount = countEquippedSlots(loadout);
  const ownedCount = inventory.length;

  const ownedMap = new Map<string, InventoryItemRecord>();
  for (const rec of inventory) {
    ownedMap.set(itemKey(rec.itemId, rec.variant), rec);
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <aside
      role="dialog"
      aria-label="Trophy Bag"
      data-testid="trophy-bag-drawer"
      className={`pointer-events-auto absolute bottom-0 right-0 ${
        flushTop ? "top-0" : "top-[68px]"
      } z-30 flex w-[370px] max-w-[92vw] flex-col border-l border-white/12 text-white shadow-2xl`}
      style={{ backgroundColor: "rgba(18, 22, 34, 0.96)" }}
    >
      {/* Drawer Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-white">
            Trophy Bag
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-300 tabular-nums">
            {equippedCount}/5 equipped · {ownedCount} owned · Only one per slot.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Trophy Bag"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          ✕
        </button>
      </div>

      {/* Live 3D Avatar Preview Controls Row */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-5 py-2.5">
        <button
          type="button"
          onClick={onToggleSpin}
          data-testid="toggle-avatar-spin"
          className="rounded-full px-3 py-1.5 text-xs font-bold text-sky-200 transition-colors hover:bg-sky-500/20"
          style={{
            backgroundColor: "rgba(56, 189, 248, 0.14)",
            border: "1px solid rgba(56, 189, 248, 0.32)",
          }}
        >
          {showingBack ? "↺ Face Front" : "↺ Peek at Back Cape"}
        </button>

        <button
          type="button"
          disabled={equippedCount === 0}
          onClick={onUnequipAll}
          data-testid="unequip-all-btn"
          className="rounded-full px-3 py-1.5 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          style={{ border: "1px solid rgba(255,255,255,0.14)" }}
        >
          Unequip all
        </button>
      </div>

      {/* Scrollable 5-Slot Catalog */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className="flex flex-col gap-5">
          {SLOTS.map((slot) => {
            const slotTiles = COLLECTIBLE_TILES.filter((t) => t.slot === slot);
            const slotOwnedCount = slotTiles.filter((t) => ownedMap.has(t.key)).length;
            const slotEquippedCount = loadout[slot] ? 1 : 0;

            return (
              <section key={slot} aria-label={SLOT_LABEL[slot]}>
                <div className="mb-2 flex items-baseline justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-200">
                    {SLOT_LABEL[slot]}
                  </h3>
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                    {slotOwnedCount > 0
                      ? `${slotOwnedCount} owned · ${slotEquippedCount} equipped`
                      : "none owned yet"}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {slotTiles.map((tile) => {
                    const ownedRecord = ownedMap.get(tile.key);
                    const isOwned = Boolean(ownedRecord);
                    const isEquipped = Boolean(ownedRecord?.equipped);

                    return (
                      <button
                        key={tile.key}
                        type="button"
                        disabled={!isOwned}
                        data-testid={`gear-tile-${tile.itemId}${tile.variant ? `-${tile.variant}` : ""}`}
                        onClick={() => {
                          if (!isOwned) return;
                          onToggleEquip(tile.itemId, tile.variant);
                        }}
                        className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors ${
                          isOwned
                            ? "cursor-pointer hover:bg-white/[0.08]"
                            : "cursor-not-allowed border border-dashed border-white/12 opacity-65"
                        }`}
                        style={{
                          backgroundColor: isEquipped
                            ? "rgba(88, 182, 250, 0.14)"
                            : isOwned
                              ? "rgba(255, 255, 255, 0.045)"
                              : "rgba(255, 255, 255, 0.015)",
                          border: isEquipped
                            ? "1.5px solid #58b6fa"
                            : isOwned
                              ? "1px solid rgba(255, 255, 255, 0.1)"
                              : undefined,
                        }}
                      >
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: isEquipped
                              ? "rgba(88, 182, 250, 0.18)"
                              : "rgba(10, 14, 24, 0.72)",
                          }}
                        >
                          <CollectibleSvg
                            itemId={tile.itemId}
                            variant={tile.variant}
                            size={40}
                            locked={!isOwned}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`truncate text-sm font-bold ${
                                isOwned ? "text-white" : "text-slate-400"
                              }`}
                            >
                              {tile.displayName}
                            </span>

                            <span
                              className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                              style={{
                                backgroundColor: isEquipped
                                  ? "#58b6fa"
                                  : isOwned
                                    ? "rgba(255, 255, 255, 0.1)"
                                    : "rgba(255, 255, 255, 0.05)",
                                color: isEquipped
                                  ? "#041628"
                                  : isOwned
                                    ? "#e2e8f0"
                                    : "#94a3b8",
                              }}
                            >
                              {isEquipped ? "Equipped" : isOwned ? "Equip" : "Locked"}
                            </span>
                          </div>

                          {/* Mnemonic shown ONLY when owned/equipped; hidden when locked */}
                          {isOwned ? (
                            <p className="mt-0.5 text-xs leading-snug text-slate-300">
                              {ownedRecord?.recallNote ?? tile.mnemonic}
                            </p>
                          ) : (
                            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                              Finish a lesson stop to unlock this 3D gear.
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
