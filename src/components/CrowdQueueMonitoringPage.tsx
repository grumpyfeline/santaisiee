import React, { useState, useEffect } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import { DashboardShell } from './DashboardShell';

export function CrowdQueueMonitoringPage() {
  const {
    activeVenue,
    safeThreshold,
    entryRestricted,
    toggleEntryRestriction,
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
    recordGateScan,
    processQueueBatchAtGate,
    navigate,
    setSelectedMapPinId,
    deployments,
    staffPool,
    shuttleStops,
    shuttleUnits,
    shuttleRerouteLogs,
    applyShuttleReroute,
    restoreShuttleRoute,
  } = useSantaiSie();

  // Shuttle rerouting form state
  const [selectedUnitId, setSelectedUnitId] = useState<string>(shuttleUnits[0]?.id ?? '');
  const [bypassStopId, setBypassStopId] = useState<string>(shuttleStops[0]?.id ?? '');
  const [targetStopId, setTargetStopId] = useState<string>(
    shuttleStops[3]?.id ?? shuttleStops[shuttleStops.length - 1]?.id ?? '',
  );
  const [rerouteReason, setRerouteReason] = useState<string>('Antrean Halte Utama Melebihi Batas');
  const [notifyShuttleStaff, setNotifyShuttleStaff] = useState<boolean>(true);
  const [shuttleFeedback, setShuttleFeedback] = useState<string>('');

  // Concrete gate scan recorder state
  const [scanGate, setScanGate] = useState<string>(
    activeVenue.id === 'bali-arts' ? 'Gerbang Utama Garuda #01' : 'Gerbang Timur #01',
  );
  const [scanCategory, setScanCategory] = useState<string>('Day Pass Reguler');
  const [scanBatchSize, setScanBatchSize] = useState<number>(1);
  const [scanDirection, setScanDirection] = useState<'Masuk' | 'Keluar'>('Masuk');

  // Keep local selectors aligned when venue switches
  useEffect(() => {
    setSelectedUnitId(shuttleUnits[0]?.id ?? '');
    setBypassStopId(shuttleStops[0]?.id ?? '');
    setTargetStopId(shuttleStops[3]?.id ?? shuttleStops[shuttleStops.length - 1]?.id ?? '');
    setScanGate(activeVenue.id === 'bali-arts' ? 'Gerbang Utama Garuda #01' : 'Gerbang Timur #01');
    setShuttleFeedback('');
  }, [activeVenue.id, shuttleStops, shuttleUnits]);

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
  const reroutedUnitsCount = shuttleUnits.filter((u) => u.status === 'Rerouted').length;

  const handleApplyReroute = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyShuttleReroute({
      unitId: selectedUnitId,
      bypassStopId,
      targetStopId,
      reason: rerouteReason,
      notifyStaff: notifyShuttleStaff,
    });
    setShuttleFeedback(res.message);
  };

  const handlePresetBypassPrimary = () => {
    const unit = shuttleUnits[0];
    const fromStop = shuttleStops[0];
    const toStop = shuttleStops.find((s) => s.mapPointNumber === '15') ?? shuttleStops[2] ?? shuttleStops[1];
    if (!unit || !fromStop || !toStop) return;
    const res = applyShuttleReroute({
      unitId: unit.id,
      bypassStopId: fromStop.id,
      targetStopId: toStop.id,
      reason: 'Kepadatan Gerbang Utama — Alihkan ke Zona Longgar',
      notifyStaff: true,
    });
    setShuttleFeedback(res.message);
  };

  const handlePresetExitBShuttle = () => {
    const unit = shuttleUnits[shuttleUnits.length - 1] ?? shuttleUnits[0];
    const fromStop = shuttleStops[0];
    const toStop = shuttleStops[shuttleStops.length - 1];
    if (!unit || !fromStop || !toStop) return;
    if (!exitBOpen) {
      setShuttleFeedback('Pintu Keluar B sedang tertutup. Buka Pintu Keluar B terlebih dahulu agar shuttle dapat menjemput di Parking 2.');
      return;
    }
    const res = applyShuttleReroute({
      unitId: unit.id,
      bypassStopId: fromStop.id,
      targetStopId: toStop.id,
      reason: 'Ekstensi penjemputan arus keluar via Pintu Keluar B',
      notifyStaff: true,
    });
    setShuttleFeedback(res.message);
  };

  const handleRecordGateScan = (e: React.FormEvent) => {
    e.preventDefault();
    recordGateScan({
      gate: scanGate,
      ticketCategory: scanCategory,
      status: scanDirection,
      batchCount: scanBatchSize,
    });
  };

  const handleOpenPinOnDiagram = (pinId: string) => {
    setSelectedMapPinId(pinId);
    navigate('venue-diagram');
  };

  const gateOptions =
    activeVenue.id === 'bali-arts'
      ? [
          'Gerbang Utama Garuda #01',
          'Gerbang Utama Garuda #02',
          'Galeri Kriya #01',
          'Pasar Desain #01',
          'Plaza Pesisir #01',
        ]
      : [
          'Gerbang Timur #01',
          'Bloomverse Main Stage / Biom Land #01',
          'Labyrinth Convention Center #01',
          'Koridor Earth Sentinels #02',
          'Magic Garden #01',
          'Pintu Keluar B #01',
        ];

  return (
    <DashboardShell>
      {/* Page Title + Primary Action */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md text-left">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-primary">
            {activeVenue.name} • QUEUE, GATE ACCESS &amp; SHUTTLE LOGISTICS
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Queue &amp; Crowd Monitoring
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-left text-pretty max-w-2xl">
            Kelola jalur pemindaian gerbang, alihkan rute bus shuttle antar halte untuk mengurai penumpukan, dan pantau
            log pemindaian akses secara langsung.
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

      {/* Live Alert Banner + Synchronized Queue, Shuttle & Venue Diagram Strip */}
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
                  ? 'Notifikasi pengalihan antrean dan rute shuttle telah disinkronkan ke tim lapangan.'
                  : 'Setiap penyesuaian jalur scan, pengalihan shuttle, atau akses pintu otomatis memperbarui Capacity Monitoring & Venue Diagram.'}
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-md font-label text-label-sm shrink-0 self-start sm:self-center whitespace-nowrap ${
              reroutedUnitsCount > 0 || staffNotified
                ? 'bg-light-secondary-container text-light-on-secondary-container'
                : 'bg-light-primary text-light-on-primary'
            }`}
          >
            {reroutedUnitsCount} Shuttle Dialihkan · {deployedStaffCount} Staf Bertugas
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
            <span className="font-label text-label-sm text-light-on-surface-variant">Total Antrean Zona</span>
            <p className="font-mono text-title-md text-light-primary tabular-nums">
              ~{totalQueued.toLocaleString('id-ID')} ({waitMinutesText})
            </p>
          </div>
          <div className="px-3 py-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">Gerbang &amp; Pintu B</span>
            <p className="font-mono text-body-sm text-light-on-surface">
              Gerbang A: {entryRestricted ? 'Dibatasi' : 'Normal'} · B: {exitBOpen ? 'Buka' : 'Tutup'}
            </p>
          </div>
          <div className="flex flex-wrap items-center lg:justify-end gap-2 col-span-2 lg:col-span-1">
            <button
              type="button"
              onClick={() => navigate('venue-diagram')}
              className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-primary hover:bg-light-surface-container transition-colors whitespace-nowrap"
            >
              Venue Diagram ({activeDeploymentsCount}) →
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

      {/* SECTION A: Shuttle Rerouting */}
      <section
        id="shuttle-rerouting"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-lg text-left"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
          <div>
            <span className="font-label text-label-sm text-light-primary">A. SHUTTLE REROUTING</span>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Pengalihan Rute Bus Shuttle &amp; Beban Halte ({activeVenue.name})
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant text-left">
              Alihkan armada shuttle melewati halte yang penuh menuju zona berkapasitas longgar atau titik penjemputan
              ekspres. Jalur pengalihan langsung tampil di Venue Diagram.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('venue-diagram')}
            className="px-3.5 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-primary font-label text-label-sm hover:bg-light-surface-container self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            Lihat Rute di Venue Diagram →
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Active Shuttle Fleet & Bus Stops */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-title text-title-md text-light-on-surface">Armada &amp; Koridor Shuttle Aktif</h3>
              <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                {shuttleUnits.length} Koridor · {shuttleStops.length} Halte Terpantau
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {shuttleUnits.map((unit) => {
                const isRerouted = unit.status === 'Rerouted';
                const loadPct = Math.round((unit.passengerLoad / Math.max(1, unit.capacitySeats)) * 100);
                return (
                  <article
                    key={unit.id}
                    className={`p-gutter-md rounded-lg border border-light-outline-variant flex flex-col gap-2.5 ${
                      isRerouted ? 'bg-primary-soft' : 'bg-light-surface-container-low'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <h4 className="font-title text-title-md text-light-on-surface">{unit.name}</h4>
                          <span className="font-mono text-label-sm text-light-on-surface-variant">
                            {unit.vehicleCode}
                          </span>
                        </div>
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Rute Aktif: <strong className="text-light-on-surface">{unit.activeStops.join(' → ')}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2.5 py-0.5 rounded-md font-label text-label-sm ${
                            isRerouted
                              ? 'bg-light-primary text-light-on-primary'
                              : 'bg-light-secondary-container text-light-on-secondary-container'
                          }`}
                        >
                          {isRerouted ? 'Rute Dialihkan' : 'Normal'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-light-outline-variant text-label-sm font-body">
                      <div>
                        <span className="text-light-on-surface-variant">Okupansi Bus</span>
                        <p className="font-mono text-light-on-surface tabular-nums">
                          {unit.passengerLoad}/{unit.capacitySeats} kursi ({loadPct}%)
                        </p>
                      </div>
                      <div>
                        <span className="text-light-on-surface-variant">Interval (Headway)</span>
                        <p className="font-mono text-light-on-surface tabular-nums">~{unit.headwayMinutes} menit</p>
                      </div>
                      <div>
                        <span className="text-light-on-surface-variant">Antre Halte Awal</span>
                        <p className="font-mono text-light-primary tabular-nums">~{unit.waitingAtPrimaryStop} orang</p>
                      </div>
                    </div>

                    {isRerouted && (
                      <div className="pt-2 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                        <span className="font-body text-label-sm text-light-on-surface">
                          Melewati <strong>{unit.bypassedStop}</strong> → Menuju{' '}
                          <strong>{unit.reroutedToStop}</strong> ({unit.rerouteReason})
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {unit.targetPinId && (
                            <button
                              type="button"
                              onClick={() => handleOpenPinOnDiagram(unit.targetPinId!)}
                              className="px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-primary hover:bg-light-surface-container"
                            >
                              Lihat Titik Peta
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              restoreShuttleRoute(unit.id);
                              setShuttleFeedback(`${unit.name} dikembalikan ke rute standar.`);
                            }}
                            className="px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
                          >
                            Pulihkan Rute Normal
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          {/* Shuttle Rerouting Control Panel */}
          <div className="lg:col-span-5 bg-light-surface-container-low border border-light-outline-variant rounded-xl p-gutter-md flex flex-col gap-gutter-md">
            <div>
              <h3 className="font-title text-title-md text-light-on-surface">Kontrol Pengalihan Rute Shuttle</h3>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Gunakan skenario cepat atau atur pengalihan halte secara spesifik untuk mengurangi antrean halte.
              </p>
            </div>

            {/* 1-Click Quick Rerouting Presets */}
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface-variant">SKENARIO CEPAT</span>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={handlePresetBypassPrimary}
                  className="px-3.5 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-left font-label text-label-sm text-light-on-surface hover:bg-light-surface-container transition-colors"
                >
                  Bypass {shuttleStops[0]?.shortLabel} → Alihkan ke {(shuttleStops[3] ?? shuttleStops[2])?.shortLabel}
                </button>
                <button
                  type="button"
                  onClick={handlePresetExitBShuttle}
                  className="px-3.5 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-left font-label text-label-sm text-light-on-surface hover:bg-light-surface-container transition-colors"
                >
                  Ekstensi Penjemputan Arus Keluar → {shuttleStops[shuttleStops.length - 1]?.shortLabel}
                </button>
              </div>
            </div>

            {/* Custom Reroute Form */}
            <form onSubmit={handleApplyReroute} className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Pilih Armada / Koridor</span>
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  {shuttleUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.vehicleCode})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">Lewati Halte (Padat)</span>
                  <select
                    value={bypassStopId}
                    onChange={(e) => setBypassStopId(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-2 font-body text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                  >
                    {shuttleStops.map((s) => (
                      <option key={`by-${s.id}`} value={s.id}>
                        {s.shortLabel}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">Alihkan ke Halte Baru</span>
                  <select
                    value={targetStopId}
                    onChange={(e) => setTargetStopId(e.target.value)}
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-2 font-body text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                  >
                    {shuttleStops.map((s) => (
                      <option key={`tg-${s.id}`} value={s.id}>
                        {s.shortLabel}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Alasan Pengalihan</span>
                <input
                  type="text"
                  value={rerouteReason}
                  onChange={(e) => setRerouteReason(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                />
              </label>

              <label className="inline-flex items-center gap-2 font-body text-label-sm text-light-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyShuttleStaff}
                  onChange={(e) => setNotifyShuttleStaff(e.target.checked)}
                  className="accent-light-primary"
                />
                <span>Kirim instruksi pengalihan ke staf halte &amp; pengemudi</span>
              </label>

              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors"
              >
                Terapkan Reroute Shuttle
              </button>

              {shuttleFeedback && (
                <p
                  role="status"
                  className="px-3 py-2 rounded-lg bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm"
                >
                  {shuttleFeedback}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Shuttle Reroute History */}
        {shuttleRerouteLogs.length > 0 && (
          <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-2">
            <h3 className="font-label text-label-sm text-light-on-surface-variant">RIWAYAT PENGALIHAN SHUTTLE</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant text-light-on-surface-variant font-label text-label-sm">
                    <th className="py-2 pr-4">Waktu</th>
                    <th className="py-2 pr-4">Armada</th>
                    <th className="py-2 pr-4">Pengalihan Halte</th>
                    <th className="py-2 pr-4">Alasan</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                  {shuttleRerouteLogs.slice(0, 5).map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4 font-mono tabular-nums text-light-on-surface">{log.timestamp}</td>
                      <td className="py-2.5 pr-4 text-light-on-surface">{log.unitName}</td>
                      <td className="py-2.5 pr-4 text-light-on-surface">
                        {log.fromStop} → {log.toStop}
                        {log.movedPassengers > 0 && (
                          <span className="text-light-on-surface-variant"> (~{log.movedPassengers} org)</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 text-light-on-surface-variant">{log.reason}</td>
                      <td className="py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-md font-label text-label-sm ${
                            log.statusLabel === 'Dialihkan'
                              ? 'bg-primary-soft text-light-primary'
                              : 'bg-light-secondary-container text-light-on-secondary-container'
                          }`}
                        >
                          {log.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* SECTION B: Queue and Access Gate Monitoring */}
      <section className="flex flex-col gap-gutter-sm text-left">
        <div className="px-1">
          <span className="font-label text-label-sm text-light-primary">B. QUEUE &amp; ACCESS GATE MONITORING</span>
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
                Atur jumlah jalur pemindaian aktif, proses gelombang antrean QR, alihkan arus gerbang, dan buka Pintu
                Keluar B.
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
              <button
                type="button"
                onClick={toggleEntryRestriction}
                className="px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors whitespace-nowrap"
              >
                {entryRestricted ? 'Cabut Pembatasan Gerbang A' : 'Batasi Gerbang A'}
              </button>
              <button
                type="button"
                onClick={() => processQueueBatchAtGate(activeVenue.zones[0]?.id, 25)}
                className="w-full px-3 py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm leading-tight text-center whitespace-normal break-words flex items-center justify-center hover:bg-light-primary-container transition-colors"
              >
                Proses Gelombang QR (25 org)
              </button>
            </div>
          </article>

          {/* Live Access Scan Data Table + Concrete Scan Recorder */}
          <article className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
            <div>
              <h3 className="font-title text-title-lg text-light-on-surface">Data Pemindaian Akses Terbaru</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant text-left">
                Catat pemindaian tiket per gerbang &amp; kategori. Setiap pemindaian langsung memperbarui okupansi zona
                di Capacity Monitoring dan Venue Diagram.
              </p>
            </div>

            {/* Concrete Scan Recorder Form */}
            <form
              onSubmit={handleRecordGateScan}
              className="p-gutter-sm rounded-lg bg-light-surface-container-low border border-light-outline-variant grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
            >
              <label className="sm:col-span-4 flex flex-col gap-1">
                <span className="font-label text-[11px] text-light-on-surface-variant">Gerbang / Titik</span>
                <select
                  value={scanGate}
                  onChange={(e) => setScanGate(e.target.value)}
                  className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-body text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  {gateOptions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </label>

              <label className="sm:col-span-3 flex flex-col gap-1">
                <span className="font-label text-[11px] text-light-on-surface-variant">Kategori Tiket</span>
                <select
                  value={scanCategory}
                  onChange={(e) => {
                    const val = e.target.value;
                    setScanCategory(val);
                    setScanBatchSize(val.includes('Rombongan') ? 15 : 1);
                  }}
                  className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-body text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="Day Pass Reguler">Day Pass Reguler (1 org)</option>
                  <option value="VIP Healix">VIP / Prioritas (1 org)</option>
                  <option value="Rombongan Bus Shuttle">Rombongan Bus (15 org)</option>
                </select>
              </label>

              <label className="sm:col-span-2 flex flex-col gap-1">
                <span className="font-label text-[11px] text-light-on-surface-variant">Arah</span>
                <select
                  value={scanDirection}
                  onChange={(e) => setScanDirection(e.target.value as 'Masuk' | 'Keluar')}
                  className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-body text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="Masuk">Masuk</option>
                  <option value="Keluar">Keluar</option>
                </select>
              </label>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="w-full px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors whitespace-nowrap"
                >
                  Catat Scan Akses
                </button>
              </div>
            </form>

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
