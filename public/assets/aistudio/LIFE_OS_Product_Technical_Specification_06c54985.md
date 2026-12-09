# LIFE OS --- Product & Technical Specification

**Versi:** 1.0\
**Tanggal:** 8 Desember 2026\
**Status:** Baseline untuk MVP\
**Platform:** Web responsif + PWA (Windows, Android, perangkat lain)

------------------------------------------------------------------------

# 1. Ringkasan Produk

LIFE OS adalah aplikasi produktivitas pribadi dengan AI assistant yang
membantu pengguna mengelola pekerjaan, proyek, kehidupan pribadi,
rutinitas, dan pengembangan diri dari satu dashboard.

Aplikasi menggabungkan: - Dashboard aktivitas dan prioritas harian. -
Task management dan project tracking. - Kalender dan penjadwalan. -
Habit dan routine tracker. - AI assistant berbasis Gemini, dengan
DeepSeek sebagai alternatif. - Push notification aplikasi dan
Telegram. - Personal memory yang belajar dari aktivitas pengguna. -
Daily briefing dan weekly review.

## 1.1 Tujuan produk

1.  Mengurangi beban mengingat pekerjaan dan komitmen.
2.  Membantu pengguna menentukan tiga prioritas terpenting setiap hari.
3.  Mengubah percakapan menjadi tugas atau usulan jadwal.
4.  Menjaga keseimbangan antara pekerjaan, proyek sampingan, kesehatan,
    dan istirahat.
5.  Mengidentifikasi pola kebiasaan berdasarkan data aktual.
6.  Memberi satu tempat untuk melihat apa yang perlu dilakukan, kapan,
    dan mengapa.

## 1.2 Prinsip produk

-   **Action-oriented:** AI dapat menjalankan tindakan yang diizinkan,
    bukan hanya memberi jawaban.
-   **Human approval for scheduling:** pembuatan atau perubahan jadwal
    kalender harus dikonfirmasi pengguna.
-   **Explainable recommendations:** setiap rekomendasi prioritas
    menjelaskan alasan singkat.
-   **Privacy by default:** data sensitif diminimalkan dan tidak dikirim
    ke model jika tidak dibutuhkan.
-   **Low operating cost:** gunakan scheduler deterministik untuk
    reminder rutin; panggil AI hanya saat dibutuhkan.
-   **Progressive intelligence:** rekomendasi otomatis baru ditingkatkan
    setelah data kebiasaan cukup.
-   **Portable:** aplikasi dapat digunakan melalui browser dan PWA.

## 1.3 Bukan tujuan MVP

-   Aplikasi native Android/iOS.
-   Voice assistant atau wake-word.
-   Integrasi WhatsApp.
-   Otomatisasi email atau akses ke seluruh aplikasi pengguna.
-   Pengelolaan payroll, data karyawan, atau dokumen rahasia perusahaan.
-   AI yang mengubah kalender tanpa persetujuan.
-   Analisis medis atau rekomendasi pengobatan.

------------------------------------------------------------------------

# 2. Profil Pengguna dan Konteks Pemakaian

Pengguna utama adalah satu individu yang membagi waktu antara: -
Pekerjaan utama HR Generalist/HRGA. - Administrasi, kepatuhan,
koordinasi, training, KPI, dan pekerjaan lintas cabang. - Proyek pribadi
dan eksperimen produk digital. - Pengembangan karier dan pembelajaran. -
Aktivitas fisik, rutinitas pribadi, pengingat obat, dan istirahat.

Kategori awal dapat disediakan sebagai template, tetapi pengguna harus
bisa mengubahnya: 1. Work 2. Personal Projects 3. Career & Learning 4.
Health & Routine 5. Personal & Family 6. Admin & Finance

Jangan mengasumsikan semua kategori harus aktif. Pengguna dapat
menambah, mengubah, mengarsipkan, atau menghapus kategori.

------------------------------------------------------------------------

# 3. Ruang Lingkup Fitur

## 3.1 Dashboard

Dashboard adalah halaman utama setelah login.

Komponen: - Greeting dan tanggal lokal. - Ringkasan agenda hari ini. -
Tiga prioritas utama. - Task yang overdue. - Task berikutnya. - Progress
habit/routine hari ini. - Ringkasan proyek aktif. - Tombol quick
capture. - Panel AI assistant atau tombol membuka chat. - Status
notifikasi dan sinkronisasi.

Aturan: - Jangan menampilkan terlalu banyak metrik. - Prioritas utama
harus lebih menonjol daripada statistik sekunder. - Task yang selesai
tidak mendominasi layar. - Sediakan tampilan kosong yang membantu
pengguna memulai, bukan layar kosong tanpa arahan.

## 3.2 Smart To-Do

Fungsi: - Create, read, update, complete, archive, delete task. - Judul,
deskripsi, kategori, proyek, prioritas, status, due date, estimasi
durasi, tag. - Checklist/subtasks. - Recurrence sederhana. - Filter:
Today, Upcoming, Overdue, Completed, By Project. - Quick add dari
dashboard dan chat. - AI boleh membuat task otomatis jika intent dan
informasi minimum sudah jelas.

