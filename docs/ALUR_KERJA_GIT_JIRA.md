# Alur Kerja Git, Pull Request, dan Integrasi Jira–GitHub

Dokumen ini mencatat alur kontribusi kode TumbuhPantau dan cara kerja integrasi
dengan Jira, supaya setiap anggota tim punya rujukan yang sama.

## 1. Alur branch → pull request → merge

1. Buat branch dari `main` dengan nama yang memuat key Jira, misalnya
   `SCRUM-49-admin-pengguna`.
2. Kerjakan perubahan, lalu commit dengan pesan yang memuat key Jira, misalnya
   `feat(admin): tambah form akun pengguna (SCRUM-49)`.
3. Push branch dan buka pull request ke `main` dengan judul yang juga memuat key.
4. Setelah review, PR di-merge ke `main`. Branch fitur boleh dihapus.

## 2. Aturan penulisan key Jira

Integrasi GitHub for Atlassian hanya menautkan pekerjaan ke Jira kalau key isu
ditulis lengkap dengan format `SCRUM-<nomor>` pada salah satu tempat berikut:

- nama branch,
- pesan commit,
- judul pull request.

Tanpa key tersebut, commit dan PR tetap masuk ke `main` tetapi **tidak** muncul
di panel Development pada isu Jira terkait.

## 3. Apa yang otomatis dan apa yang manual

| Kejadian | Efek di Jira |
|---|---|
| Commit menyebut key isu dan di-push ke repo | Commit muncul di panel Development isu tersebut |
| Pull request menyebut key isu dan dibuka | PR muncul sebagai tautan pada isu |
| Pull request di-merge | Flow otomasi ruang PPL Kelompok B memindahkan isu ke Done |

Pemindahan status hanya berjalan kalau flow otomasi "GitHub: PR merged jadi
Done" aktif (Space settings → Automation → Flows). Kalau flow dimatikan, status
isu harus diperbarui manual.

## 4. Bukti penyelesaian per isu

Setiap isu tetap wajib punya komentar bukti berisi:

- endpoint atau berkas implementasi,
- hasil pengujian (`npm test`, `npm run build`, `npm run check`),
- rujukan commit merge di `main`.
