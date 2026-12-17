<?php

namespace App\Services;

use App\Models\IncomingLetter;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Storage;
use setasign\Fpdi\Fpdi;

class DispositionPdfService
{
    public function generateMergedPdf(IncomingLetter $letter): string
    {
        $tempDir = storage_path('app/temp-disposisi');
        if (! is_dir($tempDir)) {
            mkdir($tempDir, 0755, true);
        }

        // 1. Render halaman 1: Lembar Disposisi F4 (215mm x 330mm)
        $coverPdfPath = "{$tempDir}/cover_{$letter->id}_" . uniqid() . '.pdf';
        Pdf::loadView('pdf.lembar-disposisi', ['letter' => $letter])
            ->setPaper([0, 0, 609.45, 935.43], 'portrait') // 215mm x 330mm (F4) dalam point
            ->save($coverPdfPath);

        $tempFiles = [$coverPdfPath];

        try {
            /** @var Fpdi&\FPDF $fpdi */
            $fpdi = new Fpdi();
            $fpdi->SetAutoPageBreak(false);

            // Sisipkan seluruh halaman cover Lembar Disposisi di paling depan (Halaman 1)
            $coverPageCount = $fpdi->setSourceFile($coverPdfPath);
            for ($pageNo = 1; $pageNo <= $coverPageCount; $pageNo++) {
                $tplId = $fpdi->importPage($pageNo);
                $size = $fpdi->getTemplateSize($tplId);
                $fpdi->AddPage($size['orientation'], [$size['width'], $size['height']]);
                $fpdi->useTemplate($tplId);
            }

            // 2. Sisipkan file surat masuk asli setelah halaman 1 (jika ada)
            if ($letter->file_path && Storage::disk('public')->exists($letter->file_path)) {
                $originalFullPath = Storage::disk('public')->path($letter->file_path);
                $ext = strtolower(pathinfo($originalFullPath, PATHINFO_EXTENSION));

                if ($ext === 'pdf') {
                    $origPageCount = $fpdi->setSourceFile($originalFullPath);
                    for ($pageNo = 1; $pageNo <= $origPageCount; $pageNo++) {
                        $tplId = $fpdi->importPage($pageNo);
                        $size = $fpdi->getTemplateSize($tplId);
                        $fpdi->AddPage($size['orientation'], [$size['width'], $size['height']]);
                        $fpdi->useTemplate($tplId);
                    }
                } elseif (in_array($ext, ['jpg', 'jpeg', 'png'], true)) {
                    // Jika scan surat berupa gambar, konversi ke 1 halaman F4 di halaman 2
                    $fpdi->AddPage('P', [215, 330]);
                    $fpdi->Image($originalFullPath, 10, 10, 195);
                }
            }

            // 3. Simpan hasil PDF gabungan ke storage public
            if ($letter->disposed_file_path && Storage::disk('public')->exists($letter->disposed_file_path)) {
                Storage::disk('public')->delete($letter->disposed_file_path);
            }

            $code = $letter->disposition_code ?: "DSP_{$letter->id}";
            $relativeOutputPath = "disposisi-surat/{$code}.pdf";
            $fullOutputPath = Storage::disk('public')->path($relativeOutputPath);

            $outputDir = dirname($fullOutputPath);
            if (! is_dir($outputDir)) {
                mkdir($outputDir, 0755, true);
            }

            $fpdi->Output($fullOutputPath, 'F');

            return $relativeOutputPath;
        } finally {
            foreach ($tempFiles as $tmp) {
                if (file_exists($tmp)) {
                    @unlink($tmp);
                }
            }
        }
    }
}