Informasi minimum task: - Title. - Status awal `todo`. - User
ownership. - Source (`manual`, `assistant`, `recommendation`,
`recurring`).

Informasi opsional: - Due date. - Priority. - Project. - Estimated
minutes. - Notes.

Jika waktu belum disebut, AI tidak boleh mengarang tanggal. Task dapat
dibuat tanpa due date.

Prioritas: - P1: penting dan mendesak. - P2: penting, tidak mendesak. -
P3: perlu dikerjakan, dampak sedang/rendah. - P4: opsional atau dapat
ditunda.

## 3.3 Kalender dan Jadwal

Fungsi: - Tampilan agenda harian dan mingguan. - Event dengan judul,
tanggal, waktu mulai/selesai, lokasi/tautan, catatan. - Reminder sebelum
event. - Usulan jadwal dari AI. - Deteksi bentrok. - Konfirmasi sebelum
create/update/delete event.

Aturan AI: - AI boleh mengekstrak tanggal dan waktu dari percakapan. -
AI membuat `schedule_proposal`, bukan langsung menyimpan event. -
Tampilkan ringkasan proposal dan tombol konfirmasi. - Jika waktu/tanggal
ambigu, ajukan satu pertanyaan klarifikasi. - Jika ada bentrok, jelaskan
bentroknya dan minta pilihan pengguna. - Hanya setelah persetujuan
eksplisit, server mengubah proposal menjadi event. - Mengubah atau
menghapus event yang sudah ada selalu memerlukan persetujuan.

## 3.4 AI Personal Assistant

Kemampuan: - Menjawab pertanyaan umum dan pertanyaan berdasarkan data
LIFE OS. - Brainstorming ide kreatif dan pekerjaan. - Merangkum agenda
dan task. - Mengidentifikasi task yang perlu diprioritaskan. - Mengubah
pesan menjadi task. - Mengusulkan jadwal. - Membuat daily briefing. -
Membantu weekly review. - Mengingat keputusan proyek dan preferensi yang
memang disimpan. - Menjelaskan alasan rekomendasi.

Model: - Gemini sebagai default. - DeepSeek sebagai alternatif. - Model
dipanggil dari server, bukan browser. - Model selector dapat disediakan
di pengaturan atau chat. - Simpan model/provider yang digunakan pada
metadata pesan untuk troubleshooting dan biaya.

AI tidak boleh: - Mengarang task, jadwal, atau fakta pengguna. - Mengaku
sudah membuat event sebelum database mengonfirmasi. - Mengirim data
sensitif ke provider tanpa kebutuhan dan persetujuan. - Mengubah jadwal
kalender tanpa konfirmasi. - Menjadikan inferensi kebiasaan sebagai
fakta pasti. - Menggunakan data HR perusahaan yang rahasia sebagai
konteks.

## 3.5 Personal Memory Engine

Jenis memori: 1. **Profile memory:** preferensi kerja, jam produktif,
kategori, target, cara komunikasi. 2. **Routine memory:** pola aktivitas
dan rutinitas yang berulang. 3. **Project memory:** tujuan, status,
keputusan, dan next action proyek. 4. **Preference memory:** preferensi
eksplisit pengguna. 5. **Conversation summary:** ringkasan percakapan
yang layak disimpan.

Aturan: - Simpan memori secara terstruktur. - Bedakan fakta eksplisit,
preferensi, dan inferensi. - Simpan `confidence`, `source`,
`last_confirmed_at`, dan `is_active`. - Jangan menyimpan setiap chat
mentah sebagai memori permanen. - Berikan layar untuk melihat, mengedit,
menonaktifkan, dan menghapus memori. - Memori sensitif tidak boleh
dikirim ke AI kecuali benar-benar dibutuhkan dan diizinkan. -
Rekomendasi berbasis kebiasaan harus menunggu data yang cukup; awalnya
gunakan aturan sederhana dan minta feedback.

## 3.6 Habit & Routine Tracker

Contoh routine yang dapat diatur pengguna: - Pagi: buka dashboard dan
isi/review to-do list. - Sore: olahraga atau aktivitas fisik. - Malam:
pengingat obat. - Malam: mulai wind-down dan tidur.

Waktu di atas adalah contoh default yang dapat diubah kapan saja. Jangan
hard-code jam ke dalam aplikasi.

Fungsi: - Create/edit/pause routine. - Hari aktif dalam seminggu. - Jam
pengingat dan timezone. - Check-in done/skipped. - Streak dan weekly
consistency. - Snooze. - Riwayat check-in.

Pengingat obat: - Simpan sebagai routine privat. - Default notifikasi
generik, misalnya "Pengingat rutinitas pribadi". - Jangan kirim nama
obat, dosis, atau informasi kesehatan ke Gemini/DeepSeek. - Sediakan
opsi menyembunyikan detail pada lock screen. - Ini hanya pengingat yang
ditetapkan pengguna, bukan nasihat medis.

## 3.7 Smart Recommendation

