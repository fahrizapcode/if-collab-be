/// <reference types="node" />
import { PrismaClient, GeneralRole, BoardRole, Priority } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...');

    // =====================
    // CLEAN ALL DATA
    // =====================
    await prisma.notification.deleteMany();
    await prisma.activityLog.deleteMany();
    await prisma.taskAssignee.deleteMany();
    await prisma.task.deleteMany();
    await prisma.boardMember.deleteMany();
    await prisma.column.deleteMany();
    await prisma.board.deleteMany();
    await prisma.user.deleteMany();

    console.log('🗑️  Cleared all existing data');

    const SALT_ROUNDS = 10;

    // =====================
    // CREATE USERS
    // 1 Admin + 4 Students
    // =====================
    const admin = await prisma.user.create({
        data: {
            name: 'Andi Pratama',
            nimNip: '1237050001',
            passwordHash: await bcrypt.hash('admin123', SALT_ROUNDS),
            generalRole: GeneralRole.admin,
            lastActive: new Date('2026-02-20T08:00:00.000Z'),
        },
    });

    const user1 = await prisma.user.create({
        data: {
            name: 'Budi Santoso',
            nimNip: '1237050002',
            passwordHash: await bcrypt.hash('password2', SALT_ROUNDS),
            generalRole: GeneralRole.student,
            lastActive: new Date('2026-02-19T09:00:00.000Z'),
        },
    });

    const user2 = await prisma.user.create({
        data: {
            name: 'Citra Lestari',
            nimNip: '1237050003',
            passwordHash: await bcrypt.hash('password3', SALT_ROUNDS),
            generalRole: GeneralRole.student,
            lastActive: new Date('2026-02-18T10:30:00.000Z'),
        },
    });

    const user3 = await prisma.user.create({
        data: {
            name: 'Dewi Anggraini',
            nimNip: '1237050004',
            passwordHash: await bcrypt.hash('password4', SALT_ROUNDS),
            generalRole: GeneralRole.student,
            lastActive: new Date('2026-02-17T14:00:00.000Z'),
        },
    });

    const user4 = await prisma.user.create({
        data: {
            name: 'Eko Saputra',
            nimNip: '1237050005',
            passwordHash: await bcrypt.hash('password5', SALT_ROUNDS),
            generalRole: GeneralRole.student,
            lastActive: new Date('2026-02-16T11:45:00.000Z'),
        },
    });

    console.log('✅ Created 5 users (1 admin + 4 students)');

    // =====================
    // BOARD 1 — PENGEMBANGAN SISTEM INFORMASI KAMPUS
    // Creator: admin | Members: semua user
    // =====================
    const board1 = await prisma.board.create({
        data: {
            title: 'Pengembangan Sistem Informasi Kampus',
            description: 'Proyek pengembangan sistem informasi akademik kampus berbasis web.',
            deadline: new Date('2026-04-30T08:00:00.000Z'),
            createdAt: new Date('2026-01-15T08:00:00.000Z'),
            lastActive: new Date('2026-02-20T08:00:00.000Z'),
            createdBy: admin.id,
        },
    });

    const [b1backlog, b1todo, b1doing, b1review, b1done] = await Promise.all([
        prisma.column.create({ data: { boardId: board1.id, title: 'Backlog', order: 0 } }),
        prisma.column.create({ data: { boardId: board1.id, title: 'Todo', order: 1 } }),
        prisma.column.create({ data: { boardId: board1.id, title: 'Doing', order: 2 } }),
        prisma.column.create({ data: { boardId: board1.id, title: 'Review', order: 3 } }),
        prisma.column.create({ data: { boardId: board1.id, title: 'Done', order: 4 } }),
    ]);

    await prisma.boardMember.createMany({
        data: [
            { boardId: board1.id, userId: admin.id, role: BoardRole.leader },
            { boardId: board1.id, userId: user1.id, role: BoardRole.manager },
            { boardId: board1.id, userId: user2.id, role: BoardRole.member },
            { boardId: board1.id, userId: user3.id, role: BoardRole.member },
            { boardId: board1.id, userId: user4.id, role: BoardRole.observer },
        ],
    });

    const b1tasks = [
        { title: 'Analisis Kebutuhan Sistem', description: 'Wawancara stakeholder dan dokumentasi kebutuhan fungsional & non-fungsional.', tags: ['analisis'], priority: Priority.high, columnId: b1done.id, assignees: [admin.id, user1.id] },
        { title: 'Desain ERD Database', description: 'Membuat entity relationship diagram untuk sistem informasi akademik.', tags: ['database', 'desain'], priority: Priority.high, columnId: b1done.id, assignees: [user1.id, user2.id] },
        { title: 'Desain UI/UX Wireframe', description: 'Membuat wireframe untuk semua halaman utama aplikasi.', tags: ['ui', 'ux'], priority: Priority.medium, columnId: b1review.id, assignees: [user2.id] },
        { title: 'Setup Proyek & Repository', description: 'Inisialisasi repository Git, CI/CD pipeline, dan struktur folder proyek.', tags: ['setup', 'devops'], priority: Priority.medium, columnId: b1done.id, assignees: [admin.id] },
        { title: 'Implementasi Autentikasi', description: 'Login, register, refresh token, dan proteksi route dengan JWT.', tags: ['auth', 'backend'], priority: Priority.high, columnId: b1doing.id, assignees: [admin.id, user1.id] },
        { title: 'CRUD Data Mahasiswa', description: 'Fitur tambah, edit, hapus, dan tampilkan data mahasiswa.', tags: ['backend'], priority: Priority.medium, columnId: b1doing.id, assignees: [user2.id, user3.id] },
        { title: 'CRUD Data Dosen', description: 'Fitur manajemen data dosen termasuk upload foto.', tags: ['backend'], priority: Priority.medium, columnId: b1todo.id, assignees: [user3.id] },
        { title: 'Modul Penjadwalan Kuliah', description: 'Fitur penjadwalan mata kuliah dan ruang kelas.', tags: ['fitur'], priority: Priority.high, columnId: b1todo.id, assignees: [user1.id, user4.id] },
        { title: 'Integrasi Frontend-Backend', description: 'Menghubungkan UI dengan API menggunakan axios.', tags: ['frontend', 'integrasi'], priority: Priority.medium, columnId: b1review.id, assignees: [user2.id, user4.id] },
        { title: 'Pengujian dan Bug Fixing', description: 'Pengujian end-to-end dan perbaikan bug yang ditemukan.', tags: ['testing', 'bug'], priority: Priority.low, columnId: b1backlog.id, assignees: [] },
    ];

    for (const t of b1tasks) {
        const task = await prisma.task.create({
            data: {
                boardId: board1.id,
                columnId: t.columnId,
                title: t.title,
                description: t.description,
                tags: t.tags ?? [],
                priority: t.priority,
                deadline: new Date('2026-04-01T08:00:00.000Z'),
                createdBy: admin.id,
            },
        });
        if (t.assignees.length > 0) {
            await prisma.taskAssignee.createMany({
                data: t.assignees.map((userId: string) => ({ taskId: task.id, userId })),
            });
        }
    }

    console.log('✅ Board 1 created with columns & tasks');

    // =====================
    // BOARD 2 — APLIKASI MOBILE E-COMMERCE
    // Creator: user1 (Budi) | Members: user1, user2, user3, user4
    // =====================
    const board2 = await prisma.board.create({
        data: {
            title: 'Aplikasi Mobile E-Commerce',
            description: 'Pengembangan aplikasi belanja online berbasis React Native untuk UMKM lokal.',
            deadline: new Date('2026-05-15T08:00:00.000Z'),
            createdAt: new Date('2026-01-20T09:00:00.000Z'),
            lastActive: new Date('2026-02-19T15:00:00.000Z'),
            createdBy: user1.id,
        },
    });

    const [b2backlog, b2todo, b2doing, b2review, b2done] = await Promise.all([
        prisma.column.create({ data: { boardId: board2.id, title: 'Backlog', order: 0 } }),
        prisma.column.create({ data: { boardId: board2.id, title: 'Todo', order: 1 } }),
        prisma.column.create({ data: { boardId: board2.id, title: 'Doing', order: 2 } }),
        prisma.column.create({ data: { boardId: board2.id, title: 'Review', order: 3 } }),
        prisma.column.create({ data: { boardId: board2.id, title: 'Done', order: 4 } }),
    ]);

    await prisma.boardMember.createMany({
        data: [
            { boardId: board2.id, userId: user1.id, role: BoardRole.leader },
            { boardId: board2.id, userId: user2.id, role: BoardRole.manager },
            { boardId: board2.id, userId: user3.id, role: BoardRole.member },
            { boardId: board2.id, userId: user4.id, role: BoardRole.member },
            { boardId: board2.id, userId: admin.id, role: BoardRole.observer },
        ],
    });

    const b2tasks = [
        { title: 'Riset Kompetitor & Pasar', description: 'Analisis aplikasi e-commerce sejenis dan identifikasi keunggulan produk.', tags: ['riset'], priority: Priority.high, columnId: b2done.id, assignees: [user1.id] },
        { title: 'Desain Sistem Pembayaran', description: 'Integrasi payment gateway Midtrans atau Xendit.', tags: ['payment', 'backend'], priority: Priority.high, columnId: b2doing.id, assignees: [user1.id, user2.id] },
        { title: 'Desain Halaman Produk', description: 'UI halaman daftar produk, detail produk, dan pencarian.', tags: ['ui', 'mobile'], priority: Priority.medium, columnId: b2doing.id, assignees: [user2.id] },
        { title: 'Fitur Keranjang Belanja', description: 'Manajemen item di keranjang termasuk penghitungan total harga.', tags: ['fitur'], priority: Priority.high, columnId: b2todo.id, assignees: [user3.id, user4.id] },
        { title: 'Sistem Notifikasi Push', description: 'Notifikasi push untuk status pesanan menggunakan Firebase.', tags: ['notifikasi'], priority: Priority.medium, columnId: b2todo.id, assignees: [user4.id] },
        { title: 'Manajemen Pesanan Admin', description: 'Dashboard admin untuk memproses, konfirmasi, dan lacak pesanan.', tags: ['admin', 'backend'], priority: Priority.medium, columnId: b2review.id, assignees: [user1.id, user3.id] },
        { title: 'Upload & Manajemen Produk', description: 'Fitur CRUD produk dengan upload multi-gambar.', tags: ['backend', 'fitur'], priority: Priority.medium, columnId: b2backlog.id, assignees: [] },
        { title: 'Pengujian Performa Aplikasi', description: 'Load testing dan optimasi performa API.', tags: ['testing', 'performa'], priority: Priority.low, columnId: b2backlog.id, assignees: [] },
    ];

    for (const t of b2tasks) {
        const task = await prisma.task.create({
            data: {
                boardId: board2.id,
                columnId: t.columnId,
                title: t.title,
                description: t.description,
                tags: t.tags ?? [],
                priority: t.priority,
                deadline: new Date('2026-05-01T08:00:00.000Z'),
                createdBy: user1.id,
            },
        });
        if (t.assignees.length > 0) {
            await prisma.taskAssignee.createMany({
                data: t.assignees.map((userId: string) => ({ taskId: task.id, userId })),
            });
        }
    }

    console.log('✅ Board 2 created with columns & tasks');

    // =====================
    // BOARD 3 — RISET KECERDASAN BUATAN
    // Creator: user2 (Citra) | Members: user2, user3, admin, user4
    // =====================
    const board3 = await prisma.board.create({
        data: {
            title: 'Riset Kecerdasan Buatan',
            description: 'Penelitian dan implementasi model machine learning untuk klasifikasi teks bahasa Indonesia.',
            deadline: new Date('2026-06-30T08:00:00.000Z'),
            createdAt: new Date('2026-02-01T07:00:00.000Z'),
            lastActive: new Date('2026-02-18T10:00:00.000Z'),
            createdBy: user2.id,
        },
    });

    const [b3backlog, b3todo, b3doing, b3review, b3done] = await Promise.all([
        prisma.column.create({ data: { boardId: board3.id, title: 'Backlog', order: 0 } }),
        prisma.column.create({ data: { boardId: board3.id, title: 'Todo', order: 1 } }),
        prisma.column.create({ data: { boardId: board3.id, title: 'Doing', order: 2 } }),
        prisma.column.create({ data: { boardId: board3.id, title: 'Review', order: 3 } }),
        prisma.column.create({ data: { boardId: board3.id, title: 'Done', order: 4 } }),
    ]);

    await prisma.boardMember.createMany({
        data: [
            { boardId: board3.id, userId: user2.id, role: BoardRole.leader },
            { boardId: board3.id, userId: user3.id, role: BoardRole.manager },
            { boardId: board3.id, userId: admin.id, role: BoardRole.member },
            { boardId: board3.id, userId: user4.id, role: BoardRole.observer },
            { boardId: board3.id, userId: user1.id, role: BoardRole.observer },
        ],
    });

    const b3tasks = [
        { title: 'Pengumpulan Dataset', description: 'Scraping dan kurasi dataset teks bahasa Indonesia dari media sosial.', tags: ['data', 'riset'], priority: Priority.high, columnId: b3done.id, assignees: [user2.id, user3.id] },
        { title: 'Preprocessing Teks', description: 'Tokenisasi, stemming, stop-word removal, dan normalisasi teks.', tags: ['nlp', 'preprocessing'], priority: Priority.high, columnId: b3doing.id, assignees: [user2.id] },
        { title: 'Eksplorasi Model Klasifikasi', description: 'Eksperimen dengan Naive Bayes, SVM, dan BERT untuk klasifikasi sentimen.', tags: ['ml', 'model'], priority: Priority.high, columnId: b3doing.id, assignees: [user3.id, user2.id] },
        { title: 'Evaluasi & Tuning Model', description: 'Cross-validation, hyperparameter tuning, dan analisis confusion matrix.', tags: ['evaluasi', 'ml'], priority: Priority.medium, columnId: b3todo.id, assignees: [admin.id, user3.id] },
        { title: 'Deployment Model sebagai API', description: 'Membungkus model terbaik dalam REST API menggunakan FastAPI.', tags: ['deployment', 'api'], priority: Priority.medium, columnId: b3todo.id, assignees: [user4.id] },
        { title: 'Penulisan Paper/Laporan', description: 'Menyusun laporan hasil riset dalam format jurnal ilmiah.', tags: ['dokumen', 'laporan'], priority: Priority.medium, columnId: b3backlog.id, assignees: [] },
        { title: 'Review & Revisi Paper', description: 'Peer review internal sebelum submit ke konferensi atau jurnal.', tags: ['review'], priority: Priority.low, columnId: b3backlog.id, assignees: [] },
    ];

    for (const t of b3tasks) {
        const task = await prisma.task.create({
            data: {
                boardId: board3.id,
                columnId: t.columnId,
                title: t.title,
                description: t.description,
                tags: t.tags ?? [],
                priority: t.priority,
                deadline: new Date('2026-06-15T08:00:00.000Z'),
                createdBy: user2.id,
            },
        });
        if (t.assignees.length > 0) {
            await prisma.taskAssignee.createMany({
                data: t.assignees.map((userId: string) => ({ taskId: task.id, userId })),
            });
        }
    }

    console.log('✅ Board 3 created with columns & tasks');

    // =====================
    // BOARD 4 — EVENT HIMPUNAN MAHASISWA IF
    // Creator: user3 (Dewi) | Members: semua user
    // =====================
    const board4 = await prisma.board.create({
        data: {
            title: 'Event Himpunan Mahasiswa IF',
            description: 'Perencanaan dan pelaksanaan event tahunan Himpunan Mahasiswa Informatika.',
            deadline: new Date('2026-03-20T08:00:00.000Z'),
            createdAt: new Date('2026-02-05T08:00:00.000Z'),
            lastActive: new Date('2026-02-20T07:00:00.000Z'),
            createdBy: user3.id,
        },
    });

    const [b4backlog, b4todo, b4doing, b4review, b4done] = await Promise.all([
        prisma.column.create({ data: { boardId: board4.id, title: 'Backlog', order: 0 } }),
        prisma.column.create({ data: { boardId: board4.id, title: 'Todo', order: 1 } }),
        prisma.column.create({ data: { boardId: board4.id, title: 'Doing', order: 2 } }),
        prisma.column.create({ data: { boardId: board4.id, title: 'Review', order: 3 } }),
        prisma.column.create({ data: { boardId: board4.id, title: 'Done', order: 4 } }),
    ]);

    await prisma.boardMember.createMany({
        data: [
            { boardId: board4.id, userId: user3.id, role: BoardRole.leader },
            { boardId: board4.id, userId: user4.id, role: BoardRole.manager },
            { boardId: board4.id, userId: admin.id, role: BoardRole.member },
            { boardId: board4.id, userId: user1.id, role: BoardRole.member },
            { boardId: board4.id, userId: user2.id, role: BoardRole.observer },
        ],
    });

    const b4tasks = [
        { title: 'Proposal Kegiatan', description: 'Menyusun proposal acara, estimasi anggaran, dan timeline kegiatan.', tags: ['dokumen', 'perencanaan'], priority: Priority.high, columnId: b4done.id, assignees: [user3.id, user4.id] },
        { title: 'Pencarian Sponsor', description: 'Menghubungi dan negosiasi dengan calon sponsor acara.', tags: ['sponsor', 'keuangan'], priority: Priority.high, columnId: b4doing.id, assignees: [user3.id, user1.id] },
        { title: 'Desain Materi Promosi', description: 'Membuat poster, banner, dan konten media sosial untuk promosi event.', tags: ['desain', 'marketing'], priority: Priority.medium, columnId: b4doing.id, assignees: [user2.id] },
        { title: 'Pendaftaran & Registrasi Peserta', description: 'Menyiapkan form registrasi online dan sistem absensi peserta.', tags: ['sistem', 'registrasi'], priority: Priority.medium, columnId: b4todo.id, assignees: [user4.id, admin.id] },
        { title: 'Persiapan Logistik', description: 'Pengadaan perlengkapan, dekorasi, peralatan teknis, dan konsumsi.', tags: ['logistik'], priority: Priority.medium, columnId: b4todo.id, assignees: [user1.id, user3.id] },
        { title: 'Koordinasi Pembicara & Juri', description: 'Konfirmasi jadwal, materi, dan teknis dengan pembicara tamu dan juri.', tags: ['koordinasi'], priority: Priority.high, columnId: b4review.id, assignees: [user3.id] },
        { title: 'Gladi Bersih', description: 'Simulasi seluruh rangkaian kegiatan untuk memastikan kelancaran acara.', tags: ['persiapan'], priority: Priority.medium, columnId: b4backlog.id, assignees: [] },
        { title: 'Evaluasi & Laporan Kegiatan', description: 'Pembuatan laporan pertanggungjawaban setelah acara selesai.', tags: ['evaluasi', 'laporan'], priority: Priority.low, columnId: b4backlog.id, assignees: [] },
    ];

    for (const t of b4tasks) {
        const task = await prisma.task.create({
            data: {
                boardId: board4.id,
                columnId: t.columnId,
                title: t.title,
                description: t.description,
                tags: t.tags ?? [],
                priority: t.priority,
                deadline: new Date('2026-03-15T08:00:00.000Z'),
                createdBy: user3.id,
            },
        });
        if (t.assignees.length > 0) {
            await prisma.taskAssignee.createMany({
                data: t.assignees.map((userId: string) => ({ taskId: task.id, userId })),
            });
        }
    }

    console.log('✅ Board 4 created with columns & tasks');

    // =====================
    // NOTIFICATIONS
    // =====================
    await prisma.notification.createMany({
        data: [
            {
                userId: admin.id,
                content: 'Selamat datang di IF-Collab! Akun admin Anda telah berhasil dibuat.',
                boardTitle: 'Sistem',
                read: true,
                createdAt: new Date('2026-01-15T08:00:00.000Z'),
            },
            {
                userId: user1.id,
                content: 'Anda diundang ke proyek "Pengembangan Sistem Informasi Kampus" sebagai Manager.',
                boardTitle: 'Pengembangan Sistem Informasi Kampus',
                read: false,
                createdAt: new Date('2026-01-15T08:05:00.000Z'),
            },
            {
                userId: user2.id,
                content: 'Anda diundang ke proyek "Pengembangan Sistem Informasi Kampus" sebagai Member.',
                boardTitle: 'Pengembangan Sistem Informasi Kampus',
                read: true,
                createdAt: new Date('2026-01-15T08:05:00.000Z'),
            },
            {
                userId: user3.id,
                content: 'Anda diundang ke proyek "Pengembangan Sistem Informasi Kampus" sebagai Member.',
                boardTitle: 'Pengembangan Sistem Informasi Kampus',
                read: false,
                createdAt: new Date('2026-01-15T08:05:00.000Z'),
            },
            {
                userId: user2.id,
                content: 'Anda ditugaskan ke tugas "Desain UI/UX Wireframe" di proyek "Pengembangan Sistem Informasi Kampus".',
                boardTitle: 'Pengembangan Sistem Informasi Kampus',
                read: false,
                createdAt: new Date('2026-02-10T09:00:00.000Z'),
            },
            {
                userId: user3.id,
                content: 'Anda diundang ke proyek "Aplikasi Mobile E-Commerce" sebagai Member.',
                boardTitle: 'Aplikasi Mobile E-Commerce',
                read: false,
                createdAt: new Date('2026-01-20T09:10:00.000Z'),
            },
            {
                userId: user4.id,
                content: 'Anda diundang ke proyek "Riset Kecerdasan Buatan" sebagai Observer.',
                boardTitle: 'Riset Kecerdasan Buatan',
                read: true,
                createdAt: new Date('2026-02-01T07:10:00.000Z'),
            },
            {
                userId: user4.id,
                content: 'Anda diundang ke proyek "Event Himpunan Mahasiswa IF" sebagai Manager.',
                boardTitle: 'Event Himpunan Mahasiswa IF',
                read: false,
                createdAt: new Date('2026-02-05T08:05:00.000Z'),
            },
        ],
    });

    console.log('✅ Notifications created');

    // =====================
    // TEST DEADLINE REMINDERS (H-1)
    // =====================
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);

    const deadlineBoard = await prisma.board.create({
        data: {
            title: 'Proyek H-1 Deadline',
            description: 'Proyek ini untuk mengetes notifikasi H-1 deadline.',
            deadline: tomorrow,
            createdBy: admin.id,
        },
    });

    const [dbTodo, dbDone] = await Promise.all([
        prisma.column.create({ data: { boardId: deadlineBoard.id, title: 'Todo', order: 0 } }),
        prisma.column.create({ data: { boardId: deadlineBoard.id, title: 'Done', order: 1 } }),
    ]);

    await prisma.boardMember.createMany({
        data: [
            { boardId: deadlineBoard.id, userId: admin.id, role: BoardRole.leader },
            { boardId: deadlineBoard.id, userId: user1.id, role: BoardRole.member },
        ],
    });

    // Task that is due tomorrow
    const deadlineTask = await prisma.task.create({
        data: {
            boardId: deadlineBoard.id,
            columnId: dbTodo.id,
            title: 'Tugas Deadline Besok',
            description: 'Tugas ini harus selesai besok!',
            priority: Priority.high,
            deadline: tomorrow,
            createdBy: admin.id,
        },
    });

    await prisma.taskAssignee.create({
        data: { taskId: deadlineTask.id, userId: user1.id }
    });

    console.log('✅ Created test board & task with H-1 deadline');

    // =====================
    // SUMMARY
    // =====================
    console.log('');
    console.log('🎉 Seeding selesai!');
    console.log('');
    console.log('👥 Akun Demo:');
    console.log('┌─────────────────────────────────────────────────────────────────────────┐');
    console.log('│  NIM/NIP       │ Password   │ Role    │ Nama                           │');
    console.log('├─────────────────────────────────────────────────────────────────────────┤');
    console.log('│  1237050001    │ admin123   │ Admin   │ Andi Pratama                   │');
    console.log('│  1237050002    │ password2  │ Student │ Budi Santoso                   │');
    console.log('│  1237050003    │ password3  │ Student │ Citra Lestari                  │');
    console.log('│  1237050004    │ password4  │ Student │ Dewi Anggraini                 │');
    console.log('│  1237050005    │ password5  │ Student │ Eko Saputra                    │');
    console.log('└─────────────────────────────────────────────────────────────────────────┘');
    console.log('');
    console.log('📋 Proyek (Board):');
    console.log('  1. Pengembangan Sistem Informasi Kampus  — 10 tugas');
    console.log('  2. Aplikasi Mobile E-Commerce            — 8 tugas');
    console.log('  3. Riset Kecerdasan Buatan               — 7 tugas');
    console.log('  4. Event Himpunan Mahasiswa IF            — 8 tugas');
}

main()
    .catch((e) => {
        console.error('❌ Seed gagal:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
