import { useCallback, useEffect, useState } from 'react';
import type { AuthSession, Garment, OutfitLog } from './types/closet';
import {
  getCachedGarments,
  getCachedOutfitLogs,
  replaceCachedGarments,
  replaceCachedOutfitLogs,
} from './lib/db';
import { api } from './lib/api';
import { AuthGate } from './components/AuthGate';
import { BottomNav, type AppTab } from './components/BottomNav';
import { ClosetView } from './components/ClosetView';
import { OutfitsView } from './components/OutfitsView';
import { LogView } from './components/LogView';
import { GarmentDetailSheet } from './components/GarmentDetailSheet';
import { AddGarmentSheet } from './components/AddGarmentSheet';
import { SimilarSearchSheet } from './components/SimilarSearchSheet';
import { StylistDrawer } from './components/StylistDrawer';

export function App() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('closet');
  const [garments, setGarments] = useState<Garment[]>([]);
  const [logs, setLogs] = useState<OutfitLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Interactive sheets & drawers
  const [selectedGarment, setSelectedGarment] = useState<Garment | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [similarOpen, setSimilarOpen] = useState(false);
  const [similarSource, setSimilarSource] = useState<Garment | null>(null);
  const [stylistOpen, setStylistOpen] = useState(false);
  const [lockedGarment, setLockedGarment] = useState<Garment | null>(null);

  const syncFromServer = useCallback(async () => {
    try {
      const [gRes, lRes] = await Promise.all([
        api.listGarments(),
        api.listOutfitLogs(),
      ]);
      setGarments(gRes.garments);
      setLogs(lRes.logs);
      await Promise.all([
        replaceCachedGarments(gRes.garments),
        replaceCachedOutfitLogs(lRes.logs),
      ]);
    } catch (err) {
      console.warn('Background sync skipped or failed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const checkSessionAndBoot = useCallback(async () => {
    // 1. Local-First: render IndexedDB immediately (< 100ms)
    const [cachedG, cachedL] = await Promise.all([
      getCachedGarments(),
      getCachedOutfitLogs(),
    ]);
    if (cachedG.length > 0) setGarments(cachedG);
    if (cachedL.length > 0) setLogs(cachedL);

    // 2. Verify session with BFF
    try {
      const s = await api.getSession();
      setSession(s);
      setAuthChecked(true);
      if (s.authenticated) {
        await syncFromServer();
      } else {
        setLoading(false);
      }
    } catch {
      // If /api is unreachable (e.g. pure offline PWA launch with cached data)
      setAuthChecked(true);
      setLoading(false);
    }
  }, [syncFromServer]);

  useEffect(() => {
    checkSessionAndBoot();
  }, [checkSessionAndBoot]);

  const handleCreatedGarment = (g: Garment) => {
    setGarments((prev) => [g, ...prev]);
  };

  const handleUpdatedGarment = (updated: Garment) => {
    setGarments((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
    setSelectedGarment(updated);
  };

  const handleDeletedGarment = (id: string) => {
    setGarments((prev) => prev.filter((g) => g.id !== id));
    if (lockedGarment?.id === id) setLockedGarment(null);
  };

  const handleLoggedOotd = (log: OutfitLog, garmentIds: string[]) => {
    setLogs((prev) => [log, ...prev]);
    const nowIso = new Date().toISOString();
    setGarments((prev) =>
      prev.map((g) =>
        garmentIds.includes(g.id)
          ? { ...g, wear_count: (g.wear_count || 0) + 1, last_worn_at: nowIso }
          : g
      )
    );
  };

  if (!authChecked) {
    return <div className="min-h-dvh bg-[#f5f4f2]" />;
  }

  if (session && !session.authenticated) {
    return (
      <AuthGate
        googleEnabled={session.authConfig.googleEnabled}
        pinEnabled={session.authConfig.pinEnabled}
        onSuccess={checkSessionAndBoot}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#f5f4f2] text-[#17161a]">
      {activeTab === 'closet' && (
        <ClosetView
          garments={garments}
          loading={loading}
          onSelectGarment={setSelectedGarment}
          onOpenStylist={() => setStylistOpen(true)}
          onOpenAdd={() => setAddOpen(true)}
        />
      )}

      {activeTab === 'outfits' && (
        <OutfitsView
          garments={garments}
          recentLogs={logs}
          lockedGarment={lockedGarment}
          onClearLockedGarment={() => setLockedGarment(null)}
          onSelectGarment={setSelectedGarment}
          onLockGarment={(g) => setLockedGarment(g)}
          onLoggedOotd={handleLoggedOotd}
        />
      )}

      {activeTab === 'log' && (
        <LogView
          garments={garments}
          logs={logs}
          onSelectGarment={setSelectedGarment}
          onLoggedOotd={handleLoggedOotd}
        />
      )}

      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onAddGarment={() => setAddOpen(true)}
        onFindSimilar={() => {
          setSimilarSource(null);
          setSimilarOpen(true);
        }}
      />

      <GarmentDetailSheet
        garment={selectedGarment}
        onClose={() => setSelectedGarment(null)}
        onUpdated={handleUpdatedGarment}
        onDeleted={handleDeletedGarment}
        onStyleWithItem={(g) => {
          setLockedGarment(g);
          setActiveTab('outfits');
        }}
        onFindSimilarToItem={(g) => {
          setSimilarSource(g);
          setSimilarOpen(true);
        }}
      />

      <AddGarmentSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={handleCreatedGarment}
      />

      <SimilarSearchSheet
        open={similarOpen}
        sourceGarment={similarSource}
        onClose={() => {
          setSimilarOpen(false);
          setSimilarSource(null);
        }}
        onSelectMatch={(g) => setSelectedGarment(g)}
      />

      <StylistDrawer
        open={stylistOpen}
        garments={garments}
        onClose={() => setStylistOpen(false)}
        onSelectGarment={(g) => setSelectedGarment(g)}
      />
    </div>
  );
}

export default App;