Rekomendasi harian dapat menggunakan: - Task yang belum selesai. - Due
date dan tingkat keterlambatan. - Prioritas manual. - Estimasi durasi. -
Agenda kalender. - Jam produktif yang telah dikonfirmasi. - Pola
penyelesaian task. - Rutinitas dan batas waktu pribadi.

Tahapan: - Tahap awal: rekomendasi berbasis aturan. - Setelah data
cukup: rekomendasi berbasis pola. - Setelah pengguna memberi feedback:
personalisasi lebih lanjut.

Jangan menyebut rekomendasi "otomatis berdasarkan kebiasaan" jika data
belum cukup. Berikan label seperti "saran awal" dan alasan rekomendasi.

## 3.8 Notification Center

Kanal: - Web Push. - Telegram Bot.

Jenis: - Daily planning reminder. - Daily briefing ready. - Task
due/overdue. - Schedule reminder. - Habit/routine reminder. - Weekly
review. - System notification.

Aturan: - User dapat mengaktifkan/nonaktifkan per kategori dan kanal. -
Jangan mengirim notifikasi ganda untuk satu reminder. - Simpan delivery
status dan idempotency key. - Hormati quiet hours. - Telegram hanya
dikirim setelah pengguna menghubungkan bot dan memulai percakapan dengan
bot. - Jangan masukkan informasi sensitif ke pesan Telegram secara
default. - Web Push membutuhkan izin browser dan dukungan perangkat;
sediakan status permission dan fallback Telegram.

------------------------------------------------------------------------

# 4. User Journey

## 4.1 Pagi

1.  Scheduler memeriksa rutinitas pagi.
2.  Aplikasi mengirim push dan/atau Telegram sesuai preferensi.
3.  Pengguna membuka dashboard.
4.  Dashboard menampilkan agenda, task overdue, dan daftar rekomendasi.
5.  Pengguna mengisi atau mengonfirmasi tiga prioritas utama.
6.  AI membuat briefing berdasarkan data yang tersedia.

## 4.2 Quick capture melalui chat

Pengguna: "Besok saya harus menyiapkan draft KPI 2027."

Alur: 1. Chat dikirim ke server. 2. Server mengambil konteks task/proyek
yang relevan. 3. Gemini mengidentifikasi intent `create_task`. 4. Server
memvalidasi payload. 5. Task dibuat tanpa due time jika informasi
waktunya tidak lengkap; tanggal "besok" hanya boleh dipakai setelah
timezone dan tanggal lokal dihitung secara benar. 6. UI menampilkan task
yang berhasil dibuat. 7. AI menyebutkan hasil tindakan berdasarkan
respons database.

## 4.3 Permintaan jadwal

Pengguna: "Jadwalkan review KPI hari Jumat jam 15.00."

Alur: 1. AI mengekstrak event dan waktu. 2. Server mengubahnya menjadi
proposal. 3. Sistem mengecek bentrok. 4. UI menampilkan ringkasan dan
tombol Konfirmasi. 5. Pengguna menyetujui. 6. Server menyimpan event. 7.
Notification scheduler membuat reminder terkait.

Jika tanggal Jumat belum jelas, AI bertanya tanggal yang dimaksud.
Jangan menebak.

## 4.4 Sore dan malam

1.  Reminder olahraga dikirim sesuai jadwal dan hari aktif.
2.  Pengguna check-in atau snooze.
3.  Reminder malam dikirim secara privat.
4.  Wind-down reminder dikirim sesuai pengaturan.
5.  Aktivitas dicatat untuk weekly review.

------------------------------------------------------------------------

# 5. UI/UX Design Specification

## 5.1 Arah visual

Karakter: - cheerfull, penuh semangat, modern, fokus pada keterbacaan. -
Profesional untuk pekerjaan tetapi tetap terasa personal. - Hindari
dashboard yang terlalu padat. - Tidak menggunakan emoji sebagai ikon
antarmuka utama. - Gunakan ikon konsisten dari Lucide. - Poppins dapat
digunakan untuk heading; gunakan font UI yang mudah dibaca untuk body. -
Warna dasar netral dengan satu aksen utama. Rekomendasi: off-white/light
gray, charcoal, dan aksen indigo atau biru. - Sediakan light dan dark
mode.

## 5.2 Navigasi utama

Desktop: - Sidebar ringkas: Overview, Tasks, Calendar, Projects,
Routines, AI Assistant, Insights, Settings. - Main content area. - Panel
AI dapat dibuka sebagai drawer di sisi kanan. - Quick capture selalu
mudah dijangkau.

Mobile: - Bottom navigation: Home, Tasks, Calendar, AI, More. - Tombol
tambah task yang mudah dijangkau. - Panel AI full-screen. - Form
menggunakan layout satu kolom.

## 5.3 Halaman

### A. Login & onboarding

-   Login email/password atau magic link.
-   Pilih timezone.
-   Atur jam kerja dan jam produktif opsional.
-   Pilih kategori awal.
-   Pilih kanal notifikasi.
-   Hubungkan Telegram secara opsional.
-   Buat rutinitas awal secara opsional.
-   Jelaskan data yang disimpan dan bagaimana AI digunakan.

### B. Home dashboard

