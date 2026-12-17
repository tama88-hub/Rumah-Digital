<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Lembar Disposisi - {{ $letter->disposition_code }}</title>
    <style>
        @page {
            size: 215mm 330mm;
            margin: 12mm 15mm 14mm 15mm;
        }
        * {
            box-sizing: border-box;
        }
        body {
            font-family: "Times New Roman", Times, serif;
            font-size: 11pt;
            color: #000000;
            background-color: #ffffff;
            margin: 0;
            padding: 0;
        }
        .kop-banner {
            width: 100%;
            margin-bottom: 8px;
        }
        .kop-banner img {
            width: 100%;
            height: auto;
            display: block;
        }
        .kop-fallback {
            width: 100%;
            border-bottom: 3px double #000000;
            padding-bottom: 6px;
            margin-bottom: 10px;
            text-align: center;
        }
        .kop-pemkab {
            font-size: 13pt;
            font-weight: bold;
        }
        .kop-dinas {
            font-size: 14.5pt;
            font-weight: bold;
            margin-top: 2px;
        }
        .kop-alamat {
            font-size: 10.5pt;
            margin-top: 2px;
        }
        .judul {
            text-align: center;
            font-size: 13pt;
            font-weight: bold;
            letter-spacing: 3px;
            margin: 10px 0 12px 0;
        }
        .main-box {
            width: 100%;
            border: 1.5px solid #000000;
            border-collapse: collapse;
        }
        .main-box td {
            border: 1px solid #000000;
            vertical-align: top;
            padding: 8px 10px;
        }
        .meta-inner {
            width: 100%;
            border-collapse: collapse;
        }
        .meta-inner td {
            border: none;
            padding: 3px 2px;
            vertical-align: top;
            font-size: 11pt;
        }
        .meta-label {
            width: 98px;
        }
        .meta-colon {
            width: 12px;
        }
        .checkbox-inline {
            display: inline-block;
            margin-right: 14px;
            margin-top: 4px;
        }
        .box-check {
            display: inline-block;
            width: 13px;
            height: 13px;
            border: 1.2px solid #000000;
            text-align: center;
            line-height: 12px;
            font-family: DejaVu Sans, sans-serif;
            font-size: 9.5pt;
            font-weight: bold;
            vertical-align: middle;
            margin-right: 5px;
        }
        .check-row {
            margin-bottom: 7px;
            line-height: 1.35;
        }
        .perihal-box {
            height: 68px;
        }
        .catatan-box {
            height: 295px;
            position: relative;
        }
        .catatan-content {
            margin-top: 8px;
            white-space: pre-line;
            line-height: 1.45;
        }
        .ttd-wrapper {
            width: 100%;
            margin-top: 24px;
        }
        .ttd-table {
            width: 44%;
            margin-left: 56%;
            border-collapse: collapse;
        }
        .ttd-table td {
            border: none;
            padding: 2px 0;
            font-size: 11pt;
        }
        .ttd-space {
            height: 62px;
        }
        .footer-code {
            margin-top: 6px;
            font-size: 8.5pt;
            color: #444444;
            text-align: right;
        }
    </style>
