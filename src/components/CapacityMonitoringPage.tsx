import React, { useState, useEffect } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import { DashboardShell } from './DashboardShell';

export function CapacityMonitoringPage() {
  const {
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
    queueRedirected,
    navigate,
    setSelectedMapPinId,
  } = useSantaiSie();

  const chartKeys = Object.keys(activeVenue.charts);
  const [selectedChartKey, setSelectedChartKey] = useState<string>(chartKeys[0] ?? 'all');
  const [zoneActionFeedback, setZoneActionFeedback] = useState<string>('');

  useEffect(() => {
    setSelectedChartKey(Object.keys(activeVenue.charts)[0] ?? 'all');
    setZoneActionFeedback('');
  }, [activeVenue.id]);

  const getPinIdForZone = (zoneId: string, idx: number): string => {
    if (zoneId === 'amphi' || zoneId === 'garuda') return 'pin-5';
    if (zoneId === 'paviliun' || zoneId === 'kriya') return 'pin-13';
    if (zoneId === 'taman' || zoneId === 'pasar') return 'pin-4';
    if (zoneId === 'kuliner' || zoneId === 'pesisir') return 'pin-15';
    return idx === 0 ? 'pin-5' : idx === 1 ? 'pin-13' : idx === 2 ? 'pin-4' : 'pin-15';
  };

  // Ticket allocation: sold vs. unsold counts
  const ticketAllocation = Math.max(activeVenue.ticketsSold, activeVenue.ticketAllocation);
  const ticketsSold = activeVenue.ticketsSold;
  const ticketsUnsold = Math.max(0, ticketAllocation - ticketsSold);
  const soldPct = Math.round((ticketsSold / Math.max(1, ticketAllocation)) * 100);
  const unsoldPct = Math.max(0, 100 - soldPct);

  // Zone capacities & checked-in vs. queued estimates (synced with Queue & Crowd controls)
  const totalCurrent = activeVenue.zones.reduce((sum, z) => sum + z.current, 0);
  const totalMax = activeVenue.zones.reduce((sum, z) => sum + z.max, 0);
  const totalQueued = activeVenue.zones.reduce((sum, z) => sum + (z.queued ?? 0), 0);
  const usedPct = Math.round((totalCurrent / Math.max(1, totalMax)) * 100);
  const remainingSafe = Math.max(0, totalMax - totalCurrent);
  const safeLimitTotal = Math.round((totalMax * safeThreshold) / 100);
  const headroomBeforeThreshold = Math.max(0, safeLimitTotal - totalCurrent);

  const attendeePool = Math.max(1, totalCurrent + totalQueued);
  const checkedInSharePct = Math.round((totalCurrent / attendeePool) * 100);
  const checkedInOfSoldPct = Math.round((totalCurrent / Math.max(1, ticketsSold)) * 100);

  // Sync the latest bar in the hourly chart with live zone occupancy
  const baseDataset = activeVenue.charts[selectedChartKey] ?? activeVenue.charts[chartKeys[0]];
  const liveValueForDataset =
    selectedChartKey === 'all'
      ? totalCurrent
      : selectedChartKey === 'amphi' || selectedChartKey === 'garuda'
        ? (activeVenue.zones[0]?.current ?? baseDataset.points[baseDataset.points.length - 1]?.val ?? 0)
        : selectedChartKey === 'taman'
          ? (activeVenue.zones[2]?.current ?? baseDataset.points[baseDataset.points.length - 1]?.val ?? 0)
          : selectedChartKey === 'kriya'
            ? (activeVenue.zones[1]?.current ?? baseDataset.points[baseDataset.points.length - 1]?.val ?? 0)
            : (baseDataset.points[baseDataset.points.length - 1]?.val ?? 0);

  const livePoints = baseDataset.points.map((pt, idx) =>
    idx === baseDataset.points.length - 1 ? { hour: 'Live', val: liveValueForDataset } : pt,
  );
  const highestPoint = livePoints.reduce((maxPt, pt) => (pt.val > maxPt.val ? pt : maxPt), livePoints[0]);
  const liveChartMax = selectedChartKey === 'all' ? totalMax : baseDataset.max;

  // Automated zone alert computation (Critical zones prioritized at top)
  const zonesWithMetrics = activeVenue.zones
    .map((zone) => {
      const pct = Math.round((zone.current / Math.max(1, zone.max)) * 100);
      const remaining = Math.max(0, zone.max - zone.current);
      const isCritical = pct >= 95;
      const isApproaching = pct >= safeThreshold;
      return { ...zone, pct, remaining, isCritical, isApproaching };
    })
    .sort((a, b) => Number(b.isCritical) - Number(a.isCritical) || b.pct - a.pct);

  const approachingZones = [...zonesWithMetrics]
    .filter((z) => z.isApproaching)
    .sort((a, b) => b.pct - a.pct);

  const lowestZone = zonesWithMetrics.reduce((prev, curr) => (curr.pct < prev.pct ? curr : prev), zonesWithMetrics[0]);

  return (
    <DashboardShell>
      {/* Page Title + Single Primary Action */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md text-left">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-primary">{activeVenue.name}</span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Capacity Monitoring
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-left text-pretty max-w-2xl">
            Pantau metrik kapasitas per zona venue, perbandingan tiket terjual vs. belum terjual, serta estimasi
            pengunjung check-in vs. mengantre yang tersinkronisasi langsung dengan data Queue &amp; Crowd.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleEntryRestriction}
          className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-120 self-start md:self-auto shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            campaign
          </span>
          <span>{entryRestricted ? 'Buka Kembali Gerbang A' : 'Kirim Peringatan ke Staff'}</span>
        </button>
      </section>

      {/* Automated Capacity Alerts Banner (Synced with Queue & Crowd) */}
      <section
        className={`border border-light-outline-variant rounded-xl p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md text-left ${
          approachingZones.length > 0 || !exitBOpen
            ? 'bg-primary-soft text-light-on-surface'
            : 'bg-light-secondary-container text-light-on-secondary-container'
        }`}
        role="alert"
        aria-live="polite"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <span
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                approachingZones.length > 0 || !exitBOpen
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest text-light-secondary'
              }`}
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-lg">
                {approachingZones.length > 0 || !exitBOpen ? 'warning' : 'verified'}
              </span>
            </span>
            <div className="flex flex-col gap-gutter-xs text-left">
              <h2 className="font-title text-title-md">
                {approachingZones.length > 0
                  ? `Peringatan Otomatis: ${approachingZones.length} Zona Mendekati Kapasitas Penuh (≥${safeThreshold}%)`
                  : `Semua Zona dalam Batas Aman (<${safeThreshold}%)`}
              </h2>
              <p className="font-body text-body-sm text-left">
                {approachingZones.length > 0
                  ? entryRestricted
                    ? `Gerbang A dibatasi sementara. Pengunjung baru diarahkan ke ${lowestZone.name} (${lowestZone.pct}% terisi, sisa ${lowestZone.remaining.toLocaleString('id-ID')} tempat).`
                    : `Disarankan memperlambat pemindaian masuk pada zona padat dan mengarahkan arus pengunjung ke ${lowestZone.name} (${lowestZone.pct}% terisi).`
                  : 'Tidak ada zona yang melewati ambang batas aman. Alur check-in berjalan seimbang di seluruh area venue.'}{' '}
                Status gerbang: {gateLanes} jalur aktif ({waitMinutesText}), Pintu Keluar B{' '}
                {exitBOpen ? 'terbuka' : 'tertutup'}
                {queueRedirected ? ', pengalihan jalur utara aktif.' : '.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-xs shrink-0 self-start sm:self-center">
            <button
              type="button"
              onClick={() => navigate('venue-diagram')}
              className="px-3 py-1 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap"
            >
              Venue Diagram →
            </button>
            <button
              type="button"
              onClick={() => navigate('crowd-queue')}
              className="px-3 py-1 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap"
            >
              Queue &amp; Shuttle →
            </button>
            <span
              className={`px-2.5 py-1 rounded-md font-label text-label-sm whitespace-nowrap ${
                approachingZones.length === 0 || entryRestricted
                  ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant'
                  : 'bg-light-primary text-light-on-primary'
              }`}
            >
              {approachingZones.length === 0
                ? 'Status Aman'
                : entryRestricted
                  ? 'Pembatasan Aktif'
                  : 'Butuh Tindakan'}
            </span>
          </div>
        </div>

        {approachingZones.length > 0 && (
          <div className="pt-gutter-sm border-t border-light-outline-variant grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
            {approachingZones.map((az) => (
              <div
                key={az.id}
                className="px-gutter-md py-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col text-left min-w-0">
                  <span className="font-label text-label-sm text-light-on-surface truncate">{az.name}</span>
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                    {az.current.toLocaleString('id-ID')} / {az.max.toLocaleString('id-ID')} · Antre ~{az.queued}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-light-primary text-light-on-primary font-mono text-label-sm tabular-nums shrink-0">
                  {az.isCritical ? `Kritis ${az.pct}%` : `${az.pct}%`}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4 Key Operational Metrics: Sold vs Unsold, Checked-in vs Queued, Occupancy, Safe Quota */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        {/* Card 1: Sold vs Unsold Ticket Counts */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-sm text-left h-full">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant">TIKET TERJUAL VS BELUM TERJUAL</span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm items-baseline">
            <div className="flex flex-col">
              <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
                {ticketsSold.toLocaleString('id-ID')}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                Terjual ({soldPct}%)
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-headline-md text-light-secondary tabular-nums">
                {ticketsUnsold.toLocaleString('id-ID')}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                Belum Terjual ({unsoldPct}%)
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div
              className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden"
              role="progressbar"
              aria-valuenow={soldPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Tiket terjual ${soldPct} persen dari ${ticketAllocation}`}
            >
              <div className="h-full bg-light-primary rounded-full" style={{ width: `${soldPct}%` }} />
            </div>
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              Total alokasi: {ticketAllocation.toLocaleString('id-ID')} tiket
            </span>
          </div>
        </article>

        {/* Card 2: Checked-In vs Queued Attendee Estimates (Synced with Queue & Crowd) */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-sm text-left h-full">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            CHECK-IN VS ESTIMASI ANTREAN
          </span>

          <div className="grid grid-cols-2 gap-gutter-sm items-baseline">
            <div className="flex flex-col">
              <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
                {totalCurrent.toLocaleString('id-ID')}
              </span>
              <span className="font-body text-body-sm text-light-secondary tabular-nums">
                Check-In ({checkedInOfSoldPct}%)
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-headline-md text-light-primary tabular-nums">
                ~{totalQueued.toLocaleString('id-ID')}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                Antre ({waitMinutesText})
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div
              className="w-full h-2 rounded-full bg-primary-soft overflow-hidden"
              role="progressbar"
              aria-valuenow={checkedInSharePct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Sudah check-in ${checkedInSharePct} persen dibanding antrean`}
            >
              <div className="h-full bg-light-secondary rounded-full" style={{ width: `${checkedInSharePct}%` }} />
            </div>
            <span className="font-body text-body-sm text-light-secondary tabular-nums">
              +{activeVenue.recentIncrement} masuk • {gateLanes} jalur scan aktif
            </span>
          </div>
        </article>

        {/* Card 3: Total Venue Capacity Utilization */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-sm text-left h-full">
          <span className="font-label text-label-sm text-light-on-surface-variant">OKUPANSI KAPASITAS VENUE</span>
          <p className="font-mono text-headline-md text-light-on-surface tabular-nums">{usedPct}%</p>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {totalCurrent.toLocaleString('id-ID')} / {totalMax.toLocaleString('id-ID')} kapasitas · Batas aman{' '}
            {safeThreshold}%
          </span>
        </article>

        {/* Card 4: Remaining Safe Quota */}
        <article className="bg-light-secondary-container border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-sm text-left h-full">
          <span className="font-label text-label-sm text-light-on-secondary-container">SISA KUOTA VENUE</span>
          <p className="font-mono text-headline-md text-light-on-secondary-container tabular-nums">
            {remainingSafe.toLocaleString('id-ID')}
          </p>
          <span className="font-body text-body-sm text-light-on-secondary-container tabular-nums">
            {headroomBeforeThreshold.toLocaleString('id-ID')} ruang sebelum batas aman · Pintu B{' '}
            {exitBOpen ? 'Terbuka' : 'Tertutup'}
          </span>
        </article>
      </section>

      {/* Per-Zone Capacity Breakdown + Visitor Flow Diagram */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Per-Zone Capacity Metrics List */}
        <article className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
          <div className="flex flex-col gap-1">
            <h2 className="font-title text-title-lg text-light-on-surface">Metrik Kapasitas per Zona Venue</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant text-left">
              Kelola pembatasan masuk per zona atau alihkan kelebihan antrean ke zona longgar. Perubahan langsung
              memperbarui Venue Diagram &amp; Queue Monitoring.
            </p>
          </div>

          {zoneActionFeedback && (
            <div
              role="status"
              className="px-3 py-2 rounded-lg bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm flex items-center justify-between gap-2"
            >
              <span>{zoneActionFeedback}</span>
              <button
                type="button"
                onClick={() => setZoneActionFeedback('')}
                className="font-label text-label-sm underline shrink-0"
              >
                Tutup
              </button>
            </div>
          )}

          <div className="flex flex-col gap-gutter-md">
            {zonesWithMetrics.map((zone, idx) => {
              const isPaused = pausedZoneIds.includes(zone.id);
              const canReroute = zone.id !== lowestZone.id && (zone.isApproaching || zone.queued > 0);
              return (
                <div
                  key={zone.id}
                  className={`p-gutter-md rounded-lg border border-light-outline-variant flex flex-col gap-gutter-sm ${
                    zone.isApproaching || isPaused ? 'bg-primary-soft' : 'bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-title text-title-md text-light-on-surface truncate">{zone.name}</span>
                      {isPaused && (
                        <span className="font-label text-label-sm text-light-primary">· Akses Ditahan</span>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-md font-mono text-label-sm tabular-nums ${
                        zone.isApproaching
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-secondary-container text-light-on-secondary-container'
                      }`}
                    >
                      {zone.isCritical
                        ? `Kritis · ${zone.pct}%`
                        : zone.isApproaching
                          ? `Mendekati Penuh · ${zone.pct}%`
                          : `Normal · ${zone.pct}%`}
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-light-surface-container-lowest overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-240 ${
                        zone.isApproaching ? 'bg-light-primary' : 'bg-light-secondary'
                      }`}
                      style={{ width: `${Math.min(100, zone.pct)}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-1 border-t border-light-outline-variant">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-body-sm text-light-on-surface tabular-nums">
                      <span>
                        Check-In:{' '}
                        <strong className="font-mono font-semibold">
                          {zone.current.toLocaleString('id-ID')} / {zone.max.toLocaleString('id-ID')}
                        </strong>
                      </span>
                      <span>
                        Antre:{' '}
                        <strong className="font-mono font-semibold">~{zone.queued.toLocaleString('id-ID')}</strong>
                      </span>
                      <span>
                        Sisa:{' '}
                        <strong className="font-mono font-semibold">{zone.remaining.toLocaleString('id-ID')}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleZoneAccessPause(zone.id)}
                        className={`px-2.5 py-1 rounded-md border font-label text-label-sm transition-colors whitespace-nowrap ${
                          isPaused
                            ? 'border-light-primary bg-light-primary text-light-on-primary'
                            : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container'
                        }`}
                      >
                        {isPaused ? 'Buka Akses Masuk' : 'Tahan Akses Masuk'}
                      </button>

                      {canReroute && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = rerouteZoneOverflow(zone.id, lowestZone.id);
                            setZoneActionFeedback(res.message);
                          }}
                          className="px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-sm hover:bg-primary-soft transition-colors whitespace-nowrap"
                        >
                          Alihkan ke {lowestZone.name.split(' ')[0]}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMapPinId(getPinIdForZone(zone.id, idx));
                          navigate('venue-diagram');
                        }}
                        className="px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-label text-label-sm hover:text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap"
                      >
                        Diagram →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* Visitor Count Diagram (Bar Chart per Hour + Live Sync Bar) */}
        <article className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-lg text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">Pengunjung per Jam</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant text-left">
                Kolom Live diperbarui otomatis dari pemindaian &amp; perubahan antrean Queue &amp; Crowd
              </p>
            </div>
            <select
              aria-label="Filter zona diagram"
              value={selectedChartKey}
              onChange={(e) => setSelectedChartKey(e.target.value)}
              className="rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-label text-label-sm text-light-on-surface focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary focus:outline-none"
            >
              {Object.values(activeVenue.charts).map((ds) => (
                <option key={ds.id} value={ds.id}>
                  {ds.label}
                </option>
              ))}
            </select>
          </div>

          {/* Responsive Bar Chart */}
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-md flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-6 gap-gutter-sm sm:gap-gutter-md items-end h-64 pt-gutter-lg">
              {livePoints.map((pt) => {
                const pct = Math.round((pt.val / Math.max(1, liveChartMax)) * 100);
                const isHigh = pct >= safeThreshold;
                return (
                  <div key={pt.hour} className="flex flex-col items-center justify-end gap-gutter-xs h-full">
                    <span className="font-mono text-label-sm text-light-on-surface tabular-nums">
                      {pt.val.toLocaleString('id-ID')}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-md transition-all duration-240 ${
                          isHigh
                            ? 'bg-light-primary'
                            : 'bg-light-secondary-container border border-light-secondary'
                        }`}
                        style={{ height: `${Math.max(pct, 12)}%` }}
                      />
                    </div>
                    <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                      {pt.hour}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-md mt-gutter-sm border-t border-light-outline-variant">
              <div className="flex items-center gap-gutter-md">
                <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface">
                  <span className="w-3 h-3 rounded-sm bg-light-secondary-container border border-light-secondary inline-block" />
                  <span>Normal (&lt;{safeThreshold}%)</span>
                </span>
                <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface">
                  <span className="w-3 h-3 rounded-sm bg-light-primary inline-block" />
                  <span>Mendekati Batas (≥{safeThreshold}%)</span>
                </span>
              </div>
              <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                Puncak: {highestPoint.hour} ({highestPoint.val.toLocaleString('id-ID')})
              </span>
            </div>
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}