Urutan konten: 1. Greeting + tanggal. 2. Daily focus / tiga prioritas.
3. Agenda hari ini. 4. Task list ringkas. 5. Routine progress. 6.
Project overview. 7. AI insight singkat.

### C. Tasks

-   List dan board sederhana.
-   Filter dan search.
-   Quick add.
-   Task detail drawer/page.
-   Checklist/subtask.
-   Riwayat perubahan minimum.

### D. Calendar

-   Agenda list sebagai default mobile.
-   Week view desktop.
-   Proposal jadwal dari AI ditampilkan berbeda dari event yang sudah
    disimpan.
-   Status proposal: pending, accepted, rejected, expired.

### E. AI Assistant

-   Chat history.
-   Input teks.
-   Suggested prompts.
-   Action cards untuk task yang dibuat.
-   Schedule proposal card dengan Confirm / Reject.
-   Indikator model yang sedang digunakan.
-   Jangan menampilkan chain-of-thought; tampilkan alasan ringkas dan
    hasil tindakan.

### F. Routines

-   Daftar rutinitas.
-   Jadwal per hari.
-   Kanal notifikasi.
-   Quiet hours.
-   Check-in history.
-   Private routine toggle.

### G. Projects

-   Nama, tujuan, status, target date.
-   Next actions.
-   Task terkait.
-   Catatan dan keputusan.

### H. Insights

-   Completion rate.
-   Task carry-over.
-   Routine consistency.
-   Workload by category.
-   Weekly reflection.
-   Jangan memberi penilaian moral atau menyalahkan pengguna atas task
    yang belum selesai.

### I. Settings & privacy

-   Profile/timezone.
-   Model AI.
-   Notification channels.
-   Telegram connection.
-   Web Push permission.
-   Memory management.
-   Export data.
-   Delete account/data.
-   Privacy controls.

## 5.4 UX states

Setiap halaman harus memiliki: - Loading state. - Empty state dengan
call-to-action. - Error state dengan retry. - Success feedback. -
Offline/connection state jika relevan. - Permission denied state untuk
push notification. - Confirmation state untuk tindakan penting.

## 5.5 Accessibility & responsive

-   Kontras teks memadai.
-   Navigasi keyboard.
-   Label pada seluruh input.
-   Focus state terlihat.
-   Ukuran tap target nyaman di mobile.
-   Tidak mengandalkan warna saja untuk status.
-   Uji lebar 360px, 390px, tablet, dan desktop.

------------------------------------------------------------------------

# 6. Arsitektur Sistem

## 6.1 Logical architecture

``` text
Browser / PWA (Windows, Android)
        |
        v
Next.js UI + Server Actions / Route Handlers
        |
        +------ Supabase Auth
        |
        +------ Supabase PostgreSQL (RLS)
        |
        +------ AI Orchestrator
        |          |
        |          +---- Gemini API (default)
        |          |
        |          +---- DeepSeek API (fallback/selected)
        |
        +------ Notification Service
                   |
                   +---- Web Push
                   |
                   +---- Telegram Bot API

Supabase Cron / Scheduled Worker
        |
        +---- Find due reminders
        +---- Create notification jobs
        +---- Dispatch notifications
        +---- Log delivery/idempotency
```

## 6.2 Stack

-   Next.js App Router + TypeScript.
-   Tailwind CSS + shadcn/ui.
-   Supabase Auth, PostgreSQL, RLS.
-   Supabase Cron and/or scheduled Edge Functions for recurring jobs.
-   Gemini API for primary AI.
-   DeepSeek API as optional provider.
-   Web Push with service worker.
-   Telegram Bot API.
-   Vercel deployment.
-   PWA manifest and installability.

Pin exact dependency versions at project initialization. Do not blindly
upgrade major versions during feature development.

## 6.3 AI orchestration

Create a provider abstraction:

``` ts
type AIProvider = "gemini" | "deepseek";

interface AssistantRequest {
  userId: string;
  conversationId: string;
  message: string;
  provider?: AIProvider;
}

interface AssistantResponse {
  text: string;
  provider: AIProvider;
  actions: AssistantAction[];
}
```

Keep provider-specific SDK calls inside server-side adapters: -
`GeminiProvider` - `DeepSeekProvider`

Use a common internal action schema. Do not let provider-specific JSON
directly mutate the database.

## 6.4 Tool/action flow

1.  User sends a message.
2.  Server authenticates user.
3.  Server loads only relevant user-owned context.
4.  Server calls selected AI provider with allowed tools.
5.  Model returns text and/or structured tool call.
6.  Server validates tool name, arguments, ownership, permissions, and
    policy.
7.  If task creation is permitted and payload valid, execute task
    creation.
8.  If calendar action is requested, create a proposal only.
9.  Return confirmed database result to the model/UI.
10. Save conversation and action audit metadata.

Important: function calling only produces a structured request.
Application code must execute and validate the action.

## 6.5 Scheduler design

Use a database-driven scheduler: - Store reminder definitions in
`reminders`. - Query due reminders at a fixed interval. - Generate
`notification_jobs` with a unique idempotency key. - Dispatch pending
jobs. - Update delivery status and attempt count. - Retry transient
failures with bounded backoff. - Mark terminal failures and expose them
in logs.

