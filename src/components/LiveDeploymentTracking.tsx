import React, { useState } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import { comparePriority } from '../data/deploymentDefaults';
import type { AssignmentStatus, DeploymentPriority, DeploymentStatus } from '../types/santai';

type TrackingFilter =
  | 'All'
  | 'Awaiting Response'
  | 'Accepted'
  | 'On Site'
  | 'In Progress'
  | 'Completed'
  | 'Declined';

const FILTERS: TrackingFilter[] = [
  'All',
  'Awaiting Response',
  'Accepted',
  'On Site',
  'In Progress',
  'Completed',
  'Declined',
];

function getDeploymentBadgeClass(status: DeploymentStatus | AssignmentStatus): string {
  switch (status) {
    case 'Completed':
      return 'bg-light-secondary-container text-light-on-secondary-container';
    case 'On Site':
    case 'In Progress':
      return 'bg-light-primary text-light-on-primary';
    case 'Accepted':
      return 'bg-primary-soft text-light-primary';
    case 'Declined':
    case 'Cancelled':
      return 'bg-light-error-container text-light-on-error-container';
    case 'Awaiting Response':
    default:
      return 'bg-amber-200 text-stone-950';
  }
}

function getPriorityClass(priority: DeploymentPriority): string {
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

export function LiveDeploymentTracking({ onSelectMapPin }: { onSelectMapPin?: (pinId: string) => void }) {
  const {
    isManager,
    navigate,
    deployments,
    staffPool,
    staffNotifications,
    deploymentActivity,
    cancelDeployment,
    reassignDeploymentStaff,
    respondToAssignment,
    updateAssignmentProgress,
  } = useSantaiSie();

  const [activeFilter, setActiveFilter] = useState<TrackingFilter>('All');
  const [subTab, setSubTab] = useState<'deployments' | 'notifications' | 'timeline'>('deployments');
  const [reassignTarget, setReassignTarget] = useState<{ deploymentId: string; replaceAssignmentId?: string } | null>(
    null,
  );
  const [selectedReplacementId, setSelectedReplacementId] = useState<string>('');
  const [trackingNotice, setTrackingNotice] = useState<string>('');

  const availableStaff = staffPool.filter((s) => s.status === 'Available');

  const filteredDeployments = [...deployments]
    .filter((dep) => {
      if (activeFilter === 'All') return true;
      return dep.status === activeFilter || dep.assignments.some((a) => a.status === activeFilter);
    })
    .sort((a, b) => comparePriority(a.priority, b.priority));

  const handleOpenReassign = (deploymentId: string, replaceAssignmentId?: string) => {
    setReassignTarget({ deploymentId, replaceAssignmentId });
    setSelectedReplacementId(availableStaff[0]?.id ?? '');
    setTrackingNotice('');
  };

  const handleConfirmReassign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignTarget || !selectedReplacementId) return;
    const res = reassignDeploymentStaff(
      reassignTarget.deploymentId,
      selectedReplacementId,
      reassignTarget.replaceAssignmentId,
    );
    setTrackingNotice(res.message);
    if (res.ok) {
      setReassignTarget(null);
    }
  };

  return (
    <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
        <div>
          <span className="font-label text-label-sm text-light-primary">C. LIVE DEPLOYMENT TRACKING</span>
          <h2 className="font-title text-title-lg text-light-on-surface">
            Pelacakan Penugasan, Notifikasi &amp; Linimasa Aktivitas
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant text-left">
            Pantau respons staf (diterima, ditolak, tiba di lokasi, hingga selesai), batalkan, atau tugaskan ulang
            secara real-time.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Tampilan pelacakan deployment"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant self-start md:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'deployments'}
            onClick={() => setSubTab('deployments')}
            className={`px-3 py-1 rounded-md font-label text-label-sm whitespace-nowrap ${
              subTab === 'deployments'
                ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant shadow-xs'
                : 'text-light-on-surface-variant'
            }`}
          >
            Penugasan ({deployments.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'notifications'}
            onClick={() => setSubTab('notifications')}
            className={`px-3 py-1 rounded-md font-label text-label-sm whitespace-nowrap ${
              subTab === 'notifications'
                ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant shadow-xs'
                : 'text-light-on-surface-variant'
            }`}
          >
            Notifikasi ({staffNotifications.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'timeline'}
            onClick={() => setSubTab('timeline')}
            className={`px-3 py-1 rounded-md font-label text-label-sm whitespace-nowrap ${
              subTab === 'timeline'
                ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant shadow-xs'
                : 'text-light-on-surface-variant'
            }`}
          >
            Linimasa ({deploymentActivity.length})
          </button>
        </div>
      </div>

      {trackingNotice && (
        <div
          role="status"
          className="px-4 py-2 rounded-lg bg-light-secondary-container text-light-on-secondary-container font-body text-body-sm flex items-center justify-between gap-2"
        >
          <span>{trackingNotice}</span>
          <button type="button" onClick={() => setTrackingNotice('')} className="font-label text-label-sm underline">
            Tutup
          </button>
        </div>
      )}

      {subTab === 'deployments' && (
        <>
          {/* Clean Underline Filter Bar (no pill bloat) */}
          <div
            className="flex flex-wrap items-center gap-1 border-b border-light-outline-variant pb-1"
            role="group"
            aria-label="Filter status deployment"
          >
            {FILTERS.map((flt) => {
              const isActive = activeFilter === flt;
              return (
                <button
                  key={flt}
                  type="button"
                  onClick={() => setActiveFilter(flt)}
                  className={`px-3 py-1.5 rounded-md font-label text-label-sm transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-primary-soft text-light-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                  }`}
                >
                  {flt}
                </button>
              );
            })}
          </div>

          {filteredDeployments.length === 0 ? (
            <div className="p-gutter-lg rounded-xl bg-light-surface-container-low border border-dashed border-light-outline-variant text-left flex flex-col gap-1">
              <span className="font-title text-title-md text-light-on-surface">
                Belum ada penugasan untuk filter &ldquo;{activeFilter}&rdquo;
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Pilih titik pada peta semi-3D lalu klik &ldquo;Deploy Staff to This Location&rdquo; atau seret staf ke
                kartu zona di atas.
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {filteredDeployments.map((dep) => {
                const isMutable = dep.status !== 'Completed' && dep.status !== 'Cancelled';
                return (
                  <article
                    key={dep.id}
                    className="p-gutter-md rounded-xl bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectMapPin?.(dep.mapPinId)}
                            className="px-2 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-label-sm text-light-primary hover:bg-primary-soft"
                          >
                            #{dep.mapPointNumber} {dep.locationName}
                          </button>
                          <h3 className="font-title text-title-md text-light-on-surface">{dep.title}</h3>
                        </div>
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Dikirim pukul <span className="font-mono">{dep.createdAt}</span> oleh {dep.assignedBy} •
                          Instruksi: {dep.instructions}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <span className={`px-2 py-0.5 rounded-md font-label text-label-sm ${getPriorityClass(dep.priority)}`}>
                          {dep.priority}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md font-label text-label-sm ${getDeploymentBadgeClass(
                            dep.status,
                          )}`}
                        >
                          {dep.status}
                        </span>
                      </div>
                    </div>

                    {/* Individual Staff Assignment Statuses */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {dep.assignments.map((asg) => (
                        <div
                          key={asg.id}
                          className="p-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-7 h-7 rounded-full bg-light-primary text-light-on-primary font-label text-[11px] flex items-center justify-center shrink-0">
                                {asg.staffInitials}
                              </span>
                              <div className="flex flex-col min-w-0">
                                <span className="font-label text-label-sm text-light-on-surface truncate">
                                  {asg.staffName}
                                </span>
                                <span className="font-body text-[11px] text-light-on-surface-variant">
                                  {asg.specialization}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md font-label text-[11px] shrink-0 ${getDeploymentBadgeClass(
                                asg.status,
                              )}`}
                            >
                              {asg.status}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-body text-light-on-surface-variant">
                            <span>
                              Respons: <strong className="text-light-on-surface">{asg.acceptedAt ? `Diterima (${asg.acceptedAt})` : asg.status === 'Declined' ? 'Ditolak' : 'Menunggu'}</strong>
                            </span>
                            <span>
                              Tiba: <strong className="text-light-on-surface">{asg.onSiteAt ? `On Site (${asg.onSiteAt})` : 'Belum tiba'}</strong>
                            </span>
                            <span>
                              Selesai: <strong className="text-light-on-surface">{asg.completedAt ? asg.completedAt : 'Proses'}</strong>
                            </span>
                          </div>

                          {asg.declineReason && (
                            <span className="font-body text-[11px] text-light-on-error-container bg-light-error-container px-2 py-1 rounded">
                              Alasan penolakan: {asg.declineReason}
                            </span>
                          )}
                          {asg.completionNotes && (
                            <span className="font-body text-[11px] text-light-on-secondary-container bg-light-secondary-container px-2 py-1 rounded">
                              Catatan selesai: {asg.completionNotes}
                            </span>
                          )}

                          {isManager && isMutable && (asg.status === 'Declined' || asg.status === 'Awaiting Response') && (
                            <button
                              type="button"
                              onClick={() => handleOpenReassign(dep.id, asg.id)}
                              className="self-start px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-primary font-label text-[11px] hover:bg-primary-soft"
                            >
                              Tugaskan Pengganti
                            </button>
                          )}

                          {!isManager && isMutable && asg.status === 'Awaiting Response' && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  respondToAssignment(dep.id, asg.id, 'accept');
                                  setTrackingNotice(
                                    `Permintaan penugasan untuk ${asg.staffName} di ${dep.locationName} diterima.`,
                                  );
                                }}
                                className="px-3 py-1 rounded-md bg-light-primary text-light-on-primary font-label text-[11px] hover:bg-light-primary-container"
                              >
                                Accept Request
                              </button>
                              <button
                                type="button"
                                onClick={() => navigate('staff')}
                                className="px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-[11px] hover:bg-light-surface-container"
                              >
                                Kelola di Operasional Staf →
                              </button>
                            </div>
                          )}

                          {!isManager && isMutable && asg.status === 'Accepted' && (
                            <button
                              type="button"
                              onClick={() => {
                                updateAssignmentProgress(dep.id, asg.id, 'onsite');
                                setTrackingNotice(`${asg.staffName} ditandai sudah tiba di ${dep.locationName}.`);
                              }}
                              className="self-start px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-primary font-label text-[11px] hover:bg-primary-soft"
                            >
                              Tandai Sudah di Lokasi (On Site)
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Admin Controls: Reassign & Cancel (Manager Only) */}
                    {isManager && isMutable && (
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
                        <button
                          type="button"
                          onClick={() => handleOpenReassign(dep.id)}
                          className="px-3.5 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container"
                        >
                          + Tambah / Reassign Staf
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelDeployment(dep.id)}
                          className="px-3.5 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-label text-label-sm hover:bg-light-error-container"
                        >
                          Batalkan Deployment
                        </button>
                      </div>
                    )}

                    {/* Inline Reassign Form (Manager Only) */}
                    {isManager && reassignTarget?.deploymentId === dep.id && (
                      <form
                        onSubmit={handleConfirmReassign}
                        className="p-3 rounded-lg bg-light-surface-container-lowest border border-light-primary flex flex-wrap items-end gap-2"
                      >
                        <label className="flex flex-col gap-1 flex-1 min-w-[200px]">
                          <span className="font-label text-label-sm text-light-on-surface">
                            Pilih Staf Pengganti (Hanya Available)
                          </span>
                          <select
                            value={selectedReplacementId}
                            onChange={(e) => setSelectedReplacementId(e.target.value)}
                            className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-body text-body-sm"
                          >
                            {availableStaff.length === 0 ? (
                              <option value="">Tidak ada staf Available saat ini</option>
                            ) : (
                              availableStaff.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name} ({s.id}) — {s.specialization}
                                </option>
                              ))
                            )}
                          </select>
                        </label>
                        <button
                          type="submit"
                          disabled={availableStaff.length === 0}
                          className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-50"
                        >
                          Tugaskan Sekarang
                        </button>
                        <button
                          type="button"
                          onClick={() => setReassignTarget(null)}
                          className="px-3 py-1.5 rounded-lg border border-light-outline-variant font-label text-label-sm"
                        >
                          Batal
                        </button>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {subTab === 'notifications' && (
        <div className="flex flex-col gap-2">
          {staffNotifications.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant p-gutter-md rounded-lg bg-light-surface-container-low border border-dashed border-light-outline-variant">
              Belum ada notifikasi penugasan staf yang dikirim untuk venue ini.
            </p>
          ) : (
            [...staffNotifications]
              .sort((a, b) => comparePriority(a.priority, b.priority))
              .map((notif) => (
              <div
                key={notif.id}
                className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-title text-body-md font-semibold text-light-on-surface">{notif.title}</span>
                    {notif.staffName && (
                      <span className="px-2 py-0.5 rounded-md bg-primary-soft text-light-primary font-label text-[11px]">
                        Kepada: {notif.staffName}
                      </span>
                    )}
                    <span className={`px-2 py-0.5 rounded-md font-label text-[11px] ${getPriorityClass(notif.priority)}`}>
                      {notif.priority}
                    </span>
                  </div>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Tujuan: {notif.destination} • {notif.instructions}
                  </span>
                </div>
                <span className="font-mono text-label-sm text-light-on-surface-variant shrink-0">{notif.timestamp}</span>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'timeline' && (
        <div className="flex flex-col gap-2">
          {deploymentActivity.map((act) => (
            <div
              key={act.id}
              className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-start justify-between gap-3"
            >
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-label text-label-sm text-light-primary">{act.action}</span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">oleh {act.actor}</span>
                </div>
                <span className="font-body text-body-sm text-light-on-surface">{act.detail}</span>
              </div>
              <span className="font-mono text-label-sm text-light-on-surface-variant shrink-0">{act.timestamp}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
