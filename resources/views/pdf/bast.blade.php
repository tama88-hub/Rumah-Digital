<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Berita Acara Serah Terima Barang (BAST)</title>
    <style>
        @page { margin: 1.5cm 2cm; }
        body { font-family: 'Times New Roman', Times, serif; font-size: 11.5pt; line-height: 1.45; color: #000; }
        .kop img { width: 100%; height: auto; display: block; margin-bottom: 10px; }
        .header-surat { text-align: center; margin: 12px 0 18px; }
        .header-surat .judul { font-weight: bold; font-size: 12.5pt; text-decoration: underline; letter-spacing: 0.5px; }
        .header-surat .nomor { font-size: 11pt; margin-top: 3px; }
        .pihak { width: 100%; margin: 8px 0 10px 18px; border-collapse: collapse; }
        .pihak td { padding: 2px 4px; vertical-align: top; }
        table.barang { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 10.5pt; }
        table.barang th, table.barang td { border: 1px solid #000; padding: 6px 8px; }
        table.barang th { background-color: #f2f2f2; text-align: center; font-weight: bold; }
        .ttd { width: 100%; margin-top: 26px; text-align: center; }
        .ttd td { width: 50%; vertical-align: top; }
    </style>
</head>
<body>
    <div class="kop">
        <img src="{{ public_path('images/kop-surat.png') }}" alt="Kop Surat">
    </div>

    <div class="header-surat">
        <div class="judul">BERITA ACARA SERAH TERIMA BARANG INVENTARIS</div>
        <div class="nomor">
            Nomor : {{ $bastNumber ? $bastNumber : '027 / ............... / 31.11 / ' . \Carbon\Carbon::parse($bastDate)->format('Y') }}
        </div>
    </div>

    <p style="text-align: justify;">
        Pada hari ini <strong>{{ \Carbon\Carbon::parse($bastDate)->locale('id')->translatedFormat('l') }}</strong>
        tanggal <strong>{{ \Carbon\Carbon::parse($bastDate)->locale('id')->translatedFormat('d F Y') }}</strong>,
        yang bertanda tangan di bawah ini:
    </p>

    <table class="pihak">
        <tr>
            <td style="width: 24%;">Nama</td>
            <td style="width: 3%;">:</td>
            <td><strong>{{ $distributorName }}</strong></td>
        </tr>
        <tr>
            <td>Jabatan</td>
            <td>:</td>
            <td>Pengurus Barang / Pihak Yang Menyerahkan</td>
        </tr>
        <tr>
            <td>Instansi</td>
            <td>:</td>
            <td>Dinas Kependudukan dan Pencatatan Sipil Kabupaten Tulungagung</td>
        </tr>
        <tr>
            <td colspan="3" style="padding-top: 4px;">Selanjutnya disebut sebagai <strong>PIHAK KESATU</strong>.</td>
        </tr>
    </table>

    <table class="pihak">
        <tr>
            <td style="width: 24%;">Nama</td>
            <td style="width: 3%;">:</td>
            <td><strong>{{ $holderName }}</strong></td>
        </tr>
        <tr>
            <td>Bidang / Jabatan</td>
            <td>:</td>
            <td>{{ $holderPosition ?: '-' }}</td>
        </tr>
        <tr>
            <td>Instansi</td>
            <td>:</td>
            <td>Dinas Kependudukan dan Pencatatan Sipil Kabupaten Tulungagung</td>
        </tr>
        <tr>
            <td colspan="3" style="padding-top: 4px;">Selanjutnya disebut sebagai <strong>PIHAK KEDUA</strong>.</td>
        </tr>
    </table>

    <p style="text-align: justify;">
        Dengan ini <strong>PIHAK KESATU</strong> menyerahkan barang inventaris milik Dinas Kependudukan dan Pencatatan Sipil Kabupaten Tulungagung kepada <strong>PIHAK KEDUA</strong> dalam keadaan baik untuk dipergunakan menunjang pelaksanaan tugas kedinasan, dengan rincian sebagai berikut:
    </p>

    <table class="barang">
        <thead>
            <tr>
                <th style="width: 6%;">No</th>
                <th style="width: 23%;">Kode Barang</th>
                <th style="width: 34%;">Nama Barang &amp; Spesifikasi</th>
                <th style="width: 15%;">Jumlah</th>
                <th style="width: 22%;">Keterangan</th>
            </tr>
        </thead>
        <tbody>
            @foreach($rows as $idx => $row)
                <tr>
                    <td style="text-align: center;">{{ $idx + 1 }}</td>
                    <td style="font-family: monospace; font-size: 9.5pt;">{{ $row->item->kode_barang ?: '-' }}</td>
                    <td>
                        {{ $row->item->name }}
                        @if($row->item->brand_type && $row->item->brand_type !== '-')
                            ({{ $row->item->brand_type }})
                        @endif
                    </td>
                    <td style="text-align: center;"><strong>{{ $row->quantity }} {{ $row->item->unit }}</strong></td>
                    <td>{{ $row->notes ?: 'Kondisi Baik' }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <p style="text-align: justify;">
        Sejak ditandatanganinya Berita Acara Serah Terima ini, maka pemeliharaan dan pengamanan barang tersebut menjadi tanggung jawab penuh <strong>PIHAK KEDUA</strong>. Demikian Berita Acara ini dibuat untuk dipergunakan sebagaimana mestinya.
    </p>

    <table class="ttd">
        <tr>
            <td>
                <strong>PIHAK KEDUA</strong><br>
                Yang Menerima,
                <br><br><br><br><br>
                <u><strong>{{ $holderName }}</strong></u><br>
                NIP. ........................................
            </td>
            <td>
                <strong>PIHAK KESATU</strong><br>
                Yang Menyerahkan,
                <br><br><br><br><br>
                <u><strong>{{ $distributorName }}</strong></u><br>
                NIP. ........................................
            </td>
        </tr>
        <tr>
            <td colspan="2" style="padding-top: 24px;">
                Mengetahui,<br>
                <strong>KEPALA DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL<br>KABUPATEN TULUNGAGUNG</strong>
                <br><br><br><br><br>
                <u><strong>..................................................</strong></u><br>
                NIP. ........................................
            </td>
        </tr>
    </table>
</body>
</html>