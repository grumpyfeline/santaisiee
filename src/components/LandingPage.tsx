import React, { useState } from 'react';
import { useSantaiSie } from '../context/SantaiSieContext';

export function LandingPage() {
  const { navigate, submitDemoRequest } = useSantaiSie();

  const [previewTab, setPreviewTab] = useState<'capacity' | 'queue'>('capacity');
  const [nama, setNama] = useState('');
  const [venue, setVenue] = useState('');
  const [email, setEmail] = useState('');
  const [kapasitas, setKapasitas] = useState('');
  const [demoSubmitted, setDemoSubmitted] = useState(false);
  const [demoFeedback, setDemoFeedback] = useState('');
  const [demoError, setDemoError] = useState('');

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !venue.trim() || !email.trim() || !kapasitas.trim()) {
      setDemoError('Mohon lengkapi seluruh kolom permintaan demo venue terlebih dahulu.');
      setDemoSubmitted(false);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setDemoError('Format email bisnis belum valid. Gunakan alamat email aktif tim Anda.');
      setDemoSubmitted(false);
      return;
    }

    const res = submitDemoRequest({ nama, venue, email, kapasitas });
    if (res.ok) {
      setDemoError('');
      setDemoSubmitted(true);
      setDemoFeedback(res.message);
    } else {
      setDemoSubmitted(false);
      setDemoError(res.message);
    }
  };

  return (
    <div className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen flex flex-col">
      {/* App-style Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-light-surface/95 backdrop-blur-sm border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin h-18 flex items-center justify-between gap-gutter-lg">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md whitespace-nowrap shrink-0"
          >
            <span
              className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-title-lg"
              aria-hidden="true"
            >
              S
            </span>
            <span className="font-headline text-title-lg text-light-on-surface">Santai Sie!</span>
          </button>

          <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-gutter-xl">
            <a
              href="#ringkasan"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-120 whitespace-nowrap shrink-0"
            >
              Ringkasan App
            </a>
            <a
              href="#fitur"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-120 whitespace-nowrap shrink-0"
            >
              Fitur Utama
            </a>
            <a
              href="#demo"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-120 whitespace-nowrap shrink-0"
            >
              Demo Venue
            </a>
          </nav>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="inline-flex items-center justify-center gap-gutter-xs px-4 py-2 rounded-lg bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-120 whitespace-nowrap shrink-0"
            >
              <span>Log In or Sign Up</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero App Workspace Section */}
        <section id="ringkasan" className="py-12 lg:py-16 bg-light-surface">
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg text-left">
              <span
                role="status"
                className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-secondary"
              >
                <span className="w-2 h-2 rounded-full bg-light-secondary" aria-hidden="true" />
                <span>Platform Operasional Venue • Real-time</span>
              </span>

              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">
                Kendali kapasitas &amp; antrean venue dalam satu konsol.
              </h1>

              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-left text-pretty">
                Santai Sie! membantu penyelenggara event dan pengelola kawasan seperti Nuanu memantau okupansi zona,
                mengurai antrean gerbang, dan mengirim instruksi langsung ke staf lapangan tanpa spreadsheet terpisah.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <a
                  href="#demo"
                  className="inline-flex items-center justify-center gap-gutter-sm px-6 py-3 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-120 whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    calendar_today
                  </span>
                  <span>Jadwalkan Demo Venue</span>
                </a>
                <button
                  type="button"
                  onClick={() => navigate('capacity')}
                  className="inline-flex items-center justify-center gap-gutter-xs px-5 py-3 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-120 whitespace-nowrap shrink-0"
                >
                  <span>Coba Console Live</span>
                </button>
              </div>
            </div>

            {/* Right Interactive App Frame Preview */}
            <div className="lg:col-span-6">
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-xl overflow-hidden flex flex-col">
                {/* App Window Header */}
                <div className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-3.5 flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="material-symbols-outlined text-light-primary text-title-lg" aria-hidden="true">
                      stadium
                    </span>
                    <span className="font-title text-title-md text-light-on-surface">
                      Festival Healix • Nuanu
                    </span>
                  </div>

                  {/* Interactive Preview Mode Switcher */}
                  <div
                    role="tablist"
                    aria-label="Mode pratinjau aplikasi"
                    className="inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === 'capacity'}
                      onClick={() => setPreviewTab('capacity')}
                      className={`px-3 py-1 rounded-md font-label text-label-sm transition-colors duration-120 whitespace-nowrap ${
                        previewTab === 'capacity'
                          ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant shadow-xs'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      Kapasitas Zona
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === 'queue'}
                      onClick={() => setPreviewTab('queue')}
                      className={`px-3 py-1 rounded-md font-label text-label-sm transition-colors duration-120 whitespace-nowrap ${
                        previewTab === 'queue'
                          ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant shadow-xs'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      Antrean &amp; Staf
                    </button>
                  </div>
                </div>

                {/* App Window Body */}
                <div className="p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
                  {previewTab === 'capacity' ? (
                    <>
                      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
                        <header className="flex items-start justify-between gap-gutter-md">
                          <div className="flex flex-col gap-gutter-xs">
                            <h2 className="font-title text-title-lg text-light-on-surface">Zona Utama</h2>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              Pemindaian gerbang &amp; estimasi pengunjung
                            </p>
                          </div>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-primary-soft text-light-primary font-mono text-mono-md tabular-nums">
                            84%
                          </span>
                        </header>

                        <div
                          className="w-full h-3 rounded-full bg-light-surface-container-high overflow-hidden"
                          role="progressbar"
                          aria-valuenow={84}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label="Kapasitas Zona Utama 84 persen"
                        >
                          <div className="h-full bg-light-primary rounded-full w-[84%]" />
                        </div>

                        <div className="grid grid-cols-3 gap-gutter-md pt-gutter-xs border-t border-light-outline-variant">
                          <div className="flex flex-col gap-gutter-xs">
                            <span className="font-body text-body-sm text-light-on-surface-variant">Tiket Terjual</span>
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">2.400</span>
                          </div>
                          <div className="flex flex-col gap-gutter-xs">
                            <span className="font-body text-body-sm text-light-on-surface-variant">Di Dalam Area</span>
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">2.016</span>
                          </div>
                          <div className="flex flex-col gap-gutter-xs">
                            <span className="font-body text-body-sm text-light-on-surface-variant">Sisa Kuota</span>
                            <span className="font-mono text-mono-md text-light-secondary tabular-nums">384</span>
                          </div>
                        </div>
                      </article>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md items-stretch">
                        <div className="bg-primary-soft rounded-xl p-gutter-md flex flex-col gap-gutter-xs text-left">
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <span className="font-label text-label-sm text-light-primary">Peringatan Staf</span>
                            <span
                              className="material-symbols-outlined text-light-primary text-title-md"
                              aria-hidden="true"
                            >
                              notifications_active
                            </span>
                          </div>
                          <p className="font-title text-title-md text-light-on-surface">Gerbang Timur Padat</p>
                          <p className="font-body text-body-sm text-light-on-surface-variant text-left">
                            Arahkan pengunjung ke Pintu Keluar B yang terbuka.
                          </p>
                        </div>

                        <div className="bg-light-secondary-container rounded-xl p-gutter-md flex flex-col gap-gutter-xs text-left">
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <span className="font-label text-label-sm text-light-on-secondary-container">
                              Antrean Gerbang
                            </span>
                            <span
                              className="material-symbols-outlined text-light-on-secondary-container text-title-md"
                              aria-hidden="true"
                            >
                              schedule
                            </span>
                          </div>
                          <p className="font-title text-title-md text-light-on-secondary-container tabular-nums">
                            3–4 Menit
                          </p>
                          <p className="font-body text-body-sm text-light-on-secondary-container text-left">
                            148 pemindaian akses per menit berjalan lancar.
                          </p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md text-left">
                        <header className="flex items-start justify-between gap-gutter-md">
                          <div className="flex flex-col gap-gutter-xs">
                            <h2 className="font-title text-title-lg text-light-on-surface">
                              Pantauan Gerbang &amp; Jalur
                            </h2>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              Status antrean real-time &amp; pengalihan ke jalur alternatif
                            </p>
                          </div>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                            12 Staf Aktif
                          </span>
                        </header>

                        <div className="grid grid-cols-2 gap-gutter-sm">
                          <div className="p-gutter-md rounded-lg bg-primary-soft border border-light-outline-variant flex flex-col gap-gutter-xs">
                            <span className="font-label text-label-sm text-light-primary">Gerbang Timur</span>
                            <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                              88% Padat
                            </span>
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                              310 orang mengantre
                            </span>
                          </div>
                          <div className="p-gutter-md rounded-lg bg-light-secondary-container border border-light-outline-variant flex flex-col gap-gutter-xs">
                            <span className="font-label text-label-sm text-light-on-secondary-container">
                              Jalur Taman Utara
                            </span>
                            <span className="font-mono text-title-md text-light-on-secondary-container tabular-nums">
                              38% Lengang
                            </span>
                            <span className="font-body text-body-sm text-light-on-secondary-container">
                              Siap terima limpahan
                            </span>
                          </div>
                        </div>
                      </article>

                      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-md flex items-center justify-between gap-gutter-md text-left">
                        <div className="flex flex-col gap-gutter-xs">
                          <span className="font-title text-title-md text-light-on-surface">
                            Tugas Panitia Lapangan
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            Buka jalur cadangan &amp; periksa Pintu Keluar B
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate('staff')}
                          className="px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap shrink-0"
                        >
                          Buka Menu Staf
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Features App Module Section */}
        <section id="fitur" className="py-section bg-light-surface-container-low border-y border-light-outline-variant">
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin flex flex-col gap-gutter-xl">
            <div className="max-w-2xl flex flex-col gap-gutter-sm text-left">
              <span className="font-label text-label-lg text-light-primary">Modul Aplikasi Inti</span>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
                Satu aplikasi terintegrasi untuk admin EO dan tim lapangan.
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-left text-pretty">
                Setiap modul terhubung langsung secara real-time—perubahan kapasitas dan antrean di dasbor pusat langsung
                diterima oleh staf di lapangan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
              {/* Module 1: Capacity Monitoring */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-lg text-left">
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-md">
                    <span className="font-label text-label-sm text-light-primary">
                      CAPACITY MONITORING
                    </span>
                    <span className="material-symbols-outlined text-light-primary text-headline-md" aria-hidden="true">
                      analytics
                    </span>
                  </div>

                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Okupansi zona &amp; peringatan batas aman
                  </h3>

                  <p className="font-body text-body-md text-light-on-surface-variant text-left">
                    Bandingkan tiket terjual dengan pengunjung aktual di tiap zona. Sistem memberi peringatan otomatis
                    dan opsi pembatasan masuk per zona sebelum kapasitas melewati ambang aman.
                  </p>
                </div>

                <div className="flex flex-col gap-gutter-md">
                  <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant pb-gutter-xs border-b border-light-outline-variant">
                      <span>Area Venue</span>
                      <span>Okupansi</span>
                    </div>
                    <div className="flex items-center justify-between py-gutter-xs gap-gutter-sm">
                      <span className="font-body text-body-sm text-light-on-surface">
                        Bloomverse Main Stage (Biom Land)
                      </span>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums">92%</span>
                    </div>
                    <div className="flex items-center justify-between py-gutter-xs gap-gutter-sm border-t border-light-outline-variant">
                      <span className="font-body text-body-sm text-light-on-surface">
                        Labyrinth Convention Center
                      </span>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums">87%</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('capacity')}
                    className="self-start px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors duration-120 whitespace-nowrap"
                  >
                    Buka Capacity Monitoring →
                  </button>
                </div>
              </article>

              {/* Module 2: Venue Diagram & Crowd Management */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-lg text-left">
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-md">
                    <span className="font-label text-label-sm text-light-primary">
                      VENUE DIAGRAM &amp; CROWD MANAGEMENT
                    </span>
                    <span className="material-symbols-outlined text-light-primary text-headline-md" aria-hidden="true">
                      map
                    </span>
                  </div>

                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Diagram semi-3D &amp; pengerahan staf lapangan
                  </h3>

                  <p className="font-body text-body-md text-light-on-surface-variant text-left">
                    Pantau kepadatan 20 titik venue pada peta semi-3D interaktif dan tugaskan staf lapangan langsung ke
                    titik padat lewat papan deployment.
                  </p>
                </div>

                <div className="flex flex-col gap-gutter-md">
                  <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant pb-gutter-xs border-b border-light-outline-variant">
                      <span>Titik Diagram</span>
                      <span>Kepadatan</span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm py-gutter-xs">
                      <span className="font-body text-body-sm text-light-on-surface">
                        #5 Bloomverse Main Stage (Biom Land)
                      </span>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">92%</span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm py-gutter-xs border-t border-light-outline-variant">
                      <span className="font-body text-body-sm text-light-on-surface">#15 Magic Garden (Aman)</span>
                      <span className="font-mono text-mono-md text-light-secondary tabular-nums shrink-0">44%</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('venue-diagram')}
                    className="self-start px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors duration-120 whitespace-nowrap"
                  >
                    Buka Venue Diagram →
                  </button>
                </div>
              </article>

              {/* Module 3: Queue & Crowd + Shuttle Rerouting */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-lg text-left">
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-md">
                    <span className="font-label text-label-sm text-light-secondary">
                      QUEUE &amp; CROWD • SHUTTLE REROUTING
                    </span>
                    <span
                      className="material-symbols-outlined text-light-secondary text-headline-md"
                      aria-hidden="true"
                    >
                      qr_code_scanner
                    </span>
                  </div>

                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Kendali antrean gerbang &amp; pengalihan shuttle
                  </h3>

                  <p className="font-body text-body-md text-light-on-surface-variant text-left">
                    Atur jumlah jalur pemindaian aktif, alihkan rute bus shuttle melewati halte padat, dan catat log
                    pemindaian tiket secara real-time.
                  </p>
                </div>

                <div className="flex flex-col gap-gutter-md">
                  <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant pb-gutter-xs border-b border-light-outline-variant">
                      <span>Pemindaian &amp; Shuttle</span>
                      <span>Status</span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm py-gutter-xs">
                      <span className="font-body text-body-sm text-light-on-surface">Gerbang Timur #02 • Masuk</span>
                      <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums shrink-0">
                        18:14
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm py-gutter-xs border-t border-light-outline-variant">
                      <span className="font-body text-body-sm text-light-on-surface">Bus Loop A • Halte 1–3</span>
                      <span className="font-label text-label-sm text-light-secondary shrink-0">Siap Reroute</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('crowd-queue')}
                    className="self-start px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors duration-120 whitespace-nowrap"
                  >
                    Buka Queue &amp; Crowd →
                  </button>
                </div>
              </article>

              {/* Module 4: Menu Operasional Staf */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-lg text-left">
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-md">
                    <span className="font-label text-label-sm text-light-primary">
                      OPERASIONAL STAF
                    </span>
                    <span className="material-symbols-outlined text-light-primary text-headline-md" aria-hidden="true">
                      badge
                    </span>
                  </div>

                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Tugas lapangan &amp; laporan kendala cepat
                  </h3>

                  <p className="font-body text-body-md text-light-on-surface-variant text-left">
                    Panitia menerima notifikasi penugasan, menandai tugas selesai, dan mengirim laporan kendala langsung
                    ke pusat kendali.
                  </p>
                </div>

                <div className="flex flex-col gap-gutter-md">
                  <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant pb-gutter-xs border-b border-light-outline-variant">
                      <span>Koordinasi Tim</span>
                      <span>Status</span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm py-gutter-xs">
                      <span className="font-body text-body-sm text-light-on-surface">Buka Jalur Cadangan Timur</span>
                      <span className="font-label text-label-sm text-light-primary shrink-0">Prioritas</span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm py-gutter-xs border-t border-light-outline-variant">
                      <span className="font-body text-body-sm text-light-on-surface">Cek Akses Pintu Keluar B</span>
                      <span className="font-label text-label-sm text-light-secondary shrink-0">Aktif</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('staff')}
                    className="self-start px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors duration-120 whitespace-nowrap"
                  >
                    Buka Operasional Staf →
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* CTA & Demo Request Section */}
        <section id="demo" className="py-section bg-light-surface">
          <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin">
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded-xl p-gutter-lg sm:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              <div className="lg:col-span-5 flex flex-col gap-gutter-md text-left">
                <span className="font-label text-label-sm text-light-secondary">
                  MULAI UJI COBA VENUE
                </span>
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
                  Siapkan workspace event Anda dalam hitungan menit.
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-left text-pretty">
                  Isi detail acara atau kawasan Anda untuk menjadwalkan demo dan konfigurasi awal zona venue di Santai
                  Sie!.
                </p>
              </div>

              <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg w-full">
                <form onSubmit={handleDemoSubmit} className="flex flex-col gap-gutter-md text-left" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md items-start">
                    <label className="flex flex-col gap-gutter-xs text-left w-full">
                      <span className="font-label text-label-lg text-light-on-surface">Nama Lengkap</span>
                      <input
                        type="text"
                        name="nama"
                        value={nama}
                        onChange={(e) => setNama(e.target.value)}
                        required
                        aria-describedby="nama-hint"
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                      />
                      <span id="nama-hint" className="font-body text-body-sm text-light-on-surface-variant">
                        Penanggung jawab operasional
                      </span>
                    </label>

                    <label className="flex flex-col gap-gutter-xs text-left w-full">
                      <span className="font-label text-label-lg text-light-on-surface">Nama Venue atau Event</span>
                      <input
                        type="text"
                        name="venue"
                        value={venue}
                        onChange={(e) => setVenue(e.target.value)}
                        required
                        aria-describedby="venue-hint"
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                      />
                      <span id="venue-hint" className="font-body text-body-sm text-light-on-surface-variant">
                        Contoh: Nuanu atau Healix
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md items-start">
                    <label className="flex flex-col gap-gutter-xs text-left w-full">
                      <span className="font-label text-label-lg text-light-on-surface">Email Bisnis</span>
                      <div className="relative flex items-center">
                        <span
                          className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-md pointer-events-none"
                          aria-hidden="true"
                        >
                          mail
                        </span>
                        <input
                          type="email"
                          name="email"
                          inputMode="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          aria-describedby="email-hint"
                          className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                        />
                      </div>
                      <span id="email-hint" className="font-body text-body-sm text-light-on-surface-variant">
                        Gunakan email aktif tim Anda
                      </span>
                    </label>

                    <label className="flex flex-col gap-gutter-xs text-left w-full">
                      <span className="font-label text-label-lg text-light-on-surface">Kapasitas / Hari</span>
                      <input
                        type="number"
                        name="kapasitas"
                        inputMode="numeric"
                        value={kapasitas}
                        onChange={(e) => setKapasitas(e.target.value)}
                        required
                        aria-describedby="kapasitas-hint"
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                      />
                      <span id="kapasitas-hint" className="font-body text-body-sm text-light-on-surface-variant">
                        Perkiraan pengunjung
                      </span>
                    </label>
                  </div>

                  {demoError && (
                    <p
                      className="font-body text-body-sm text-light-on-error-container bg-light-error-container px-4 py-2.5 rounded-lg text-left"
                      role="alert"
                    >
                      {demoError}
                    </p>
                  )}

                  <div className="pt-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-gutter-sm px-6 py-3 rounded-lg bg-light-surface-container-lowest border-2 border-light-primary text-light-primary font-label text-label-lg hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-120 whitespace-nowrap shrink-0"
                    >
                      <span>Kirim Permintaan Demo</span>
                    </button>
                    {demoSubmitted && (
                      <span
                        className="font-body text-body-sm text-light-on-secondary-container bg-light-secondary-container px-4 py-2 rounded-lg text-left"
                        role="status"
                      >
                        {demoFeedback || 'Permintaan demo tercatat. Tim Santai Sie! akan menghubungi Anda.'}
                      </span>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-light-surface-container-low border-t border-light-outline-variant py-8">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-page-margin flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md text-left">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="w-7 h-7 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-label-lg"
              aria-hidden="true"
            >
              S
            </span>
            <span className="font-headline text-title-md text-light-on-surface">Santai Sie!</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              • Event Venue Management SaaS
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant text-left">
            © 2026 Santai Sie! — Solusi Kapasitas &amp; Antrean Venue.
          </p>
        </div>
      </footer>
    </div>
  );
}
