import React, { useState } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import type { VenueId } from '../types/santai';

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const {
    route,
    navigate,
    activeVenueId,
    setActiveVenueId,
    activeVenue,
    safeThreshold,
    setSafeThreshold,
    updateZoneMax,
    currentUser,
    activeRole,
    isManager,
    setActiveRole,
    logoutToAuth,
    seedDummyDatabase,
  } = useSantaiSie();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<'venue' | 'settings' | null>(null);
  const [dummyFeedback, setDummyFeedback] = useState('');

  const handleSeedDummy = () => {
    const res = seedDummyDatabase();
    setDummyFeedback(res.message);
  };

  const displayName = currentUser?.name ?? (activeRole === 'staff' ? 'Sinta Dewi' : 'Raka Pratama');
  const displayRole =
    activeRole === 'staff' ? 'Panitia / Staff (On-ground)' : 'Manager / Event Organizer';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'SS';

  const handleNav = (target: 'capacity' | 'venue-diagram' | 'crowd-queue' | 'staff') => {
    setMobileOpen(false);
    navigate(target);
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased flex flex-col lg:flex-row">
      {/* Mobile Header (lg:hidden) */}
      <header className="lg:hidden sticky top-0 z-40 bg-light-surface border-b border-light-outline-variant px-gutter-md h-16 flex items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="flex items-center gap-gutter-sm"
        >
          <span
            className="w-8 h-8 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-title-md"
            aria-hidden="true"
          >
            S
          </span>
          <span className="font-headline text-title-lg text-light-on-surface">Santai Sie!</span>
        </button>
        <button
          type="button"
          aria-label="Buka menu navigasi"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((o) => !o)}
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            {mobileOpen ? 'close' : 'menu'}
          </span>
        </button>
      </header>

      {/* Unified Persistent Sidebar */}
      <aside
        aria-label="Sidebar Navigasi Santai Sie!"
        className={`${
          mobileOpen ? 'flex' : 'hidden'
        } lg:flex lg:w-72 flex-col justify-between gap-gutter-lg bg-light-surface-container-low border-b lg:border-b-0 lg:border-r border-light-outline-variant p-gutter-lg shrink-0 lg:min-h-screen`}
      >
        <div className="flex flex-col gap-gutter-lg">
          {/* Brand */}
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="hidden lg:flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md text-left"
          >
            <span
              className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-title-lg"
              aria-hidden="true"
            >
              S
            </span>
            <div className="flex flex-col text-left">
              <span className="font-headline text-title-lg text-light-on-surface leading-tight">Santai Sie!</span>
              <span className="font-body text-label-sm text-light-on-surface-variant">Event Venue SaaS</span>
            </div>
          </button>

          {/* Venue Switcher Card */}
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-md flex flex-col gap-gutter-xs text-left">
            <div className="flex items-center justify-between gap-gutter-sm">
              <label htmlFor="sidebar-venue-select" className="font-label text-label-sm text-light-on-surface-variant">
                VENUE AKTIF
              </label>
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-light-secondary" aria-hidden="true" />
                <span>Live</span>
              </span>
            </div>
            <select
              id="sidebar-venue-select"
              value={activeVenueId}
              onChange={(e) => setActiveVenueId(e.target.value as VenueId)}
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1.5 font-title text-title-md text-light-on-surface focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary focus:outline-none"
            >
              <option value="nuanu">Festival Healix • Nuanu</option>
              <option value="bali-arts">Bali Creative Week</option>
            </select>
          </div>

          {/* Primary Features Navigation */}
          <nav aria-label="Menu Utama" className="flex flex-col gap-gutter-md text-left">
            <div className="flex flex-col gap-gutter-xs">
              <span className="px-3 font-label text-label-sm text-light-on-surface-variant">FITUR UTAMA</span>
              <button
                type="button"
                onClick={() => handleNav('capacity')}
                aria-current={route === 'capacity' ? 'page' : undefined}
                className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded-lg font-label text-label-lg transition-colors duration-120 text-left w-full whitespace-nowrap ${
                  route === 'capacity'
                    ? 'bg-primary-soft text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  analytics
                </span>
                <span>Capacity Monitoring</span>
              </button>

              <button
                type="button"
                onClick={() => handleNav('venue-diagram')}
                aria-current={route === 'venue-diagram' ? 'page' : undefined}
                className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded-lg font-label text-label-md transition-colors duration-120 text-left w-full ${
                  route === 'venue-diagram'
                    ? 'bg-primary-soft text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  map
                </span>
                <span className="leading-snug">Venue Diagram &amp; Crowd Management</span>
              </button>

              <button
                type="button"
                onClick={() => handleNav('crowd-queue')}
                aria-current={route === 'crowd-queue' ? 'page' : undefined}
                className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded-lg font-label text-label-lg transition-colors duration-120 text-left w-full whitespace-nowrap ${
                  route === 'crowd-queue'
                    ? 'bg-primary-soft text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  sensors
                </span>
                <span>Queue &amp; Crowd</span>
              </button>

              <button
                type="button"
                onClick={() => handleNav('staff')}
                aria-current={route === 'staff' ? 'page' : undefined}
                className={`flex items-center gap-gutter-sm px-3 py-2.5 rounded-lg font-label text-label-lg transition-colors duration-120 text-left w-full whitespace-nowrap ${
                  route === 'staff'
                    ? 'bg-primary-soft text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  badge
                </span>
                <span>Operasional Staf</span>
              </button>
            </div>

            {/* Venue & Settings */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="px-3 font-label text-label-sm text-light-on-surface-variant">
                VENUE &amp; PENGATURAN
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setActiveModal('venue');
                }}
                className="flex items-center gap-gutter-sm px-3 py-2.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface font-label text-label-lg transition-colors duration-120 text-left w-full whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  stadium
                </span>
                <span>Data Venue &amp; Zona</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setActiveModal('settings');
                }}
                className="flex items-center gap-gutter-sm px-3 py-2.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface font-label text-label-lg transition-colors duration-120 text-left w-full whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  tune
                </span>
                <span>Pengaturan Sistem</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handleSeedDummy();
                }}
                className="flex items-center gap-gutter-sm px-3 py-2.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface font-label text-label-lg transition-colors duration-120 text-left w-full whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  database
                </span>
                <span>Isi Data Dummy</span>
              </button>
            </div>
          </nav>
        </div>

        {/* Account Footer */}
        <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm text-left">
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`w-9 h-9 rounded-full flex items-center justify-center font-label text-label-lg shrink-0 ${
                activeRole === 'staff'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'bg-primary-soft text-light-primary'
              }`}
              aria-hidden="true"
            >
              {initials}
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-title text-title-md text-light-on-surface truncate">{displayName}</span>
              <span className="font-body text-label-sm text-light-on-surface-variant truncate">{displayRole}</span>
            </div>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[11px] text-light-on-surface-variant">MODE PERAN AKTIF</span>
            <select
              aria-label="Mode peran aktif"
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as 'admin' | 'staff')}
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-label text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
            >
              <option value="admin">Manager / Event Organizer</option>
              <option value="staff">Panitia / Staff (On-ground)</option>
            </select>
          </label>
          <button
            type="button"
            onClick={logoutToAuth}
            className="flex items-center gap-gutter-sm px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-label text-label-sm transition-colors duration-120 w-full text-left whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              swap_horiz
            </span>
            <span>Akun &amp; Ganti Peran</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 max-w-6xl w-full mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        {dummyFeedback && (
          <div
            role="status"
            className="bg-light-secondary-container border border-light-outline-variant rounded-xl p-gutter-md flex items-center justify-between gap-gutter-md text-left"
          >
            <span className="font-body text-body-sm text-light-on-secondary-container text-left">
              {dummyFeedback}
            </span>
            <button
              type="button"
              onClick={() => setDummyFeedback('')}
              aria-label="Tutup pemberitahuan"
              className="px-3 py-1 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-sm text-light-on-surface hover:bg-light-surface-container shrink-0"
            >
              Tutup
            </button>
          </div>
        )}
        {children}
      </main>

      {/* Modal: Data Venue & Zona */}
      {activeModal === 'venue' && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-venue-title"
        >
          <div className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
            <div className="flex items-center justify-between gap-gutter-md">
              <div>
                <h2 id="modal-venue-title" className="font-title text-title-lg text-light-on-surface">
                  Data Venue &amp; Kapasitas Zona
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">{activeVenue.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Tutup dialog"
                className="w-9 h-9 rounded-lg border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {activeVenue.zones.map((zone) => (
                <div
                  key={zone.id}
                  className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-light-on-surface">{zone.name}</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      Saat ini: {zone.current.toLocaleString('id-ID')} pengunjung
                    </span>
                  </div>
                  <label className="flex items-center gap-gutter-xs shrink-0">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Maks:</span>
                    <input
                      type="number"
                      min={100}
                      step={50}
                      disabled={!isManager}
                      value={zone.max}
                      onChange={(e) => updateZoneMax(zone.id, Number(e.target.value))}
                      className="w-24 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </label>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-gutter-xs">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
              >
                Simpan &amp; Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Pengaturan Sistem */}
      {activeModal === 'settings' && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-settings-title"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
            <div className="flex items-center justify-between gap-gutter-md">
              <h2 id="modal-settings-title" className="font-title text-title-lg text-light-on-surface">
                Pengaturan Sistem
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Tutup pengaturan"
                className="w-9 h-9 rounded-lg border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-lg text-light-on-surface">Ambang Batas Aman Kapasitas</span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">{safeThreshold}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={95}
                step={5}
                value={safeThreshold}
                onChange={(e) => setSafeThreshold(Number(e.target.value))}
                className="w-full accent-light-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Sistem akan menandai zona dengan peringatan ketika okupansi melewati {safeThreshold}%.
              </span>
            </label>

            <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs text-left">
              <span className="font-label text-label-lg text-light-on-surface">Data Contoh Database</span>
              <p className="font-body text-body-sm text-light-on-surface-variant text-left">
                Muat ulang data contoh lengkap untuk 2 venue, kapasitas zona, log pemindaian, tugas staf, laporan
                lapangan, dan permintaan demo.
              </p>
              <button
                type="button"
                onClick={handleSeedDummy}
                className="self-start mt-gutter-xs px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors"
              >
                Muat Data Dummy Sekarang
              </button>
            </div>

            <div className="flex justify-end pt-gutter-xs">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
              >
                Terapkan Pengaturan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
