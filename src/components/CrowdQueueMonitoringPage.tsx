import React, { useState, useEffect } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import { DashboardShell } from './DashboardShell';
import { NuanuSemi3DMap, type MapHotspot } from './NuanuSemi3DMap';
import { StaffDeploymentBoard } from './StaffDeploymentBoard';
import { LiveDeploymentTracking } from './LiveDeploymentTracking';
import type { DeploymentZone } from '../types/santai';

export function CrowdQueueMonitoringPage() {
  const {
    activeVenue,
    safeThreshold,
    entryRestricted,
    toggleEntryRestriction,
    adjustZoneCheckIn,
    gateLanes,
    setGateLanes,
    waitMinutesText,
    exitBOpen,
    toggleExitB,
    queueRedirected,
    toggleQueueRedirect,
    staffNotified,
    sendStaffNotification,
    scanLogs,
    simulateScan,
    navigate,
    deploymentZones,
    deployments,
    fieldReports,
    staffPool,
    createDeploymentZone,
  } = useSantaiSie();

  const [selectedPinId, setSelectedPinId] = useState<string>(() => {
    const crit = deploymentZones.find((z) => z.priority === 'Critical');
    return crit?.mapPinId ?? deploymentZones[0]?.mapPinId ?? 'pin-5';
  });
  const [selectedZoneId, setSelectedZoneId] = useState<string>(() => {
    const crit = deploymentZones.find((z) => z.priority === 'Critical');
    return crit?.id ?? deploymentZones[0]?.id ?? 'dz-amphitheatre';
  });
  const [boardExpanded, setBoardExpanded] = useState<boolean>(true);
  const [highlightedZoneId, setHighlightedZoneId] = useState<string | null>(null);

  // Keep selected zone & map pin synchronized across venue switches
  useEffect(() => {
    const matchedZone = deploymentZones.find((z) => z.id === selectedZoneId);
    if (!matchedZone && deploymentZones.length > 0) {
      const preferred = deploymentZones.find((z) => z.priority === 'Critical') ?? deploymentZones[0];
      setSelectedZoneId(preferred.id);
      setSelectedPinId(preferred.mapPinId);
    }
  }, [activeVenue.id, deploymentZones, selectedZoneId]);

  const totalCurrent = activeVenue.zones.reduce((sum, z) => sum + z.current, 0);
  const totalMax = activeVenue.zones.reduce((sum, z) => sum + z.max, 0);
  const totalQueued = activeVenue.zones.reduce((sum, z) => sum + (z.queued ?? 0), 0);
  const usedPct = Math.round((totalCurrent / Math.max(1, totalMax)) * 100);
  const approachingZones = activeVenue.zones.filter(
    (z) => Math.round((z.current / Math.max(1, z.max)) * 100) >= safeThreshold,
  );
  const isQueueNormal = gateLanes !== '2';

  const activeDeploymentsCount = deployments.filter(
    (d) => d.status !== 'Completed' && d.status !== 'Cancelled' && d.status !== 'Declined',
  ).length;
  const deployedStaffCount = staffPool.filter((s) => s.status === 'Deployed' || s.status === 'On Site').length;

  const handleReportSpot = (hotspot: MapHotspot) => {
    sendStaffNotification({
      title: `Notifikasi Kepadatan: ${hotspot.name} (${hotspot.densityPct}%)`,
      body: `${hotspot.statusNote} Tindakan yang disarankan: ${hotspot.recommendedAction}`,
    });
  };

  // Sync map point selection -> corresponding deployment zone if present
  const handleSelectPin = (pinId: string) => {
    setSelectedPinId(pinId);
    const matchingZone = deploymentZones.find((z) => z.mapPinId === pinId);
    if (matchingZone) {
      setSelectedZoneId(matchingZone.id);
      setHighlightedZoneId(matchingZone.id);
    }
  };

  // Sync deployment zone selection -> corresponding map point
  const handleSelectZone = (zone: DeploymentZone) => {
    setSelectedZoneId(zone.id);
    setSelectedPinId(zone.mapPinId);
    setHighlightedZoneId(zone.id);
  };

  const handleSelectZoneById = (zoneId: string, mapPinId: string) => {
    setSelectedZoneId(zoneId);
    setSelectedPinId(mapPinId);
    setHighlightedZoneId(zoneId);
  };

  // Triggered from Map Inspector "Deploy Staff to This Location"
  const handleDeployToLocation = (hotspot: MapHotspot) => {
    const existingZone = deploymentZones.find((z) => z.mapPinId === hotspot.id);
    const matchingReport = fieldReports.find(
      (rep) =>
        rep.location.toLowerCase().includes(hotspot.name.toLowerCase()) ||
        hotspot.name.toLowerCase().includes(rep.location.toLowerCase()),
    );

    const targetZoneId =
      existingZone?.id ??
      createDeploymentZone({
        mapPinId: hotspot.id,
        mapPointNumber: hotspot.landmarkNumber,
        locationName: hotspot.name,
        issue: hotspot.statusNote,
        targetCount: hotspot.densityPct >= 80 ? 3 : 2,
        priority:
          hotspot.densityPct >= 90 || (hotspot.id === 'pin-18' && !exitBOpen)
            ? 'Critical'
            : hotspot.densityPct >= 80
              ? 'High'
              : 'Medium',
        linkedReportId: matchingReport?.id,
      });

    setSelectedPinId(hotspot.id);
    setSelectedZoneId(targetZoneId);
    setHighlightedZoneId(targetZoneId);
    setBoardExpanded(true);

    requestAnimationFrame(() => {
      const boardEl = document.getElementById('staff-deployment-board');
      if (boardEl) {
        boardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setTimeout(() => {
        const cardEl = document.getElementById(`deployment-zone-card-${targetZoneId}`);
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 200);
    });
  };

  const handleSelectPinFromTracking = (pinId: string) => {
    handleSelectPin(pinId);
    const mapEl = document.getElementById('semi-3d-crowd-map');
    if (mapEl) {
      mapEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <DashboardShell>
      {/* Page Title + Single Primary Action */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md text-left">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-primary">
            {activeVenue.name} • CROWD &amp; WORKFORCE DEPLOYMENT CENTER
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Queue, Crowd Monitoring &amp; Staff Deployment
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-left text-pretty max-w-2xl">
            Pantau titik kepadatan pada peta interaktif semi-3D, tugaskan staf lapangan dengan drag-and-drop langsung ke
            titik lokasi, lacak respons staf, serta atur jalur antrean tersinkronisasi dengan Capacity Monitoring.
          </p>
        </div>

        <button
          type="button"
          onClick={() => sendStaffNotification()}
          className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-120 self-start md:self-auto shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            campaign
          </span>
          <span>Kirim Siaran ke Staff</span>
        </button>
      </section>

      {/* Live Alert Banner + Synchronized Capacity & Workforce Strip */}
      <section
        className="bg-primary-soft border border-light-outline-variant rounded-xl p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md text-left"
        role="alert"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <span
              className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-lg">door_front</span>
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-md text-light-on-surface">
                {entryRestricted
                  ? `Pembatasan Gerbang A Aktif • ${approachingZones.length} Zona ≥${safeThreshold}%`
                  : exitBOpen
                    ? `Pintu Keluar B Terbuka • Antrean ${waitMinutesText} (${totalQueued} orang)`
                    : `Area Padat Terdeteksi: Antrean ${waitMinutesText} (${totalQueued} orang) & Pintu Keluar B Tertutup`}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface text-left">
                {staffNotified
                  ? 'Notifikasi pengalihan antrean dan penugasan staf telah disinkronkan ke perangkat tim lapangan.'
                  : 'Setiap penyesuaian jalur scan, pengalihan arus, atau deployment staf otomatis memperbarui Capacity Monitoring dan Staff Operations.'}
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-md font-label text-label-sm shrink-0 self-start sm:self-center whitespace-nowrap ${
              staffNotified
                ? 'bg-light-secondary-container text-light-on-secondary-container'
                : 'bg-light-primary text-light-on-primary'
            }`}
          >
            {activeDeploymentsCount} Deployment Aktif · {deployedStaffCount} Staf Bertugas
          </span>
        </div>

        {/* Synchronized Capacity <-> Queue Strip */}
        <div className="pt-gutter-sm border-t border-light-outline-variant grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
          <div className="px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">Okupansi Venue</span>
            <p className="font-mono text-title-md text-light-on-surface tabular-nums">
              {usedPct}% ({totalCurrent.toLocaleString('id-ID')}/{totalMax.toLocaleString('id-ID')})
            </p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">Total Antrean Zona</span>
            <p className="font-mono text-title-md text-light-primary tabular-nums">
              ~{totalQueued.toLocaleString('id-ID')} ({waitMinutesText})
            </p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">Zona ≥{safeThreshold}%</span>
            <p className="font-mono text-title-md text-light-on-surface tabular-nums">
              {approachingZones.length} dari {activeVenue.zones.length} zona
            </p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-on-surface-variant">Gerbang A</span>
              <span className="font-mono text-body-sm text-light-on-surface">
                {entryRestricted ? 'Dibatasi' : 'Normal'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('capacity')}
              className="px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-primary hover:bg-light-surface-container whitespace-nowrap"
            >
              Capacity →
            </button>
          </div>
        </div>
      </section>

      {/* SECTION A: Interactive Semi-3D Crowd Map */}
      <section
        id="semi-3d-crowd-map"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div>
            <span className="font-label text-label-sm text-light-primary">A. INTERACTIVE SEMI-3D CROWD MAP</span>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Diagram Kepadatan Pengunjung &amp; Alokasi Staf ({activeVenue.name})
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant text-left">
              Sorotan hijau/kuning/oranye/merah menunjukkan kepadatan pengunjung, sedangkan lencana indigo{' '}
              <strong className="text-indigo-700">S#</strong> menunjukkan personel staf aktif. Pilih titik peta untuk
              memeriksa detail atau klik <strong>Deploy Staff to This Location</strong>.
            </p>
          </div>
          <span className="font-label text-label-sm text-light-on-surface-variant shrink-0">Pembaruan Real-time</span>
        </div>

        <NuanuSemi3DMap
          activeVenue={activeVenue}
          safeThreshold={safeThreshold}
          entryRestricted={entryRestricted}
          waitMinutesText={waitMinutesText}
          queueRedirected={queueRedirected}
          exitBOpen={exitBOpen}
          gateLanes={gateLanes}
          selectedPinId={selectedPinId}
          onSelectPin={handleSelectPin}
          deploymentZones={deploymentZones}
          deployments={deployments}
          fieldReports={fieldReports}
          onDeployToLocation={handleDeployToLocation}
          onToggleQueueRedirect={toggleQueueRedirect}
          onToggleExitB={toggleExitB}
          onToggleEntryRestriction={toggleEntryRestriction}
          onAdjustZoneCheckIn={adjustZoneCheckIn}
          onSimulateScan={simulateScan}
          onReportSpotToStaff={handleReportSpot}
        />
      </section>

      {/* SECTION B: Staff Deployment Board */}
      <StaffDeploymentBoard
        selectedZoneId={selectedZoneId}
        onSelectZone={handleSelectZone}
        onSelectZoneById={handleSelectZoneById}
        isExpanded={boardExpanded}
        onToggleExpand={() => setBoardExpanded((prev) => !prev)}
        highlightedZoneId={highlightedZoneId}
      />

      {/* SECTION C: Live Deployment Tracking */}
      <LiveDeploymentTracking onSelectMapPin={handleSelectPinFromTracking} />

      {/* SECTION D: Queue and Access Monitoring */}
      <section className="flex flex-col gap-gutter-sm text-left">
        <div className="px-1">
          <span className="font-label text-label-sm text-light-primary">D. QUEUE AND ACCESS MONITORING</span>
          <h2 className="font-title text-title-lg text-light-on-surface">
            Kontrol Jalur Antrean, Pintu Keluar &amp; Log Pemindaian Akses
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Kelola Queue */}
          <article className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md text-left">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-primary">PROSES KELOLA QUEUE</span>
              <h3 className="font-title text-title-lg text-light-on-surface">
                Update Queue &amp; Pengaturan Pintu
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant text-left">
                Atur jumlah jalur pemindaian aktif, alihkan antrean Gerbang Timur, dan buka akses Pintu Keluar B.
              </p>
            </div>

            <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">Estimasi Waktu Tunggu</span>
                <p className="font-mono text-headline-md text-light-on-surface tabular-nums">{waitMinutesText}</p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-md font-label text-label-sm shrink-0 whitespace-nowrap ${
                  isQueueNormal
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : 'bg-primary-soft text-light-primary'
                }`}
              >
                {gateLanes === '2'
                  ? 'Antrean Padat (Tidak Normal)'
                  : gateLanes === '4'
                    ? 'Antrean Normal (Ya)'
                    : 'Antrean Lancar (Ya)'}
              </span>
            </div>

            <label className="flex flex-col gap-gutter-xs text-left">
              <span className="font-label text-label-lg text-light-on-surface">
                Sesuaikan Jumlah Jalur Scan Gerbang Timur
              </span>
              <select
                value={gateLanes}
                onChange={(e) => setGateLanes(e.target.value as '2' | '4' | '6')}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary focus:outline-none"
              >
                <option value="2">2 Jalur Aktif (Standar — Antrean 14 mnt)</option>
                <option value="4">4 Jalur Aktif (Diperluas — Antrean 7 mnt)</option>
                <option value="6">6 Jalur Aktif (Maksimal — Antrean 4 mnt)</option>
              </select>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
              <button
                type="button"
                onClick={toggleQueueRedirect}
                className="px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors whitespace-nowrap"
              >
                {queueRedirected ? 'Pulihkan Jalur Timur' : 'Alihkan ke Jalur Utara'}
              </button>
              <button
                type="button"
                onClick={toggleExitB}
                className="px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors whitespace-nowrap"
              >
                {exitBOpen ? 'Tutup Pintu Keluar B' : 'Buka Pintu Keluar B'}
              </button>
            </div>
          </article>

          {/* Live Access Scan Data Table */}
          <article className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h3 className="font-title text-title-lg text-light-on-surface">Data Pemindaian Akses Terbaru</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant text-left">
                  Sistem memperbarui data kapasitas, antrean, dan peta kepadatan venue secara real-time
                </p>
              </div>
              <button
                type="button"
                onClick={simulateScan}
                className="px-3.5 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container shrink-0 whitespace-nowrap"
              >
                + Simulasi Scan
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant text-light-on-surface-variant font-label text-label-sm">
                    <th className="py-2 pr-gutter-md">Waktu</th>
                    <th className="py-2 pr-gutter-md">Gerbang / Titik</th>
                    <th className="py-2 pr-gutter-md">Kategori Tiket</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                  {scanLogs.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 pr-gutter-md font-mono tabular-nums text-light-on-surface">{row.time}</td>
                      <td className="py-3 pr-gutter-md text-light-on-surface">{row.gate}</td>
                      <td className="py-3 pr-gutter-md text-light-on-surface-variant">{row.ticketCategory}</td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-md font-label text-label-sm ${
                            row.status === 'Masuk'
                              ? 'bg-light-secondary-container text-light-on-secondary-container'
                              : 'bg-primary-soft text-light-primary'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      </section>
    </DashboardShell>
  );
}
