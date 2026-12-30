// =========================================================
// SATU FILE KONFIGURASI UTAMA
// Ubah profil, proyek, halaman /links, dan form kontak di sini.
// Untuk menambah artikel blog: taruh file .md di folder posts/
// lalu tambahkan entrinya di posts/index.json.
// =========================================================
window.SITE_CONFIG = {
  brand: "syarifmaulana",
  name: "Syarif Maulana",
  handle: "@syarifmaulana",
  initials: "SM",
  avatarUrl: "", // opsional: URL foto profil (https://... atau /avatar.jpg)
  status: "Terbuka untuk kolaborasi",
  subtitle:
    "Ruang personal untuk portofolio karya, kumpulan tautan cepat, dan catatan singkat. Edit config.js & folder posts/, push ke GitHub, Vercel otomatis memperbarui.",
  linksBio:
    "Catatan proyek, eksperimen web, dan tautan resmi dalam satu halaman ringkas.",
  email: "halo@contoh.com",

  meta: [
    { label: "Domain", value: "syarifmaulana.vercel.app" },
    { label: "Rute", value: "/ · /links · /blog" },
    { label: "Stack", value: "HTML · CSS · JS" }
  ],

  about: [
    "Tuliskan perkenalan singkat kamu di sini: bidang yang kamu tekuni, masalah yang senang diselesaikan, dan pendekatan kerjamu.",
    "Halaman ini menyatukan portofolio (/), halaman link-in-bio (/links), dan blog Markdown (/blog) dalam satu repo tanpa proses build berat."
  ],

  skills: ["HTML/CSS", "JavaScript", "Git & GitHub", "Vercel", "Markdown", "Supabase (Opsional)"],

  timeline: [
    { period: "2026", role: "Rilis syarifmaulana.vercel.app", note: "Porto, halaman /links, dan blog Markdown." },
    { period: "2025", role: "Proyek / Pengalaman", note: "Ganti dengan pengalaman atau pencapaian kamu." },
    { period: "2024", role: "Mulai Eksplorasi", note: "Tambahkan titik awal perjalanan atau studi." }
  ],

  // Kategori otomatis berubah menjadi tombol filter di beranda.
  projects: [
    {
      title: "Nama Proyek 1",
      year: "2026",
      category: "Web",
      description: "Deskripsi ringkas 1-2 kalimat tentang apa yang dibangun dan hasil atau tujuannya.",
      stack: ["HTML", "CSS", "Vercel"],
      liveUrl: "https://syarifmaulana.vercel.app",
      repoUrl: "https://github.com/"
    },
    {
      title: "Nama Proyek 2",
      year: "2026",
      category: "Tools",
      description: "Contoh alat bantu, skrip otomasi, atau utilitas kecil yang mempercepat alur kerja.",
      stack: ["JavaScript", "API"],
      liveUrl: "",
      repoUrl: "https://github.com/"
    },
    {
      title: "Nama Proyek 3",
      year: "2025",
      category: "Design",
      description: "Contoh studi kasus visual, antarmuka, atau koleksi aset kreatif yang ingin dipamerkan.",
      stack: ["UI/UX", "System"],
      liveUrl: "",
      repoUrl: ""
    }
  ],

  // Isi halaman Link-in-Bio (/links) — bisa dibagi beberapa grup
  links: [
    {
      group: "Utama",
      items: [
        { title: "Portofolio & Karya", subtitle: "Daftar proyek pilihan", url: "/", badge: "Porto" },
        { title: "Blog & Catatan", subtitle: "Tulisan dan eksperimen terbaru", url: "/blog", badge: "Blog" },
        { title: "Kirim Pesan", subtitle: "Kolaborasi atau pertanyaan", url: "/#contact", badge: "Kontak" }
      ]
    },
    {
      group: "Kanal & Sosial",
      items: [
        { title: "GitHub", subtitle: "github.com/username", url: "https://github.com/", badge: "Code" },
        { title: "LinkedIn", subtitle: "linkedin.com/in/username", url: "https://linkedin.com/", badge: "Profil" },
        { title: "Instagram", subtitle: "@username", url: "https://instagram.com/", badge: "Sosial" },
        { title: "YouTube / X", subtitle: "Tambahkan kanal lainnya", url: "https://x.com/", badge: "Feed" }
      ]
    }
  ],

  // Daftar sosial di bagian Kontak beranda
  socials: [
    { label: "GitHub", handle: "github.com/username", url: "https://github.com/" },
    { label: "LinkedIn", handle: "linkedin.com/in/username", url: "https://linkedin.com/" },
    { label: "Instagram", handle: "@username", url: "https://instagram.com/" }
  ],

  // =========================================================
  // BACKEND FORM KONTAK (Opsional)
  //   "demo"       -> hanya simulasi di browser
  //   "formsubmit" -> kirim ke email langsung via FormSubmit (tanpa database)
  //   "supabase"   -> simpan ke tabel `contact_messages` di Supabase
  //
  // PENTING: JANGAN pernah taruh secret key (sb_secret_...) di sini!
  // Gunakan hanya publishable key (sb_publishable_...) dengan RLS aktif.
  // =========================================================
  contact: {
    mode: "demo",
    formsubmitEmail: "halo@contoh.com",
    supabaseUrl: "",
    supabasePublishableKey: "",
    supabaseTable: "contact_messages"
  }
};
