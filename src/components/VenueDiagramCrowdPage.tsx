import React, { useState, useEffect } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import { DashboardShell } from './DashboardShell';
import { NuanuSemi3DMap, type MapHotspot } from './NuanuSemi3DMap';
import { StaffDeploymentBoard } from './StaffDeploymentBoard';
import { LiveDeploymentTracking } from './LiveDeploymentTracking';
import type { DeploymentZone } from '../types/santai';

export function VenueDiagramCrowdPage() {
  const {
    isManager,
    activeVenue,
    safeThreshold,
    entryRestricted,
    toggleEntryRestriction,
    pausedZoneIds,
    toggleZoneAccessPause,
    rerouteZoneOverflow,
    gateLanes,
    waitMinutesText,
    exitBOpen,
    toggleExitB,
    queueRedirected,
    toggleQueueRedirect,
    staffNotified,
    sendStaffNotification,
    submitFieldReport,
    simulateScan,
    navigate,
    selectedMapPinId,
    setSelectedMapPinId,
    deploymentZones,
    deployments,
    fieldReports,
    staffPool,
    shuttleUnits,
    createDeploymentZone,
  } = useSantaiSie();

  const [selectedZoneId, setSelectedZoneId] = useState<string>(() => {
    const matched = deploymentZones.find((z) => z.mapPinId === selectedMapPinId);
    if (matched) return matched.id;
    const crit = deploymentZones.find((z) => z.priority === 'Critical');
    return crit?.id ?? deploymentZones[0]?.id ?? 'dz-amphitheatre';
  });
  const [boardExpanded, setBoardExpanded] = useState<boolean>(true);
  const [highlightedZoneId, setHighlightedZoneId] = useState<string | null>(null);
  const [flowFeedback, setFlowFeedback] = useState<string>('');

  // Keep selected zone & map pin synchronized across venue switches or cross-page jumps
  useEffect(() => {
    const matchedByPin = deploymentZones.find((z) => z.mapPinId === selectedMapPinId);
    if (matchedByPin) {
      setSelectedZoneId(matchedByPin.id);
      return;
    }
    const matchedZone = deploymentZones.find((z) => z.id === selectedZoneId);
    if (!matchedZone && deploymentZones.length > 0) {
      const preferred = deploymentZones.find((z) => z.priority === 'Critical') ?? deploymentZones[0];
      setSelectedZoneId(preferred.id);
      setSelectedMapPinId(preferred.mapPinId);
    }
  }, [activeVenue.id, deploymentZones, selectedMapPinId, selectedZoneId, setSelectedMapPinId]);

  const totalCurrent = activeVenue.zones.reduce((sum, z) => sum + z.current, 0);
  const totalMax = activeVenue.zones.reduce((sum, z) => sum + z.max, 0);
  const totalQueued = activeVenue.zones.reduce((sum, z) => sum + (z.queued ?? 0), 0);
  const usedPct = Math.round((totalCurrent / Math.max(1, totalMax)) * 100);
  const approachingZones = activeVenue.zones.filter(
    (z) => Math.round((z.current / Math.max(1, z.max)) * 100) >= safeThreshold,
  );

  const activeDeploymentsCount = deployments.filter(
    (d) => d.status !== 'Completed' && d.status !== 'Cancelled' && d.status !== 'Declined',
  ).length;
  const deployedStaffCount = staffPool.filter((s) => s.status === 'Deployed' || s.status === 'On Site').length;
  const reroutedShuttleCount = shuttleUnits.filter((u) => u.status === 'Rerouted').length;

  const handleReportSpot = (hotspot: MapHotspot) => {
    sendStaffNotification({
      title: `Notifikasi Kepadatan: ${hotspot.name} (${hotspot.densityPct}%)`,
      body: `${hotspot.statusNote} Tindakan yang disarankan: ${hotspot.recommendedAction}`,
    });
  };

  const handleRerouteZoneFromMap = (zoneId: string) => {
    const res = rerouteZoneOverflow(zoneId);
    setFlowFeedback(res.message);
  };

  // Sync map point selection -> corresponding deployment zone if present
  const handleSelectPin = (pinId: string) => {
    setSelectedMapPinId(pinId);
    const matchingZone = deploymentZones.find((z) => z.mapPinId === pinId);
    if (matchingZone) {
      setSelectedZoneId(matchingZone.id);
      setHighlightedZoneId(matchingZone.id);
    }
  };

  // Sync deployment zone selection -> corresponding map point
  const handleSelectZone = (zone: DeploymentZone) => {
    setSelectedZoneId(zone.id);
    setSelectedMapPinId(zone.mapPinId);
    setHighlightedZoneId(zone.id);
  };

  const handleSelectZoneById = (zoneId: string, mapPinId: string) => {
    setSelectedZoneId(zoneId);
    setSelectedMapPinId(mapPinId);
    setHighlightedZoneId(zoneId);
  };

  // Triggered from Map Inspector "Deploy Staff to This Location" (Manager Only)
  const handleDeployToLocation = (hotspot: MapHotspot) => {
    if (!isManager) return;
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

    setSelectedMapPinId(hotspot.id);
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
      {/* Page Title + Primary Action */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md text-left">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-primary">
            {activeVenue.name} • SPATIAL CROWD &amp; WORKFORCE COMMAND
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Venue Diagram &amp; Crowd Management
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-left text-pretty max-w-2xl">
            Pantau titik kepadatan pengunjung pada diagram interaktif 20-titik, atur pembatasan akses per zona, dan
            tugaskan staf lapangan langsung ke titik padat.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (isManager ? sendStaffNotification() : navigate('staff'))}
          className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-120 self-start md:self-auto shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            {isManager ? 'campaign' : 'assignment_turned_in'}
          </span>
          <span>{isManager ? 'Kirim Siaran ke Staff' : 'Lapor & Terima Tugas →'}</span>
        </button>
      </section>

      {/* Synchronized Crowd & Workforce Status Strip */}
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
              <span className="material-symbols-outlined text-title-lg">map</span>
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
                  ? 'Notifikasi pengalihan arus dan penugasan staf telah disinkronkan ke perangkat tim lapangan.'
                  : 'Setiap perubahan akses zona, pengalihan arus, atau deployment staf otomatis tersinkron ke Capacity Monitoring dan Queue & Crowd.'}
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

        <div className="pt-gutter-sm border-t border-light-outline-variant grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
          <div className="px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">Okupansi Venue</span>
            <p className="font-mono text-title-md text-light-on-surface tabular-nums">
              {usedPct}% ({totalCurrent.toLocaleString('id-ID')}/{totalMax.toLocaleString('id-ID')})
            </p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">Zona ≥{safeThreshold}%</span>
            <p className="font-mono text-title-md text-light-on-surface tabular-nums">
              {approachingZones.length} dari {activeVenue.zones.length} zona
            </p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">Shuttle Rerouting</span>
            <p className="font-mono text-title-md text-light-primary tabular-nums">
              {reroutedShuttleCount > 0 ? `${reroutedShuttleCount} Koridor Dialihkan` : 'Rute Normal'}
            </p>
          </div>
          <div className="flex flex-wrap items-center lg:justify-end gap-2 col-span-2 lg:col-span-1">
            <button
              type="button"
              onClick={() => navigate('crowd-queue')}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-primary hover:bg-light-surface-container transition-colors whitespace-nowrap"
            >
              Queue &amp; Shuttle →
            </button>
            <button
              type="button"
              onClick={() => navigate('capacity')}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap"
            >
              Capacity →
            </button>
          </div>
        </div>
      </section>

      {flowFeedback && (
        <div
          role="status"
          className="px-gutter-md py-2.5 rounded-lg bg-light-secondary-container border border-light-outline-variant flex items-center justify-between gap-3 text-left"
        >
          <span className="font-body text-body-sm text-light-on-secondary-container">{flowFeedback}</span>
          <button
            type="button"
            onClick={() => setFlowFeedback('')}
            className="px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface"
          >
            Tutup
          </button>
        </div>
      )}

      {/* SECTION A: Interactive Semi-3D Crowd Map */}
      <section
        id="semi-3d-crowd-map"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div>
            <span className="font-label text-label-sm text-light-primary">A. INTERACTIVE SEMI-3D VENUE DIAGRAM</span>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Diagram Kepadatan Pengunjung &amp; Alokasi Staf ({activeVenue.name})
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant text-left">
              Sorotan hijau/kuning/oranye/merah menunjukkan kepadatan pengunjung, garis biru putus-putus menampilkan
              pengalihan rute shuttle, dan lencana <strong className="text-light-primary">S#</strong> menunjukkan staf
              aktif.
            </p>
          </div>
          <span className="font-label text-label-sm text-light-on-surface-variant shrink-0">Pembaruan Real-time</span>
        </div>

        <NuanuSemi3DMap
          activeVenue={activeVenue}
          safeThreshold={safeThreshold}
          entryRestricted={entryRestricted}
          pausedZoneIds={pausedZoneIds}
          waitMinutesText={waitMinutesText}
          queueRedirected={queueRedirected}
          exitBOpen={exitBOpen}
          gateLanes={gateLanes}
          selectedPinId={selectedMapPinId}
          onSelectPin={handleSelectPin}
          deploymentZones={deploymentZones}
          deployments={deployments}
          fieldReports={fieldReports}
          shuttleUnits={shuttleUnits}
          isManager={isManager}
          onDeployToLocation={handleDeployToLocation}
          onToggleQueueRedirect={toggleQueueRedirect}
          onToggleExitB={toggleExitB}
          onToggleEntryRestriction={toggleEntryRestriction}
          onToggleZoneAccessPause={toggleZoneAccessPause}
          onRerouteZoneOverflow={handleRerouteZoneFromMap}
          onSimulateScan={simulateScan}
          onReportSpotToStaff={handleReportSpot}
          onSubmitSituationReport={submitFieldReport}
          onOpenShuttleRerouting={() => navigate('crowd-queue', 'shuttle-rerouting')}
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
    </DashboardShell>
  );
}