Do not rely on a browser tab remaining open for critical reminders.

For Vercel deployments, secure scheduled endpoints with a secret and
verify the platform's cron behavior/limits for the selected plan. An
alternative is Supabase Cron invoking a secured Edge Function. Choose
one scheduler as the source of truth; do not run two schedulers against
the same reminders without idempotency protection.

## 6.6 Timezone and date handling

-   Store timestamps in UTC (`timestamptz`).
-   Store the user's IANA timezone in profile, e.g. `Asia/Jakarta`.
-   Interpret natural-language dates in the user's timezone.
-   Store recurring local reminder time separately from UTC execution
    timestamps.
-   Handle daylight-saving changes for users who change timezone or
    travel.
-   Never infer timezone from server location.

------------------------------------------------------------------------

# 7. Supabase ERD & Database Design

## 7.1 Entity relationship overview

``` text
auth.users
   |
   +-- profiles
   +-- projects ---- tasks
   |                  |
   |                  +-- task_subtasks
   |
   +-- calendar_events
   +-- schedule_proposals
   +-- habits ---- habit_logs
   +-- reminders ---- notification_jobs
   +-- push_subscriptions
   +-- telegram_connections
   +-- conversations ---- messages
   +-- memories
   +-- daily_reviews
   +-- notification_preferences
```

All user-owned tables must include `user_id` and RLS policies.

## 7.2 Suggested SQL migration

The following is a starting schema. Review and test it in a development
Supabase project before production. Enable RLS on every user-owned
table.

``` sql
create extension if not exists pgcrypto;

create type public.task_status as enum
  ('todo', 'in_progress', 'blocked', 'done', 'archived');

create type public.task_priority as enum ('P1', 'P2', 'P3', 'P4');

create type public.proposal_status as enum
  ('pending', 'accepted', 'rejected', 'expired');

create type public.reminder_status as enum
  ('active', 'paused', 'completed', 'cancelled');

create type public.notification_status as enum
  ('pending', 'processing', 'sent', 'failed', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'Asia/Jakarta',
  locale text not null default 'id-ID',
  preferred_ai_provider text not null default 'gemini'
    check (preferred_ai_provider in ('gemini', 'deepseek')),
  workday_start time,
  workday_end time,
  quiet_hours_start time,
  quiet_hours_end time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  status text not null default 'active'
    check (status in ('active', 'paused', 'completed', 'archived')),
  target_date date,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'P3',
  due_at timestamptz,
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes > 0),
  source text not null default 'manual'
    check (source in ('manual', 'assistant', 'recommendation', 'recurring')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_user_due_idx on public.tasks(user_id, due_at);
create index tasks_user_status_idx on public.tasks(user_id, status);
create index tasks_project_idx on public.tasks(project_id);

create table public.task_subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null,
  is_done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null,
  location text,
  source text not null default 'manual'
    check (source in ('manual', 'assistant')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index calendar_user_start_idx
  on public.calendar_events(user_id, starts_at);

create table public.schedule_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid,
  action text not null check (action in ('create', 'update', 'delete')),
  existing_event_id uuid references public.calendar_events(id) on delete set null,
  proposed_payload jsonb not null,
  conflict_summary text,
  status public.proposal_status not null default 'pending',
  expires_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  category text,
  local_time time,
  active_days smallint[] not null default '{1,2,3,4,5,6,7}',
  timezone text not null default 'Asia/Jakarta',
  is_private boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  log_date date not null,
  status text not null check (status in ('done', 'skipped', 'snoozed')),
  note text,
  created_at timestamptz not null default now(),
  unique (habit_id, log_date)
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid references public.habits(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete cascade,
  event_id uuid references public.calendar_events(id) on delete cascade,
  title text not null,
  message text,
  scheduled_at timestamptz,
  local_time time,
  timezone text not null default 'Asia/Jakarta',
  recurrence_rule text,
  status public.reminder_status not null default 'active',
  channels text[] not null default '{push}',
  is_private boolean not null default false,
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reminders_due_idx on public.reminders(status, scheduled_at);

create table public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  push_enabled boolean not null default true,
  telegram_enabled boolean not null default false,
  daily_briefing_enabled boolean not null default true,
  routine_enabled boolean not null default true,
  task_deadline_enabled boolean not null default true,
  event_reminder_enabled boolean not null default true,
  quiet_hours_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_secret text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create table public.telegram_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  telegram_chat_id text not null,
  is_verified boolean not null default false,
  connected_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.notification_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reminder_id uuid references public.reminders(id) on delete set null,
  channel text not null check (channel in ('push', 'telegram')),
  payload jsonb not null,
  idempotency_key text not null unique,
  status public.notification_status not null default 'pending',
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  sent_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

create index notification_jobs_dispatch_idx
  on public.notification_jobs(status, next_attempt_at);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  provider text not null default 'gemini',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'tool')),
  content text not null,
  provider text,
  action_metadata jsonb,
  created_at timestamptz not null default now()
);

alter table public.schedule_proposals
  add constraint schedule_proposals_conversation_fk
  foreign key (conversation_id) references public.conversations(id) on delete set null;

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  memory_type text not null
    check (memory_type in ('profile', 'routine', 'project', 'preference', 'summary', 'inference')),
  content text not null,
  source text,
  confidence numeric(3,2) check (confidence between 0 and 1),
  is_sensitive boolean not null default false,
  is_active boolean not null default true,
  last_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.daily_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  review_date date not null,
  completed_summary text,
  blockers text,
  reflection text,
  tomorrow_focus text,
  energy_level smallint check (energy_level between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, review_date)
);
```

