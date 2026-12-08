const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');

// GANTI DENGAN NOMOR WA BOT ANDA (Format: 62812xxxx)
const NOMOR_BOT = "6281234567890";

// Server Web kecil agar Hosting Gratis (Koyeb/Render) tetap aktif
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('Bot WA Kelas X TE 1 Aktif! ⚡'));
app.listen(PORT, () => console.log(`Server berjalan di port ${PORT}`));

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('sesi_bot');
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ["Ubuntu", "Chrome", "20.0.04"]
    });

    // Meminta Pairing Code jika bot belum tertaut
    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            try {
                const code = await sock.requestPairingCode(NOMOR_BOT);
                console.log(`\n========================================`);
                console.log(`KODE PAIRING WA ANDA: ${code}`);
                console.log(`Masukkan kode ini di WA -> Perangkat Tertaut`);
                console.log(`========================================\n`);
            } catch (err) {
                console.log("Gagal meminta kode pairing:", err);
            }
        }, 3000);
    }

    sock.ev.on('creds.update', saveCreds);

    // Cek status koneksi
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Koneksi terputus, menyambung ulang...', shouldReconnect);
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('✅ Bot WhatsApp X TE 1 Berhasil Terhubung!');
        }
    });

    // Respon Pesan Masuk (Bisa di Grup maupun Chat Pribadi)
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const from = msg.key.remoteJid; // ID Pengirim atau ID Grup
        const text = msg.message.conversation ||
                     msg.message.extendedTextMessage?.text || "";

        const command = text.trim().toLowerCase();

        // Daftar Perintah Bot
        if (command === '!menu' || command === '!help') {
            const menuText = `⚡ *BOT KELAS X TE 1 - SMKN 1 JAPARA* ⚡\n\n` +
                `Daftar perintah yang tersedia:\n` +
                `📌 *!jadwal* - Cek jadwal pelajaran\n` +
                `📌 *!piket* - Cek petugas piket hari ini\n` +
                `📌 *!tugas* - Cek info tugas terbaru\n` +
                `📌 *!web* - Link Portal Kelas X TE 1\n\n` +
                `_Ketik perintah di atas di grup atau chat pribadi._`;
            await sock.sendMessage(from, { text: menuText }, { quoted: msg });
        }

        else if (command === '!jadwal') {
            const jadwalText = `📚 *JADWAL PELAJARAN X TE 1*\n\n` +
                `• *Senin:* Upacara, Dasar Teknik Elektronika\n` +
                `• *Selasa:* Matematika, Bahasa Indonesia\n` +
                `• *Rabu:* Praktik Bengkel Elektronika\n` +
                `• *Kamis:* Bahasa Inggris, Informatika\n` +
                `• *Jumat:* Olahraga, Agama\n\n` +
                `_Cek detail lengkapnya di Portal Web Kelas!_`;
            await sock.sendMessage(from, { text: jadwalText }, { quoted: msg });
        }

        else if (command === '!piket') {
            const hariList = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
            const hariIni = hariList[new Date().getDay()];
            const dataPiket = {
                'Senin': 'Andi, Budi, Citra, Dedi',
                'Selasa': 'Eka, Fajar, Gita, Hadi',
                'Rabu': 'Indra, Joko, Kartika, Lutfi',
                'Kamis': 'Maya, Nanda, Oki, Putri',
                'Jumat': 'Rizki, Sari, Tono, Wulan',
                'Sabtu': 'Libur / Ekstrakurikuler',
                'Minggu': 'Libur'
            };
            await sock.sendMessage(from, {
                text: `🧹 *PETUGAS PIKET HARI ${hariIni.toUpperCase()}*\n\n👉 ${dataPiket[hariIni]}\n\n_Jangan lupa datang lebih awal ya!_`
            }, { quoted: msg });
        }

        else if (command === '!tugas') {
            await sock.sendMessage(from, {
                text: `📝 *INFO TUGAS TERBARU*\n\n1. Laporan Praktik Resistor (Kumpul Rabu)\n2. Rangkuman Hukum Ohm (Kumpul Jumat)\n\n_Update tugas terbaru bisa dilihat di Portal Web._`
            }, { quoted: msg });
        }

        else if (command === '!web') {
            await sock.sendMessage(from, {
                text: `🌐 *Portal Resmi Kelas X TE 1*\nSilakan akses jadwal, absensi, dan kas kelas di:\nhttps://link-web-kelas-kamu.com`
            }, { quoted: msg });
        }
    });
}

startBot();
