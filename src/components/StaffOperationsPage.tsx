import React, { useState } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import { DashboardShell } from './DashboardShell';

export function StaffOperationsPage() {
  const {
    activeVenue,
    waitMinutesText,
    latestStaffAlert,
    tasks,
    toggleTask,
    fieldReports,
    submitFieldReport,
  } = useSantaiSie();

  const [location, setLocation] = useState('Gerbang Timur');
  const [issue, setIssue] = useState('Kepadatan Pengunjung Tinggi');
  const [notes, setNotes] = useState('');
  const [reportError, setReportError] = useState('');

  const totalCurrent = activeVenue.zones.reduce((sum, z) => sum + z.current, 0);
  const totalMax = activeVenue.zones.reduce((sum, z) => sum + z.max, 0);

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setReportError('Mohon isi catatan kondisi singkat agar tim pusat dapat menindaklanjuti.');
      return;
    }
    setReportError('');
    submitFieldReport(location, issue, notes);
    setNotes('');
  };

  return (
    <DashboardShell>
      {/* Page Title */}
      <section className="flex flex-col gap-gutter-xs text-left">
        <span className="font-label text-label-sm text-light-primary">{activeVenue.name}</span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          Menu Operasional Lapangan
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant text-left text-pretty">
          Lihat tugas aktif, informasi kapasitas venue terbaru, notifikasi real-time dari Event Organizer, serta laporkan
          kondisi lapangan jika ditemukan kendala.
        </p>
      </section>

      {/* Notifikasi Real-time dari Admin EO */}
      <section
        className="bg-primary-soft border border-light-outline-variant rounded-xl p-gutter-md sm:p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md text-left"
        role="alert"
      >
        <div className="flex items-start gap-gutter-md">
          <span
            className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-title-lg">notifications_active</span>
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-md text-light-on-surface">{latestStaffAlert.title}</h2>
            <p className="font-body text-body-sm text-light-on-surface text-left">{latestStaffAlert.body}</p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-light-primary text-light-on-primary font-mono text-label-sm shrink-0 self-start sm:self-center tabular-nums whitespace-nowrap">
          {latestStaffAlert.time}
        </span>
      </section>

      {/* Main 2-Column Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Tugas & Informasi Venue Real-time */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          {/* Daftar Tugas Staf */}
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">Tugas Panitia Aktif</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Tandai tugas yang sudah diselesaikan di lapangan
              </p>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-title text-title-md text-light-on-surface">{task.title}</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">{task.subtitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-pressed={task.done}
                    className={`px-3.5 py-1.5 rounded-full font-label text-label-sm shrink-0 transition-colors duration-120 whitespace-nowrap ${
                      task.done
                        ? 'bg-light-secondary-container text-light-on-secondary-container'
                        : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    {task.done ? 'Selesai' : 'Tandai Selesai'}
                  </button>
                </div>
              ))}
            </div>
          </article>

          {/* Informasi Venue Terbaru */}
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">Informasi Venue Terbaru</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Ringkasan kapasitas, queue, dan kondisi area secara real-time
              </p>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant">Kapasitas Venue</span>
                <p className="font-mono text-title-lg text-light-on-surface tabular-nums">
                  {totalCurrent.toLocaleString('id-ID')} / {totalMax.toLocaleString('id-ID')}
                </p>
              </div>
              <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant">Antrean Gerbang Timur</span>
                <p className="font-mono text-title-lg text-light-on-surface tabular-nums">{waitMinutesText}</p>
              </div>
            </div>
          </article>
        </div>

        {/* Right: Laporkan Kondisi Lapangan */}
        <article className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">Laporkan Kondisi Lapangan</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Kirim laporan kendala langsung agar sistem memperbarui data secara real-time untuk Event Organizer.
            </p>
          </div>

          <form onSubmit={handleSubmitReport} className="flex flex-col gap-gutter-md text-left" noValidate>
            <label className="flex flex-col gap-gutter-xs text-left">
              <span className="font-label text-label-lg text-light-on-surface">Lokasi / Titik Venue</span>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary focus:outline-none"
              >
                <option value="Gerbang Timur">Gerbang Timur</option>
                <option value="Amphitheater Utama">Amphitheater Utama</option>
                <option value="Pintu Keluar B">Pintu Keluar B</option>
                <option value="Koridor Tengah">Koridor Tengah</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs text-left">
              <span className="font-label text-label-lg text-light-on-surface">Jenis Kendala Lapangan</span>
              <select
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary focus:outline-none"
              >
                <option value="Kepadatan Pengunjung Tinggi">Kepadatan Pengunjung Tinggi</option>
                <option value="Pintu Keluar Tertutup / Terhambat">Pintu Keluar Tertutup / Terhambat</option>
                <option value="Antrean Pemindaian Melambat">Antrean Pemindaian Melambat</option>
                <option value="Butuh Penambahan Staf">Butuh Penambahan Staf</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs text-left">
              <span className="font-label text-label-lg text-light-on-surface">Catatan Kondisi Singkat</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                required
                aria-describedby="report-notes-hint"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary focus:outline-none"
              />
              <span id="report-notes-hint" className="font-body text-body-sm text-light-on-surface-variant">
                Jelaskan situasi singkat agar tim pusat cepat mengambil tindakan
              </span>
            </label>

            {reportError && (
              <p
                className="font-body text-body-sm text-light-on-error-container bg-light-error-container px-4 py-2.5 rounded-lg text-left"
                role="alert"
              >
                {reportError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-gutter-sm px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-120 self-start whitespace-nowrap"
            >
              <span>Kirim Laporan Kondisi</span>
            </button>

            <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs" aria-live="polite">
              <span className="font-label text-label-sm text-light-on-surface-variant">LAPORAN TERKIRIM REAL-TIME</span>
              {fieldReports.map((rep) => (
                <p
                  key={rep.id}
                  className={
                    rep.isNew
                      ? 'font-body text-body-sm text-light-on-secondary-container bg-light-secondary-container px-3 py-2 rounded-md'
                      : 'font-body text-body-sm text-light-on-surface'
                  }
                >
                  {rep.timestamp} • {rep.location}
                  {rep.isNew ? ` (${rep.issue})` : ''} — {rep.notes}
                </p>
              ))}
            </div>
          </form>
        </article>
      </section>
    </DashboardShell>
  );
}