## 7.3 RLS baseline

Enable RLS on every user-owned table:

``` sql
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.task_subtasks enable row level security;
alter table public.calendar_events enable row level security;
alter table public.schedule_proposals enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.reminders enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.telegram_connections enable row level security;
alter table public.notification_jobs enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.memories enable row level security;
alter table public.daily_reviews enable row level security;
```

Create owner policies for each table using the same ownership predicate:

``` sql
-- Example: repeat the policy pattern for each user-owned table.
create policy "tasks_select_own"
on public.tasks for select
using (auth.uid() = user_id);

create policy "tasks_insert_own"
on public.tasks for insert
with check (auth.uid() = user_id);

create policy "tasks_update_own"
on public.tasks for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "tasks_delete_own"
on public.tasks for delete
using (auth.uid() = user_id);
```

For every other user-owned table, create equivalent
SELECT/INSERT/UPDATE/DELETE policies. Add stricter policies where
appropriate: - `profiles.id = auth.uid()` rather than `user_id`. -
`notification_jobs` should generally be readable by the owner but
writable only by trusted server code. - `push_subscriptions` and
`telegram_connections` should be changed through authenticated server
routes with validation. - `messages` must belong to a conversation owned
by the same user. Validate both `messages.user_id` and the parent
conversation owner. - `task_subtasks` must belong to a task owned by the
same user. - `schedule_proposals` must be owner-scoped; only trusted
server code may accept/reject and materialize proposals. - Do not expose
service-role credentials to the browser.

The schema is a baseline, not a complete production migration. Add
updated-at triggers, stronger foreign-key ownership constraints, input
validation, retention rules, and automated RLS tests before production.

------------------------------------------------------------------------

# 8. Security Rules

## 8.1 Secrets

-   Gemini, DeepSeek, Telegram, VAPID, and Supabase service-role secrets
    must exist only in server environment variables.
-   Never prefix server secrets with `NEXT_PUBLIC_`.
-   Never commit `.env`, API keys, bot tokens, or service-role keys.
-   Provide `.env.example` with placeholder values only.
-   Rotate any secret that has been accidentally exposed.

## 8.2 Authentication & authorization

-   Require authenticated sessions for private routes.
-   Use Supabase Auth.
-   Enforce RLS on every user-owned table.
-   Server routes must verify the session and derive `user_id` from the
    authenticated identity.
-   Never trust a user ID supplied by the browser.
-   Validate ownership of referenced project, task, event, habit,
    conversation, and reminder IDs.

## 8.3 AI safety boundary

AI output is untrusted input: - Validate tool arguments with Zod or
equivalent. - Use allowlisted tool names. - Reject unknown fields and
invalid enum values. - Enforce per-user ownership in server code. -
Limit text lengths and request sizes. - Add rate limits to AI
endpoints. - Use server-side tool execution only. - Log action type and
outcome without logging unnecessary sensitive content.

Allowed automatic action: - Create a task when the user clearly requests
it or the intent is unambiguous. - A task can be created without a due
date if no date is specified.

Requires confirmation: - Create, update, move, or delete calendar
events. - Change a saved reminder schedule. - Bulk changes to tasks. -
Delete projects or significant user data. - Send messages externally.

## 8.4 Privacy and data minimization

-   Do not store sensitive information unless a feature requires it.
-   Do not send private routine details to an AI provider.
-   Medication reminders should use generic notification text by
    default.
-   Avoid storing company employee records, NIK, payroll, health
    records, contracts, or confidential HR documents in LIFE OS.
-   Only send the minimum context needed for a model request.
-   Provide data export and account deletion workflows.
-   Provide memory review/edit/delete controls.
-   Define retention periods for conversations and logs.

## 8.5 Notification security

-   Verify Telegram connection ownership.
-   Do not accept arbitrary Telegram chat IDs from an unverified browser
    form.
-   Use a one-time pairing code with expiry.
-   Validate webhook secret/token if using Telegram webhooks.
-   Encrypt or otherwise protect sensitive subscription tokens at rest
    where feasible.
-   Use idempotency keys to avoid duplicate notifications.
-   Respect quiet hours and user preferences.

## 8.6 Application security

-   Validate all input server-side.
-   Use CSRF protections appropriate to the chosen session/action
    pattern.
-   Apply secure headers and a restrictive Content Security Policy where
    practical.