</head>
<body>
    @php
        $kopPath = public_path('images/kop-surat.png');
        $hasKop = file_exists($kopPath);

        $bulanIndonesia = [
            1 => 'Januari',
            2 => 'Februari',
            3 => 'Maret',
            4 => 'April',
            5 => 'Mei',
            6 => 'Juni',
            7 => 'Juli',
            8 => 'Agustus',
            9 => 'September',
            10 => 'Oktober',
            11 => 'Nopember',
            12 => 'Desember',
        ];

        $formatTanggalIndonesia = static function ($date) use ($bulanIndonesia): string {
            if (! $date) {
                return '-';
            }
            $hari = $date->format('d');
            $bulan = $bulanIndonesia[(int) $date->format('n')] ?? $date->format('F');
            $tahun = $date->format('Y');

            return "{$hari} {$bulan} {$tahun}";
        };

        $tglSuratFormatted = $formatTanggalIndonesia($letter->letter_date);
        $diterimaTglFormatted = $formatTanggalIndonesia($letter->received_date ?? $letter->created_at);
        $parafTglFormatted = $formatTanggalIndonesia($letter->disposed_at);

        $recipients = $letter->disposition_recipients ?? [];
        $actions = $letter->disposition_actions ?? [];

        $recipientOptions = [
            'Sekretaris',
            'Kabid Pelayanan Pendaftaran Penduduk',
            'Kabid Pelayanan Pencatatan Sipil',
            'Kabid Pengelolaan Informasi Administrasi Kependudukan',
            'Kabid Pemanfaatan Data dan Inovasi Pelayanan',
        ];

        $actionOptions = [
            'Tanggapan dan Saran',
            'Proses lebih lanjut',
            'Koordinasi / konfirmasikan',
        ];
    @endphp

    @if ($hasKop)
        <div class="kop-banner">
            <img src="{{ $kopPath }}" alt="Kop Surat Dispendukcapil Kabupaten Tulungagung">
        </div>
    @else
        <div class="kop-fallback">
            <div class="kop-pemkab">PEMERINTAH KABUPATEN TULUNGAGUNG</div>
            <div class="kop-dinas">DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL</div>
            <div class="kop-alamat">Jalan R.A Kartini No. 23 Telepon (0355) 321206</div>
            <div class="kop-alamat">TULUNGAGUNG ( Kode Pos 66212 )</div>
        </div>
    @endif

    <div class="judul">LEMBAR DISPOSISI</div>

    <table class="main-box">
        <tr>
            <td style="width: 50%;">
                <table class="meta-inner">
                    <tr>
                        <td class="meta-label">Surat dari</td>
                        <td class="meta-colon">:</td>
                        <td><strong>{{ $letter->sender_address }}</strong></td>
                    </tr>
                    <tr>
                        <td colspan="3" style="height: 10px;"></td>
                    </tr>
                    <tr>
                        <td class="meta-label">No. Surat</td>
                        <td class="meta-colon">:</td>
                        <td>{{ $letter->letter_number }}</td>
                    </tr>
                    <tr>
                        <td class="meta-label">Tgl. Surat</td>
                        <td class="meta-colon">:</td>
                        <td>{{ $tglSuratFormatted }}</td>
                    </tr>
                </table>
            </td>

            <td style="width: 50%;">
                <table class="meta-inner">
                    <tr>
                        <td class="meta-label">Diterima Tgl.</td>
                        <td class="meta-colon">:</td>
                        <td>{{ $diterimaTglFormatted }}</td>
                    </tr>
                    <tr>
                        <td class="meta-label">No. Agenda</td>
                        <td class="meta-colon">:</td>
                        <td>&nbsp;</td>
                    </tr>
                    <tr>
                        <td class="meta-label">Sifat</td>
                        <td class="meta-colon">:</td>
                        <td></td>
                    </tr>
                    <tr>
                        <td colspan="3">
                            <span class="checkbox-inline">
                                <span class="box-check">{!! $letter->urgency === 'Sangat segera' ? '&#10003;' : '&nbsp;' !!}</span>Sangat segera
                            </span>
                            <span class="checkbox-inline">
                                <span class="box-check">{!! $letter->urgency === 'Segera' ? '&#10003;' : '&nbsp;' !!}</span>Segera
                            </span>
                            <span class="checkbox-inline">
                                <span class="box-check">{!! $letter->urgency === 'Rahasia' ? '&#10003;' : '&nbsp;' !!}</span>Rahasia
                            </span>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>

        <tr>
            <td colspan="2" class="perihal-box">
                <table class="meta-inner">
                    <tr>
                        <td class="meta-label">Perihal</td>
                        <td class="meta-colon">:</td>
                        <td>{{ $letter->subject }}</td>
                    </tr>
                </table>
            </td>
        </tr>

        <tr>
            <td style="width: 50%;">
                <div style="margin-bottom: 8px;">Teruskan kepada Sdr. :</div>
                @foreach ($recipientOptions as $opt)
                    <div class="check-row">
                        <span class="box-check">{!! in_array($opt, $recipients, true) ? '&#10003;' : '&nbsp;' !!}</span>{{ $opt }}
                    </div>
                @endforeach
            </td>

            <td style="width: 50%;">
                <div style="margin-bottom: 8px;">Dengan hormat harap :</div>
                @foreach ($actionOptions as $act)
                    <div class="check-row">
                        <span class="box-check">{!! in_array($act, $actions, true) ? '&#10003;' : '&nbsp;' !!}</span>{{ $act }}
                    </div>
                @endforeach

                <div class="check-row">
                    <span class="box-check">{!! !empty($letter->disposition_custom_action_1) ? '&#10003;' : '&nbsp;' !!}</span>{{ $letter->disposition_custom_action_1 ?: '.......................................................' }}
                </div>
                <div class="check-row">
                    <span class="box-check">{!! !empty($letter->disposition_custom_action_2) ? '&#10003;' : '&nbsp;' !!}</span>{{ $letter->disposition_custom_action_2 ?: '.......................................................' }}
                </div>
            </td>
        </tr>

        <tr>
            <td colspan="2" class="catatan-box">
                <div>Catatan &nbsp;&nbsp;&nbsp;&nbsp;:</div>
                <div class="catatan-content">{{ $letter->disposition_notes }}</div>

                <div class="ttd-wrapper">
                    <table class="ttd-table">
                        <tr>
                            <td><strong>{{ $letter->disposed_by_position ?: 'Nama Jabatan' }}</strong></td>
                        </tr>
                        <tr>
                            <td>Paraf dan tanggal : {{ $parafTglFormatted }}</td>
                        </tr>
                        <tr>
                            <td class="ttd-space"></td>
                        </tr>
                        <tr>
                            <td><strong><u>{{ $letter->disposed_by_name ?: 'Nama Jelas' }}</u></strong></td>
                        </tr>
                    </table>
                </div>
            </td>
        </tr>
    </table>

    <div class="footer-code">
        ID Disposisi: {{ $letter->disposition_code }}
    </div>
</body>
</html>