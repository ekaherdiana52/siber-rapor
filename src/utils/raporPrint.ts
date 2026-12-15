import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AttendanceRecord,
  CocurricularRecord,
  ExtracurricularRecord,
  GradeRecord,
  HomeroomNoteRecord,
  ReportSettings,
  SchoolClass,
  SemesterType,
  Student,
  Subject,
  Teacher,
} from '../types/rapor';

export interface RaporPrintPayload {
  students: Student[];
  schoolClass?: SchoolClass;
  teachers: Teacher[];
  subjects: Subject[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  cocurriculars: CocurricularRecord[];
  extracurriculars: ExtracurricularRecord[];
  homeroomNotes: HomeroomNoteRecord[];
  settings: ReportSettings;
  semester: SemesterType;
}

export function formatStaffIdLabel(raw?: string | null): string {
  const clean = (raw || '').trim();
  if (!clean || clean === '-') return 'NIP. -';
  if (/^(NIP|NUPTK|NUKS)\.?\s+/i.test(clean)) return clean;
  return `NIP. ${clean}`;
}

export function formatTanggalIndonesia(iso: string): string {
  if (!iso) return '-';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const bulan = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const m = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${bulan[m] ?? parts[1]} ${parts[0]}`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SCHOOL_LOGO_URL =
  'https://gjcgqphszpdgbouhguht.supabase.co/storage/v1/object/public/school-assets/Logo%20BIC.png';

const LOGO_HTML_INLINE = `<img src="${SCHOOL_LOGO_URL}" alt="Lambang SMK Bhakti Insan Cendekia" width="54" height="54" style="width:54px;height:54px;object-fit:contain;" />`;

export function buildStandalonePrintHtml(payload: RaporPrintPayload): string {
  const {
    students,
    schoolClass,
    teachers,
    subjects,
    grades,
    attendance,
    cocurriculars,
    extracurriculars,
    homeroomNotes,
    settings,
    semester,
  } = payload;

  const waliKelas = teachers.find((t) => t.id === schoolClass?.waliKelasId);

  const applicableSubjects = schoolClass
    ? subjects.filter((m) => m.tingkat.includes(schoolClass.tingkat))
    : subjects;

  const umumSubjects = applicableSubjects.filter((s) => s.kelompok === 'Umum');
  const kejuruanSubjects = applicableSubjects.filter((s) => s.kelompok === 'Kejuruan');
  const mulokSubjects = applicableSubjects.filter(
    (s) => s.kelompok !== 'Umum' && s.kelompok !== 'Kejuruan'
  );

  const sheetsHtml = students
    .map((student, idx) => {
      const studentAtt = attendance.find(
        (a) => a.studentId === student.id && a.semester === semester
      );
      const studentCoc = cocurriculars.find(
        (c) => c.studentId === student.id && c.semester === semester
      );
      const studentExts = extracurriculars.filter(
        (e) => e.studentId === student.id && e.semester === semester
      );
      const studentNote = homeroomNotes.find(
        (n) => n.studentId === student.id && n.semester === semester
      );

      const renderRows = (list: Subject[], startNo: number) =>
        list
          .map((sub, i) => {
            const gr = grades.find(
              (g) =>
                g.studentId === student.id && g.subjectId === sub.id && g.semester === semester
            );
            return `<tr>
              <td class="center mono">${startNo + i}</td>
              <td><strong>${escapeHtml(sub.nama)}</strong></td>
              ${settings.tampilkanKKTP ? `<td class="center mono">${sub.kktp}</td>` : ''}
              <td class="center mono bold-navy">${
                gr?.nilaiAkhir !== null && gr?.nilaiAkhir !== undefined ? gr.nilaiAkhir : '-'
              }</td>
              <td>${escapeHtml(
                gr?.deskripsi || 'Capaian kompetensi belum diinput pada semester ini.'
              )}</td>
            </tr>`;
          })
          .join('');

      const colCount = settings.tampilkanKKTP ? 5 : 4;

      return `<article class="rapor-page ${idx < students.length - 1 ? 'page-break' : ''}">
        <header class="kop">
          <div class="kop-left">
            ${LOGO_HTML_INLINE}
            <div>
              <p class="kop-kicker">LAPORAN HASIL BELAJAR PESERTA DIDIK (${escapeHtml(settings.jenjang)})</p>
              <h1>${escapeHtml(settings.namaSekolah)}</h1>
              <p class="kop-sub">${escapeHtml(settings.alamatSekolah)}</p>
              <p class="kop-meta">NPSN: <span class="mono">${escapeHtml(settings.npsn)}</span> &middot; ${escapeHtml(settings.kurikulum)}</p>
            </div>
          </div>
          <div class="kop-right">
            <p class="bold-navy">Tahun Pelajaran ${escapeHtml(settings.tahunPelajaran)}</p>
            <p>Semester ${escapeHtml(semester)}</p>
          </div>
        </header>

        <section class="identitas-box">
          <div class="id-grid">
            <div><span class="lbl">Nama Peserta Didik</span><span>:</span><strong>${escapeHtml(student.nama)}</strong></div>
            <div><span class="lbl">Kelas / Rombel</span><span>:</span><strong>${escapeHtml(schoolClass?.namaKelas ?? '-')}</strong></div>
            <div><span class="lbl">NIS / NISN</span><span>:</span><span class="mono">${escapeHtml(student.nis)} / ${escapeHtml(student.nisn)}</span></div>
            <div><span class="lbl">Program Keahlian</span><span>:</span><span>${escapeHtml(schoolClass?.programKeahlian ?? settings.programKeahlian)}</span></div>
            <div><span class="lbl">Tempat, Tgl Lahir</span><span>:</span><span>${escapeHtml(student.tempatLahir)}, ${escapeHtml(formatTanggalIndonesia(student.tanggalLahir))}</span></div>
            <div><span class="lbl">Semester / Tahun</span><span>:</span><span>${escapeHtml(semester)} / ${escapeHtml(settings.tahunPelajaran)}</span></div>
            <div><span class="lbl">Nama Orang Tua/Wali</span><span>:</span><span>${escapeHtml(student.namaOrtu)}</span></div>
            <div><span class="lbl">Fase Kurikulum</span><span>:</span><span>${schoolClass?.tingkat === 'X' ? 'Fase E' : 'Fase F'}</span></div>
          </div>
        </section>

        <section class="sec">
          <h3>A. Nilai dan Capaian Kompetensi Mata Pelajaran</h3>
          <table>
            <thead>
              <tr class="thead-navy">
                <th style="width:32px;text-align:center;">No</th>
                <th style="width:170px;">Mata Pelajaran</th>
                ${settings.tampilkanKKTP ? '<th style="width:46px;text-align:center;">KKTP</th>' : ''}
                <th style="width:62px;text-align:center;">Nilai Akhir</th>
                <th>Capaian Kompetensi</th>
              </tr>
            </thead>
            <tbody>
              <tr class="group-row"><td colspan="${colCount}">Kelompok Mata Pelajaran Umum</td></tr>
              ${renderRows(umumSubjects, 1)}
              <tr class="group-row"><td colspan="${colCount}">Kelompok Mata Pelajaran Kejuruan (${escapeHtml(settings.programKeahlian)})</td></tr>
              ${renderRows(kejuruanSubjects, umumSubjects.length + 1)}
              ${
                mulokSubjects.length > 0
                  ? `<tr class="group-row"><td colspan="${colCount}">Kelompok Mata Pelajaran Muatan Lokal</td></tr>
                     ${renderRows(mulokSubjects, umumSubjects.length + kejuruanSubjects.length + 1)}`
                  : ''
              }
            </tbody>
          </table>
        </section>

        ${
          settings.tampilkanKokurikuler
            ? `<section class="sec avoid-break">
                <h3>B. Kokurikuler</h3>
                <table>
                  <thead>
                    <tr class="thead-soft">
                      <th style="width:220px;">Tema &amp; Dimensi Profil Lulusan</th>
                      <th>Deskripsi Capaian Kokurikuler</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>${escapeHtml(
                          studentCoc?.temaProjek ??
                            'Kewirausahaan Digital: Membangun Toko Daring Berkelanjutan'
                        )}</strong>
                        <div class="sub-muted">Dimensi: ${escapeHtml(
                          studentCoc?.dimensi ?? 'Kreativitas, Kolaborasi, dan Penalaran Kritis'
                        )}</div>
                      </td>
                      <td>${escapeHtml(
                        studentCoc?.catatan ?? 'Deskripsi capaian kokurikuler belum diisi pada semester ini.'
                      )}</td>
                    </tr>
                  </tbody>
                </table>
              </section>`
            : ''
        }

        <div class="two-col avoid-break">
          ${
            settings.tampilkanEkstrakurikuler
              ? `<section class="col-left">
                  <h3>C. Ekstrakurikuler</h3>
                  <table>
                    <thead>
                      <tr class="thead-soft">
                        <th style="width:28px;text-align:center;">No</th>
                        <th>Kegiatan</th>
                        <th style="width:74px;text-align:center;">Predikat</th>
                        <th>Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${
                        studentExts.length === 0
                          ? '<tr><td colspan="4" class="center sub-muted">Tidak mengikuti kegiatan ekstrakurikuler tercatat pada semester ini.</td></tr>'
                          : studentExts
                              .map(
                                (ek, i) => `<tr>
                                  <td class="center mono">${i + 1}</td>
                                  <td><strong>${escapeHtml(ek.namaKegiatan)}</strong></td>
                                  <td class="center bold-navy">${escapeHtml(ek.predikat)}</td>
                                  <td>${escapeHtml(ek.keterangan)}</td>
                                </tr>`
                              )
                              .join('')
                      }
                    </tbody>
                  </table>
                </section>`
              : ''
          }
          <section class="${settings.tampilkanEkstrakurikuler ? 'col-right' : 'col-full'}">
            <h3>${settings.tampilkanEkstrakurikuler ? 'D.' : 'C.'} Ketidakhadiran</h3>
            <table>
              <tbody>
                <tr><td>Sakit</td><td class="right mono bold-navy" style="width:76px;">${studentAtt?.sakit ?? 0} hari</td></tr>
                <tr><td>Izin</td><td class="right mono bold-navy">${studentAtt?.izin ?? 0} hari</td></tr>
                <tr><td>Tanpa Keterangan</td><td class="right mono bold-navy">${studentAtt?.alpha ?? 0} hari</td></tr>
              </tbody>
            </table>
          </section>
        </div>

        <section class="sec avoid-break">
          <h3>${settings.tampilkanEkstrakurikuler ? 'E.' : 'D.'} Catatan Wali Kelas</h3>
          <div class="note-box">
            <p>${escapeHtml(
              studentNote?.catatan ||
                'Terus tingkatkan semangat belajar, kedisiplinan, dan penguasaan kompetensi Bisnis Daring dan Pemasaran.'
            )}</p>
            ${
              studentNote && studentNote.keputusanKenaikan !== 'Dalam Proses'
                ? `<p class="decision">Keputusan Semester: ${escapeHtml(studentNote.keputusanKenaikan)}</p>`
                : ''
            }
          </div>
        </section>

        <footer class="ttd-grid avoid-break">
          <div>
            <p>Mengetahui,</p>
            <p><strong>Orang Tua / Wali</strong></p>
            <div class="ttd-space"></div>
            <p class="ttd-name">${escapeHtml(student.namaOrtu)}</p>
          </div>
          <div class="center">
            <p>Mengetahui,</p>
            <p><strong>Kepala ${escapeHtml(settings.namaSekolah)}</strong></p>
            <div class="ttd-space"></div>
            <p class="ttd-name bold-navy">${escapeHtml(settings.namaKepalaSekolah)}</p>
            <p class="mono sub-muted">${escapeHtml(formatStaffIdLabel(settings.nipKepalaSekolah))}</p>
          </div>
          <div class="right">
            <p>${escapeHtml(settings.kota)}, ${escapeHtml(formatTanggalIndonesia(settings.tanggalRapor))}</p>
            <p><strong>Wali Kelas ${escapeHtml(schoolClass?.namaKelas ?? '')}</strong></p>
            <div class="ttd-space"></div>
            <p class="ttd-name bold-navy">${escapeHtml(waliKelas?.nama ?? 'Wali Kelas')}</p>
            <p class="mono sub-muted">${escapeHtml(formatStaffIdLabel(waliKelas?.nip))}</p>
          </div>
        </footer>
      </article>`;
    })
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<title>Rapor - ${escapeHtml(settings.namaSekolah)}</title>
<style>
  @page { size: A4 portrait; margin: 0 !important; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #0f172a;
    background: #e2e8f0;
    font-size: 11px;
    line-height: 1.4;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .toolbar {
    max-width: 210mm;
    margin: 0 auto 14px auto;
    background: #0b2240;
    color: #ffffff;
    padding: 10px 16px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: 12px;
  }
  .toolbar button {
    background: #0284c7;
    color: #ffffff;
    border: none;
    padding: 8px 14px;
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
    font-size: 12px;
  }
  .rapor-page {
    max-width: 210mm;
    margin: 0 auto 20px auto;
    background: #ffffff;
    padding: 14mm 16mm;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
  }
  .kop {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    border-bottom: 2px solid #0b2240;
    padding-bottom: 10px;
  }
  .kop-left { display: flex; align-items: center; gap: 12px; }
  .kop-kicker { margin: 0; font-size: 10px; font-weight: 700; color: #0369a1; letter-spacing: 0.4px; }
  .kop h1 { margin: 2px 0; font-size: 17px; color: #0b2240; }
  .kop-sub { margin: 0; font-size: 10.5px; color: #475569; }
  .kop-meta { margin: 2px 0 0 0; font-size: 10px; color: #64748b; }
  .kop-right { text-align: right; font-size: 10.5px; white-space: nowrap; }
  .kop-right p { margin: 2px 0; }
  .identitas-box {
    margin-top: 12px;
    padding: 10px 12px;
    background: #f8fafc;
    border: 1px solid #94a3b8;
    border-radius: 4px;
  }
  .id-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 20px;
    font-size: 10.5px;
  }
  .id-grid > div {
    display: grid;
    grid-template-columns: 118px 8px 1fr;
  }
  .lbl { color: #475569; }
  .sec { margin-top: 14px; }
  h3 { margin: 0 0 6px 0; font-size: 11.5px; color: #0b2240; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  th, td { border: 1px solid #475569; padding: 5px 7px; vertical-align: top; }
  .thead-navy th { background: #0b2240; color: #ffffff; font-weight: 600; text-align: left; }
  .thead-soft th { background: #f1f5f9; color: #0b2240; font-weight: 600; text-align: left; }
  .group-row td { background: #f1f5f9; color: #0b2240; font-weight: 700; }
  .two-col { display: grid; grid-template-columns: 7fr 5fr; gap: 14px; margin-top: 14px; }
  .col-full { grid-column: 1 / -1; }
  .note-box { border: 1px solid #475569; border-radius: 4px; padding: 8px 10px; min-height: 48px; }
  .note-box p { margin: 0; }
  .decision { margin-top: 6px !important; padding-top: 6px; border-top: 1px solid #cbd5e1; font-weight: 700; color: #0b2240; }
  .ttd-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-top: 22px; font-size: 10.5px; }
  .ttd-grid p { margin: 2px 0; }
  .ttd-space { height: 48px; }
  .ttd-name { text-decoration: underline; text-underline-offset: 3px; font-weight: 700; }
  .center { text-align: center !important; }
  .right { text-align: right !important; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .bold-navy { color: #0b2240; font-weight: 700; }
  .sub-muted { font-size: 9.5px; color: #475569; margin-top: 2px; }
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }
  .page-break { break-after: page; page-break-after: always; }
  @media print {
    body { background: #ffffff; padding: 0; margin: 0; }
    .toolbar { display: none !important; }
    .rapor-page {
      max-width: none;
      margin: 0;
      padding: 14mm 16mm;
      border: none;
      border-radius: 0;
      -webkit-box-decoration-break: clone;
      box-decoration-break: clone;
    }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <span>Dokumen Cetak Rapor (${students.length} Rapor Kertas A4 Potret)</span>
    <button type="button" onclick="window.print()">Cetak Sekarang (A4)</button>
  </div>
  ${sheetsHtml}
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() {
        try { window.focus(); window.print(); } catch (e) {}
      }, 250);
    });
  </script>
</body>
</html>`;
}

export function openPrintBlobTab(payload: RaporPrintPayload): { opened: boolean; blobUrl: string } {
  const html = buildStandalonePrintHtml(payload);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);