-   Prevent open redirects.
-   Sanitize rendered user-generated content.
-   Use parameterized database operations.
-   Add request size limits and rate limits.
-   Keep dependency updates controlled and review security advisories.
-   Separate development, staging, and production Supabase projects.

------------------------------------------------------------------------

# 9. Next.js Project Structure

Recommended App Router structure:

``` text
life-os/
├── public/
│   ├── icons/
│   ├── manifest.webmanifest
│   └── sw.js
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── onboarding/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── tasks/page.tsx
│   │   │   ├── calendar/page.tsx
│   │   │   ├── projects/page.tsx
│   │   │   ├── routines/page.tsx
│   │   │   ├── assistant/page.tsx
│   │   │   ├── insights/page.tsx
│   │   │   └── settings/page.tsx
│   │   ├── api/
│   │   │   ├── assistant/route.ts
│   │   │   ├── notifications/subscribe/route.ts
│   │   │   ├── telegram/connect/route.ts
│   │   │   ├── telegram/webhook/route.ts
│   │   │   └── cron/dispatch/route.ts
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── tasks/
│   │   ├── calendar/
│   │   ├── assistant/
│   │   ├── routines/
│   │   ├── notifications/
│   │   └── ui/
│   ├── features/
│   │   ├── tasks/
│   │   ├── projects/
│   │   ├── calendar/
│   │   ├── routines/
│   │   ├── assistant/
│   │   └── notifications/
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   ├── server.ts
│   │   │   └── middleware.ts
│   │   ├── ai/
│   │   │   ├── types.ts
│   │   │   ├── orchestrator.ts
│   │   │   ├── tools.ts
│   │   │   └── providers/
│   │   │       ├── gemini.ts
│   │   │       └── deepseek.ts
│   │   ├── notifications/
│   │   │   ├── web-push.ts
│   │   │   └── telegram.ts
│   │   ├── validation/
│   │   ├── date-time/
│   │   └── utils/
│   ├── hooks/
│   ├── types/
│   └── middleware.ts
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── tests/
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── SECURITY.md
│   └── ERD.md
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

Guidelines: - Keep UI components separate from business logic. - Keep AI
provider code behind a provider interface. - Keep all privileged
database operations server-side. - Use Zod schemas for external input
and AI tool payloads. - Use generated Supabase database types. - Avoid
giant page components; split by feature. - Keep database changes in
versioned migrations.

------------------------------------------------------------------------

# 10. Environment Variables

Example `.env.example`:

``` env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

SUPABASE_SERVICE_ROLE_KEY=

GEMINI_API_KEY=
GEMINI_MODEL=

DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=

TELEGRAM_BOT_TOKEN=
TELEGRAM_WEBHOOK_SECRET=

VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@example.com

CRON_SECRET=
```

Only public Supabase URL/anon key and VAPID public key may be exposed to
the client. All other keys are server-only. Replace example values with
actual project configuration; never put real secrets in Git.

------------------------------------------------------------------------

# 11. API & Action Contracts

Suggested internal actions:

``` ts
type AssistantAction =
  | { type: "task.created"; taskId: string; title: string }
  | { type: "schedule.proposed"; proposalId: string; summary: string }
  | { type: "calendar.event_created"; eventId: string; title: string }
  | { type: "clarification.required"; question: string }
  | { type: "no_action" };
