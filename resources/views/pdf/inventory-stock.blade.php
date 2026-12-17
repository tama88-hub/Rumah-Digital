<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Kartu Inventaris Barang</title>
    <style>
        @page {
            /* Ukuran resmi F4 Landscape: lebar 330mm, tinggi 215mm */
            size: 330mm 215mm;
            margin: 10mm 10mm 12mm 10mm;
        }
        body {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 7.5pt;
            color: #000;
            margin: 0;
            padding: 0;
        }
        .kop {
            text-align: center;
            margin-bottom: 8px;
        }
        .kop img {
            width: 225mm;
            height: auto;
            display: inline-block;
        }
        .doc-header {
            text-align: center;
            font-weight: bold;
            line-height: 1.3;
            margin: 6px 0 10px;
        }
        .doc-header .main-title {
            font-size: 11pt;
            letter-spacing: 0.4px;
        }
        .meta-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 7.5pt;
            margin-bottom: 6px;
        }
        .meta-table td {
            padding: 1px 2px;
            vertical-align: top;
        }
        table.kib {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 7pt;
        }
        table.kib thead {
            display: table-header-group;
        }
        table.kib tr {
            page-break-inside: avoid;
            break-inside: avoid;
        }
        table.kib th,
        table.kib td {
            border: 1px solid #000;
            padding: 3px 3px;
            word-wrap: break-word;
            overflow-wrap: break-word;
            vertical-align: middle;
        }
        table.kib th {
            background-color: #f3f4f6;
            text-align: center;
            font-weight: bold;
        }
        .col-num-row th {
            font-size: 6.5pt;
            padding: 2px;
            background-color: #e5e7eb;
        }
        .group-row td {
            font-weight: bold;
            background-color: #fafafa;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .nowrap { white-space: nowrap; }
        .mono { font-family: monospace; font-size: 6.8pt; }
        .ttd-wrapper {
            width: 100%;
            margin-top: 16px;
            page-break-inside: avoid;
            break-inside: avoid;
        }
        .ttd-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8pt;
            text-align: center;
        }
        .ttd-table td {
            width: 50%;
            vertical-align: top;
        }
    </style>