  const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (win) {
    return { opened: true, blobUrl };
  }
  return { opened: false, blobUrl };
}

export function generateAndDownloadRaporPdf(payload: RaporPrintPayload): string {
  const {
    students,
    schoolClass,
    teachers,
    subjects,
    grades,
    attendance,
    cocurriculars,
    extracurriculars,
    homeroomNotes,
    settings,
    semester,
  } = payload;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const navy: [number, number, number] = [11, 34, 64];
  const slateText: [number, number, number] = [51, 65, 85];
  const softFill: [number, number, number] = [241, 245, 249];

  const waliKelas = teachers.find((t) => t.id === schoolClass?.waliKelasId);

  const applicableSubjects = schoolClass
    ? subjects.filter((m) => m.tingkat.includes(schoolClass.tingkat))
    : subjects;

  const umumSubjects = applicableSubjects.filter((s) => s.kelompok === 'Umum');
  const kejuruanSubjects = applicableSubjects.filter((s) => s.kelompok === 'Kejuruan');
  const mulokSubjects = applicableSubjects.filter(
    (s) => s.kelompok !== 'Umum' && s.kelompok !== 'Kejuruan'
  );

  students.forEach((student, sIdx) => {
    if (sIdx > 0) {
      doc.addPage();
    }

    let y = 14;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(3, 105, 161);
    doc.text(`LAPORAN HASIL BELAJAR PESERTA DIDIK (${settings.jenjang})`, marginX, y);

    doc.setFontSize(14);
    doc.setTextColor(...navy);
    doc.text(settings.namaSekolah, marginX, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...slateText);
    doc.text(settings.alamatSekolah, marginX, y + 10);
    doc.text(`NPSN: ${settings.npsn} | ${settings.kurikulum}`, marginX, y + 14);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...navy);
    doc.text(`Tahun Pelajaran ${settings.tahunPelajaran}`, pageWidth - marginX, y + 5, {
      align: 'right',
    });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...slateText);
    doc.text(`Semester ${semester}`, pageWidth - marginX, y + 9.5, { align: 'right' });

    y += 17;
    doc.setDrawColor(...navy);
    doc.setLineWidth(0.7);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 4;

    const idBoxHeight = 23;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.25);
    doc.roundedRect(marginX, y, contentWidth, idBoxHeight, 1.5, 1.5, 'FD');

    const col1X = marginX + 3;
    const col1ValX = marginX + 37;
    const col2X = marginX + contentWidth / 2 + 3;
    const col2ValX = marginX + contentWidth / 2 + 37;

    const drawIdRow = (
      rowY: number,
      lLabel: string,
      lVal: string,
      rLabel: string,
      rVal: string,
      boldLeft = false
    ) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...slateText);
      doc.text(lLabel, col1X, rowY);
      doc.text(':', col1ValX - 2.5, rowY);
      doc.setFont('helvetica', boldLeft ? 'bold' : 'normal');
      doc.setTextColor(...(boldLeft ? navy : ([15, 23, 42] as [number, number, number])));
      doc.text(lVal, col1ValX, rowY, { maxWidth: contentWidth / 2 - 40 });

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...slateText);
      doc.text(rLabel, col2X, rowY);
      doc.text(':', col2ValX - 2.5, rowY);
      doc.setTextColor(15, 23, 42);
      doc.text(rVal, col2ValX, rowY, { maxWidth: contentWidth / 2 - 40 });
    };

    drawIdRow(y + 5, 'Nama Peserta Didik', student.nama, 'Kelas / Rombel', schoolClass?.namaKelas ?? '-', true);
    drawIdRow(
      y + 10,
      'NIS / NISN',
      `${student.nis} / ${student.nisn}`,
      'Program Keahlian',
      schoolClass?.programKeahlian ?? settings.programKeahlian
    );
    drawIdRow(
      y + 15,
      'Tempat, Tgl Lahir',
      `${student.tempatLahir}, ${formatTanggalIndonesia(student.tanggalLahir)}`,
      'Semester / Tahun',
      `${semester} / ${settings.tahunPelajaran}`
    );
    drawIdRow(
      y + 20,
      'Nama Orang Tua/Wali',
      student.namaOrtu,
      'Fase Kurikulum',
      schoolClass?.tingkat === 'X' ? 'Fase E' : 'Fase F'
    );

    y += idBoxHeight + 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...navy);
    doc.text('A. Nilai dan Capaian Kompetensi Mata Pelajaran', marginX, y);
    y += 2;

    const headCols = settings.tampilkanKKTP
      ? [['No', 'Mata Pelajaran', 'KKTP', 'Nilai Akhir', 'Capaian Kompetensi']]
      : [['No', 'Mata Pelajaran', 'Nilai Akhir', 'Capaian Kompetensi']];

    const colSpanCount = settings.tampilkanKKTP ? 5 : 4;
    const bodyRows: any[] = [];

    bodyRows.push([
      {
        content: 'Kelompok Mata Pelajaran Umum',
        colSpan: colSpanCount,
        styles: { fillColor: softFill, textColor: navy, fontStyle: 'bold' },
      },
    ]);

    const pushSubjectRows = (list: Subject[], startNo: number) => {
      list.forEach((sub, i) => {
        const gr = grades.find(
          (g) => g.studentId === student.id && g.subjectId === sub.id && g.semester === semester
        );
        const nilaiText =
          gr?.nilaiAkhir !== null && gr?.nilaiAkhir !== undefined ? String(gr.nilaiAkhir) : '-';
        const descText =
          gr?.deskripsi || 'Capaian kompetensi belum diinput pada semester ini.';

        if (settings.tampilkanKKTP) {
          bodyRows.push([String(startNo + i), sub.nama, String(sub.kktp), nilaiText, descText]);
        } else {
          bodyRows.push([String(startNo + i), sub.nama, nilaiText, descText]);
        }
      });
    };

    pushSubjectRows(umumSubjects, 1);

    bodyRows.push([
      {
        content: `Kelompok Mata Pelajaran Kejuruan (${settings.programKeahlian})`,
        colSpan: colSpanCount,
        styles: { fillColor: softFill, textColor: navy, fontStyle: 'bold' },
      },
    ]);
    pushSubjectRows(kejuruanSubjects, umumSubjects.length + 1);

    if (mulokSubjects.length > 0) {
      bodyRows.push([
        {
          content: 'Kelompok Mata Pelajaran Muatan Lokal',
          colSpan: colSpanCount,
          styles: { fillColor: softFill, textColor: navy, fontStyle: 'bold' },
        },
      ]);
      pushSubjectRows(mulokSubjects, umumSubjects.length + kejuruanSubjects.length + 1);
    }

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: headCols,
      body: bodyRows,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2,
        textColor: [15, 23, 42],
        lineColor: [71, 85, 105],
        lineWidth: 0.2,
        valign: 'top',
      },
      headStyles: {
        fillColor: navy,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'left',
      },
      columnStyles: settings.tampilkanKKTP
        ? {
            0: { cellWidth: 9, halign: 'center' },
            1: { cellWidth: 44, fontStyle: 'bold' },
            2: { cellWidth: 12, halign: 'center' },
            3: { cellWidth: 15, halign: 'center', fontStyle: 'bold', textColor: navy },
            4: { cellWidth: 'auto' },
          }
        : {
            0: { cellWidth: 9, halign: 'center' },
            1: { cellWidth: 48, fontStyle: 'bold' },
            2: { cellWidth: 16, halign: 'center', fontStyle: 'bold', textColor: navy },
            3: { cellWidth: 'auto' },
          },
    });

    y = (doc as any).lastAutoTable.finalY + 5;

    if (settings.tampilkanKokurikuler) {
      if (y > pageHeight - 45) {
        doc.addPage();
        y = 15;
      }
      const studentCoc = cocurriculars.find(
        (c) => c.studentId === student.id && c.semester === semester
      );
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...navy);
      doc.text('B. Kokurikuler', marginX, y);
      y += 2;

      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX },
        head: [['Tema & Dimensi Profil Lulusan', 'Deskripsi Capaian Kokurikuler']],
        body: [
          [
            `${
              studentCoc?.temaProjek ??
              'Kewirausahaan Digital: Membangun Toko Daring Berkelanjutan'
            }\nDimensi: ${studentCoc?.dimensi ?? 'Kreativitas, Kolaborasi, dan Penalaran Kritis'}`,
            studentCoc?.catatan ?? 'Deskripsi capaian kokurikuler belum diisi pada semester ini.',
          ],
        ],
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 2.2,
          textColor: [15, 23, 42],
          lineColor: [71, 85, 105],
          lineWidth: 0.2,
          valign: 'top',
        },
        headStyles: {
          fillColor: softFill,
          textColor: navy,
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { cellWidth: 66 },
          1: { cellWidth: 'auto' },
        },
      });
      y = (doc as any).lastAutoTable.finalY + 5;
    }

    if (settings.tampilkanEkstrakurikuler) {
      if (y > pageHeight - 45) {
        doc.addPage();
        y = 15;
      }
      const studentExts = extracurriculars.filter(
        (e) => e.studentId === student.id && e.semester === semester
      );
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...navy);
      doc.text('C. Ekstrakurikuler', marginX, y);
      y += 2;

      const eksBody =
        studentExts.length === 0
          ? [
              [
                {
                  content: 'Tidak mengikuti kegiatan ekstrakurikuler tercatat pada semester ini.',
                  colSpan: 4,
                  styles: { halign: 'center', textColor: slateText },
                },
              ],
            ]
          : studentExts.map((ek, idx) => [
              String(idx + 1),
              ek.namaKegiatan,
              ek.predikat,
              ek.keterangan,
            ]);

      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX },
        head: [['No', 'Kegiatan Ekstrakurikuler', 'Predikat', 'Keterangan']],
        body: eksBody as any,
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 2,
          textColor: [15, 23, 42],
          lineColor: [71, 85, 105],
          lineWidth: 0.2,
          valign: 'top',
        },
        headStyles: { fillColor: softFill, textColor: navy, fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 9, halign: 'center' },
          1: { cellWidth: 48, fontStyle: 'bold' },
          2: { cellWidth: 25, halign: 'center', fontStyle: 'bold', textColor: navy },
          3: { cellWidth: 'auto' },
        },
      });
      y = (doc as any).lastAutoTable.finalY + 5;
    }

    if (y > pageHeight - 68) {
      doc.addPage();
      y = 15;
    }

    const studentAtt = attendance.find(
      (a) => a.studentId === student.id && a.semester === semester
    );
    const studentNote = homeroomNotes.find(
      (n) => n.studentId === student.id && n.semester === semester
    );

    const attLabel = settings.tampilkanEkstrakurikuler ? 'D. Ketidakhadiran' : 'C. Ketidakhadiran';
    const noteLabel = settings.tampilkanEkstrakurikuler
      ? 'E. Catatan Wali Kelas'
      : 'D. Catatan Wali Kelas';

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...navy);
    doc.text(attLabel, marginX, y);
    doc.text(noteLabel, marginX + 64, y);
    y += 2;

    const noteStartY = y;

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: pageWidth - marginX - 58 },
      body: [
        ['Sakit', `${studentAtt?.sakit ?? 0} hari`],
        ['Izin', `${studentAtt?.izin ?? 0} hari`],
        ['Tanpa Keterangan', `${studentAtt?.alpha ?? 0} hari`],
      ],
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2,
        textColor: [15, 23, 42],
        lineColor: [71, 85, 105],
        lineWidth: 0.2,
      },
      columnStyles: {
        0: { cellWidth: 38 },
        1: { cellWidth: 20, halign: 'right', fontStyle: 'bold', textColor: navy },
      },
    });

    const attEndY = (doc as any).lastAutoTable.finalY;

    const noteBoxX = marginX + 64;
    const noteBoxW = contentWidth - 64;
    const noteText =
      studentNote?.catatan ||
      'Terus tingkatkan semangat belajar, kedisiplinan, dan penguasaan kompetensi Bisnis Daring dan Pemasaran.';
    const decisionText =
      studentNote && studentNote.keputusanKenaikan !== 'Dalam Proses'
        ? `Keputusan Semester: ${studentNote.keputusanKenaikan}`
        : '';

    const wrappedNote = doc.splitTextToSize(noteText, noteBoxW - 6);
    const neededNoteH = Math.max(
      attEndY - noteStartY,
      wrappedNote.length * 3.8 + (decisionText ? 9 : 5)
    );

    doc.setDrawColor(71, 85, 105);
    doc.setLineWidth(0.2);
    doc.rect(noteBoxX, noteStartY, noteBoxW, neededNoteH);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(wrappedNote, noteBoxX + 3, noteStartY + 4.5);

    if (decisionText) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...navy);
      doc.text(decisionText, noteBoxX + 3, noteStartY + neededNoteH - 3);
    }

    y = Math.max(attEndY, noteStartY + neededNoteH) + 8;

    if (y > pageHeight - 40) {
      doc.addPage();
      y = 18;
    }

    const sigY = y;
    const colLeftX = marginX;
    const colCenterX = pageWidth / 2;
    const colRightX = pageWidth - marginX;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);

    doc.text('Mengetahui,', colLeftX, sigY);
    doc.setFont('helvetica', 'bold');
    doc.text('Orang Tua / Wali', colLeftX, sigY + 4.2);
    doc.text(student.namaOrtu, colLeftX, sigY + 21);

    doc.setFont('helvetica', 'normal');
    doc.text('Mengetahui,', colCenterX, sigY, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.text(`Kepala ${settings.namaSekolah}`, colCenterX, sigY + 4.2, { align: 'center' });
    doc.setTextColor(...navy);
    doc.text(settings.namaKepalaSekolah, colCenterX, sigY + 21, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...slateText);
    doc.text(formatStaffIdLabel(settings.nipKepalaSekolah), colCenterX, sigY + 25, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${settings.kota}, ${formatTanggalIndonesia(settings.tanggalRapor)}`, colRightX, sigY, {
      align: 'right',
    });
    doc.setFont('helvetica', 'bold');
    doc.text(`Wali Kelas ${schoolClass?.namaKelas ?? ''}`, colRightX, sigY + 4.2, {
      align: 'right',
    });
    doc.setTextColor(...navy);
    doc.text(waliKelas?.nama ?? 'Wali Kelas', colRightX, sigY + 21, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...slateText);
    doc.text(formatStaffIdLabel(waliKelas?.nip), colRightX, sigY + 25, { align: 'right' });
  });

  const safeClass = (schoolClass?.namaKelas ?? 'Kelas').replace(/\s+/g, '_');
  const safeName =
    students.length === 1
      ? students[0].nama.replace(/[^a-zA-Z0-9]+/g, '_')
      : `Kelas_${safeClass}`;
  const filename = `Rapor_${safeName}_Semester_${semester}.pdf`;
  doc.save(filename);
  return filename;
}

export function buildCoverAndIdentityHtml(payload: RaporPrintPayload): string {
  const { students, schoolClass, settings } = payload;

  const pagesHtml = students
    .map((student, idx) => {
      const jkText = student.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan';
      const isLast = idx === students.length - 1;

      return `
      <!-- HALAMAN 1: COVER SAMPUL DEPAN -->
      <article class="cover-page page-break">
        <div class="cover-border">
          <div class="cover-top">
            <p class="cover-kementerian">KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH</p>
            <p class="cover-kementerian">REPUBLIK INDONESIA</p>
            <h1 class="cover-title">RAPOR<br/>PESERTA DIDIK</h1>
            <h2 class="cover-school">${escapeHtml(settings.namaSekolah.toUpperCase())}</h2>
            <p class="cover-program">Program Keahlian: ${escapeHtml(
              schoolClass?.programKeahlian ?? settings.programKeahlian
            )}</p>
          </div>

          <div class="cover-logo-wrap">
            <img src="${SCHOOL_LOGO_URL}" alt="Logo Sekolah" width="135" height="135" style="width:135px;height:135px;object-fit:contain;" />
          </div>

          <div class="cover-student-box">
            <p class="cover-box-label">Nama Peserta Didik :</p>
            <div class="cover-box-field">${escapeHtml(student.nama.toUpperCase())}</div>

            <p class="cover-box-label" style="margin-top:16px;">NIS / NISN :</p>
            <div class="cover-box-field mono">${escapeHtml(student.nis)} / ${escapeHtml(
        student.nisn
      )}</div>
          </div>

          <div class="cover-bottom">
            <p class="cover-npsn">NPSN : ${escapeHtml(settings.npsn)}</p>
            <p class="cover-address">${escapeHtml(settings.alamatSekolah)}</p>
            <p class="cover-year">Tahun Pelajaran ${escapeHtml(settings.tahunPelajaran)}</p>
          </div>
        </div>
      </article>

      <!-- HALAMAN 2: IDENTITAS LENGKAP PESERTA DIDIK -->
      <article class="identity-page ${!isLast ? 'page-break' : ''}">
        <h2 class="id-doc-title">KETERANGAN TENTANG DIRI PESERTA DIDIK</h2>

        <table class="id-table">
          <tbody>
            <tr>
              <td class="num">1.</td>
              <td class="lbl">Nama Peserta Didik (Lengkap)</td>
              <td class="sep">:</td>
              <td><strong>${escapeHtml(student.nama.toUpperCase())}</strong></td>
            </tr>
            <tr>
              <td class="num">2.</td>
              <td class="lbl">Nomor Induk Siswa / NISN</td>
              <td class="sep">:</td>
              <td class="mono">${escapeHtml(student.nis)} / ${escapeHtml(student.nisn)}</td>
            </tr>
            <tr>
              <td class="num">3.</td>
              <td class="lbl">Tempat, Tanggal Lahir</td>
              <td class="sep">:</td>
              <td>${escapeHtml(student.tempatLahir)}, ${escapeHtml(
        formatTanggalIndonesia(student.tanggalLahir)
      )}</td>
            </tr>
            <tr>
              <td class="num">4.</td>
              <td class="lbl">Jenis Kelamin</td>
              <td class="sep">:</td>
              <td>${jkText}</td>
            </tr>
            <tr>
              <td class="num">5.</td>
              <td class="lbl">Agama</td>
              <td class="sep">:</td>
              <td>${escapeHtml(student.agama || '-')}</td>
            </tr>
            <tr>
              <td class="num">6.</td>
              <td class="lbl">Alamat Peserta Didik</td>
              <td class="sep">:</td>
              <td>${escapeHtml(student.alamat || '-')}</td>
            </tr>
            <tr>
              <td class="num">7.</td>
              <td class="lbl">Nomor Telepon Rumah / HP</td>
              <td class="sep">:</td>
              <td>${escapeHtml(student.teleponOrtu || '-')}</td>
            </tr>
            <tr>
              <td class="num">8.</td>
              <td class="lbl">Sekolah Asal (SMP / MTs)</td>
              <td class="sep">:</td>
              <td>........................................................................</td>
            </tr>
            <tr>
              <td class="num">9.</td>
              <td class="lbl">Diterima di Sekolah Ini</td>
              <td class="sep"></td>
              <td></td>
            </tr>
            <tr>
              <td></td>
              <td class="lbl" style="padding-left:14px;">a. Di Kelas</td>
              <td class="sep">:</td>
              <td>${escapeHtml(schoolClass?.namaKelas ?? '-')}</td>
            </tr>
            <tr>
              <td></td>
              <td class="lbl" style="padding-left:14px;">b. Pada Tanggal</td>
              <td class="sep">:</td>
              <td>........................................................................</td>
            </tr>
            <tr>
              <td class="num">10.</td>
              <td class="lbl">Nama Orang Tua / Wali</td>
              <td class="sep">:</td>
              <td>${escapeHtml(student.namaOrtu || '-')}</td>
            </tr>
            <tr>
              <td class="num">11.</td>
              <td class="lbl">Alamat Orang Tua / Wali</td>
              <td class="sep">:</td>
              <td>${escapeHtml(student.alamat || '-')}</td>
            </tr>
            <tr>
              <td class="num">12.</td>
              <td class="lbl">Nomor Telepon Orang Tua / Wali</td>
              <td class="sep">:</td>
              <td>${escapeHtml(student.teleponOrtu || '-')}</td>
            </tr>
            <tr>
              <td class="num">13.</td>
              <td class="lbl">Pekerjaan Orang Tua / Wali</td>
              <td class="sep">:</td>
              <td>........................................................................</td>
            </tr>
            <tr>
              <td class="num">14.</td>
              <td class="lbl">Program Keahlian / Fase</td>
              <td class="sep">:</td>
              <td>${escapeHtml(
                schoolClass?.programKeahlian ?? settings.programKeahlian
              )} (${schoolClass?.tingkat === 'X' ? 'Fase E' : 'Fase F'})</td>
            </tr>
          </tbody>
        </table>

        <div class="id-footer">
          <div class="pas-foto-box">
            <span>Pas Foto<br/>3 x 4 cm</span>
          </div>
          <div class="kepsek-sign">
            <p>${escapeHtml(settings.kota)}, ${escapeHtml(
        formatTanggalIndonesia(settings.tanggalRapor)
      )}</p>
            <p><strong>Kepala ${escapeHtml(settings.namaSekolah)}</strong></p>
            <div style="height:56px;"></div>
            <p class="sign-name">${escapeHtml(settings.namaKepalaSekolah)}</p>
            <p class="mono" style="font-size:10px;color:#475569;">${escapeHtml(
              formatStaffIdLabel(settings.nipKepalaSekolah)
            )}</p>
          </div>
        </div>
      </article>`;
    })
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<title>Cover &amp; Identitas Rapor - ${escapeHtml(settings.namaSekolah)}</title>
<style>
  @page { size: A4 portrait; margin: 0 !important; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #0f172a;
    background: #e2e8f0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .toolbar {
    max-width: 210mm;
    margin: 0 auto 14px auto;
    background: #0b2240;
    color: #ffffff;
    padding: 10px 16px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
  }
  .toolbar button {
    background: #0284c7;
    color: #ffffff;
    border: none;
    padding: 8px 14px;
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
    font-size: 12px;
  }
  .cover-page, .identity-page {
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto 20px auto;
    background: #ffffff;
    padding: 16mm 18mm;
    border: 1px solid #cbd5e1;
  }
  .cover-border {
    width: 100%;
    height: 265mm;
    border: 3px double #0b2240;
    padding: 18mm 14mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    text-align: center;
  }
  .cover-kementerian { margin: 2px 0; font-size: 12px; font-weight: 700; letter-spacing: 0.6px; color: #0b2240; }
  .cover-title { margin: 22px 0 10px 0; font-size: 26px; font-weight: 800; letter-spacing: 1.5px; color: #0b2240; line-height: 1.25; }
  .cover-school { margin: 6px 0; font-size: 17px; font-weight: 700; color: #0369a1; }
  .cover-program { margin: 4px 0; font-size: 12px; font-weight: 600; color: #334155; }
  .cover-logo-wrap { margin: 16px 0; }
  .cover-student-box { width: 85%; max-width: 140mm; }
  .cover-box-label { margin: 0 0 6px 0; font-size: 12px; font-weight: 600; color: #334155; }
  .cover-box-field {
    border: 1.5px solid #0b2240;
    border-radius: 6px;
    padding: 11px 14px;
    font-size: 14px;
    font-weight: 700;
    color: #0b2240;
    background: #f8fafc;
  }
  .cover-bottom p { margin: 3px 0; }
  .cover-npsn { font-size: 12px; font-weight: 700; color: #0b2240; }
  .cover-address { font-size: 11px; color: #475569; }
  .cover-year { margin-top: 8px !important; font-size: 13px; font-weight: 700; color: #0b2240; }

  .id-doc-title {
    text-align: center;
    font-size: 15px;
    font-weight: 800;
    color: #0b2240;
    letter-spacing: 0.5px;
    margin: 4mm 0 10mm 0;
    padding-bottom: 8px;
    border-bottom: 2px solid #0b2240;
  }
  .id-table { width: 100%; border-collapse: collapse; font-size: 12px; line-height: 1.65; }
  .id-table td { padding: 5px 4px; vertical-align: top; }
  .id-table td.num { width: 28px; }
  .id-table td.lbl { width: 220px; color: #334155; }
  .id-table td.sep { width: 14px; text-align: center; }
  .id-footer {
    margin-top: 18mm;
    display: flex;
    justify-content: flex-end;
    align-items: flex-start;
    gap: 24mm;
    padding-right: 8mm;
  }
  .pas-foto-box {
    width: 30mm;
    height: 40mm;
    border: 1.5px solid #475569;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: 10.5px;
    color: #64748b;
  }
  .kepsek-sign { font-size: 12px; }
  .kepsek-sign p { margin: 2px 0; }
  .sign-name { font-weight: 700; color: #0b2240; text-decoration: underline; text-underline-offset: 3px; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .page-break { break-after: page; page-break-after: always; }

  @media print {
    body { background: #ffffff; padding: 0; margin: 0; }
    .toolbar { display: none !important; }
    .cover-page, .identity-page {
      width: 100%;
      margin: 0;
      border: none;
      padding: 15mm 16mm;
    }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <span>Cover &amp; Identitas Rapor (${students.length} Siswa &middot; ${students.length * 2} Halaman A4)</span>
    <button type="button" onclick="window.print()">Cetak Cover &amp; Identitas</button>
  </div>
  ${pagesHtml}
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() {
        try { window.focus(); window.print(); } catch (e) {}
      }, 250);
    });
  </script>
</body>
</html>`;
}

export function openCoverPrintTab(payload: RaporPrintPayload): void {
  const html = buildCoverAndIdentityHtml(payload);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  window.open(blobUrl, '_blank', 'noopener,noreferrer');
}