```

Suggested AI tools: - `create_task` - `list_tasks` -
`get_today_overview` - `search_projects` - `create_schedule_proposal` -
`get_calendar_events` - `complete_task` - `create_daily_briefing` -
`save_memory_candidate`

Do not initially expose destructive tools such as `delete_all_tasks`,
bulk delete, or account deletion to the model.

------------------------------------------------------------------------

# 12. Backlog & Development Roadmap

Use small vertical slices. Each feature should include UI, server logic,
database migration, validation, and tests.

## Phase 0 --- Foundation

-   [ ] Create Git repository and Next.js TypeScript app.
-   [ ] Configure linting, formatting, and type checking.
-   [ ] Create Supabase development project.
-   [ ] Configure environment variables.
-   [ ] Add Supabase Auth.
-   [ ] Create profile table and onboarding.
-   [ ] Add RLS migrations and automated ownership tests.
-   [ ] Build responsive app shell and navigation.
-   [ ] Add error/loading/empty states.

Acceptance: - User can register/login/logout. - Unauthenticated user
cannot access private pages. - User A cannot read or modify User B's
records. - App works at mobile and desktop widths.

## Phase 1 --- Productivity Core MVP

-   [ ] Dashboard.
-   [ ] Task CRUD.
-   [ ] Priority/status/filter/search.
-   [ ] Project CRUD.
-   [ ] Calendar event CRUD (manual UI).
-   [ ] Routine CRUD.
-   [ ] Daily review.
-   [ ] Basic settings and timezone.
-   [ ] Basic tests for CRUD and ownership.

Acceptance: - User can plan a day without AI. - Task and event dates
render correctly in the selected timezone. - No task or event is visible
to another user.

## Phase 2 --- AI Assistant

-   [ ] Gemini provider adapter.
-   [ ] DeepSeek provider adapter.
-   [ ] Provider selector and server-side configuration.
-   [ ] Conversation/message persistence.
-   [ ] Context retrieval with strict user scoping.
-   [ ] Structured tool/action schemas.
-   [ ] Automatic task creation.
-   [ ] Calendar schedule proposal flow.
-   [ ] Conflict detection.
-   [ ] Confirmation and rejection UI.
-   [ ] AI endpoint rate limiting and audit logging.

Acceptance: - Clear task requests create tasks and return the persisted
task. - AI never invents a due date. - Schedule requests create
proposals only. - Event changes occur only after explicit
confirmation. - Provider failure is handled without losing the user's
message.

## Phase 3 --- Notifications & PWA

-   [ ] PWA manifest and installability.
-   [ ] Service worker.
-   [ ] Web Push subscription flow.
-   [ ] Telegram pairing flow.
-   [ ] Notification preferences.
-   [ ] Reminder scheduler.
-   [ ] Notification job queue and idempotency.
-   [ ] Retry and failure logging.
-   [ ] Quiet hours.
-   [ ] Private reminder templates.

Acceptance: - User can receive a test push after granting permission. -
User can connect/disconnect Telegram. - A reminder is not delivered
twice for the same occurrence/channel. - Private routine text is not
exposed in notification payload by default.

## Phase 4 --- Habit Intelligence & Daily Briefing

-   [ ] Habit check-ins.
-   [ ] Daily briefing generation.
-   [ ] Rule-based priority recommendation.
-   [ ] Carry-over task detection.
-   [ ] Weekly review.
-   [ ] Feedback on recommendations.
-   [ ] Memory review/edit/delete.
-   [ ] Minimum-data thresholds for habit inference.

Acceptance: - Recommendations show their reasons. - Insufficient data
produces a cautious recommendation. - User can dismiss or correct
recommendations. - Memory can be reviewed and deleted.

## Phase 5 --- Hardening & Release

-   [ ] Security review.
-   [ ] RLS test coverage.
-   [ ] Rate limiting and abuse protection.
-   [ ] Backup/export and account deletion.
-   [ ] Error monitoring.
-   [ ] Performance and accessibility checks.
-   [ ] PWA testing on Windows and Android.
-   [ ] Production deployment and rollback plan.
-   [ ] Cost monitoring for AI and notification services.

Acceptance: - No server secrets in client bundles. - No cross-user data
access. - Critical actions have audit trails. - Recovery and deployment
procedures are documented.

------------------------------------------------------------------------

# 13. Testing Strategy

Required test groups: 1. Unit tests for date parsing, priority rules,
recurrence, and validation. 2. Integration tests for Supabase CRUD and
RLS. 3. AI contract tests using mocked provider responses. 4. Action
policy tests: task auto-create allowed; calendar mutation blocked until
confirmation. 5. Notification idempotency and retry tests. 6. Timezone
tests including midnight boundaries. 7. E2E tests for onboarding, task
creation, schedule proposal, confirmation, and reminder settings. 8.
Responsive/accessibility smoke tests.

Do not use real API keys in automated tests. Mock provider and
notification calls.

------------------------------------------------------------------------

# 14. Cost & Operational Strategy

-   Start with the smallest useful Gemini API model that meets quality
    requirements.
-   Keep DeepSeek as an explicitly selected alternative initially; do
    not automatically call both models for every message.
-   Use rule-based reminders and priority scoring where possible.
-   Use AI for summaries, natural-language extraction, and
    brainstorming.
-   Limit conversation context to relevant recent messages plus selected
    memories.
-   Summarize old conversations rather than sending entire chat history.
-   Add per-user request limits and token/cost logging.
-   Monitor free-tier quotas and provider pricing before production.
-   Supabase/Vercel free tiers may have quotas, inactivity rules, or
    feature limits; verify current plan limits before relying on them
    for critical reminders.
-   Treat push notifications as best-effort and provide Telegram
    fallback.

------------------------------------------------------------------------

# 15. MVP Definition of Done

MVP is complete when: - Authentication and user isolation work. -
Dashboard, tasks, projects, calendar, and routines work without AI. -
Gemini can answer questions using only the user's permitted LIFE OS
context. - Gemini can create tasks when intent is clear. - Gemini can
propose but cannot directly apply calendar changes. - User can
approve/reject schedule proposals. - Push notification and Telegram can
be configured. - Routine reminders are scheduled server-side. -
Sensitive reminders are private by default. - App is usable on Windows
and Android as a PWA. - Core flows have automated tests. -
`.env.example`, migrations, setup guide, and deployment instructions are
complete.

------------------------------------------------------------------------

# 16. Product Decisions to Preserve

These are fixed product decisions unless the user explicitly changes
them:

-   Product name: LIFE OS.
-   Interaction: dashboard + AI chat + push notification.
-   Notification: app push + Telegram.
-   AI: Gemini primary, DeepSeek alternative.
-   Voice: text first; voice later.
-   Autonomy: AI may create tasks automatically; schedules require user
    confirmation.
-   Design: minimal, task-focused, responsive.
-   Budget: free/low-cost first, with clear upgrade path.
-   Priority: balanced work and personal life.