</head>
<body>
    <div class="kop">
        <img src="{{ public_path('images/kop-surat.png') }}" alt="Kop Surat Dispendukcapil Tulungagung">
    </div>

    <div class="doc-header">
        <div class="main-title">KARTU INVENTARIS BARANG</div>
    </div>

    <table class="meta-table">
        <tr>
            <td style="width: 13%;"><strong>SKPD</strong></td>
            <td style="width: 87%;">: 1.02.06.01. - DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL</td>
        </tr>
        <tr>
            <td><strong>KABUPATEN/KOTA</strong></td>
            <td>: KABUPATEN TULUNGAGUNG</td>
        </tr>
        <tr>
            <td><strong>PROVINSI</strong></td>
            <td>: PROVINSI JAWA TIMUR</td>
        </tr>
    </table>

    <table class="kib">
        <thead>
            <tr>
                <th rowspan="2" style="width: 2.5%;">No<br>Urut</th>
                <th rowspan="2" style="width: 7%;">Kode<br>Barang</th>
                <th rowspan="2" style="width: 10%;">Nama Barang /<br>Jenis Barang</th>
                <th rowspan="2" style="width: 4.5%;">Nomor<br>Register</th>
                <th rowspan="2" style="width: 7.5%;">Merk /<br>Type</th>
                <th rowspan="2" style="width: 5%;">Ukuran<br>/ cc</th>
                <th rowspan="2" style="width: 5%;">Bahan</th>
                <th rowspan="2" style="width: 5.5%;">Tahun<br>Pembelian</th>
                <th colspan="5" style="width: 22.5%;">Nomor</th>
                <th rowspan="2" style="width: 5%;">Asal-usul<br>Cara</th>
                <th rowspan="2" style="width: 5%;">Kondisi</th>
                <th rowspan="2" style="width: 7.5%;">Harga</th>
                <th rowspan="2" style="width: 6.5%;">Keterangan</th>
                <th rowspan="2" style="width: 6.5%;">kdunit</th>
            </tr>
            <tr>
                <th style="width: 4.5%;">Pabrik</th>
                <th style="width: 4.5%;">Rangka</th>
                <th style="width: 4.5%;">Mesin</th>
                <th style="width: 4.5%;">Polisi</th>
                <th style="width: 4.5%;">BPKB</th>
            </tr>
            <tr class="col-num-row">
                @for($c = 1; $c <= 18; $c++)
                    <th>{{ $c }}</th>
                @endfor
            </tr>
        </thead>
        <tbody>
            @php
                $noUrut = 1;
                $groupedByKode = $items->groupBy(fn ($i) => $i->kode_barang ?: '-');
            @endphp

            @forelse($groupedByKode as $kodeBarang => $groupItems)
                @php
                    $subTotal = $groupItems->sum('price');
                    $groupName = strtoupper($groupItems->first()->name);
                @endphp
                {{-- Baris Induk Kelompok Kode Barang --}}
                <tr class="group-row">
                    <td></td>
                    <td class="mono">{{ $kodeBarang }}</td>
                    <td colspan="13">{{ $groupName }}</td>
                    <td class="text-right">{{ number_format((float) $subTotal, 2, ',', '.') }}</td>
                    <td></td>
                    <td class="mono text-center nowrap">{{ $groupItems->first()->kdunit ?: '1.02.06.01.' }}</td>
                </tr>

                {{-- Rincian Unit Fisik per Nomor Register --}}
                @foreach($groupItems as $item)
                    @php
                        $kondisiLabel = match($item->condition) {
                            'baik' => 'Baik',
                            'rusak_ringan' => 'Rusak Ringan',
                            'rusak_berat' => 'Rusak Berat',
                            default => ucfirst($item->condition),
                        };
                    @endphp
                    <tr>
                        <td class="text-center">{{ $noUrut++ }}</td>
                        <td class="mono">{{ $item->kode_barang ?: '-' }}</td>
                        <td>{{ $item->name }}</td>
                        <td class="mono text-center">{{ $item->register_number }}</td>
                        <td>{{ $item->brand_type ?: '-' }}</td>
                        <td class="text-center">{{ $item->size_cc ?: '-' }}</td>
                        <td class="text-center">{{ $item->material ?: '-' }}</td>
                        <td class="text-center">{{ $item->purchase_year ?: '-' }}</td>
                        <td class="text-center">{{ $item->factory_number ?: '-' }}</td>
                        <td class="text-center">{{ $item->chassis_number ?: '-' }}</td>
                        <td class="text-center">{{ $item->engine_number ?: '-' }}</td>
                        <td class="text-center">{{ $item->police_number ?: '-' }}</td>
                        <td class="text-center">{{ $item->bpkb_number ?: '-' }}</td>
                        <td class="text-center">{{ $item->acquisition_origin ?: '-' }}</td>
                        <td class="text-center">{{ $kondisiLabel }}</td>
                        <td class="text-right">{{ number_format((float) $item->price, 2, ',', '.') }}</td>
                        <td>{{ $item->notes ?: '' }}</td>
                        <td class="mono text-center nowrap">{{ $item->kdunit ?: '1.02.06.01.' }}</td>
                    </tr>
                @endforeach
            @empty
                <tr>
                    <td colspan="18" class="text-center" style="padding: 12px;">Belum ada data inventaris KIB B.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <div class="ttd-wrapper">
        <table class="ttd-table">
            <tr>
                <td>
                    Mengetahui,<br>
                    <strong>KEPALA DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL<br>KABUPATEN TULUNGAGUNG</strong>
                    <br><br><br><br>
                    <u><strong>..................................................</strong></u><br>
                    NIP. ........................................
                </td>
                <td>
                    Tulungagung, {{ now()->translatedFormat('d F Y') }}<br>
                    <strong>PENGURUS BARANG PENGGUNA</strong>
                    <br><br><br><br>
                    <u><strong>{{ $printedBy }}</strong></u><br>
                    NIP. ........................................
                </td>
            </tr>
        </table>
    </div>
</body>
</html>