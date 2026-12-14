import React from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import { DashboardShell } from './DashboardShell';
import { NuanuSemi3DMap, type MapHotspot } from './NuanuSemi3DMap';

export function CrowdQueueMonitoringPage() {
  const {
    activeVenue,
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
  } = useSantaiSie();

  const isQueueNormal = gateLanes !== '2';

  const handleReportSpot = (hotspot: MapHotspot) => {
    sendStaffNotification({
      title: `Notifikasi Kepadatan: ${hotspot.name} (${hotspot.densityPct}%)`,
      body: `${hotspot.statusNote} Tindakan yang disarankan: ${hotspot.recommendedAction}`,
    });
  };

  return (
    <DashboardShell>
      {/* Page Title + Single Primary Action */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md text-left">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-primary">{activeVenue.name}</span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Kelola Queue &amp; Crowd Monitoring
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-left text-pretty max-w-2xl">
            Pantau titik kepadatan pengunjung pada peta interaktif semi-3D, periksa data pemindaian akses, atur jalur
            antrean, dan kirim notifikasi real-time ke staf saat area padat atau pintu keluar tertutup.
          </p>
        </div>

        <button
          type="button"
          onClick={() => sendStaffNotification()}
          className="inline-flex items-center justify-center gap-gutter-sm px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-120 self-start md:self-auto shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            campaign
          </span>
          <span>Kirim Notifikasi ke Staff</span>
        </button>
      </section>

      {/* Live Alert Banner */}
      <section
        className="bg-primary-soft border border-light-outline-variant rounded-xl p-gutter-md sm:p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md text-left"
        role="alert"
      >
        <div className="flex items-start gap-gutter-md">
          <span
            className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-title-lg">door_front</span>
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-md text-light-on-surface">
              {exitBOpen
                ? 'Pintu Keluar B Terbuka • Pantauan Kepadatan Gerbang Timur'
                : 'Area Padat Terdeteksi: Gerbang Timur (Antrean 14 mnt) & Pintu Keluar B Tertutup'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface text-left">
              {staffNotified
                ? 'Notifikasi pengalihan antrean dan status pintu keluar telah dikirim ke seluruh perangkat staf lapangan.'
                : 'Klik titik padat pada peta semi-3D atau sesuaikan pengaturan antrean untuk mengirim instruksi ke staf lapangan.'}
            </p>
          </div>
        </div>
        <span
          className={`px-3 py-1 rounded-full font-label text-label-sm shrink-0 self-start sm:self-center whitespace-nowrap ${
            staffNotified
              ? 'bg-light-secondary-container text-light-on-secondary-container'
              : 'bg-light-primary text-light-on-primary'
          }`}
        >
          {staffNotified ? 'Terkirim ke 12 Staf' : 'Siap Dikirim (12 Staf)'}
        </span>
      </section>

      {/* Semi-3D Interactive Crowd Monitoring Diagram */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div>
            <span className="font-label text-label-sm text-light-primary">PROSES CROWD MONITORING</span>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Diagram Kepadatan Pengunjung Semi-3D ({activeVenue.name})
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant text-left">
              Sorotan kuning hingga merah menandakan tingkat kepadatan pengunjung di setiap titik venue. Pilih pilar
              lokasi untuk melihat detail dan mengirim laporan ke staf.
            </p>
          </div>
          <span className="font-label text-label-sm text-light-on-surface-variant shrink-0">Pembaruan Real-time</span>
        </div>

        <NuanuSemi3DMap
          activeVenue={activeVenue}
          queueRedirected={queueRedirected}
          exitBOpen={exitBOpen}
          gateLanes={gateLanes}
          onToggleQueueRedirect={toggleQueueRedirect}
          onToggleExitB={toggleExitB}
          onSimulateScan={simulateScan}
          onReportSpotToStaff={handleReportSpot}
        />
      </section>

      {/* Queue Controls & Live Access Scan Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Kelola Queue */}
        <article className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md text-left">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-primary">PROSES KELOLA QUEUE</span>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Update Queue &amp; Pengaturan Pintu
            </h2>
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
              className={`px-3 py-1 rounded-full font-label text-label-sm shrink-0 whitespace-nowrap ${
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
              className="px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors whitespace-nowrap"
            >
              {queueRedirected ? 'Pulihkan Jalur Timur' : 'Alihkan ke Jalur Utara'}
            </button>
            <button
              type="button"
              onClick={toggleExitB}
              className="px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors whitespace-nowrap"
            >
              {exitBOpen ? 'Tutup Pintu Keluar B' : 'Buka Pintu Keluar B'}
            </button>
          </div>
        </article>

        {/* Live Access Scan Data Table */}
        <article className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">Data Pemindaian Akses Terbaru</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant text-left">
                Sistem memperbarui data kapasitas, antrean, dan peta kepadatan venue secara real-time
              </p>
            </div>
            <button
              type="button"
              onClick={simulateScan}
              className="px-3.5 py-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container shrink-0 whitespace-nowrap"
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
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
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
      </section>
    </DashboardShell>
  );
}
