// backend/src/audit/audit.service.ts
import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { AuditResult, AuditIssue } from './audit.types';

@Injectable()
export class AuditService {
    async auditUrl(url: string): Promise<AuditResult> {
        // Kunjungi website target
        const response = await axios.get(url, {
            timeout: 10000,
            headers: { 'User-Agent': 'AuditBot/1.0' },
            validateStatus: () => true,
        });

        const headers = response.headers;
        const $ = cheerio.load(response.data);
        const issues: AuditIssue[] = [];

        // Cek keamanan: Content Security Policy
        if (!headers['content-security-policy']) {
            issues.push({
                type: 'critical', category: 'security',
                title: 'Missing Content Security Policy',
                description: 'Website rentan terhadap serangan XSS.'
            });
        } else {
            issues.push({
                type: 'pass', category: 'security',
                title: 'Content Security Policy aktif',
                description: 'Website terlindungi dari serangan XSS.'
            });
        }

        // Cek keamanan: X-Frame-Options
        if (!headers['x-frame-options']) {
            issues.push({
                type: 'critical', category: 'security',
                title: 'X-Frame-Options tidak ada',
                description: 'Website bisa di-embed di situs lain (clickjacking).'
            });
        }

        // Cek HTTPS
        if (url.startsWith('https://')) {
            issues.push({
                type: 'pass', category: 'security',
                title: 'HTTPS aktif',
                description: 'Koneksi terenkripsi dengan SSL.'
            });
        }

        // Cek SEO: meta description
        const metaDesc = $('meta[name="description"]').attr('content');
        if (!metaDesc) {
            issues.push({
                type: 'critical', category: 'seo',
                title: 'Meta description tidak ada',
                description: 'Google tidak bisa tampilkan deskripsi di hasil pencarian.'
            });
        }

        // Cek SEO: heading H1
        if ($('h1').length === 0) {
            issues.push({
                type: 'warning', category: 'seo',
                title: 'Tidak ada tag H1',
                description: 'Mesin pencari kesulitan memahami topik halaman ini.'
            });
        }

        // Cek performance: ukuran halaman
        const htmlSize = Buffer.byteLength(response.data, 'utf8');
        if (htmlSize > 100000) {
            issues.push({
                type: 'warning', category: 'performance',
                title: 'Halaman HTML terlalu besar',
                description: `Ukuran HTML ${(htmlSize / 1024).toFixed(0)}KB. Idealnya di bawah 100KB.`
            });
        } else {
            issues.push({
                type: 'pass', category: 'performance',
                title: 'Ukuran HTML normal',
                description: `Ukuran HTML ${(htmlSize / 1024).toFixed(0)}KB — dalam batas wajar.`
            });
        }

        // Cek performance: jumlah gambar
        const totalImgs = $('img').length;
        if (totalImgs > 20) {
            issues.push({
                type: 'warning', category: 'performance',
                title: `Terlalu banyak gambar (${totalImgs})`,
                description: 'Banyak gambar bisa memperlambat loading halaman.'
            });
        }

        // Cek performance: inline styles berlebihan
        const inlineStyles = $('[style]').length;
        if (inlineStyles > 10) {
            issues.push({
                type: 'warning', category: 'performance',
                title: `${inlineStyles} elemen pakai inline style`,
                description: 'Inline style berlebihan menyulitkan maintenance dan memperlambat render.'
            });
        }

        // Cek performance: gzip (dari header)
        const encoding = String(headers['content-encoding'] || '');
        if (encoding.includes('gzip') || encoding.includes('br')) {
            issues.push({
                type: 'pass', category: 'performance',
                title: 'Kompresi aktif (gzip/brotli)',
                description: 'Server mengompresi response — halaman lebih cepat dimuat.'
            });
        } else {
            issues.push({
                type: 'warning', category: 'performance',
                title: 'Kompresi tidak aktif',
                description: 'Server tidak menggunakan gzip/brotli. Ukuran transfer lebih besar.'
            });
        }

        // Cek aksesibilitas: gambar tanpa alt text
        // Cek 1: gambar tanpa alt text
        const imgsNoAlt = $('img:not([alt])').length;
        if (imgsNoAlt > 0) {
            issues.push({
                type: 'warning', category: 'accessibility',
                title: `${imgsNoAlt} gambar tanpa teks alternatif`,
                description: 'Pengguna tunanetra tidak bisa mengetahui isi gambar ini.'
            });
        } else {
            issues.push({
                type: 'pass', category: 'accessibility',
                title: 'Semua gambar punya alt text',
                description: 'Screen reader bisa mendeskripsikan semua gambar.'
            });
        }

        // Cek 2: input tanpa label
        const inputsNoLabel = $('input:not([aria-label]):not([id])').length;
        if (inputsNoLabel > 0) {
            issues.push({
                type: 'warning', category: 'accessibility',
                title: `${inputsNoLabel} input form tanpa label`,
                description: 'Pengguna screen reader kesulitan mengisi form ini.'
            });
        } else {
            issues.push({
                type: 'pass', category: 'accessibility',
                title: 'Semua input form punya label',
                description: 'Form dapat diakses oleh pengguna screen reader.'
            });
        }

        // Cek 3: link tanpa teks
        const emptyLinks = $('a:not([aria-label])').filter((_, el) => !$(el).text().trim()).length;
        if (emptyLinks > 0) {
            issues.push({
                type: 'warning', category: 'accessibility',
                title: `${emptyLinks} link tanpa teks`,
                description: 'Screen reader tidak bisa menjelaskan tujuan link ini.'
            });
        } else {
            issues.push({
                type: 'pass', category: 'accessibility',
                title: 'Semua link punya teks',
                description: 'Navigasi keyboard dan screen reader dapat memahami semua link.'
            });
        }

        // Cek 4: language attribute
        const htmlLang = $('html').attr('lang');
        if (!htmlLang) {
            issues.push({
                type: 'warning', category: 'accessibility',
                title: 'Atribut lang tidak ada di tag HTML',
                description: 'Screen reader tidak tahu bahasa halaman ini.'
            });
        } else {
            issues.push({
                type: 'pass', category: 'accessibility',
                title: `Bahasa halaman terdeteksi: ${htmlLang}`,
                description: 'Screen reader bisa menyesuaikan pengucapan dengan benar.'
            });
        }

        // Hitung skor berdasarkan masalah yang ditemukan
        const calcScore = (cat: string) => {
            const crit = issues.filter(i => i.category === cat && i.type === 'critical').length;
            const warn = issues.filter(i => i.category === cat && i.type === 'warning').length;
            return Math.max(0, 100 - (crit * 25) - (warn * 10));
        };

        return {
            url,
            scannedAt: new Date().toISOString(),
            scores: {
                security: calcScore('security'),
                performance: 75,
                seo: calcScore('seo'),
                accessibility: calcScore('accessibility'),
            },
            issues,
        };
    }
}