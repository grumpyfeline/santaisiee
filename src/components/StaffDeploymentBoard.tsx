import React, { useState, useEffect } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';
import {
  MAP_LOCATION_CATALOG,
  comparePriority,
  isStaffRecommendedForZone,
} from '../data/deploymentDefaults';
import type {
  DeploymentPriority,
  DeploymentZone,
  StaffAvailabilityStatus,
  StaffMember,
  StaffSpecialization,
} from '../types/santai';

interface StaffDeploymentBoardProps {
  selectedZoneId: string;
  onSelectZone: (zone: DeploymentZone) => void;
  onSelectZoneById?: (zoneId: string, mapPinId: string) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  highlightedZoneId: string | null;
}

const SPECIALIZATIONS: StaffSpecialization[] = [
  'Ticketing Staff',
  'Gate Staff',
  'Crowd Control',
  'Field Staff',
  'General Assistance',
];

const PRIORITIES: DeploymentPriority[] = ['Critical', 'High', 'Medium', 'Low'];

function getStaffStatusStyle(status: StaffAvailabilityStatus): string {
  switch (status) {
    case 'Available':
      return 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary/30';
    case 'Reserved':
      return 'bg-amber-200 text-stone-950 border-amber-400';
    case 'Deployed':
      return 'bg-primary-soft text-light-primary border-light-primary/30';
    case 'On Site':
      return 'bg-light-primary text-light-on-primary border-light-primary';
    case 'Busy':
      return 'bg-orange-200 text-stone-950 border-orange-400';
    case 'Off Duty':
    default:
      return 'bg-light-surface-container-high text-light-on-surface-variant border-light-outline-variant';
  }
}

function getPriorityBadgeStyle(priority: DeploymentPriority): string {
  switch (priority) {
    case 'Critical':
      return 'bg-red-700 text-white';
    case 'High':
      return 'bg-amber-300 text-stone-950';
    case 'Medium':
      return 'bg-yellow-200 text-stone-950';
    case 'Low':
    default:
      return 'bg-light-secondary-container text-light-on-secondary-container';
  }
}

