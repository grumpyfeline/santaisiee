import React, { useState } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import { comparePriority } from '../data/deploymentDefaults';
import { DashboardShell } from './DashboardShell';
import type { AssignmentStatus, DeploymentPriority } from '../types/santai';

function getPriorityStyle(priority: DeploymentPriority): string {
  switch (priority) {
    case 'Critical':
      return 'bg-red-700 text-white';
    case 'High':
      return 'bg-amber-300 text-stone-950';
    case 'Medium':
      return 'bg-yellow-200 text-stone-950';
    default:
      return 'bg-light-secondary-container text-light-on-secondary-container';
  }
}

function getAssignmentBadgeStyle(status: AssignmentStatus): string {
  switch (status) {
    case 'Completed':
      return 'bg-light-secondary-container text-light-on-secondary-container';
    case 'On Site':
    case 'In Progress':
      return 'bg-light-primary text-light-on-primary';
    case 'Accepted':
      return 'bg-primary-soft text-light-primary';
    case 'Declined':
      return 'bg-light-error-container text-light-on-error-container';
    case 'Awaiting Response':
    default:
      return 'bg-amber-200 text-stone-950';
  }
}

export function StaffOperationsPage() {
  const {
    activeVenue,
    waitMinutesText,
    latestStaffAlert,
    tasks,
    toggleTask,
    fieldReports,
    submitFieldReport,
    deployments,
    staffPool,
    staffNotifications,
    respondToAssignment,
    updateAssignmentProgress,
    markNotificationRead,
  } = useSantaiSie();

  const [location, setLocation] = useState('Gerbang Timur');
  const [issue, setIssue] = useState('Kepadatan Pengunjung Tinggi');
  const [notes, setNotes] = useState('');
  const [reportError, setReportError] = useState('');

  // Deployment notification & assignment interaction states
  const [staffFilterId, setStaffFilterId] = useState<string>('all');
  const [decliningAssignmentId, setDecliningAssignmentId] = useState<string | null>(null);
  const [declineReasons, setDeclineReasons] = useState<Record<string, string>>({});
  const [completingAssignmentId, setCompletingAssignmentId] = useState<string | null>(null);
  const [completionNotesMap, setCompletionNotesMap] = useState<Record<string, string>>({});

  const totalCurrent = activeVenue.zones.reduce((sum, z) => sum + z.current, 0);
  const totalMax = activeVenue.zones.reduce((sum, z) => sum + z.max, 0);

  const assignmentRows = deployments
    .filter((dep) => dep.status !== 'Cancelled')
    .flatMap((dep) =>
      dep.assignments.map((asg) => {
        const notif = staffNotifications.find((n) => n.assignmentId === asg.id);
        return { dep, asg, notif };
      }),
    )
    .filter((row) => staffFilterId === 'all' || row.asg.staffId === staffFilterId)
    .sort((a, b) => comparePriority(a.dep.priority, b.dep.priority));

  const unreadCount = staffNotifications.filter(
    (n) => !n.read && (staffFilterId === 'all' || n.staffId === staffFilterId),
  ).length;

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
          Terima atau kelola penugasan deployment dari Event Organizer, selesaikan tugas aktif, pantau informasi
          kapasitas terbaru, dan laporkan kondisi lapangan secara real-time.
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
        <span className="px-2.5 py-1 rounded-md bg-light-primary text-light-on-primary font-mono text-label-sm shrink-0 self-start sm:self-center tabular-nums whitespace-nowrap">
          {latestStaffAlert.time}
        </span>
      </section>

      {/* Notifikasi & Penugasan Deployment dari Event Organizer */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-label-sm text-light-primary">PENUGASAN &amp; NOTIFIKASI DEPLOYMENT</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-light-primary text-light-on-primary font-label text-[11px]">
                  {unreadCount} Belum Dibaca
                </span>
              )}
            </div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Instruksi Penempatan Lokasi &amp; Pembaruan Status Lapangan
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Diurutkan dari prioritas Critical. Setiap pembaruan langsung tersinkron ke Live Deployment Tracking.
            </p>
          </div>

          <label className="flex flex-col gap-1 min-w-[230px]">
            <span className="font-label text-label-sm text-light-on-surface-variant">Tampilkan Untuk Staf</span>
            <select
              value={staffFilterId}
              onChange={(e) => setStaffFilterId(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
            >
              <option value="all">Semua Staf Bertugas ({assignmentRows.length})</option>
              {staffPool.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.specialization})
                </option>
              ))}
            </select>
          </label>
        </div>

        {assignmentRows.length === 0 ? (
          <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-dashed border-light-outline-variant font-body text-body-sm text-light-on-surface-variant">
            Belum ada penugasan deployment aktif untuk filter staf ini di {activeVenue.name}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {assignmentRows.map(({ dep, asg, notif }) => {
              const isUnread = Boolean(notif && !notif.read);
              const isDeclining = decliningAssignmentId === asg.id;
              const isCompleting = completingAssignmentId === asg.id;

              return (
                <article
                  key={asg.id}
                  className={`p-gutter-md rounded-xl border flex flex-col justify-between gap-3 ${
                    isUnread
                      ? 'bg-primary-soft/40 border-light-primary'
                      : 'bg-light-surface-container-low border-light-outline-variant'
                  }`}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm flex items-center justify-center shrink-0">
                          {asg.staffInitials}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-body-md font-semibold text-light-on-surface truncate">
                            {asg.staffName}
                          </span>
                          <span className="font-body text-[11px] text-light-on-surface-variant">
                            {asg.specialization}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <span className={`px-2 py-0.5 rounded-md font-label text-[11px] ${getPriorityStyle(dep.priority)}`}>
                          {dep.priority}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md font-label text-[11px] ${getAssignmentBadgeStyle(
                            asg.status,
                          )}`}
                        >
                          {asg.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <h3 className="font-title text-title-md text-light-on-surface">{dep.title}</h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-body text-label-sm text-light-on-surface-variant">
                        <span>
                          Tujuan:{' '}
                          <strong className="text-light-on-surface">
                            {dep.locationName} (#{dep.mapPointNumber})
                          </strong>
                        </span>
                        <span>
                          Venue: <strong className="text-light-on-surface">{activeVenue.name}</strong>
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface bg-light-surface-container-lowest p-2.5 rounded-lg border border-light-outline-variant">
                        {dep.instructions}
                      </p>
                      {dep.notes && (
                        <span className="font-body text-[11px] text-light-on-surface-variant">
                          Catatan Admin: {dep.notes}
                        </span>
                      )}
                      <span className="font-body text-[11px] text-light-on-surface-variant">
                        Ditugaskan oleh <strong className="text-light-on-surface">{dep.assignedBy}</strong> •{' '}
                        <span className="font-mono">{notif?.timestamp ?? dep.createdAt}</span>
                      </span>
                    </div>
                  </div>

                  {/* Lifecycle Action Controls */}
                  <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
                    {asg.status === 'Awaiting Response' && !isDeclining && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => respondToAssignment(dep.id, asg.id, 'accept')}
                          className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container whitespace-nowrap"
                        >
                          Accept Assignment
                        </button>
                        <button
                          type="button"
                          onClick={() => setDecliningAssignmentId(asg.id)}
                          className="px-4 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-label text-label-sm hover:bg-light-error-container whitespace-nowrap"
                        >
                          Decline
                        </button>
                        {isUnread && notif && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(notif.id)}
                            className="ml-auto font-label text-[11px] text-light-primary underline"
                          >
                            Tandai Dibaca
                          </button>
                        )}
                      </div>
                    )}

                    {asg.status === 'Awaiting Response' && isDeclining && (
                      <div className="flex flex-col gap-2 p-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm text-light-on-surface">
                            Alasan Penolakan (Opsional)
                          </span>
                          <input
                            type="text"
                            value={declineReasons[asg.id] ?? ''}
                            onChange={(e) =>
                              setDeclineReasons((prev) => ({ ...prev, [asg.id]: e.target.value }))
                            }
                            className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-body text-body-sm"
                          />
                          <span className="font-body text-[11px] text-light-on-surface-variant">
                            Contoh: Sedang menangani kendala di gerbang lain
                          </span>
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              respondToAssignment(dep.id, asg.id, 'decline', declineReasons[asg.id] ?? '');
                              setDecliningAssignmentId(null);
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-light-error text-white font-label text-label-sm"
                          >
                            Konfirmasi Tolak
                          </button>
                          <button
                            type="button"
                            onClick={() => setDecliningAssignmentId(null)}
                            className="px-3 py-1.5 rounded-lg border border-light-outline-variant font-label text-label-sm"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}

                    {asg.status === 'Accepted' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateAssignmentProgress(dep.id, asg.id, 'onsite')}
                          className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
                        >
                          Mark as On Site
                        </button>
                        <span className="font-body text-[11px] text-light-on-surface-variant">
                          Diterima pukul {asg.acceptedAt}
                        </span>
                      </div>
                    )}

                    {(asg.status === 'On Site' || asg.status === 'In Progress') && !isCompleting && (
                      <div className="flex flex-wrap items-center gap-2">
                        {asg.status === 'On Site' && (
                          <button
                            type="button"
                            onClick={() => updateAssignmentProgress(dep.id, asg.id, 'in_progress')}
                            className="px-3.5 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container"
                          >
                            Tandai In Progress
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setCompletingAssignmentId(asg.id)}
                          className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
                        >
                          Mark as Completed
                        </button>
                        {asg.onSiteAt && (
                          <span className="font-body text-[11px] text-light-on-surface-variant">
                            Tiba pukul {asg.onSiteAt}
                          </span>
                        )}
                      </div>
                    )}

                    {(asg.status === 'On Site' || asg.status === 'In Progress') && isCompleting && (
                      <div className="flex flex-col gap-2 p-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm text-light-on-surface">
                            Catatan Penyelesaian Tugas
                          </span>
                          <input
                            type="text"
                            value={completionNotesMap[asg.id] ?? ''}
                            onChange={(e) =>
                              setCompletionNotesMap((prev) => ({ ...prev, [asg.id]: e.target.value }))
                            }
                            className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-body text-body-sm"
                          />
                          <span className="font-body text-[11px] text-light-on-surface-variant">
                            Contoh: Arus pengunjung terurai dan akses kembali normal
                          </span>
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              updateAssignmentProgress(
                                dep.id,
                                asg.id,
                                'completed',
                                completionNotesMap[asg.id] ?? '',
                              );
                              setCompletingAssignmentId(null);
                            }}
                            className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                          >
                            Kirim &amp; Selesaikan
                          </button>
                          <button
                            type="button"
                            onClick={() => setCompletingAssignmentId(null)}
                            className="px-3 py-1.5 rounded-lg border border-light-outline-variant font-label text-label-sm"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}

                    {asg.status === 'Completed' && (
                      <div className="p-2 rounded-lg bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm">
                        Selesai pukul {asg.completedAt}
                        {asg.completionNotes ? ` — ${asg.completionNotes}` : ''}
                      </div>
                    )}

                    {asg.status === 'Declined' && (
                      <div className="p-2 rounded-lg bg-light-error-container text-light-on-error-container font-body text-label-sm">
                        Ditolak{asg.declineReason ? ` — Alasan: ${asg.declineReason}` : ''}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Main 2-Column Grid (Preserved Existing Tasks, Venue Info & Field Reports) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Tugas & Informasi Venue Real-time */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          {/* Daftar Tugas Staf */}
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">Tugas Panitia Aktif</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Tandai tugas operasional rutin yang sudah diselesaikan di lapangan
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
                    className={`px-3.5 py-1.5 rounded-lg font-label text-label-sm shrink-0 transition-colors duration-120 whitespace-nowrap ${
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
                {activeVenue.id === 'bali-arts' ? (
                  <>
                    <option value="Main Stage Garuda">Main Stage Garuda</option>
                    <option value="Galeri Kriya">Galeri Kriya</option>
                    <option value="Pasar Desain">Pasar Desain</option>
                  </>
                ) : (
                  <>
                    <option value="Bloomverse Main Stage (Biom Land)">Bloomverse Main Stage (Biom Land)</option>
                    <option value="Labyrinth Convention Center">Labyrinth Convention Center</option>
                    <option value="Earth Sentinels – Biom Land">Earth Sentinels – Biom Land (9 Area)</option>
                    <option value="Magic Garden">Magic Garden (Area Penyangga)</option>
                  </>
                )}
                <option value="Pintu Keluar B">Pintu Keluar B</option>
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
              className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-120 self-start whitespace-nowrap"
            >
              <span>Kirim Laporan Kondisi</span>
            </button>

            <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs" aria-live="polite">
              <span className="font-label text-label-sm text-light-on-surface-variant">LAPORAN TERKIRIM REAL-TIME</span>
              {fieldReports.map((rep) => (
                <div
                  key={rep.id}
                  className={`flex flex-wrap items-center justify-between gap-2 ${
                    rep.isNew
                      ? 'font-body text-body-sm text-light-on-secondary-container bg-light-secondary-container px-3 py-2 rounded-md'
                      : 'font-body text-body-sm text-light-on-surface'
                  }`}
                >
                  <span>
                    {rep.timestamp} • {rep.location}
                    {rep.isNew ? ` (${rep.issue})` : ''} — {rep.notes}
                  </span>
                  {rep.linkedDeploymentId && (
                    <span className="px-2 py-0.5 rounded-md bg-primary-soft text-light-primary font-label text-[11px] shrink-0">
                      Ditindaklanjuti (Deployment)
                    </span>
                  )}
                </div>
              ))}
            </div>
          </form>
        </article>
      </section>
    </DashboardShell>
  );
}