export function StaffDeploymentBoard({
  selectedZoneId,
  onSelectZone,
  onSelectZoneById,
  isExpanded,
  onToggleExpand,
  highlightedZoneId,
}: StaffDeploymentBoardProps) {
  const {
    isManager,
    navigate,
    staffPool,
    deploymentZones,
    deployments,
    fieldReports,
    assignStaffToZoneDraft,
    moveStaffBetweenZoneDrafts,
    removeStaffFromZoneDraft,
    saveDeploymentDraft,
    cancelZoneDraft,
    createDeploymentZone,
    confirmDeployStaff,
  } = useSantaiSie();

  const selectedZone = deploymentZones.find((z) => z.id === selectedZoneId) ?? deploymentZones[0];

  // Filters & touch fallback state
  const [specFilter, setSpecFilter] = useState<'All' | StaffSpecialization>('All');
  const [tapSelectedStaffId, setTapSelectedStaffId] = useState<string | null>(null);
  const [dragOverZoneId, setDragOverZoneId] = useState<string | null>(null);

  // Add new deployment zone state
  const [showAddZone, setShowAddZone] = useState(false);
  const [newMapPinId, setNewMapPinId] = useState('pin-8');
  const [newZonePriority, setNewZonePriority] = useState<DeploymentPriority>('Critical');
  const [newZoneIssue, setNewZoneIssue] = useState('');
  const [newZoneReportId, setNewZoneReportId] = useState('');

  // Deployment configuration form state synced to selectedZone
  const [title, setTitle] = useState(selectedZone?.draftTitle ?? '');
  const [instructions, setInstructions] = useState(selectedZone?.draftInstructions ?? '');
  const [notes, setNotes] = useState(selectedZone?.draftNotes ?? '');
  const [priority, setPriority] = useState<DeploymentPriority>(selectedZone?.priority ?? 'Medium');
  const [requiredSpec, setRequiredSpec] = useState<StaffSpecialization>(
    selectedZone?.requiredSpecialization ?? 'Crowd Control',
  );
  const [targetCount, setTargetCount] = useState<number>(selectedZone?.targetCount ?? 2);

  const [boardMessage, setBoardMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  useEffect(() => {
    if (!selectedZone) return;
    setTitle(selectedZone.draftTitle || `Penugasan ${selectedZone.locationName}`);
    setInstructions(selectedZone.draftInstructions || '');
    setNotes(selectedZone.draftNotes || '');
    setPriority(selectedZone.priority);
    setRequiredSpec(selectedZone.requiredSpecialization);
    setTargetCount(selectedZone.targetCount);
  }, [
    selectedZone?.id,
    selectedZone?.draftTitle,
    selectedZone?.draftInstructions,
    selectedZone?.draftNotes,
    selectedZone?.priority,
    selectedZone?.requiredSpecialization,
    selectedZone?.targetCount,
  ]);

  const activeDeploymentsForZone = (zone: DeploymentZone) =>
    deployments.filter(
      (d) =>
        d.mapPinId === zone.mapPinId &&
        d.status !== 'Cancelled' &&
        d.status !== 'Completed' &&
        d.status !== 'Declined',
    );

  const getActiveCountForZone = (zone: DeploymentZone) =>
    activeDeploymentsForZone(zone).reduce(
      (sum, d) => sum + d.assignments.filter((a) => a.status !== 'Declined' && a.status !== 'Completed').length,
      0,
    );

  const getZoneStatusLabel = (zone: DeploymentZone): string => {
    const activeDeps = activeDeploymentsForZone(zone);
    if (zone.draftStaffIds.length > 0 && activeDeps.length === 0) return 'Draft';
    if (activeDeps.some((d) => d.status === 'On Site' || d.status === 'In Progress')) return 'On Site';
    if (activeDeps.some((d) => d.status === 'Accepted')) return 'Accepted';
    if (activeDeps.length > 0) return 'Awaiting Response';
    return 'Belum Ditugaskan';
  };

  // Drag handlers (Manager only)
  const handlePoolDragStart = (e: React.DragEvent<HTMLDivElement>, staff: StaffMember) => {
    if (!isManager || staff.status !== 'Available') {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('application/json', JSON.stringify({ type: 'pool', staffId: staff.id }));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDraftChipDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    staffId: string,
    fromZoneId: string,
  ) => {
    if (!isManager) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('application/json', JSON.stringify({ type: 'draft', staffId, fromZoneId }));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleZoneDrop = (e: React.DragEvent<HTMLDivElement>, targetZone: DeploymentZone) => {
    e.preventDefault();
    setDragOverZoneId(null);
    if (!isManager) return;
    onSelectZone(targetZone);

    try {
      const raw = e.dataTransfer.getData('application/json');
      if (!raw) return;
      const payload = JSON.parse(raw) as { type: 'pool' | 'draft'; staffId: string; fromZoneId?: string };

      if (payload.type === 'pool') {
        const res = assignStaffToZoneDraft(payload.staffId, targetZone.id);
        if (!res.ok && res.message) {
          setBoardMessage({ ok: false, text: res.message });
        } else {
          setBoardMessage(null);
        }
      } else if (payload.type === 'draft' && payload.fromZoneId) {
        moveStaffBetweenZoneDrafts(payload.staffId, payload.fromZoneId, targetZone.id);
        setBoardMessage(null);
      }
    } catch {
      // Ignore invalid drop payload
    }
  };

  const handleTapAssignToZone = (zone: DeploymentZone) => {
    onSelectZone(zone);
    if (!isManager || !tapSelectedStaffId) return;
    const res = assignStaffToZoneDraft(tapSelectedStaffId, zone.id);
    if (!res.ok && res.message) {
      setBoardMessage({ ok: false, text: res.message });
    } else {
      setBoardMessage(null);
    }
    setTapSelectedStaffId(null);
  };

  const handleCreateZone = (e: React.FormEvent) => {
    e.preventDefault();
    const cat = MAP_LOCATION_CATALOG.find((c) => c.pinId === newMapPinId);
    if (!cat) return;
    const linkedRep = fieldReports.find((r) => r.id === newZoneReportId);
    const createdId = createDeploymentZone({
      mapPinId: cat.pinId,
      mapPointNumber: cat.pointNumber,
      locationName: cat.label,
      issue: newZoneIssue.trim() || linkedRep?.notes || undefined,
      requiredSpecialization: cat.defaultSpec,
      targetCount: 2,
      priority: newZonePriority,
      linkedReportId: linkedRep?.id,
    });
    const created = deploymentZones.find((z) => z.id === createdId);
    if (created) {
      onSelectZone(created);
    } else {
      onSelectZoneById?.(createdId, cat.pinId);
    }
    setShowAddZone(false);
    setNewZoneIssue('');
    setNewZoneReportId('');
    setBoardMessage({ ok: true, text: `Kartu penugasan untuk ${cat.label} (#${cat.pointNumber}) siap dikonfigurasi.` });
  };

  const handleSaveDraft = () => {
    if (!selectedZone) return;
    saveDeploymentDraft(selectedZone.id, {
      draftTitle: title,
      draftInstructions: instructions,
      draftNotes: notes,
      priority,
      requiredSpecialization: requiredSpec,
      targetCount,
    });
    setBoardMessage({
      ok: true,
      text: `Draf penugasan untuk ${selectedZone.locationName} disimpan ke localStorage tanpa mengirim notifikasi.`,
    });
  };

  const handleCancelDraft = () => {
    if (!selectedZone) return;
    cancelZoneDraft(selectedZone.id);
    setBoardMessage({
      ok: true,
      text: `Draf staf di ${selectedZone.locationName} dibatalkan dan staf dikembalikan ke status Available.`,
    });
  };

  const handleExecuteDeploy = () => {
    if (!selectedZone) return;
    const res = confirmDeployStaff(selectedZone.id, {
      title,
      instructions,
      notes,
      priority,
      requiredSpecialization: requiredSpec,
      targetCount,
      linkedReportId: selectedZone.linkedReportId,
    });
    setConfirmModalOpen(false);
    setBoardMessage({ ok: res.ok, text: res.message });
  };

  const visibleStaffPool = [...staffPool]
    .filter((s) => specFilter === 'All' || s.specialization === specFilter)
    .sort((a, b) => {
      const aRec = isStaffRecommendedForZone(a, selectedZone) ? 1 : 0;
      const bRec = isStaffRecommendedForZone(b, selectedZone) ? 1 : 0;
      if (aRec !== bRec) return bRec - aRec;
      if (a.status === 'Available' && b.status !== 'Available') return -1;
      if (a.status !== 'Available' && b.status === 'Available') return 1;
      return a.workloadCount - b.workloadCount;
    });

  const draftStaffMembers = (selectedZone?.draftStaffIds ?? [])
    .map((id) => staffPool.find((s) => s.id === id))
    .filter((s): s is StaffMember => Boolean(s));

  const activeInSelectedZone = selectedZone ? getActiveCountForZone(selectedZone) : 0;
  const totalPreviewAllocated = draftStaffMembers.length + activeInSelectedZone;
  const previewCompletionPct = Math.min(
    100,
    Math.round((totalPreviewAllocated / Math.max(1, targetCount)) * 100),
  );

  const availableCount = staffPool.filter((s) => s.status === 'Available').length;
  const reservedCount = staffPool.filter((s) => s.status === 'Reserved').length;

  return (
    <section
      id="staff-deployment-board"
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left"
    >
      {/* Section Header + Collapse Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-0.5">
          <span className="font-label text-label-sm text-light-primary">B. STAFF DEPLOYMENT BOARD</span>
          <h2 className="font-title text-title-lg text-light-on-surface">
            {isManager
              ? 'Penugasan Staf Lapangan & Drag-and-Drop Zona'
              : 'Status Staf Lapangan & Sebaran Zona (Mode Lihat)'}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant text-left">
            {isManager
              ? 'Seret staf berstatus Available (atau ketuk untuk perangkat sentuh) ke kartu lokasi tujuan, atur instruksi, lalu konfirmasi untuk mengirim notifikasi penugasan.'
              : 'Panitia on-ground hanya dapat memantau ketersediaan staf dan kebutuhan zona. Pengaturan serta drag-and-drop penugasan hanya tersedia bagi Manager / Event Organizer.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
            {availableCount} Available · {reservedCount} Reserved
          </span>
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={isExpanded}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {isExpanded ? 'expand_less' : 'expand_more'}
            </span>
            <span>{isExpanded ? 'Tutup Board' : 'Buka Board'}</span>
          </button>
        </div>
      </div>

      {boardMessage && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-lg border border-light-outline-variant flex items-center justify-between gap-2 text-left font-body text-body-sm ${
            boardMessage.ok
              ? 'bg-light-secondary-container text-light-on-secondary-container'
              : 'bg-light-error-container text-light-on-error-container'
          }`}
        >
          <span>{boardMessage.text}</span>
          <button
            type="button"
            onClick={() => setBoardMessage(null)}
            className="font-label text-label-sm underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {isExpanded && (
        <div className="flex flex-col gap-gutter-lg pt-gutter-sm border-t border-light-outline-variant">
          {!isManager && (
            <div
              role="note"
              className="px-4 py-3 rounded-lg bg-light-secondary-container border border-light-outline-variant text-light-on-secondary-container flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <span className="font-body text-body-sm">
                <strong>Akses Panitia On-ground (Mode Lihat):</strong> Drag-and-drop dan pengerahan staf dinonaktifkan.
                Anda dapat memantau lokasi, melapor situasi lapangan, atau menerima permintaan penugasan.
              </span>
              <button
                type="button"
                onClick={() => navigate('staff')}
                className="px-3.5 py-1.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-sm text-light-primary hover:bg-light-surface-container whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                Lapor &amp; Accept Tugas →
              </button>
            </div>
          )}

          {isManager && tapSelectedStaffId && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-lg bg-primary-soft border border-light-primary text-light-on-surface flex flex-wrap items-center justify-between gap-2"
            >
              <span className="font-body text-body-sm">
                Mode Sentuh Aktif:{' '}
                <strong>{staffPool.find((s) => s.id === tapSelectedStaffId)?.name}</strong> terpilih. Ketuk tombol{' '}
                <strong>+ Tempatkan</strong> pada kartu zona tujuan.
              </span>
              <button
                type="button"
                onClick={() => setTapSelectedStaffId(null)}
                className="px-3 py-1 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-sm"
              >
                Batal Pilih
              </button>
            </div>
          )}

          {/* 3-Part Integrated Workspace: Staff Pool | Deployment Zones | Config & Preview */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
            {/* A. AVAILABLE STAFF POOL */}
            <div className="xl:col-span-4 bg-light-surface-container-low border border-light-outline-variant rounded-xl p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">A. Available Staff Pool</h3>
                  <p className="font-body text-label-sm text-light-on-surface-variant">
                    Rekomendasi menyesuaikan lokasi:{' '}
                    <strong className="text-light-on-surface">{selectedZone?.locationName}</strong>
                  </p>
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">Filter Spesialisasi</span>
                <select
                  value={specFilter}
                  onChange={(e) => setSpecFilter(e.target.value as 'All' | StaffSpecialization)}
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="All">Semua Spesialisasi ({staffPool.length})</option>
                  {SPECIALIZATIONS.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto pr-0.5">
                {visibleStaffPool.map((staff) => {
                  const isAvailable = staff.status === 'Available';
                  const isRecommended = isStaffRecommendedForZone(staff, selectedZone);
                  const isTapSelected = tapSelectedStaffId === staff.id;

                  const isDraggable = isManager && isAvailable;
                  return (
                    <div
                      key={staff.id}
                      draggable={isDraggable}
                      onDragStart={(e) => handlePoolDragStart(e, staff)}
                      className={`p-3 rounded-lg border transition-all flex flex-col gap-2 ${
                        isManager && isTapSelected
                          ? 'border-light-primary bg-primary-soft ring-2 ring-light-primary/40'
                          : isDraggable
                            ? 'border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary cursor-grab active:cursor-grabbing'
                            : isAvailable
                              ? 'border-light-outline-variant bg-light-surface-container-lowest cursor-default'
                              : 'border-light-outline-variant bg-light-surface-container/60 opacity-80 cursor-default'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm flex items-center justify-center shrink-0">
                            {staff.initials}
                          </span>
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-title text-body-md font-semibold text-light-on-surface truncate">
                                {staff.name}
                              </span>
                              <span className="font-mono text-[11px] text-light-on-surface-variant">{staff.id}</span>
                            </div>
                            <span className="font-body text-label-sm text-light-on-surface-variant">
                              {staff.specialization}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-md border font-label text-[11px] shrink-0 whitespace-nowrap ${getStaffStatusStyle(
                            staff.status,
                          )}`}
                        >
                          {staff.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-light-outline-variant/60">
                        <div className="flex flex-wrap items-center gap-2">
                          {isRecommended && (
                            <span className="inline-flex items-center gap-1 font-label text-[11px] text-light-primary">
                              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                                auto_awesome
                              </span>
                              <span>Recommended</span>
                            </span>
                          )}
                          {staff.activeLocationName && (
                            <span className="font-body text-[11px] text-light-on-surface-variant">
                              Di: <strong className="text-light-on-surface">{staff.activeLocationName}</strong>
                            </span>
                          )}
                        </div>

                        {isManager && isAvailable && (
                          <button
                            type="button"
                            onClick={() =>
                              setTapSelectedStaffId((prev) => (prev === staff.id ? null : staff.id))
                            }
                            className="px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-low hover:bg-primary-soft font-label text-[11px] text-light-primary whitespace-nowrap"
                          >
                            {isTapSelected ? 'Terpilih ✓' : 'Pilih'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* B. DEPLOYMENT ZONES */}
            <div className="xl:col-span-4 flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">B. Deployment Zones</h3>
                  <p className="font-body text-label-sm text-light-on-surface-variant">
                    {isManager
                      ? 'Lepaskan staf di kartu lokasi tujuan (diurutkan dari Critical).'
                      : 'Pilih kartu lokasi untuk melihat kebutuhan & personel bertugas.'}
                  </p>
                </div>
                {isManager && (
                  <button
                    type="button"
                    onClick={() => setShowAddZone((s) => !s)}
                    className="px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-primary font-label text-label-sm hover:bg-primary-soft whitespace-nowrap"
                  >
                    {showAddZone ? 'Tutup Form' : '+ Tambah Lokasi'}
                  </button>
                )}
              </div>

              {isManager && showAddZone && (
                <form
                  onSubmit={handleCreateZone}
                  className="p-gutter-md rounded-xl bg-light-surface-container-low border border-light-primary/40 flex flex-col gap-2.5"
                >
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">Pilih Titik Peta</span>
                    <select
                      value={newMapPinId}
                      onChange={(e) => setNewMapPinId(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-body-sm"
                    >
                      {MAP_LOCATION_CATALOG.map((loc) => (
                        <option key={loc.pinId} value={loc.pinId}>
                          #{loc.pointNumber} {loc.label} ({loc.defaultSpec})
                        </option>
                      ))}
                    </select>
                  </label>

                  {fieldReports.length > 0 && (
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface">
                        Tautkan ke Insiden / Laporan Staf (Opsional)
                      </span>
                      <select
                        value={newZoneReportId}
                        onChange={(e) => setNewZoneReportId(e.target.value)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-body-sm"
                      >
                        <option value="">Tidak ditautkan</option>
                        {fieldReports.map((rep) => (
                          <option key={rep.id} value={rep.id}>
                            {rep.timestamp} • {rep.location} ({rep.issue})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">Prioritas Zona</span>
                    <select
                      value={newZonePriority}
                      onChange={(e) => setNewZonePriority(e.target.value as DeploymentPriority)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-body-sm"
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Kebutuhan Operasional / Masalah
                    </span>
                    <input
                      type="text"
                      value={newZoneIssue}
                      onChange={(e) => setNewZoneIssue(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-body-sm"
                    />
                    <span className="font-body text-[11px] text-light-on-surface-variant">
                      Contoh: Kepadatan penonton area pantai meningkat
                    </span>
                  </label>

                  <button
                    type="submit"
                    className="self-start px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                  >
                    Buat Kartu Lokasi
                  </button>
                </form>
              )}

              <div className="flex flex-col gap-2.5 max-h-[540px] overflow-y-auto pr-0.5">
                {[...deploymentZones]
                  .sort((a, b) => comparePriority(a.priority, b.priority))
                  .map((zone) => {
                  const isSelected = selectedZone?.id === zone.id;
                  const isHighlighted = highlightedZoneId === zone.id;
                  const isDragOver = dragOverZoneId === zone.id;
                  const activeCount = getActiveCountForZone(zone);
                  const draftCount = zone.draftStaffIds.length;
                  const totalAllocated = activeCount + draftCount;
                  const progressPct = Math.min(100, Math.round((totalAllocated / Math.max(1, zone.targetCount)) * 100));
                  const statusLabel = getZoneStatusLabel(zone);
                  const draftStaffObjs = zone.draftStaffIds
                    .map((id) => staffPool.find((s) => s.id === id))
                    .filter((s): s is StaffMember => Boolean(s));

                  return (
                    <div
                      key={zone.id}
                      id={`deployment-zone-card-${zone.id}`}
                      onClick={() => onSelectZone(zone)}
                      onDragOver={(e) => {
                        if (!isManager) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverZoneId !== zone.id) setDragOverZoneId(zone.id);
                      }}
                      onDragLeave={() => {
                        if (!isManager) return;
                        if (dragOverZoneId === zone.id) setDragOverZoneId(null);
                      }}
                      onDrop={(e) => handleZoneDrop(e, zone)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                        isDragOver
                          ? 'border-light-primary bg-primary-soft ring-2 ring-light-primary'
                          : isSelected || isHighlighted
                            ? 'border-light-primary bg-primary-soft/50 ring-1 ring-light-primary/40'
                            : 'border-light-outline-variant bg-light-surface-container-low hover:border-light-primary/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-[11px] font-semibold">
                              #{zone.mapPointNumber}
                            </span>
                            <span className="font-title text-title-md text-light-on-surface">{zone.locationName}</span>
                          </div>
                          <span className="font-body text-label-sm text-light-on-surface-variant line-clamp-1 pt-0.5">
                            {zone.issue}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md font-label text-[11px] shrink-0 ${getPriorityBadgeStyle(
                            zone.priority,
                          )}`}
                        >
                          {zone.priority}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-label text-light-on-surface-variant">
                        <span>
                          Butuh: <strong className="text-light-on-surface">{zone.requiredSpecialization}</strong>
                        </span>
                        <span className="font-mono tabular-nums text-light-on-surface">
                          {totalAllocated} / {zone.targetCount} Staf • {statusLabel}
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-light-surface-container-lowest overflow-hidden">
                        <div
                          className="h-full bg-light-primary rounded-full transition-all duration-240"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      {/* Draft Reserved Staff Drop Area */}
                      {draftStaffObjs.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {draftStaffObjs.map((st) => (
                            <div
                              key={st.id}
                              draggable={isManager}
                              onDragStart={(e) => handleDraftChipDragStart(e, st.id, zone.id)}
                              onClick={(e) => e.stopPropagation()}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-200 text-stone-950 border border-amber-400 font-label text-[11px] ${
                                isManager ? 'cursor-grab' : 'cursor-default'
                              }`}
                              title={
                                isManager
                                  ? 'Seret ke kartu lokasi lain atau klik × untuk melepas'
                                  : 'Terjadwal dalam draf oleh Manager'
                              }
                            >
                              <span className="font-semibold">{st.name}</span>
                              {isManager && (
                                <button
                                  type="button"
                                  aria-label={`Keluarkan ${st.name} dari draf ${zone.locationName}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeStaffFromZoneDraft(st.id, zone.id);
                                  }}
                                  className="ml-0.5 w-4 h-4 rounded hover:bg-black/15 flex items-center justify-center font-bold"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="px-2.5 py-1.5 rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-lowest/70 font-body text-[11px] text-light-on-surface-variant">
                          {isManager
                            ? 'Seret staf ke kartu ini untuk menyusun draf'
                            : 'Belum ada draf penempatan (hanya diatur oleh Manager)'}
                        </div>
                      )}

                      {isManager && tapSelectedStaffId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTapAssignToZone(zone);
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
                        >
                          + Tempatkan di {zone.locationName}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* C. DEPLOYMENT CONFIGURATION & PREVIEW (Manager Editable / Staff Read-Only) */}
            <div className="xl:col-span-4 bg-light-surface-container-low border border-light-outline-variant rounded-xl p-gutter-md flex flex-col gap-gutter-md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {isManager ? 'Konfigurasi & Pratinjau Penugasan' : 'Ringkasan Kebutuhan Lokasi'}
                  </h3>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Lokasi terpilih:{' '}
                    <strong className="text-light-primary">
                      #{selectedZone?.mapPointNumber} {selectedZone?.locationName}
                    </strong>
                  </span>
                </div>
                {selectedZone?.linkedReportId && (
                  <span className="px-2 py-0.5 rounded-md bg-light-error-container text-light-on-error-container font-label text-[11px]">
                    Terkait Insiden
                  </span>
                )}
              </div>

              {isManager ? (
                <>
                  <div className="flex flex-col gap-2.5">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface">Judul Penugasan</span>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface">Prioritas</span>
                        <select
                          value={priority}
                          onChange={(e) => setPriority(e.target.value as DeploymentPriority)}
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                        >
                          {PRIORITIES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface">Target Personel</span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={targetCount}
                          onChange={(e) => setTargetCount(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-body-sm tabular-nums text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                      </label>
                    </div>

                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface">Spesialisasi Dibutuhkan</span>
                      <select
                        value={requiredSpec}
                        onChange={(e) => setRequiredSpec(e.target.value as StaffSpecialization)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                      >
                        {SPECIALIZATIONS.map((sp) => (
                          <option key={sp} value={sp}>
                            {sp}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface">Instruksi Penugasan</span>
                      <textarea
                        rows={2}
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface">Catatan Tambahan</span>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                      />
                      <span className="font-body text-[11px] text-light-on-surface-variant">
                        Opsional: perlengkapan HT, titik temu shift, atau kontak koordinator
                      </span>
                    </label>
                  </div>

                  {/* Deployment Preview Card */}
                  <div className="p-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-light-primary">Pratinjau Penugasan</span>
                      <span className="font-mono text-label-sm font-semibold tabular-nums text-light-on-surface">
                        {previewCompletionPct}% ({totalPreviewAllocated}/{targetCount})
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                      <div
                        className="h-full bg-light-primary rounded-full transition-all duration-240"
                        style={{ width: `${previewCompletionPct}%` }}
                      />
                    </div>

                    <div className="font-body text-label-sm text-light-on-surface-variant flex flex-col gap-0.5">
                      <span>
                        Lokasi: <strong className="text-light-on-surface">{selectedZone?.locationName}</strong>
                      </span>
                      <span>
                        Staf Draf Dipilih:{' '}
                        <strong className="text-light-on-surface">
                          {draftStaffMembers.length > 0
                            ? draftStaffMembers.map((s) => s.name).join(', ')
                            : 'Belum ada staf di draf'}
                        </strong>
                      </span>
                      <span className="line-clamp-2">Instruksi: {instructions || '—'}</span>
                    </div>
                  </div>

                  {/* Action Buttons: Save Draft, Deploy Staff (with Confirmation), Cancel */}
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={draftStaffMembers.length === 0}
                      onClick={() => setConfirmModalOpen(true)}
                      className={`w-full px-4 py-2.5 rounded-lg font-label text-label-sm transition-colors ${
                        draftStaffMembers.length > 0
                          ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                          : 'bg-light-surface-container-high text-light-on-surface-variant cursor-not-allowed'
                      }`}
                    >
                      Deploy Staff ({draftStaffMembers.length} Staf)
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSaveDraft}
                        className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container"
                      >
                        Save Draft
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelDraft}
                        className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-label text-label-sm hover:bg-light-error-container"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="p-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-light-primary">Status Kebutuhan Lokasi</span>
                      <span
                        className={`px-2 py-0.5 rounded-md font-label text-[11px] ${getPriorityBadgeStyle(
                          selectedZone?.priority ?? 'Medium',
                        )}`}
                      >
                        {selectedZone?.priority ?? 'Medium'}
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                      <div
                        className="h-full bg-light-primary rounded-full transition-all duration-240"
                        style={{ width: `${previewCompletionPct}%` }}
                      />
                    </div>

                    <div className="font-body text-label-sm text-light-on-surface-variant flex flex-col gap-1">
                      <span>
                        Kebutuhan:{' '}
                        <strong className="text-light-on-surface">
                          {selectedZone?.requiredSpecialization} ({totalPreviewAllocated}/{targetCount} personel)
                        </strong>
                      </span>
                      <span>Kondisi: {selectedZone?.issue}</span>
                      <span>Instruksi: {selectedZone?.draftInstructions || 'Menunggu arahan koordinator.'}</span>
                    </div>
                  </div>

                  <p className="font-body text-label-sm text-light-on-surface-variant">
                    Sebagai panitia on-ground, Anda hanya dapat melihat penempatan lokasi, melaporkan situasi, dan
                    menerima permintaan penugasan yang dikirim Manager.
                  </p>

                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('staff')}
                      className="w-full px-4 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors"
                    >
                      Terima Request Penugasan di Operasional Staf →
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('staff')}
                      className="w-full px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors"
                    >
                      Lapor Situasi Lapangan
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Deploy Staff (Manager Only) */}
      {isManager && confirmModalOpen && selectedZone && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-deploy-title"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-label text-label-sm text-light-primary">KONFIRMASI DEPLOYMENT</span>
                <h3 id="confirm-deploy-title" className="font-title text-title-lg text-light-on-surface">
                  Kirim Penugasan ke Staf Lapangan?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                aria-label="Tutup dialog konfirmasi"
                className="w-8 h-8 rounded-lg border border-light-outline-variant flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1.5 font-body text-body-sm">
              <span>
                Judul: <strong className="text-light-on-surface">{title}</strong>
              </span>
              <span>
                Tujuan:{' '}
                <strong className="text-light-on-surface">
                  {selectedZone.locationName} (#{selectedZone.mapPointNumber})
                </strong>
              </span>
              <span>
                Prioritas: <strong className="text-light-on-surface">{priority}</strong>
              </span>
              <span>
                Personel ({draftStaffMembers.length}):{' '}
                <strong className="text-light-on-surface">{draftStaffMembers.map((s) => s.name).join(', ')}</strong>
              </span>
              <span>Instruksi: {instructions}</span>
            </div>

            <p className="font-body text-label-sm text-light-on-surface-variant">
              Status staf akan berubah menjadi <strong>Deployed</strong> dan notifikasi individual akan langsung dikirim
              ke dashboard masing-masing staf.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
              >
                Periksa Kembali
              </button>
              <button
                type="button"
                onClick={handleExecuteDeploy}
                className="px-5 py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
              >
                Konfirmasi &amp; Deploy Staff
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
