import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import Dashboard from './Dashboard';
import TransactionTable from '../components/TransactionTable';
import Wallets from './Wallets';
import { 
  Plus, Trash2, Target, Pencil, AlertCircle, Settings, Server, User, 
  RefreshCw, HelpCircle, BookOpen, Search, Filter, ArrowDownLeft, ArrowUpRight, 
  Sparkles, CheckCircle2, ChevronDown, ChevronUp, Printer, Database, ReceiptText, 
  SlidersHorizontal, PieChart, ShieldCheck, Wallet, DollarSign, Coins, X, Tag,
  Bell, Lock, Shield, Download, Upload, Globe, Key, Eye, EyeOff, Check, Cpu,
  Cloud, Smartphone, Zap, Sliders, Copy, FileText, Laptop, Activity,
  Headphones, MessageSquare, Send, ThumbsUp, ThumbsDown, ExternalLink, Compass,
  LifeBuoy, Bot, Clock, MessageCircle, Mail
} from 'lucide-react';
import { money } from '../utils/helpers';
import { categoryOptions } from '../utils/constants';
import { authService } from '../services/authService';
import { stateService } from '../services/stateService';
import { apiErrorMessage } from '../services/api';

export default function AppPage({ active, data, setData, totals, onAdd, onEdit, onDelete, setActive, user, setUser }) {
  // Filter Transaksi
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [transActiveCard, setTransActiveCard] = useState(0);

  // Auto transition kartu aktif setiap 5 detik persis Dashboard
  React.useEffect(() => {
    const timer = setInterval(() => {
      setTransActiveCard((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const [budgetActiveCard, setBudgetActiveCard] = useState(0);

  // Auto transition kartu aktif Anggaran setiap 5 detik persis Dashboard
  React.useEffect(() => {
    const timer = setInterval(() => {
      setBudgetActiveCard((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const [goalActiveCard, setGoalActiveCard] = useState(0);

  // Auto transition kartu aktif Target Tabungan setiap 5 detik persis Dashboard
  React.useEffect(() => {
    const timer = setInterval(() => {
      setGoalActiveCard((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const [reportActiveCard, setReportActiveCard] = useState(0);

  // Auto transition kartu aktif Laporan setiap 5 detik
  React.useEffect(() => {
    const timer = setInterval(() => {
      setReportActiveCard((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const [settingsActiveCard, setSettingsActiveCard] = useState(0);

  // Auto transition kartu aktif Pengaturan setiap 5 detik
  React.useEffect(() => {
    const timer = setInterval(() => {
      setSettingsActiveCard((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const [helpActiveCard, setHelpActiveCard] = useState(0);

  // Auto transition kartu aktif Bantuan setiap 5 detik
  React.useEffect(() => {
    const timer = setInterval(() => {
      setHelpActiveCard((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // State modal Anggaran & Target Tabungan
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  
  const [budgetForm, setBudgetForm] = useState({ category: 'Makanan', limit: '' });
  
  // State Form Target Tabungan
  const [goalForm, setGoalForm] = useState({ title: '', target: '', current: '' });
  const [editingGoalId, setEditingGoalId] = useState(null);

  // State Pengaturan Backend Mode (aplikasi kini selalu terhubung ke API Laravel)
  const [useBackend, setUseBackend] = useState(true);

  // ⚙️ State Pengaturan Lanjutan (Complex Settings Hub)
  const [settingsTab, setSettingsTab] = useState('profil');
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    role: 'Lead Financial Analyst',
    bio: 'Pengelola arus kas dan portofolio aset FinTrack personal.'
  });
  const [profileSuccessMsg, setProfileSuccessMsg] = useState(false);
  
  // Password State
  const [passwordForm, setPasswordForm] = useState({ old: '', newPass: '', confirm: '' });
  const [passwordMsg, setPasswordMsg] = useState('');

  // Preferensi State
  const [currency, setCurrency] = useState('IDR');
  const [numberFormat, setNumberFormat] = useState('id-ID');
  const [paydayCycle, setPaydayCycle] = useState('25');
  const [ratioNeeds, setRatioNeeds] = useState(50);
  const [ratioWants, setRatioWants] = useState(30);
  const [ratioSavings, setRatioSavings] = useState(20);

  // Keamanan State
  const [privacyMode, setPrivacyMode] = useState(false);
  const [twoFactor, setTwoFactor] = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState('15');

  // Notifikasi State
  const [notifyBudget80, setNotifyBudget80] = useState(true);
  const [notifyDailyReminder, setNotifyDailyReminder] = useState(true);
  const [notifyWeeklyReport, setNotifyWeeklyReport] = useState(false);
  const [notifyLowBalance, setNotifyLowBalance] = useState(true);

  // Integrasi & API State
  const [apiEndpoint, setApiEndpoint] = useState('http://localhost:8000/api');
  const [pingStatus, setPingStatus] = useState(null); // 'testing' | 'online' | 'offline'
  const [pingLatency, setPingLatency] = useState(null);
  const [apiToken, setApiToken] = useState('ft_live_9921b74a2e8c491f083dc8107');
  const [tokenCopied, setTokenCopied] = useState(false);

  // Handlers Pengaturan
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const updated = await authService.updateProfile({
        name: profileForm.name,
        email: profileForm.email,
        phone: profileForm.phone,
      });
      if (setUser) setUser(updated);
      setProfileSuccessMsg(true);
      setTimeout(() => setProfileSuccessMsg(false), 3000);
    } catch (err) {
      alert(apiErrorMessage(err, 'Gagal menyimpan profil.'));
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (!passwordForm.newPass || passwordForm.newPass !== passwordForm.confirm) {
      setPasswordMsg('Konfirmasi password baru tidak cocok!');
      return;
    }
    try {
      await authService.updatePassword({
        current_password: passwordForm.old,
        password: passwordForm.newPass,
        password_confirmation: passwordForm.confirm,
      });
      setPasswordMsg('Kata sandi berhasil diperbarui dengan aman!');
      setPasswordForm({ old: '', newPass: '', confirm: '' });
    } catch (err) {
      setPasswordMsg(apiErrorMessage(err, 'Gagal memperbarui kata sandi.'));
    }
    setTimeout(() => setPasswordMsg(''), 4000);
  };

  const handleTestPing = () => {
    setPingStatus('testing');
    setTimeout(() => {
      setPingStatus('online');
      setPingLatency(Math.floor(Math.random() * 20) + 14);
    }, 600);
  };

  const handleCopyToken = () => {
    navigator.clipboard.writeText(apiToken);
    setTokenCopied(true);
    setTimeout(() => setTokenCopied(false), 2000);
  };

  const handleRegenerateToken = () => {
    const chars = '0123456789abcdef';
    let res = 'ft_live_';
    for (let i = 0; i < 24; i++) res += chars[Math.floor(Math.random() * chars.length)];
    setApiToken(res);
  };

  const handleExportBackup = () => {
    const backupData = {
      app: 'FinTrack',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      user: profileForm,
      data: data,
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fintrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.data && (parsed.data.transactions || parsed.data.wallets)) {
          setData(parsed.data);
          alert('Data berhasil dipulihkan dari cadangan JSON!');
        } else if (parsed.transactions || parsed.wallets) {
          setData(parsed);
          alert('Data berhasil dipulihkan dari cadangan JSON!');
        } else {
          alert('Format file JSON cadangan tidak sesuai standar FinTrack.');
        }
      } catch (err) {
        alert('Gagal membaca file JSON: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  // State Halaman Bantuan Komprehensif
  const [helpTab, setHelpTab] = useState('faq'); // 'faq' | 'panduan' | 'asisten' | 'tiket' | 'status' | 'kontak'
  const [helpSearch, setHelpSearch] = useState('');
  const [helpFaqCategory, setHelpFaqCategory] = useState('all');
  const [openFaq, setOpenFaq] = useState(null);
  const [faqFeedback, setFaqFeedback] = useState({});
  const [activeGuideId, setActiveGuideId] = useState('cashflow');
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagProgress, setDiagProgress] = useState(100);
  const [diagCompleted, setDiagCompleted] = useState(true);

  // Tiket Bantuan & Dukungan Teknis
  const [tickets, setTickets] = useState(() => {
    const saved = localStorage.getItem('fintrack_help_tickets');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [
      {
        id: 'FT-8910',
        subject: 'Verifikasi Sinkronisasi Rekening Bank',
        category: 'Transaksi & Saldo',
        priority: 'Normal',
        status: 'Selesai',
        date: '10 Nov 2026',
        reply: 'Sinkronisasi mutasi dan saldo rekening telah diperbarui dan berjalan stabil.',
      },
      {
        id: 'FT-8924',
        subject: 'Panduan Ekspor Struk Format Cetak Laporan',
        category: 'Laporan & Cetak',
        priority: 'Rendah',
        status: 'Selesai',
        date: '11 Nov 2026',
        reply: 'Struk laporan kini telah berstandar print formal tanpa background hitam.',
      },
    ];
  });

  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: 'Transaksi & Saldo',
    priority: 'Normal',
    email: user?.email || 'demo@fintrack.local',
    description: '',
  });
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketSuccessMsg, setTicketSuccessMsg] = useState('');

  // Asisten Virtual AI Chatbot
  const [chatMessages, setChatMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Halo! Saya Asisten AI FinTrack. Ada kendala atau pertanyaan seputar cara menambah transaksi, mengelola dompet, mengatur anggaran, atau mencetak laporan?',
      time: '15:20',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isBotTyping, setIsBotTyping] = useState(false);

  // Handlers Bantuan
  const handleFeedbackFaq = (id, type) => {
    setFaqFeedback(prev => ({ ...prev, [id]: type }));
  };

  const handleSendTicket = (e) => {
    e.preventDefault();
    if (!ticketForm.subject.trim() || !ticketForm.description.trim()) {
      alert('Harap lengkapi subjek dan detail kendala.');
      return;
    }
    setTicketSubmitting(true);
    setTimeout(() => {
      const newTicketId = `FT-${Math.floor(1000 + Math.random() * 9000)}`;
      const newTicket = {
        id: newTicketId,
        subject: ticketForm.subject,
        category: ticketForm.category,
        priority: ticketForm.priority,
        status: 'Diproses',
        date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
        reply: 'Tiket berhasil diterima. Tim teknis sedang meninjau kendala Anda (Estimasi respon < 15 menit).',
      };
      const updatedTickets = [newTicket, ...tickets];
      setTickets(updatedTickets);
      try {
        localStorage.setItem('fintrack_help_tickets', JSON.stringify(updatedTickets));
      } catch (err) {}
      setTicketForm({
        subject: '',
        category: 'Transaksi & Saldo',
        priority: 'Normal',
        email: user?.email || 'demo@fintrack.local',
        description: '',
      });
      setTicketSubmitting(false);
      setTicketSuccessMsg(`Tiket pengaduan #${newTicketId} berhasil dikirimkan!`);
      setTimeout(() => setTicketSuccessMsg(''), 6000);
    }, 600);
  };

  const handleSendChatMessage = (queryText) => {
    const textToSend = queryText || chatInput;
    if (!textToSend.trim()) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: textToSend,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages(prev => [...prev, userMsg]);
    if (!queryText) setChatInput('');
    setIsBotTyping(true);

    setTimeout(() => {
      const lower = textToSend.toLowerCase();
      let replyText = '';

      if (lower.includes('transaksi') || lower.includes('catat') || lower.includes('tambah') || lower.includes('mutasi')) {
        replyText = 'Untuk mencatat mutasi, klik tombol "+ Catat Transaksi" di navigasi atas atau buka menu Transaksi. Tentukan jenis (Pemasukan/Pengeluaran), nominal, tanggal, dompet rekening, dan kategori pos anggaran yang sesuai.';
      } else if (lower.includes('dompet') || lower.includes('wallet') || lower.includes('rekening') || lower.includes('saldo') || lower.includes('bca') || lower.includes('mandiri') || lower.includes('gopay') || lower.includes('ovo')) {
        replyText = 'Anda dapat mengelola akun di menu "Dompet". Tambahkan rekening bank atau e-wallet baru dengan nomor akun dan saldo awal. Logo bank & e-wallet akan terpasang secara otomatis dan saldo terupdate real-time.';
      } else if (lower.includes('cetak') || lower.includes('print') || lower.includes('pdf') || lower.includes('laporan') || lower.includes('struk')) {
        replyText = 'Buka halaman "Laporan", lalu klik tombol "Cetak / Ekspor Laporan" di pojok kanan atas. Sistem otomatis menampilkan lembar struk audit kas resmi bebas dari background hitam yang siap dicetak ke printer fisik atau disimpan ke format PDF.';
      } else if (lower.includes('anggaran') || lower.includes('budget') || lower.includes('50/30/20') || lower.includes('limit')) {
        replyText = 'Buka menu "Anggaran" untuk menentukan batas kuota pengeluaran per kategori. Di menu "Pengaturan -> Preferensi Finansial", Anda juga dapat menyesuaikan rasio alokasi 50% Kebutuhan, 30% Keinginan, dan 20% Tabungan.';
      } else if (lower.includes('privasi') || lower.includes('sensor') || lower.includes('sembunyi') || lower.includes('bintang')) {
        replyText = 'Aktifkan "Mode Privasi" di menu Pengaturan -> Keamanan & Privasi. Seluruh nominal saldo total dan saldo kartu dompet akan otomatis disensor menjadi tanda bintang (••••••••).';
      } else if (lower.includes('backup') || lower.includes('cadangan') || lower.includes('json') || lower.includes('restore') || lower.includes('ekspor') || lower.includes('pulih')) {
        replyText = 'Gunakan menu Pengaturan -> Cadangan & Pemulihan untuk mengunduh arsip JSON riwayat transaksi Anda atau mengimpor file cadangan jika ingin berpindah perangkat.';
      } else if (lower.includes('kontak') || lower.includes('hubungi') || lower.includes('admin') || lower.includes('wa') || lower.includes('whatsapp')) {
        replyText = 'Anda dapat menghubungi tim teknis FinTrack melalui WhatsApp Business (+62 812-3456-7890) atau mengirimkan tiket pengaduan di tab "Tiket & Pengaduan" di halaman ini.';
      } else {
        replyText = 'Terima kasih atas pertanyaannya! Sistem FinTrack dirancang untuk mempermudah audit arus kas harian Anda. Anda dapat meninjau panduan alur di tab "Panduan Alur Sistem" atau ajukan tiket jika ada kendala spesifik.';
      }

      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: replyText,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };

      setChatMessages(prev => [...prev, botMsg]);
      setIsBotTyping(false);
    }, 600);
  };

  const handleRunDiagnostics = () => {
    setDiagRunning(true);
    setDiagProgress(10);
    setDiagCompleted(false);

    const intv = setInterval(() => {
      setDiagProgress(prev => {
        if (prev >= 100) {
          clearInterval(intv);
          setDiagRunning(false);
          setDiagCompleted(true);
          return 100;
        }
        return prev + 30;
      });
    }, 250);
  };

  const handleDownloadManual = (type) => {
    let filename = 'Panduan_FinTrack.txt';
    let content = '';

    if (type === 'manual') {
      filename = 'FinTrack_Manual_Panduan_Pengguna.txt';
      content = `=====================================================
PANDUAN LENGKAP PENGGUNA FINTRACK (FINANCIAL MANAGEMENT)
=====================================================
Versi: 2.4.0 (Enterprise Client Edition)
Waktu Rilis: 11 November 2026

1. PENDAHULUAN
FinTrack adalah sistem aplikasi keuangan pribadi & bisnis modern
yang dirancang untuk mencatat mutasi arus kas, mengelola multi-rekening,
mengontrol kuota anggaran, dan menghasilkan laporan audit resmi.

2. FITUR UTAMA
- Dashboard Interaktif dengan Auto-Cycle Metrik Finansial 5 Detik
- Manajemen Multi-Dompet (Bank BCA, Mandiri, E-Wallet GoPay, OVO, Kas Tunai)
- Pencatatan Mutasi Arus Kas Real-Time (Pemasukan & Pengeluaran)
- Batas Anggaran Kategori & Pelacakan Target Tabungan (Goals)
- Cetak Dokumen Struk & Rekapitulasi Audit Kas Siap PDF
- Mode Privasi Sensor Saldo & Backup Cadangan JSON Mandiri

3. PANDUAN PENGOPERASIAN
- Menambah Transaksi: Navigasi ke menu 'Transaksi' -> Klik '+ Tambah Transaksi'.
- Menambah Rekening: Navigasi ke menu 'Dompet' -> Klik '+ Tambah Dompet Baru'.
- Menyesuaikan Rasio 50/30/20: Buka 'Pengaturan' -> Tab 'Preferensi Finansial'.
- Ekspor Cadangan: Buka 'Pengaturan' -> Tab 'Cadangan & Pemulihan'.

4. DUKUNGAN TEKNIS RESMI
Email: support@fintrack.local
WhatsApp: +62 812-3456-7890
Website: http://localhost:5173
`;
    } else if (type === 'cheatsheet') {
      filename = 'CheatSheet_Rasio_Finansial_50_30_20.txt';
      content = `=====================================================
CHEATSHEET METODE ANGGARAN 50/30/20 FINTRACK
=====================================================

1. 50% KEBUTUHAN POKOK (NEEDS)
Pengeluaran wajib untuk kelangsungan hidup:
- Makanan pokok & belanja sembako bulanan
- Tagihan listrik, air, internet wifi, & sewa tempat tinggal
- Transportasi kerja (bensin, tol, tiket transportasi umum)
- Biaya kesehatan, asuransi, & obat-obatan rutin

2. 30% KEINGINAN & GAYA HIDUP (WANTS)
Pengeluaran rekreasional yang fleksibel:
- Langganan streaming & hiburan
- Makan di restoran / hangout kafe
- Belanja fashion & hobi pribadi
- Liburan akhir pekan & rekreasi

3. 20% TABUNGAN & INVESTASI (SAVINGS & DEBT FREEDOM)
Pengalokasian masa depan finansial:
- Dana darurat (minimal 3-6 bulan pengeluaran wajib)
- Investasi instrumen terukur (saham, reksadana, emas fisik)
- Tabungan target pembelian aset jangka panjang
`;
    } else if (type === 'template') {
      filename = 'Template_Impor_Mutasi_FinTrack.csv';
      content = `Tanggal,Judul_Transaksi,Kategori,Tipe,Nominal,Dompet
2026-11-11,Gaji Bulanan Software Engineer,Gaji,Pemasukan,10500000,BCA Utama
2026-11-11,Bonus Project Freelance UI/UX,Freelance,Pemasukan,4500000,Mandiri Prioritas
2026-11-11,Belanja Supermarket Kebutuhan Rumah,Belanja,Pengeluaran,1250000,BCA Utama
2026-11-11,Makan Siang & Kopi Mingguan,Makanan,Pengeluaran,420000,GoPay / OVO
2026-11-11,Tagihan Listrik & WiFi Fiber Optic,Tagihan,Pengeluaran,850000,Mandiri Prioritas
2026-11-11,Bensin & Tol Transportasi,Transportasi,Pengeluaran,350000,GoPay / OVO
`;
    }

    try {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Gagal mengunduh dokumen: ' + err.message);
    }
  };

  // Handler Anggaran
  const handleAddBudget = (e) => {
    e.preventDefault();
    const newB = { id: Date.now(), category: budgetForm.category, limit: Number(budgetForm.limit) };
    setData(d => ({ ...d, budgets: [...(d.budgets || []), newB] }));
    setBudgetForm({ category: 'Makanan', limit: '' });
    setShowBudgetModal(false);
  };

  const handleDeleteBudget = (id) => {
    setData(d => ({ ...d, budgets: d.budgets.filter(b => b.id !== id) }));
  };

  // Handler Target Tabungan
  const handleSaveGoal = (e) => {
    e.preventDefault();
    if (editingGoalId) {
      setData(d => ({
        ...d,
        goals: d.goals.map(g => g.id === editingGoalId ? {
          ...g,
          title: goalForm.title,
          target: Number(goalForm.target),
          current: Number(goalForm.current) || 0
        } : g)
      }));
    } else {
      const newG = { 
        id: Date.now(), 
        title: goalForm.title, 
        target: Number(goalForm.target), 
        current: Number(goalForm.current) || 0 
      };
      setData(d => ({ ...d, goals: [...(d.goals || []), newG] }));
    }
    setGoalForm({ title: '', target: '', current: '' });
    setEditingGoalId(null);
    setShowGoalModal(false);
  };

  const handleOpenEditGoal = (goal) => {
    setEditingGoalId(goal.id);
    setGoalForm({ title: goal.title, target: goal.target, current: goal.current });
    setShowGoalModal(true);
  };

  const handleDeleteGoal = (id) => {
    setData(d => ({ ...d, goals: d.goals.filter(g => g.id !== id) }));
  };

  const handleResetData = async () => {
    if (window.confirm('PERINGATAN: Semua data transaksi, dompet, dan anggaran akan direset ke pengaturan awal. Lanjutkan?')) {
      try {
        const fresh = await stateService.reset();
        setData(fresh);
      } catch (err) {
        alert(apiErrorMessage(err, 'Gagal mereset data.'));
      }
    }
  };

  // Isi data demo realistis dengan satu klik
  const handleLoadDemoData = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const demoPayload = {
      wallets: [
        { id: 1, name: 'BCA Utama', balance: 15500000 },
        { id: 2, name: 'Mandiri Prioritas', balance: 8200000 },
        { id: 3, name: 'GoPay / OVO', balance: 1450000 },
        { id: 4, name: 'Uang Tunai (Cash)', balance: 750000 },
      ],
      transactions: [
        { id: 't1', title: 'Gaji Bulanan Software Engineer', type: 'income', category: 'Gaji', amount: 18500000, wallet: 'BCA Utama', date: todayStr },
        { id: 't2', title: 'Bonus Project Freelance UI/UX', type: 'income', category: 'Freelance', amount: 4500000, wallet: 'Mandiri Prioritas', date: todayStr },
        { id: 't3', title: 'Belanja Supermarket & Kebutuhan Rumah', type: 'expense', category: 'Belanja', amount: 1250000, wallet: 'BCA Utama', date: todayStr },
        { id: 't4', title: 'Makan Siang & Kopi Mingguan', type: 'expense', category: 'Makanan', amount: 420000, wallet: 'GoPay / OVO', date: todayStr },
        { id: 't5', title: 'Tagihan Listrik & WiFi Fiber Optic', type: 'expense', category: 'Tagihan', amount: 850000, wallet: 'Mandiri Prioritas', date: todayStr },
        { id: 't6', title: 'Bensin & Tol Transportasi', type: 'expense', category: 'Transportasi', amount: 350000, wallet: 'GoPay / OVO', date: todayStr },
      ],
      budgets: [
        { id: 1, category: 'Makanan', limit: 3000000 },
        { id: 2, category: 'Belanja', limit: 2500000 },
        { id: 3, category: 'Tagihan', limit: 1500000 },
        { id: 4, category: 'Transportasi', limit: 1000000 },
      ],
      goals: [
        { id: 1, title: 'MacBook Pro M3 Max', target: 35000000, current: 22000000 },
        { id: 2, title: 'Dana Darurat 6 Bulan', target: 50000000, current: 31500000 },
        { id: 3, title: 'Liburan Akhir Tahun Jepang', target: 25000000, current: 14000000 },
      ]
    };
    setData(demoPayload);
    alert('Data demo realistis berhasil dimuat! Semua grafik dan tabel terisi lengkap.');
  };

  // Filtered Transaksi
  const filteredTransactions = (data.transactions || []).filter(t => {
    const matchesSearch = t.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          t.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          t.wallet?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' ? true : t.type === typeFilter;
    return matchesSearch && matchesType;
  });

  // Kalkulasi Anggaran
  const totalBudgetLimit = (data.budgets || []).reduce((s, b) => s + Number(b.limit || 0), 0);
  const totalBudgetSpent = (data.budgets || []).reduce((s, b) => {
    const spent = (data.transactions || [])
      .filter(t => t.type === 'expense' && t.category === b.category)
      .reduce((a, t) => a + t.amount, 0);
    return s + spent;
  }, 0);

  // Kalkulasi Target Tabungan
  const totalGoalsTarget = (data.goals || []).reduce((s, g) => s + Number(g.target || 0), 0);
  const totalGoalsCurrent = (data.goals || []).reduce((s, g) => s + Number(g.current || 0), 0);
  const avgGoalPercent = totalGoalsTarget ? Math.min(Math.round((totalGoalsCurrent / totalGoalsTarget) * 100), 100) : 0;

  // Kalkulasi Laporan Kas
  const initialWalletsBalance = (data.wallets || []).reduce((s, w) => s + Number(w.balance || 0), 0);
  const totalIncomeWithWallets = totals.income + initialWalletsBalance;
  const netCashflow = totalIncomeWithWallets - totals.expense;

  const transMetricCards = [
    {
      id: 'all',
      filter: 'all',
      label: 'Total Transaksi',
      detail: 'Tersinkronisasi otomatis',
      value: `${data.transactions.length} Aktivitas`,
      icon: ReceiptText,
      insight: 'Menampilkan seluruh riwayat transaksi pemasukan dan pengeluaran yang tercatat.',
    },
    {
      id: 'income',
      filter: 'income',
      label: 'Total Pemasukan',
      detail: 'Akumulasi arus masuk',
      value: money(totals.income),
      icon: ArrowDownLeft,
      insight: `Total akumulasi dana masuk sebesar ${money(totals.income)} dari seluruh rekening dompet.`,
    },
    {
      id: 'expense',
      filter: 'expense',
      label: 'Total Pengeluaran',
      detail: 'Akumulasi arus keluar',
      value: money(totals.expense),
      icon: ArrowUpRight,
      insight: `Total pengeluaran tercatat sebesar ${money(totals.expense)} untuk berbagai pos kebutuhan.`,
    },
  ];

  const budgetMetricCards = [
    {
      id: 'limit',
      label: 'Total Limit Anggaran',
      detail: `${data.budgets?.length || 0} Kategori aktif`,
      value: money(totalBudgetLimit),
      icon: SlidersHorizontal,
      insight: `Total batas plafon belanja bulanan Anda dari seluruh pos kategori adalah ${money(totalBudgetLimit)}.`,
    },
    {
      id: 'spent',
      label: 'Anggaran Terpakai',
      detail: `${totalBudgetLimit ? Math.round((totalBudgetSpent / totalBudgetLimit) * 100) : 0}% terutilisasi`,
      value: money(totalBudgetSpent),
      icon: ArrowUpRight,
      insight: `Pengeluaran real yang sudah terpakai saat ini mencapai ${money(totalBudgetSpent)}.`,
    },
    {
      id: 'safe',
      label: 'Sisa Kuota Aman',
      detail: 'Cadangan kuota belanja',
      value: money(Math.max(0, totalBudgetLimit - totalBudgetSpent)),
      icon: ShieldCheck,
      insight: `Sisa anggaran belanja yang masih aman digunakan bulan ini adalah ${money(Math.max(0, totalBudgetLimit - totalBudgetSpent))}.`,
    },
  ];

  const goalMetricCards = [
    {
      id: 'current',
      label: 'Dana Terkumpul',
      detail: 'Dari total semua impian',
      value: money(totalGoalsCurrent),
      icon: Coins,
      insight: `Total tabungan yang sudah terkumpul sejauh ini mencapai ${money(totalGoalsCurrent)}.`,
    },
    {
      id: 'target',
      label: 'Target Keseluruhan',
      detail: `${data.goals?.length || 0} Sasaran impian`,
      value: money(totalGoalsTarget),
      icon: Target,
      insight: `Akumulasi total target dana untuk seluruh impian finansial Anda adalah ${money(totalGoalsTarget)}.`,
    },
    {
      id: 'percent',
      label: 'Rata-rata Capaian',
      detail: 'Tingkat progres tabungan',
      value: `${avgGoalPercent}%`,
      icon: ShieldCheck,
      insight: `Secara rata-rata, progres tabungan Anda saat ini berada di angka ${avgGoalPercent}% menuju terwujud.`,
    },
  ];

  const reportMetricCards = [
    {
      id: 'net',
      label: 'Sisa Arus Kas Bersih',
      detail: 'Dana kas aktif saat ini',
      value: money(netCashflow),
      icon: Wallet,
      insight: 'Sisa akumulasi arus kas riil yang tersedia saat ini setelah memperhitungkan seluruh transaksi.',
    },
    {
      id: 'income_wallets',
      label: 'Total Pemasukan (+ Saldo)',
      detail: `Saldo awal ${money(initialWalletsBalance)}`,
      value: money(totalIncomeWithWallets),
      icon: ArrowDownLeft,
      insight: `Akumulasi total dana masuk ditambah saldo awal dompet sebesar ${money(totalIncomeWithWallets)}.`,
    },
    {
      id: 'expense_total',
      label: 'Total Pengeluaran',
      detail: 'Akumulasi transaksi keluar',
      value: money(totals.expense),
      icon: ArrowUpRight,
      insight: `Total realisasi pengeluaran yang telah dicatat mencapai ${money(totals.expense)}.`,
    },
  ];

  const settingsMetricCards = [
    {
      id: 'storage',
      label: 'Mode Penyimpanan',
      detail: useBackend ? 'Sinkronisasi Backend Server' : 'Penyimpanan Offline Aman',
      value: useBackend ? 'API Laravel' : 'LocalStorage',
      icon: Database,
      insight: useBackend ? 'Data terhubung langsung ke REST API server UAS secara live.' : 'Data tersimpan aman di browser LocalStorage tanpa jeda jaringan.',
    },
    {
      id: 'user_profile',
      label: 'Profil Pengguna',
      detail: profileForm.email,
      value: profileForm.name,
      icon: User,
      insight: `Portofolio finansial atas nama ${profileForm.name} tersinkronisasi otomatis.`,
    },
    {
      id: 'server_status',
      label: 'Status REST API',
      detail: pingStatus === 'online' ? `Latency: ${pingLatency}ms (Online)` : 'Port 8000 Ready',
      value: pingStatus === 'online' ? 'Connected' : 'Standby',
      icon: Server,
      insight: 'Seluruh modul kalkulasi keuangan, auto-cycle kartu, dan ledger berjalan stabil.',
    },
  ];

  const helpMetricCards = [
    {
      id: 'status',
      label: 'Status Sistem FinTrack',
      detail: diagCompleted ? 'Uptime 99.98% / Zero Incident' : 'Memindai Layanan...',
      value: '100% Online',
      icon: Activity,
      insight: 'Seluruh engine mutasi keuangan, enkripsi klien lokal, dan database browser beroperasi 100% prima.',
    },
    {
      id: 'sla',
      label: 'Respon Bantuan Teknis',
      detail: 'SLA Siaga 24/7',
      value: '< 15 Menit',
      icon: Clock,
      insight: 'Tim teknis dan bot virtual AI FinTrack siap menjawab kendala teknis serta alur operasional perbankan.',
    },
    {
      id: 'knowledge',
      label: 'Basis Pengetahuan & Tiket',
      detail: `${tickets.filter(t => t.status === 'Diproses').length} Tiket Sedang Ditinjau`,
      value: `${tickets.length} Tiket / 16 Panduan`,
      icon: LifeBuoy,
      insight: `Pusat edukasi lengkap dengan ${tickets.length} riwayat pengaduan tiket dan 16 modul panduan interaktif.`,
    },
  ];

  const blueGradientStyle = {
    background: 'radial-gradient(circle at 65% 45%, #4facfe 0%, #2563eb 45%, #1d36b8 80%, #15258c 100%)',
  };

  return (
    <div className="space-y-6 transition-all duration-500 ease-out">
      {/* 📊 DASHBOARD */}
      {active === 'Dashboard' && (
        <Dashboard data={data} totals={totals} onAdd={onAdd} setActive={setActive} />
      )}

      {/* 📝 TRANSAKSI */}
      {active === 'Transaksi' && (
        <div className="space-y-6">
          {/* Signature Blue Mesh Hero Banner */}
          <div
            className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10 text-white shadow-2xl transition-all duration-500 hover:shadow-blue-900/30"
            style={blueGradientStyle}
          >
            <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-900/40 blur-3xl animate-pulse" style={{ animationDuration: '6s' }} />
            <div className="pointer-events-none absolute top-1/3 -right-16 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl animate-pulse" style={{ animationDuration: '8s' }} />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/20 transition-all duration-300 hover:bg-white/25 hover:scale-[1.02] shadow-sm cursor-default">
                <span>Riwayat Arus Kas Real-Time</span>
                <Sparkles size={13} className="text-amber-300 animate-spin" style={{ animationDuration: '10s' }} />
              </div>

              <button
                onClick={onAdd}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#1d36b8] shadow-lg shadow-black/15 transition-all duration-300 hover:bg-blue-50 hover:scale-105 hover:shadow-xl active:scale-95 cursor-pointer"
              >
                <Plus size={15} />
                <span>Tambah Transaksi</span>
              </button>
            </div>

            {/* Hero Title & Dynamic Insight */}
            <div className="relative z-10 mt-6 max-w-xl">
              <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white leading-tight transition-transform duration-300">
                Riwayat Transaksi Finansial
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed min-h-[38px] transition-all duration-500 ease-in-out">
                {transMetricCards[transActiveCard].insight}
              </p>
            </div>

            {/* 3 Metric Cards: Gaya & Efek Transisi Sama Persis dengan Dashboard */}
            <div className="relative z-10 mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {transMetricCards.map((card, idx) => {
                const isActive = transActiveCard === idx;
                const CardIcon = card.icon;

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setTransActiveCard(idx);
                      setTypeFilter(card.filter);
                    }}
                    className={`flex flex-col justify-between rounded-2xl p-5 text-left min-h-[145px] transition-all duration-500 ease-out cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-2xl -translate-y-2 scale-[1.03] ring-2 ring-white/60'
                        : 'bg-white/15 text-white backdrop-blur-md border border-white/20 hover:bg-white/25 hover:-translate-y-0.5 hover:shadow-xl'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/90'
                        }`}
                      >
                        {card.label}
                      </span>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-all duration-500 ${
                          isActive
                            ? 'bg-[#1e40af] text-white scale-110'
                            : 'bg-white/20 text-white'
                        }`}
                      >
                        <CardIcon size={16} />
                      </div>
                    </div>

                    <div className="mt-4">
                      <p
                        className={`text-xl sm:text-2xl font-bold tracking-tight transition-colors duration-300 ${
                          isActive ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {card.value}
                      </p>
                      <p
                        className={`mt-1 text-[11px] font-medium transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/80'
                        }`}
                      >
                        {card.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0c152a]/80 p-3.5 backdrop-blur-xl shadow-xl">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Cari transaksi, kategori, atau dompet..."
                className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-10 pr-4 py-2.5 text-xs font-medium text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="flex items-center gap-1.5 rounded-xl bg-[#070f1e] p-1 border border-white/10 text-xs">
              <button
                onClick={() => { setTypeFilter('all'); setTransActiveCard(0); }}
                className={`rounded-lg px-3.5 py-1.5 font-semibold transition-all duration-300 cursor-pointer ${
                  typeFilter === 'all'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Semua ({data.transactions.length})
              </button>
              <button
                onClick={() => { setTypeFilter('income'); setTransActiveCard(1); }}
                className={`rounded-lg px-3.5 py-1.5 font-semibold transition-all duration-300 cursor-pointer ${
                  typeFilter === 'income'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-emerald-400'
                }`}
              >
                Pemasukan
              </button>
              <button
                onClick={() => { setTypeFilter('expense'); setTransActiveCard(2); }}
                className={`rounded-lg px-3.5 py-1.5 font-semibold transition-all duration-300 cursor-pointer ${
                  typeFilter === 'expense'
                    ? 'bg-rose-600 text-white shadow'
                    : 'text-slate-400 hover:text-rose-400'
                }`}
              >
                Pengeluaran
              </button>
            </div>
          </div>

          {/* Table Container */}
          <div key={`${typeFilter}-${searchTerm}`} className="page-enter overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0c152a]/80 backdrop-blur-xl shadow-xl shadow-black/20 transition-all duration-300">
            <TransactionTable transactions={filteredTransactions} onEdit={onEdit} onDelete={onDelete} />
          </div>
        </div>
      )}

      {/* 💳 DOMPET */}
      {active === 'Dompet' && (
        <Wallets data={data} setData={setData} />
      )}

      {/* 🎯 ANGGARAN */}
      {active === 'Anggaran' && (
        <div className="space-y-6">
          {/* Signature Blue Mesh Hero Banner */}
          <div
            className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10 text-white shadow-2xl transition-all duration-500 hover:shadow-blue-900/30"
            style={blueGradientStyle}
          >
            <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-900/40 blur-3xl animate-pulse" style={{ animationDuration: '6s' }} />
            <div className="pointer-events-none absolute top-1/3 -right-16 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl animate-pulse" style={{ animationDuration: '8s' }} />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/20 transition-all duration-300 hover:bg-white/25 hover:scale-[1.02] shadow-sm cursor-default">
                <span>Kontrol Pengeluaran Bulanan</span>
                <Sparkles size={13} className="text-amber-300 animate-spin" style={{ animationDuration: '10s' }} />
              </div>

              <button
                onClick={() => {
                  setBudgetForm({ category: categoryOptions.expense[0], limit: '' });
                  setShowBudgetModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#1d36b8] shadow-lg shadow-black/15 transition-all duration-300 hover:bg-blue-50 hover:scale-105 hover:shadow-xl active:scale-95 cursor-pointer"
              >
                <Plus size={15} />
                <span>Buat Anggaran Baru</span>
              </button>
            </div>

            {/* Hero Title & Dynamic Insight */}
            <div className="relative z-10 mt-6 max-w-xl">
              <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white leading-tight transition-transform duration-300">
                Manajemen Batas Anggaran
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed min-h-[38px] transition-all duration-500 ease-in-out">
                {budgetMetricCards[budgetActiveCard].insight}
              </p>
            </div>

            {/* 3 Metric Cards: Gaya & Efek Transisi Sama Persis dengan Dashboard */}
            <div className="relative z-10 mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {budgetMetricCards.map((card, idx) => {
                const isActive = budgetActiveCard === idx;
                const CardIcon = card.icon;

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setBudgetActiveCard(idx)}
                    className={`flex flex-col justify-between rounded-2xl p-5 text-left min-h-[145px] transition-all duration-500 ease-out cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-2xl -translate-y-2 scale-[1.03] ring-2 ring-white/60'
                        : 'bg-white/15 text-white backdrop-blur-md border border-white/20 hover:bg-white/25 hover:-translate-y-0.5 hover:shadow-xl'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/90'
                        }`}
                      >
                        {card.label}
                      </span>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-all duration-500 ${
                          isActive
                            ? 'bg-[#1e40af] text-white scale-110'
                            : 'bg-white/20 text-white'
                        }`}
                      >
                        <CardIcon size={16} />
                      </div>
                    </div>

                    <div className="mt-4">
                      <p
                        className={`text-xl sm:text-2xl font-bold tracking-tight transition-colors duration-300 ${
                          isActive ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {card.value}
                      </p>
                      <p
                        className={`mt-1 text-[11px] font-medium transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/80'
                        }`}
                      >
                        {card.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {(data.budgets || []).map(b => {
              const spent = (data.transactions || [])
                .filter(t => t.type === 'expense' && t.category === b.category)
                .reduce((s, t) => s + t.amount, 0);
              const percent = b.limit ? Math.min(Math.round((spent / b.limit) * 100), 100) : 0;
              const isOver = spent > b.limit;

              return (
                <div
                  key={b.id}
                  className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl shadow-xl transition-all duration-300 hover:border-blue-500/30 hover:-translate-y-1 hover:shadow-2xl flex flex-col justify-between min-h-[190px]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-xl bg-blue-600/20 px-3 py-1.5 text-xs font-bold text-blue-300 border border-blue-500/30">
                        {b.category}
                      </span>
                      <button
                        onClick={() => handleDeleteBudget(b.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/20 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Hapus Anggaran"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="mt-5 flex justify-between text-xs">
                      <span className="text-slate-400">
                        Terpakai: <strong className="text-white text-sm font-bold block mt-0.5">{money(spent)}</strong>
                      </span>
                      <span className="text-right text-slate-400">
                        Batas Limit: <strong className="text-slate-200 text-sm font-bold block mt-0.5">{money(b.limit)}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="flex justify-between text-[11px] mb-2">
                      <span className={isOver ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                        {percent}% dari batas limit
                      </span>
                      {isOver && (
                        <span className="text-rose-400 font-bold flex items-center gap-1 animate-pulse">
                          <AlertCircle size={13} /> Over Budget!
                        </span>
                      )}
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isOver
                            ? 'bg-gradient-to-r from-amber-500 to-rose-500 shadow-sm shadow-rose-500/50'
                            : 'bg-gradient-to-r from-blue-500 to-sky-400'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 🚀 TARGET TABUNGAN */}
      {active === 'Target Tabungan' && (
        <div className="space-y-6">
          {/* Signature Blue Mesh Hero Banner */}
          <div
            className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10 text-white shadow-2xl transition-all duration-500 hover:shadow-blue-900/30"
            style={blueGradientStyle}
          >
            <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-900/40 blur-3xl animate-pulse" style={{ animationDuration: '6s' }} />
            <div className="pointer-events-none absolute top-1/3 -right-16 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl animate-pulse" style={{ animationDuration: '8s' }} />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/20 transition-all duration-300 hover:bg-white/25 hover:scale-[1.02] shadow-sm cursor-default">
                <span>Wujudkan Impian Finansial</span>
                <Sparkles size={13} className="text-amber-300 animate-spin" style={{ animationDuration: '10s' }} />
              </div>

              <button
                onClick={() => { setEditingGoalId(null); setGoalForm({ title: '', target: '', current: '' }); setShowGoalModal(true); }}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#1d36b8] shadow-lg shadow-black/15 transition-all duration-300 hover:bg-blue-50 hover:scale-105 hover:shadow-xl active:scale-95 cursor-pointer"
              >
                <Plus size={15} />
                <span>Tambah Target Impian</span>
              </button>
            </div>

            {/* Hero Title & Dynamic Insight */}
            <div className="relative z-10 mt-6 max-w-xl">
              <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white leading-tight transition-transform duration-300">
                Target Tabungan & Impian
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed min-h-[38px] transition-all duration-500 ease-in-out">
                {goalMetricCards[goalActiveCard].insight}
              </p>
            </div>

            {/* 3 Metric Cards: Gaya & Efek Transisi Sama Persis dengan Dashboard */}
            <div className="relative z-10 mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {goalMetricCards.map((card, idx) => {
                const isActive = goalActiveCard === idx;
                const CardIcon = card.icon;

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setGoalActiveCard(idx)}
                    className={`flex flex-col justify-between rounded-2xl p-5 text-left min-h-[145px] transition-all duration-500 ease-out cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-2xl -translate-y-2 scale-[1.03] ring-2 ring-white/60'
                        : 'bg-white/15 text-white backdrop-blur-md border border-white/20 hover:bg-white/25 hover:-translate-y-0.5 hover:shadow-xl'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/90'
                        }`}
                      >
                        {card.label}
                      </span>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-all duration-500 ${
                          isActive
                            ? 'bg-[#1e40af] text-white scale-110'
                            : 'bg-white/20 text-white'
                        }`}
                      >
                        <CardIcon size={16} />
                      </div>
                    </div>

                    <div className="mt-4">
                      <p
                        className={`text-xl sm:text-2xl font-bold tracking-tight transition-colors duration-300 ${
                          isActive ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {card.value}
                      </p>
                      <p
                        className={`mt-1 text-[11px] font-medium transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/80'
                        }`}
                      >
                        {card.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {(data.goals || []).map(g => {
              const percent = g.target ? Math.min(Math.round((g.current / g.target) * 100), 100) : 0;
              return (
                <div
                  key={g.id}
                  className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl shadow-xl transition-all duration-300 hover:border-blue-500/30 hover:-translate-y-1 hover:shadow-2xl flex flex-col justify-between min-h-[210px]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-md">
                          <Target size={20} />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-white group-hover:text-blue-300 transition-colors">
                            {g.title}
                          </h3>
                          <span className="text-[10px] text-slate-400">Target Finansial</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEditGoal(g)}
                          title="Edit / Top-up"
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-600/20 hover:text-blue-300 transition-colors cursor-pointer"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteGoal(g.id)}
                          title="Hapus Target"
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-5 flex justify-between text-xs">
                      <div>
                        <span className="text-[11px] text-slate-400 block">Terkumpul</span>
                        <strong className="text-base font-bold text-emerald-400">{money(g.current)}</strong>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 block">Target Akhir</span>
                        <strong className="text-base font-bold text-white">{money(g.target)}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="flex justify-between text-[11px] mb-2">
                      <span className="text-slate-400">Progres Pencapaian</span>
                      <span className="font-bold text-white">{percent}%</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 shadow-sm transition-all duration-700 ease-out"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 📈 LAPORAN KEUANGAN */}
      {active === 'Laporan' && (
        <>
          {/* Tampilan Layar Interaktif (Disembunyikan saat Mencetak) */}
          <div className="space-y-6 print:hidden">
            {/* Signature Blue Mesh Hero Banner */}
            <div
              className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10 text-white shadow-2xl transition-all duration-500 hover:shadow-blue-900/30"
              style={blueGradientStyle}
            >
              <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-900/40 blur-3xl animate-pulse" style={{ animationDuration: '6s' }} />
              <div className="pointer-events-none absolute top-1/3 -right-16 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl animate-pulse" style={{ animationDuration: '8s' }} />

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/20 transition-all duration-300 hover:bg-white/25 hover:scale-[1.02] shadow-sm cursor-default">
                  <span>Audit & Rekapitulasi Kas Bersih</span>
                  <Sparkles size={13} className="text-amber-300 animate-spin" style={{ animationDuration: '10s' }} />
                </div>

                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#1d36b8] shadow-lg shadow-black/15 transition-all duration-300 hover:bg-blue-50 hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <Printer size={15} />
                  <span>Cetak / Ekspor Laporan</span>
                </button>
              </div>

              {/* Hero Title & Dynamic Insight */}
              <div className="relative z-10 mt-6 max-w-xl">
                <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white leading-tight transition-transform duration-300">
                  Laporan Keuangan Komprehensif
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed min-h-[38px] transition-all duration-500 ease-in-out">
                  {reportMetricCards[reportActiveCard].insight}
                </p>
              </div>

              {/* 3 Metric Cards: Gaya & Efek Transisi Sama Persis dengan Dashboard */}
              <div className="relative z-10 mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {reportMetricCards.map((card, idx) => {
                  const isActive = reportActiveCard === idx;
                  const CardIcon = card.icon;

                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setReportActiveCard(idx)}
                      className={`flex flex-col justify-between rounded-2xl p-5 text-left min-h-[145px] transition-all duration-500 ease-out cursor-pointer ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-2xl -translate-y-2 scale-[1.03] ring-2 ring-white/60'
                          : 'bg-white/15 text-white backdrop-blur-md border border-white/20 hover:bg-white/25 hover:-translate-y-0.5 hover:shadow-xl'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                            isActive ? 'text-slate-500' : 'text-blue-100/90'
                          }`}
                        >
                          {card.label}
                        </span>
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-all duration-500 ${
                            isActive
                              ? 'bg-[#1e40af] text-white scale-110'
                              : 'bg-white/20 text-white'
                          }`}
                        >
                          <CardIcon size={16} />
                        </div>
                      </div>

                      <div className="mt-4">
                        <p
                          className={`text-xl sm:text-2xl font-bold tracking-tight transition-colors duration-300 ${
                            isActive ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {card.value}
                        </p>
                        <p
                          className={`mt-1 text-[11px] font-medium transition-colors duration-300 ${
                            isActive ? 'text-slate-500' : 'text-blue-100/80'
                          }`}
                        >
                          {card.detail}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl shadow-xl">
              <h3 className="text-base font-bold text-white mb-5">Rincian Pengeluaran Berdasarkan Kategori</h3>
              <div className="space-y-4">
                {Object.entries(
                  (data.transactions || [])
                    .filter(t => t.type === 'expense')
                    .reduce((acc, t) => ({ ...acc, [t.category]: (acc[t.category] || 0) + t.amount }), {})
                ).map(([cat, amount]) => {
                  const percentage = totals.expense ? Math.round((amount / totals.expense) * 100) : 0;
                  return (
                    <div key={cat} className="space-y-1.5 border-b border-white/[0.04] pb-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-white text-sm">{cat}</span>
                          <span className="text-[11px] text-slate-400 ml-2">({percentage}% dari total pengeluaran)</span>
                        </div>
                        <strong className="text-slate-100 text-sm font-bold">{money(amount)}</strong>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 🧾 TAMPILAN KHUSUS CETAK: Format Struk & Dokumen Rekapitulasi Finansial Bergaris */}
          <div className="hidden print:block print-receipt w-full text-slate-900 bg-white font-sans text-xs p-4">
            {/* Header Dokumen / Struk FinTrack */}
            <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src="/logo-ft.png?v=6" alt="FinTrack" className="h-10 w-10 object-contain" />
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">FinTrack.</h1>
                  <p className="text-[10px] uppercase font-bold tracking-widest text-slate-600 mt-1">
                    Financial Management & Audit Statement
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block rounded border border-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-900">
                  Struk / Laporan Sah
                </span>
                <p className="text-[10px] font-semibold text-slate-600 mt-1">
                  ID: #FT-{new Date().toISOString().slice(0, 10).replace(/-/g, '')}-{(data.transactions || []).length}
                </p>
              </div>
            </div>

            {/* Info Akun & Metadata Waktu */}
            <div className="grid grid-cols-2 gap-4 border border-slate-300 rounded-lg p-3 mb-4 bg-slate-50 text-xs">
              <div>
                <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider">Pemilik Rekening / Pengguna</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{user?.name || 'Yoga May Suhendra'}</p>
                <p className="text-slate-600 text-[11px]">{user?.email || 'demo@fintrack.local'}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider">Waktu Pencetakan</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date())} WIB
                </p>
                <p className="text-slate-600 text-[11px]">Audit Status: Terverifikasi Real-Time</p>
              </div>
            </div>

            {/* 1. Ringkasan Arus Kas */}
            <div className="mb-4">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-1.5 border-b border-slate-300 pb-1">
                1. Ringkasan Arus Kas (Cashflow Summary)
              </h2>
              <table className="w-full text-xs border border-slate-300 border-collapse">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 px-3 text-slate-700">Saldo Awal Semua Dompet & Rekening</td>
                    <td className="py-1.5 px-3 text-right font-bold text-slate-900">{money(initialWalletsBalance)}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 px-3 text-emerald-700 font-semibold">Total Akumulasi Pemasukan (+)</td>
                    <td className="py-1.5 px-3 text-right font-bold text-emerald-700">+{money(totals.income)}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 px-3 text-rose-700 font-semibold">Total Realisasi Pengeluaran (-)</td>
                    <td className="py-1.5 px-3 text-right font-bold text-rose-700">-{money(totals.expense)}</td>
                  </tr>
                  <tr className="bg-slate-100 font-bold border-t-2 border-slate-400">
                    <td className="py-2 px-3 text-slate-900 text-sm">Sisa Arus Kas Riil (Net Cashflow)</td>
                    <td className="py-2 px-3 text-right text-slate-900 text-sm">{money(netCashflow)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 2. Rekap Pengeluaran per Kategori */}
            <div className="mb-4">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-1.5 border-b border-slate-300 pb-1">
                2. Rekapitulasi Pengeluaran per Kategori Pos
              </h2>
              <table className="w-full text-xs border border-slate-300 border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-bold text-slate-800">
                    <th className="py-1.5 px-3 w-10 text-center">No</th>
                    <th className="py-1.5 px-3">Kategori Kebutuhan</th>
                    <th className="py-1.5 px-3 text-center">Porsi (%)</th>
                    <th className="py-1.5 px-3 text-right">Subtotal Pengeluaran</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(
                    (data.transactions || [])
                      .filter(t => t.type === 'expense')
                      .reduce((acc, t) => ({ ...acc, [t.category]: (acc[t.category] || 0) + t.amount }), {})
                  ).map(([cat, amount], idx) => {
                    const percentage = totals.expense ? Math.round((amount / totals.expense) * 100) : 0;
                    return (
                      <tr key={cat} className="border-b border-slate-200">
                        <td className="py-1.5 px-3 text-center text-slate-500">{idx + 1}</td>
                        <td className="py-1.5 px-3 font-semibold text-slate-800">{cat}</td>
                        <td className="py-1.5 px-3 text-center text-slate-600 font-medium">{percentage}%</td>
                        <td className="py-1.5 px-3 text-right font-bold text-slate-900">{money(amount)}</td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                    <td colSpan={3} className="py-2 px-3 text-right text-slate-800">Total Pengeluaran Tercatat:</td>
                    <td className="py-2 px-3 text-right text-rose-700 font-bold">{money(totals.expense)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 3. Tabel Buku Besar Seluruh Mutasi Transaksi */}
            <div className="mb-4">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-1.5 border-b border-slate-300 pb-1">
                3. Buku Besar Mutasi Transaksi Lengkap
              </h2>
              <table className="w-full text-[11px] border border-slate-300 border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left font-bold text-slate-800">
                    <th className="py-1.5 px-2 text-center w-8">No</th>
                    <th className="py-1.5 px-2 w-20">Tanggal</th>
                    <th className="py-1.5 px-3">Judul Transaksi</th>
                    <th className="py-1.5 px-2">Kategori</th>
                    <th className="py-1.5 px-2">Akun Dompet</th>
                    <th className="py-1.5 px-2 text-center">Tipe</th>
                    <th className="py-1.5 px-3 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  {[...(data.transactions || [])]
                    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                    .map((t, idx) => {
                      const isInc = t.type === 'income';
                      return (
                        <tr key={t.id || idx} className="border-b border-slate-200">
                          <td className="py-1.5 px-2 text-center text-slate-500">{idx + 1}</td>
                          <td className="py-1.5 px-2 text-slate-700 whitespace-nowrap">{t.date}</td>
                          <td className="py-1.5 px-3 font-semibold text-slate-900">{t.title}</td>
                          <td className="py-1.5 px-2 text-slate-700">{t.category}</td>
                          <td className="py-1.5 px-2 text-slate-600">{t.wallet}</td>
                          <td className="py-1.5 px-2 text-center">
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              isInc ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {isInc ? 'Masuk' : 'Keluar'}
                            </span>
                          </td>
                          <td className={`py-1.5 px-3 text-right font-bold ${isInc ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {isInc ? `+${money(t.amount)}` : `-${money(t.amount)}`}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Footer Struk / Verifikasi Pengesahan */}
            <div className="mt-6 border-t-2 border-dashed border-slate-400 pt-3 flex items-start justify-between text-[10px] text-slate-600">
              <div>
                <p className="font-bold text-slate-900">FinTrack Personal Financial Management</p>
                <p className="text-slate-500 mt-0.5">Dokumen rekapitulasi sah ini dicetak otomatis secara real-time.</p>
                <p className="text-slate-500">Kerahasiaan data finansial dilindungi oleh sistem pengguna.</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-800">Mengetahui / Penanggung Jawab,</p>
                <div className="h-10"></div>
                <p className="font-bold text-slate-900 underline">({user?.name || 'Yoga May Suhendra'})</p>
                <p className="text-slate-500 text-[9px]">Pemilik Portofolio Keuangan</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ⚙️ PENGATURAN */}
      {active === 'Pengaturan' && (
        <div className="space-y-6">
          {/* Signature Blue Mesh Hero Banner */}
          <div
            className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10 text-white shadow-2xl transition-all duration-500 hover:shadow-blue-900/30"
            style={blueGradientStyle}
          >
            <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-900/40 blur-3xl animate-pulse" style={{ animationDuration: '6s' }} />
            <div className="pointer-events-none absolute top-1/3 -right-16 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl animate-pulse" style={{ animationDuration: '8s' }} />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/20 transition-all hover:bg-white/25 shadow-sm cursor-default">
                <span>Konfigurasi & Penyimpanan Data</span>
                <Sparkles size={13} className="text-amber-300 animate-spin" style={{ animationDuration: '10s' }} />
              </div>

              <button
                onClick={handleLoadDemoData}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#1d36b8] shadow-lg shadow-black/15 transition-all duration-300 hover:bg-blue-50 hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Database size={15} />
                <span>Isi Data Contoh Sekarang</span>
              </button>
            </div>

            {/* Hero Title & Dynamic Insight */}
            <div className="relative z-10 mt-6 max-w-xl">
              <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white leading-tight transition-transform duration-300">
                Pengaturan Sistem & Data
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed min-h-[38px] transition-all duration-500 ease-in-out">
                {settingsMetricCards[settingsActiveCard].insight}
              </p>
            </div>

            {/* 3 Metric Cards: Gaya & Efek Transisi Sama Persis dengan Dashboard */}
            <div className="relative z-10 mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {settingsMetricCards.map((card, idx) => {
                const isActive = settingsActiveCard === idx;
                const CardIcon = card.icon;

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSettingsActiveCard(idx)}
                    className={`flex flex-col justify-between rounded-2xl p-5 text-left min-h-[145px] transition-all duration-500 ease-out cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-2xl -translate-y-2 scale-[1.03] ring-2 ring-white/60'
                        : 'bg-white/15 text-white backdrop-blur-md border border-white/20 hover:bg-white/25 hover:-translate-y-0.5 hover:shadow-xl'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/90'
                        }`}
                      >
                        {card.label}
                      </span>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-all duration-500 ${
                          isActive
                            ? 'bg-[#1e40af] text-white scale-110'
                            : 'bg-white/20 text-white'
                        }`}
                      >
                        <CardIcon size={16} />
                      </div>
                    </div>

                    <div className="mt-4">
                      <p
                        className={`text-xl sm:text-2xl font-bold tracking-tight transition-colors duration-300 ${
                          isActive ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {card.value}
                      </p>
                      <p
                        className={`mt-1 text-[11px] font-medium transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/80'
                        }`}
                      >
                        {card.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigasi Sub-Tab Pengaturan Kompleks */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/[0.08]">
            {[
              { id: 'profil', label: 'Profil & Akun', icon: User },
              { id: 'preferensi', label: 'Preferensi Finansial', icon: SlidersHorizontal },
              { id: 'keamanan', label: 'Keamanan & Privasi', icon: ShieldCheck },
              { id: 'notifikasi', label: 'Notifikasi & Peringatan', icon: Bell },
              { id: 'integrasi', label: 'Integrasi API Server', icon: Server },
              { id: 'data', label: 'Cadangan & Pemulihan', icon: Database },
            ].map(tab => {
              const isTabActive = settingsTab === tab.id;
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSettingsTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 whitespace-nowrap cursor-pointer ${
                    isTabActive
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-[1.02]'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <TabIcon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: 👤 PROFIL & AKUN */}
          {settingsTab === 'profil' && (
            <div className="page-enter grid gap-6 md:grid-cols-2">
              {/* Form Profil Pengguna */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-5 shadow-xl">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-base shadow-md">
                      {profileForm.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                        <span>{profileForm.name}</span>
                        <CheckCircle2 size={14} className="text-emerald-400" />
                      </h3>
                      <p className="text-[11px] text-slate-400">{profileForm.role}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-400">
                    Aktif
                  </span>
                </div>

                {profileSuccessMsg && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2 animate-fade-in">
                    <CheckCircle2 size={16} />
                    <span>Profil berhasil disimpan ke penyimpanan lokal!</span>
                  </div>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Nama Lengkap</label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Alamat Email</label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-slate-400 block mb-1 font-semibold">No. Telepon / WA</label>
                      <input
                        type="text"
                        value={profileForm.phone}
                        onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                        className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1 font-semibold">Profesi / Jabatan</label>
                      <input
                        type="text"
                        value={profileForm.role}
                        onChange={e => setProfileForm({ ...profileForm, role: e.target.value })}
                        className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Bio / Catatan Keuangan</label>
                    <textarea
                      rows={2}
                      value={profileForm.bio}
                      onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                  >
                    Simpan Perubahan Profil
                  </button>
                </form>
              </div>

              {/* Form Keamanan Kata Sandi */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-5 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    <Lock size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Kata Sandi & Kredensial</h3>
                    <p className="text-[11px] text-slate-400">Atur PIN otentikasi login FinTrack</p>
                  </div>
                </div>

                {passwordMsg && (
                  <div className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
                    passwordMsg.includes('cocok') 
                      ? 'border-rose-500/30 bg-rose-500/10 text-rose-300' 
                      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  }`}>
                    <AlertCircle size={15} />
                    <span>{passwordMsg}</span>
                  </div>
                )}

                <form onSubmit={handleUpdatePassword} className="space-y-3.5 text-xs">
                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Kata Sandi Saat Ini</label>
                    <input
                      type="password"
                      value={passwordForm.old}
                      onChange={e => setPasswordForm({ ...passwordForm, old: e.target.value })}
                      placeholder="••••••••••••"
                      className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Kata Sandi Baru</label>
                    <input
                      type="password"
                      value={passwordForm.newPass}
                      onChange={e => setPasswordForm({ ...passwordForm, newPass: e.target.value })}
                      placeholder="Minimal 8 karakter unik"
                      className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Konfirmasi Kata Sandi Baru</label>
                    <input
                      type="password"
                      value={passwordForm.confirm}
                      onChange={e => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                      placeholder="Ketik ulang kata sandi baru"
                      className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 text-[11px] text-slate-400 space-y-1">
                    <p className="font-semibold text-slate-300">Standar Keamanan:</p>
                    <p className="flex items-center gap-1.5"><Check size={12} className="text-emerald-400" /> Minimal 8 karakter kombinasi</p>
                    <p className="flex items-center gap-1.5"><Check size={12} className="text-emerald-400" /> Enkripsi SHA-256 client-side</p>
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-slate-800 border border-white/10 py-2.5 text-xs font-bold text-white hover:bg-slate-700 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                  >
                    Perbarui Kata Sandi
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 2: 💳 PREFERENSI FINANSIAL */}
          {settingsTab === 'preferensi' && (
            <div className="page-enter grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-5 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                    <DollarSign size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Mata Uang & Format Angka</h3>
                    <p className="text-[11px] text-slate-400">Penyajian nominal portofolio</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="text-slate-400 block mb-2 font-semibold">Mata Uang Utama</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { code: 'IDR', sym: 'Rp', name: 'Rupiah' },
                        { code: 'USD', sym: '$', name: 'US Dollar' },
                        { code: 'EUR', sym: '€', name: 'Euro' },
                        { code: 'SGD', sym: 'S$', name: 'SG Dollar' },
                      ].map(curr => (
                        <button
                          key={curr.code}
                          type="button"
                          onClick={() => setCurrency(curr.code)}
                          className={`p-2.5 rounded-xl border text-center transition-all ${
                            currency === curr.code
                              ? 'border-blue-500 bg-blue-600/20 text-white font-bold ring-2 ring-blue-500/30'
                              : 'border-white/10 bg-[#070f1e] text-slate-400 hover:text-white'
                          }`}
                        >
                          <span className="block text-sm font-bold">{curr.code}</span>
                          <span className="text-[10px] text-slate-400">{curr.sym} - {curr.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1.5 font-semibold">Hari Siklus Gajian (Payday)</label>
                    <select
                      value={paydayCycle}
                      onChange={e => setPaydayCycle(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    >
                      <option value="1" className="bg-[#0c152a] text-white">Tanggal 1 (Awal Bulan Kalender)</option>
                      <option value="25" className="bg-[#0c152a] text-white">Tanggal 25 (Gajian Korporat / Swasta)</option>
                      <option value="28" className="bg-[#0c152a] text-white">Tanggal 28 (Akhir Bulan Finansial)</option>
                    </select>
                    <p className="text-[10px] text-slate-500 mt-1">Perhitungan kuota limit anggaran disesuaikan dari tanggal siklus ini.</p>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1.5 font-semibold">Format Pemisah Ribuan</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNumberFormat('id-ID')}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          numberFormat === 'id-ID'
                            ? 'border-blue-500 bg-blue-600/20 text-white font-bold'
                            : 'border-white/10 bg-[#070f1e] text-slate-400'
                        }`}
                      >
                        <span className="block font-bold">Titik (IDR)</span>
                        <span className="text-[10px] text-slate-400">Contoh: Rp 15.500.000</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNumberFormat('en-US')}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          numberFormat === 'en-US'
                            ? 'border-blue-500 bg-blue-600/20 text-white font-bold'
                            : 'border-white/10 bg-[#070f1e] text-slate-400'
                        }`}
                      >
                        <span className="block font-bold">Koma (US)</span>
                        <span className="text-[10px] text-slate-400">Contoh: $ 15,500,000</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rule 50/30/20 Budget Allocator */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-5 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
                    <PieChart size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Kalkulator Alokasi (Metode 50/30/20)</h3>
                    <p className="text-[11px] text-slate-400">Formula pembagian pendapatan bulanan</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  {/* Visual Bar */}
                  <div>
                    <div className="flex justify-between text-[11px] mb-1.5 font-bold">
                      <span className="text-blue-400">Kebutuhan ({ratioNeeds}%)</span>
                      <span className="text-amber-400">Keinginan ({ratioWants}%)</span>
                      <span className="text-emerald-400">Tabungan ({ratioSavings}%)</span>
                    </div>
                    <div className="h-3 w-full rounded-full overflow-hidden flex bg-white/10">
                      <div style={{ width: `${ratioNeeds}%` }} className="bg-blue-500 transition-all duration-300" />
                      <div style={{ width: `${ratioWants}%` }} className="bg-amber-400 transition-all duration-300" />
                      <div style={{ width: `${ratioSavings}%` }} className="bg-emerald-500 transition-all duration-300" />
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <div>
                      <div className="flex justify-between text-slate-300 mb-1">
                        <span>Kebutuhan Pokok (Needs)</span>
                        <span className="font-bold text-blue-400">{ratioNeeds}% ({money(totals.income * (ratioNeeds / 100))})</span>
                      </div>
                      <input
                        type="range"
                        min="20"
                        max="70"
                        value={ratioNeeds}
                        onChange={e => setRatioNeeds(Number(e.target.value))}
                        className="w-full accent-blue-500 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-300 mb-1">
                        <span>Keinginan & Lifestyle (Wants)</span>
                        <span className="font-bold text-amber-400">{ratioWants}% ({money(totals.income * (ratioWants / 100))})</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="50"
                        value={ratioWants}
                        onChange={e => setRatioWants(Number(e.target.value))}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-300 mb-1">
                        <span>Investasi & Dana Darurat (Savings)</span>
                        <span className="font-bold text-emerald-400">{ratioSavings}% ({money(totals.income * (ratioSavings / 100))})</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="50"
                        value={ratioSavings}
                        onChange={e => setRatioSavings(Number(e.target.value))}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: 🛡️ KEAMANAN & PRIVASI */}
          {settingsTab === 'keamanan' && (
            <div className="page-enter grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/30">
                    <Shield size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Privasi Tampilan & Kunci Sesi</h3>
                    <p className="text-[11px] text-slate-400">Proteksi kerahasiaan nominal</p>
                  </div>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070f1e] p-3.5">
                    <div>
                      <span className="font-semibold text-white block">Mode Privasi Saldo (Privacy Mode)</span>
                      <span className="text-[10px] text-slate-400">Sensor saldo dengan karakter bintang (••••••)</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={privacyMode}
                      onChange={e => setPrivacyMode(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070f1e] p-3.5">
                    <div>
                      <span className="font-semibold text-white block">Kunci Sesi Otomatis (Auto-Lock)</span>
                      <span className="text-[10px] text-slate-400">Kunci otomatis saat jendela aplikasi tidak aktif</span>
                    </div>
                    <select
                      value={sessionTimeout}
                      onChange={e => setSessionTimeout(e.target.value)}
                      className="rounded-lg border border-white/10 bg-[#0c152a] px-2.5 py-1 text-xs text-white"
                    >
                      <option value="5">5 Menit</option>
                      <option value="15">15 Menit</option>
                      <option value="30">30 Menit</option>
                      <option value="never">Nonaktif</option>
                    </select>
                  </div>

                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-[11px] text-emerald-300 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <ShieldCheck size={16} /> Enkripsi Client-Side
                    </span>
                    <span className="font-bold">AES-256 Enabled</span>
                  </div>
                </div>
              </div>

              {/* Sesi Login Aktif */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/30">
                    <Laptop size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Daftar Sesi Perangkat Aktif</h3>
                    <p className="text-[11px] text-slate-400">Monitoring aksesibilitas akun Anda</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070f1e] p-3">
                    <div className="flex items-center gap-3">
                      <Laptop size={18} className="text-blue-400" />
                      <div>
                        <p className="font-bold text-white">Google Chrome (Windows 11)</p>
                        <p className="text-[10px] text-slate-400">IP: 127.0.0.1 • Jakarta, Indonesia</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                      Sesi Ini
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070f1e] p-3 opacity-70">
                    <div className="flex items-center gap-3">
                      <Smartphone size={18} className="text-slate-400" />
                      <div>
                        <p className="font-semibold text-white">FinTrack Mobile App (Android 14)</p>
                        <p className="text-[10px] text-slate-400">Terakhir aktif: Kemarin 19:42 WIB</p>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500">Tersimpan</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => alert('Sesi pada perangkat lain berhasil diputuskan.')}
                    className="w-full rounded-xl border border-white/10 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5 transition-all cursor-pointer"
                  >
                    Putuskan Sesi di Perangkat Lain
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: 🔔 NOTIFIKASI & PERINGATAN */}
          {settingsTab === 'notifikasi' && (
            <div className="page-enter grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    <Bell size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Peringatan Kuota Anggaran</h3>
                    <p className="text-[11px] text-slate-400">Kontrol preventif pengeluaran</p>
                  </div>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070f1e] p-3.5">
                    <div>
                      <span className="font-semibold text-white block">Peringatan Kuota &gt;80%</span>
                      <span className="text-[10px] text-slate-400">Beri alert saat belanja mendekati batas plafon</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifyBudget80}
                      onChange={e => setNotifyBudget80(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070f1e] p-3.5">
                    <div>
                      <span className="font-semibold text-white block">Peringatan Saldo Kritis</span>
                      <span className="text-[10px] text-slate-400">Alert saat total kas &lt; Rp 500.000</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifyLowBalance}
                      onChange={e => setNotifyLowBalance(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
                    <Activity size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Jadwal & Pengingat Rutin</h3>
                    <p className="text-[11px] text-slate-400">Kebiasaan mencatat harian</p>
                  </div>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070f1e] p-3.5">
                    <div>
                      <span className="font-semibold text-white block">Pengingat Catat Harian (20:00 WIB)</span>
                      <span className="text-[10px] text-slate-400">Notifikasi malam untuk input pengeluaran</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifyDailyReminder}
                      onChange={e => setNotifyDailyReminder(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070f1e] p-3.5">
                    <div>
                      <span className="font-semibold text-white block">Rekapitulasi Kas Mingguan</span>
                      <span className="text-[10px] text-slate-400">Rangkuman pengeluaran setiap Minggu malam</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifyWeeklyReport}
                      onChange={e => setNotifyWeeklyReport(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ⚡ INTEGRASI API SERVER */}
          {settingsTab === 'integrasi' && (
            <div className="page-enter grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-600/20 text-sky-400 border border-sky-500/30">
                    <Server size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Koneksi Backend Laravel REST API</h3>
                    <p className="text-[11px] text-slate-400">Penyimpanan live server UAS</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070f1e] p-3.5">
                    <div>
                      <span className="font-semibold text-white block">Aktifkan API Laravel Backend</span>
                      <span className="text-[10px] text-slate-400">Sinkronkan ke endpoint REST UAS</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={useBackend}
                      onChange={e => {
                        setUseBackend(e.target.checked);
                        alert(e.target.checked ? 'Mode REST API Laravel diaktifkan.' : 'Mode LocalStorage aktif.');
                      }}
                      className="h-4 w-4 rounded border-white/20 bg-transparent text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <span className="text-slate-400 block mb-1 font-semibold">URL Endpoint API</span>
                    <input
                      type="text"
                      value={apiEndpoint}
                      onChange={e => setApiEndpoint(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={handleTestPing}
                      disabled={pingStatus === 'testing'}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Zap size={14} className={pingStatus === 'testing' ? 'animate-spin' : ''} />
                      <span>{pingStatus === 'testing' ? 'Menguji Ping...' : 'Uji Koneksi Server'}</span>
                    </button>

                    {pingStatus === 'online' && (
                      <span className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs animate-fade-in">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        Online ({pingLatency}ms)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Personal Access Token */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                    <Key size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Personal Access Token (API Key)</h3>
                    <p className="text-[11px] text-slate-400">Otorisasi Bearer Token</p>
                  </div>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="text-slate-400 block mb-1 font-semibold">Bearer Token Rahasia</label>
                    <div className="relative flex items-center">
                      <input
                        type="password"
                        value={apiToken}
                        readOnly
                        className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-4 pr-24 py-2.5 font-mono text-xs text-slate-300"
                      />
                      <button
                        type="button"
                        onClick={handleCopyToken}
                        className="absolute right-2 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] hover:bg-blue-700 transition-all cursor-pointer"
                      >
                        {tokenCopied ? 'Tersalin!' : 'Salin'}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3 text-[11px] text-slate-400 space-y-1.5">
                    <p className="font-semibold text-slate-200">Hak Akses Token:</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {['transactions:read', 'transactions:write', 'wallets:manage', 'budgets:sync'].map(scope => (
                        <span key={scope} className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-mono text-blue-200">
                          {scope}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRegenerateToken}
                    className="w-full rounded-xl border border-white/10 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5 transition-all cursor-pointer"
                  >
                    Regenerate Token Baru
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: 📦 CADANGAN & PEMULIHAN */}
          {settingsTab === 'data' && (
            <div className="page-enter space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                {/* Ekspor JSON */}
                <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-4 shadow-xl">
                  <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
                      <Download size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">Ekspor Cadangan Data (JSON)</h3>
                      <p className="text-[11px] text-slate-400">Unduh seluruh riwayat transaksi & dompet</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    Amankan seluruh dataset keuangan Anda ke file format JSON standar. File ini dapat Anda simpan secara lokal atau dipulihkan kembali kapan saja.
                  </p>

                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700 active:scale-95 transition-all cursor-pointer"
                  >
                    <Download size={15} />
                    <span>Unduh File Cadangan JSON</span>
                  </button>
                </div>

                {/* Impor JSON */}
                <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl space-y-4 shadow-xl">
                  <div className="flex items-center gap-3 border-b border-white/[0.06] pb-4">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
                      <Upload size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">Pulihkan Data dari Cadangan</h3>
                      <p className="text-[11px] text-slate-400">Restore dataset dari file JSON</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    Pilih file JSON backup FinTrack yang telah Anda unduh sebelumnya untuk mengembalikan seluruh transaksi, rekening dompet, dan pos anggaran.
                  </p>

                  <label className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/5 py-3 text-xs font-bold text-slate-300 hover:bg-white/10 hover:border-blue-400 hover:text-white transition-all cursor-pointer">
                    <Upload size={15} />
                    <span>Pilih & Unggah File Backup JSON</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportBackup}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Data Demo & Zona Berbahaya */}
              <div className="rounded-3xl border border-rose-500/25 bg-rose-500/5 p-6 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <RefreshCw size={17} className="text-rose-400" /> Zona Berbahaya: Reset Data Aplikasi
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Hapus seluruh riwayat transaksi, dompet bank kustom, dan kembalikan portofolio ke pengaturan awal pabrik.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetData}
                  className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-600/25 hover:bg-rose-700 hover:scale-105 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
                >
                  Reset Seluruh Data Sekarang
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ❓ BANTUAN */}
      {active === 'Bantuan' && (
        <div className="space-y-6">
          {/* Signature Blue Mesh Hero Banner */}
          <div
            className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10 text-white shadow-2xl transition-all duration-500 hover:shadow-blue-900/30"
            style={blueGradientStyle}
          >
            <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-900/40 blur-3xl animate-pulse" style={{ animationDuration: '6s' }} />
            <div className="pointer-events-none absolute top-1/3 -right-16 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl animate-pulse" style={{ animationDuration: '8s' }} />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/20 transition-all hover:bg-white/25 shadow-sm cursor-default">
                <span>Pusat Panduan & FAQ Sistem</span>
                <Sparkles size={13} className="text-amber-300 animate-spin" style={{ animationDuration: '10s' }} />
              </div>
            </div>

            {/* Hero Title & Dynamic Insight */}
            <div className="relative z-10 mt-6 max-w-xl">
              <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white leading-tight transition-transform duration-300">
                Pusat Bantuan & Status Sistem
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed min-h-[38px] transition-all duration-500 ease-in-out">
                {helpMetricCards[helpActiveCard].insight}
              </p>
            </div>

            {/* 3 Metric Cards: Gaya & Efek Transisi Sama Persis dengan Dashboard */}
            <div className="relative z-10 mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {helpMetricCards.map((card, idx) => {
                const isActive = helpActiveCard === idx;
                const CardIcon = card.icon;

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setHelpActiveCard(idx)}
                    className={`flex flex-col justify-between rounded-2xl p-5 text-left min-h-[145px] transition-all duration-500 ease-out cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-2xl -translate-y-2 scale-[1.03] ring-2 ring-white/60'
                        : 'bg-white/15 text-white backdrop-blur-md border border-white/20 hover:bg-white/25 hover:-translate-y-0.5 hover:shadow-xl'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/90'
                        }`}
                      >
                        {card.label}
                      </span>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md transition-all duration-500 ${
                          isActive
                            ? 'bg-[#1e40af] text-white scale-110'
                            : 'bg-white/20 text-white'
                        }`}
                      >
                        <CardIcon size={16} />
                      </div>
                    </div>

                    <div className="mt-4">
                      <p
                        className={`text-xl sm:text-2xl font-bold tracking-tight transition-colors duration-300 ${
                          isActive ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {card.value}
                      </p>
                      <p
                        className={`mt-1 text-[11px] font-medium transition-colors duration-300 ${
                          isActive ? 'text-slate-500' : 'text-blue-100/80'
                        }`}
                      >
                        {card.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sub-Navigation Tabs Bantuan */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: 'faq', label: 'Tanya Jawab (FAQ)', icon: BookOpen },
              { id: 'panduan', label: 'Panduan Alur Sistem', icon: Compass },
              { id: 'asisten', label: 'Asisten Virtual AI', icon: Bot },
              { id: 'tiket', label: 'Tiket & Pengaduan', icon: Headphones },
              { id: 'status', label: 'Status & Diagnostik', icon: Activity },
              { id: 'kontak', label: 'Kontak & Unduhan', icon: Download },
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isCurrent = helpTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHelpTab(tab.id)}
                  className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 ring-1 ring-blue-400'
                      : 'bg-[#0c152a] text-slate-400 border border-white/[0.08] hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <TabIcon size={14} className={isCurrent ? 'text-white' : 'text-slate-400'} />
                  <span>{tab.label}</span>
                  {tab.id === 'tiket' && tickets.some(t => t.status === 'Diproses') && (
                    <span className="flex h-2 w-2 rounded-full bg-amber-400 animate-ping" />
                  )}
                </button>
              );
            })}
          </div>

          {/* TAB 1: FAQ & TANYA JAWAB */}
          {helpTab === 'faq' && (
            <div className="space-y-4">
              {/* Search & Categories Filter */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-5 backdrop-blur-xl shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                  <div className="relative w-full sm:w-96">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari solusi kendala transaksi, dompet, cetak..."
                      value={helpSearch}
                      onChange={(e) => setHelpSearch(e.target.value)}
                      className="w-full rounded-2xl border border-white/10 bg-[#070f1e] py-2.5 pl-10 pr-4 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none transition-all"
                    />
                    {helpSearch && (
                      <button
                        type="button"
                        onClick={() => setHelpSearch('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none pb-1">
                    {[
                      { id: 'all', label: 'Semua Kategori' },
                      { id: 'Transaksi', label: 'Transaksi' },
                      { id: 'Dompet', label: 'Dompet' },
                      { id: 'Anggaran', label: 'Anggaran' },
                      { id: 'Keamanan', label: 'Keamanan' },
                      { id: 'Laporan', label: 'Laporan' },
                    ].map(cat => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setHelpFaqCategory(cat.id)}
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                          helpFaqCategory === cat.id
                            ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40'
                            : 'bg-[#070f1e] text-slate-400 border border-white/[0.06] hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Accordion FAQ Items */}
              <div className="space-y-3">
                {[
                  {
                    id: 'faq-1',
                    category: 'Transaksi',
                    q: 'Bagaimana cara mencatat mutasi pemasukan dan pengeluaran baru?',
                    a: 'Klik tombol "+ Catat Transaksi" di navigasi atas atau tombol "+ Tambah Transaksi" di menu Transaksi. Pilih jenis arus kas (Pemasukan atau Pengeluaran), masukkan nominal angka, tentukan tanggal, pilih dompet rekening penampung (misal: BCA Utama, Mandiri, GoPay, OVO), dan pilih kategori pos anggaran yang sesuai.',
                  },
                  {
                    id: 'faq-2',
                    category: 'Transaksi',
                    q: 'Apakah transaksi yang salah input bisa diubah atau dihapus?',
                    a: 'Bisa. Pada tabel riwayat di halaman Transaksi, klik ikon pensil untuk mengubah data nominal/kategori, atau klik ikon tempat sampah merah untuk menghapus transaksi. Saldo dompet yang bersangkutan akan langsung terkoreksi secara instan.',
                  },
                  {
                    id: 'faq-3',
                    category: 'Dompet',
                    q: 'Bagaimana cara menambahkan rekening bank atau dompet digital (e-Wallet)?',
                    a: 'Buka menu "Dompet" di panel navigasi kiri, lalu klik tombol "+ Tambah Dompet Baru". Masukkan nama akun (contoh: BCA Utama, Mandiri Prioritas, GoPay, OVO), pilih tipe dompet (Bank Transfer, E-Wallet, atau Kas Tunai), nomor rekening/HP, serta saldo awal Anda. Kartu dompet akan langsung tampil dengan logo bank otomatis.',
                  },
                  {
                    id: 'faq-4',
                    category: 'Anggaran',
                    q: 'Bagaimana sistem peringatan kuota batas anggaran bekerja?',
                    a: 'Di menu "Anggaran", Anda dapat menentukan batas pengeluaran bulanan per kategori (misal: Belanja Rp 1.500.000, Makanan Rp 800.000). FinTrack akan menghitung akumulasi pengeluaran kategori tersebut secara otomatis. Bar progres akan berubah dari Biru (Aman < 80%) menjadi Kuning Peringatan (>= 80%) dan Merah Penuh jika telah melampaui limit.',
                  },
                  {
                    id: 'faq-5',
                    category: 'Keamanan',
                    q: 'Bagaimana cara menyamarkan / menyensor saldo saat di tempat umum?',
                    a: 'Buka menu "Pengaturan" -> pilih tab "Keamanan & Privasi" -> aktifkan opsi "Mode Privasi (Sensor Saldo)". Seluruh nominal total saldo, ringkasan arus kas, dan saldo kartu dompet akan disamarkan menjadi tanda bintang (••••••••) demi kenyamanan privasi Anda.',
                  },
                  {
                    id: 'faq-6',
                    category: 'Laporan',
                    q: 'Bagaimana cara mencetak struk audit atau mengekspor laporan ke format PDF?',
                    a: 'Buka menu "Laporan", periksa ringkasan mutasi dan buku besar audit, lalu klik tombol "Cetak / Ekspor Laporan" di pojok kanan atas. Dialog cetak peramban akan langsung memunculkan preview lembar struk resmi tanpa watermark hitam yang siap di-print ke kertas fisik atau disimpan sebagai dokumen PDF.',
                  },
                  {
                    id: 'faq-7',
                    category: 'Keamanan',
                    q: 'Di mana seluruh data transaksi saya disimpan, dan apakah aman?',
                    a: 'Seluruh riwayat finansial Anda diproses menggunakan enkripsi lokal berbasis LocalStorage di peramban browser perangkat Anda tanpa dikirim ke server pihak ketiga manapun. Anda dapat mengekspor seluruh basis data ke file JSON cadangan kapan saja melalui menu Pengaturan -> Cadangan & Pemulihan.',
                  },
                  {
                    id: 'faq-8',
                    category: 'Anggaran',
                    q: 'Bagaimana cara melacak target tabungan (Goals) hingga tercapai?',
                    a: 'Masuk ke menu "Target Tabungan", klik tombol "+ Buat Target Baru". Tentukan nama tujuan (misal: "Dana Darurat 6 Bulan" atau "DP Rumah"), target nominal, dan jumlah yang sudah terkumpul saat ini. FinTrack akan menampilkan persentase progres dan kalkulasi sisa kekurangan dana.',
                  },
                ]
                  .filter(item => {
                    const matchCategory = helpFaqCategory === 'all' || item.category === helpFaqCategory;
                    const matchSearch = !helpSearch || 
                      item.q.toLowerCase().includes(helpSearch.toLowerCase()) || 
                      item.a.toLowerCase().includes(helpSearch.toLowerCase());
                    return matchCategory && matchSearch;
                  })
                  .map((faq, i) => {
                    const isOpen = openFaq === faq.id;
                    const feedback = faqFeedback[faq.id];
                    return (
                      <div
                        key={faq.id}
                        className="rounded-2xl border border-white/10 bg-[#0c152a]/80 backdrop-blur-md overflow-hidden transition-all duration-300 hover:border-blue-500/30"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                          className="flex w-full items-center justify-between p-4 sm:p-5 text-left text-xs sm:text-sm font-bold text-white hover:text-blue-300 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 pr-2">
                            <span className="rounded-lg bg-blue-500/20 px-2 py-0.5 text-[10px] font-bold text-blue-300 border border-blue-500/30 whitespace-nowrap">
                              {faq.category}
                            </span>
                            <span className="leading-snug">{faq.q}</span>
                          </div>
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/5 text-slate-400">
                            {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-5 pb-5 pt-1 text-xs text-slate-300 leading-relaxed border-t border-white/[0.06] bg-[#070f1e]/60 space-y-3">
                            <p className="pt-2">{faq.a}</p>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-slate-400">Apakah jawaban ini membantu?</span>
                                {feedback ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                                    <CheckCircle2 size={13} /> Terima kasih atas tanggapan Anda!
                                  </span>
                                ) : (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleFeedbackFaq(faq.id, 'yes')}
                                      className="flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-emerald-500/20 hover:text-emerald-300 transition-all cursor-pointer"
                                    >
                                      <ThumbsUp size={12} /> Ya
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleFeedbackFaq(faq.id, 'no')}
                                      className="flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-rose-500/20 hover:text-rose-300 transition-all cursor-pointer"
                                    >
                                      <ThumbsDown size={12} /> Tidak
                                    </button>
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(window.location.href);
                                  alert('Tautan panduan disalin ke clipboard!');
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400 hover:text-blue-300 transition-colors cursor-pointer"
                              >
                                <Copy size={12} /> Salin Solusi
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* TAB 2: PANDUAN ALUR SISTEM */}
          {helpTab === 'panduan' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Topics List */}
              <div className="lg:col-span-4 space-y-2.5">
                {[
                  {
                    id: 'cashflow',
                    title: 'Manajemen Multi-Dompet & Arus Kas',
                    tag: 'Panduan Dasar',
                    targetPage: 'Dompet',
                    actionLabel: 'Buka Halaman Dompet',
                    steps: [
                      { no: '01', title: 'Daftarkan Akun & Rekening Anda', desc: 'Buka menu Dompet, tambahkan rekening bank (BCA, Mandiri) atau e-wallet (GoPay, OVO) dengan saldo awal terkini.' },
                      { no: '02', title: 'Catat Mutasi Harian', desc: 'Setiap kali menerima pemasukan gaji atau pengeluaran belanja, klik "+ Catat Transaksi" dan arahkan ke dompet tujuan.' },
                      { no: '03', title: 'Pantau Saldo Bersih & Tren Mutasi', desc: 'Periksa Dashboard utama untuk melihat pergerakan arus kas harian dan komposisi pengeluaran terbesar Anda.' },
                    ],
                  },
                  {
                    id: 'budgeting',
                    title: 'Menerapkan Pola Anggaran 50/30/20',
                    tag: 'Strategi Finansial',
                    targetPage: 'Anggaran',
                    actionLabel: 'Buka Halaman Anggaran',
                    steps: [
                      { no: '01', title: 'Sesuaikan Rasio di Pengaturan', desc: 'Buka tab Preferensi Finansial di Pengaturan dan sesuaikan slider alokasi 50% Kebutuhan, 30% Keinginan, 20% Tabungan.' },
                      { no: '02', title: 'Kunci Batas Kuota Kategori', desc: 'Masuk ke menu Anggaran, tentukan limit bulanan untuk pos belanja, makanan, tagihan, dan transportasi.' },
                      { no: '03', title: 'Evaluasi Peringatan Batas', desc: 'Sistem memberi peringatan visual saat pengeluaran mendekati 80% kuota bulanan agar tidak mengalami defisit.' },
                    ],
                  },
                  {
                    id: 'reporting',
                    title: 'Audit Keuangan & Cetak Struk Resmi',
                    tag: 'Pelaporan & Arsip',
                    targetPage: 'Laporan',
                    actionLabel: 'Buka Halaman Laporan',
                    steps: [
                      { no: '01', title: 'Pilih Rentang Periode Laporan', desc: 'Buka menu Laporan dan tentukan periode transaksi mutasi yang ingin diaudit atau dilaporkan.' },
                      { no: '02', title: 'Verifikasi Rekapitulasi Kas Bersih', desc: 'Pastikan total akumulasi pemasukan, pengeluaran, dan sisa kas riil (net cashflow) telah seimbang.' },
                      { no: '03', title: 'Cetak Dokumen Resmi', desc: 'Klik tombol "Cetak / Ekspor Laporan" di pojok kanan atas, lalu pilih simpan ke format PDF atau cetak ke printer fisik.' },
                    ],
                  },
                  {
                    id: 'security',
                    title: 'Protokol Keamanan & Cadangan JSON',
                    tag: 'Keamanan Data',
                    targetPage: 'Pengaturan',
                    actionLabel: 'Buka Pengaturan Keamanan',
                    steps: [
                      { no: '01', title: 'Nyalakan Mode Privasi & 2FA', desc: 'Buka menu Pengaturan -> Keamanan untuk menyamarkan nominal di tempat umum dan mengaktifkan proteksi ganda.' },
                      { no: '02', title: 'Unduh Cadangan JSON Berkala', desc: 'Masuk ke tab Cadangan & Pemulihan di Pengaturan, lalu klik "Unduh Cadangan JSON" untuk arsip offline mandiri.' },
                      { no: '03', title: 'Pulihkan Data Saat Pindah Device', desc: 'Cukup gunakan fitur "Pulihkan Cadangan" pada peramban baru untuk mengembalikan seluruh mutasi dalam sekejap.' },
                    ],
                  },
                ].map(guide => (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => setActiveGuideId(guide.id)}
                    className={`flex flex-col text-left w-full rounded-2xl p-4 transition-all duration-300 border cursor-pointer ${
                      activeGuideId === guide.id
                        ? 'bg-blue-600/20 border-blue-500/50 shadow-lg text-white'
                        : 'bg-[#0c152a] border-white/[0.08] text-slate-400 hover:text-white hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 mb-1">
                      {guide.tag}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {guide.title}
                    </span>
                  </button>
                ))}
              </div>

              {/* Right Column: Selected Guide Details */}
              <div className="lg:col-span-8">
                {(() => {
                  const currentGuide = [
                    {
                      id: 'cashflow',
                      title: 'Manajemen Multi-Dompet & Arus Kas',
                      tag: 'Panduan Dasar',
                      targetPage: 'Dompet',
                      actionLabel: 'Buka Halaman Dompet',
                      desc: 'Panduan menyeluruh untuk mengatur rekening bank, e-wallet, dan kas tunai agar mutasi tercatat rapi dan saldo selalu sinkron real-time.',
                      steps: [
                        { no: '01', title: 'Daftarkan Akun & Rekening Anda', desc: 'Buka menu Dompet, tambahkan rekening bank (BCA, Mandiri) atau e-wallet (GoPay, OVO) dengan saldo awal terkini.' },
                        { no: '02', title: 'Catat Mutasi Harian', desc: 'Setiap kali menerima pemasukan gaji atau pengeluaran belanja, klik "+ Catat Transaksi" dan arahkan ke dompet tujuan.' },
                        { no: '03', title: 'Pantau Saldo Bersih & Tren Mutasi', desc: 'Periksa Dashboard utama untuk melihat pergerakan arus kas harian dan komposisi pengeluaran terbesar Anda.' },
                      ],
                    },
                    {
                      id: 'budgeting',
                      title: 'Menerapkan Pola Anggaran 50/30/20',
                      tag: 'Strategi Finansial',
                      targetPage: 'Anggaran',
                      actionLabel: 'Buka Halaman Anggaran',
                      desc: 'Strategi perencanaan keuangan modern: 50% alokasi kebutuhan pokok, 30% pengeluaran gaya hidup, dan 20% tabungan masa depan serta dana darurat.',
                      steps: [
                        { no: '01', title: 'Sesuaikan Rasio di Pengaturan', desc: 'Buka tab Preferensi Finansial di Pengaturan dan sesuaikan slider alokasi 50% Kebutuhan, 30% Keinginan, 20% Tabungan.' },
                        { no: '02', title: 'Kunci Batas Kuota Kategori', desc: 'Masuk ke menu Anggaran, tentukan limit bulanan untuk pos belanja, makanan, tagihan, dan transportasi.' },
                        { no: '03', title: 'Evaluasi Peringatan Batas', desc: 'Sistem memberi peringatan visual saat pengeluaran mendekati 80% kuota bulanan agar tidak mengalami defisit.' },
                      ],
                    },
                    {
                      id: 'reporting',
                      title: 'Audit Keuangan & Cetak Struk Resmi',
                      tag: 'Pelaporan & Arsip',
                      targetPage: 'Laporan',
                      actionLabel: 'Buka Halaman Laporan',
                      desc: 'Proses verifikasi buku besar transaksi dan penerbitan lembar struk formal bersih tanpa watermark hitam siap print atau ekspor PDF.',
                      steps: [
                        { no: '01', title: 'Pilih Rentang Periode Laporan', desc: 'Buka menu Laporan dan tentukan periode transaksi mutasi yang ingin diaudit atau dilaporkan.' },
                        { no: '02', title: 'Verifikasi Rekapitulasi Kas Bersih', desc: 'Pastikan total akumulasi pemasukan, pengeluaran, dan sisa kas riil (net cashflow) telah seimbang.' },
                        { no: '03', title: 'Cetak Dokumen Resmi', desc: 'Klik tombol "Cetak / Ekspor Laporan" di pojok kanan atas, lalu pilih simpan ke format PDF atau cetak ke printer fisik.' },
                      ],
                    },
                    {
                      id: 'security',
                      title: 'Protokol Keamanan & Cadangan JSON',
                      tag: 'Keamanan Data',
                      targetPage: 'Pengaturan',
                      actionLabel: 'Buka Pengaturan Keamanan',
                      desc: 'Standardisasi privasi finansial peramban, enkripsi data lokal, pencegahan pengintipan saldo, serta tata cara backup dan restore data mandiri.',
                      steps: [
                        { no: '01', title: 'Nyalakan Mode Privasi & 2FA', desc: 'Buka menu Pengaturan -> Keamanan untuk menyamarkan nominal di tempat umum dan mengaktifkan proteksi ganda.' },
                        { no: '02', title: 'Unduh Cadangan JSON Berkala', desc: 'Masuk ke tab Cadangan & Pemulihan di Pengaturan, lalu klik "Unduh Cadangan JSON" untuk arsip offline mandiri.' },
                        { no: '03', title: 'Pulihkan Data Saat Pindah Device', desc: 'Cukup gunakan fitur "Pulihkan Cadangan" pada peramban baru untuk mengembalikan seluruh mutasi dalam sekejap.' },
                      ],
                    },
                  ].find(g => g.id === activeGuideId) || {
                    title: 'Panduan Alur Sistem FinTrack',
                    desc: 'Pilih topik di samping kiri untuk membaca alur langkah demi langkah.',
                    steps: [],
                  };

                  return (
                    <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 sm:p-8 backdrop-blur-xl shadow-xl space-y-6">
                      <div>
                        <span className="rounded-lg bg-blue-500/20 px-2.5 py-1 text-[11px] font-bold text-blue-300 border border-blue-500/30">
                          {currentGuide.tag}
                        </span>
                        <h2 className="mt-3 text-xl sm:text-2xl font-bold text-white tracking-tight">
                          {currentGuide.title}
                        </h2>
                        <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {currentGuide.desc}
                        </p>
                      </div>

                      <div className="space-y-4 pt-2">
                        {currentGuide.steps.map((st) => (
                          <div
                            key={st.no}
                            className="flex items-start gap-4 rounded-2xl border border-white/5 bg-[#070f1e] p-4 sm:p-5"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 font-extrabold text-sm border border-blue-500/30">
                              {st.no}
                            </div>
                            <div>
                              <h4 className="text-xs sm:text-sm font-bold text-white mb-1">
                                {st.title}
                              </h4>
                              <p className="text-xs text-slate-400 leading-relaxed">
                                {st.desc}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
                        <span className="text-xs text-slate-400">Siap mencoba di sistem Anda?</span>
                        <button
                          type="button"
                          onClick={() => setActive(currentGuide.targetPage)}
                          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          <span>{currentGuide.actionLabel}</span>
                          <ExternalLink size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* TAB 3: ASISTEN VIRTUAL AI */}
          {helpTab === 'asisten' && (
            <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 backdrop-blur-xl shadow-xl overflow-hidden flex flex-col h-[580px]">
              {/* Chat Header */}
              <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#081022] p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30">
                    <Bot size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">FinTrack Virtual AI Assistant</h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/30">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> Online 24/7
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">Asisten pemandu modul transaksi, dompet bank, dan anggaran</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setChatMessages([
                      {
                        id: Date.now(),
                        sender: 'bot',
                        text: 'Percakapan telah direset. Silakan tanyakan hal lain seputar FinTrack!',
                        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                      },
                    ]);
                  }}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                >
                  Reset Obrolan
                </button>
              </div>

              {/* Chat Messages Stream */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {chatMessages.map(msg => {
                  const isBot = msg.sender === 'bot';
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-3 ${isBot ? 'justify-start' : 'justify-end'}`}
                    >
                      {isBot && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
                          <Bot size={16} />
                        </div>
                      )}
                      <div
                        className={`max-w-[85%] sm:max-w-md rounded-2xl p-4 text-xs leading-relaxed shadow-md ${
                          isBot
                            ? 'bg-[#070f1e] text-slate-200 border border-white/10 rounded-tl-sm'
                            : 'bg-blue-600 text-white rounded-tr-sm shadow-blue-600/20'
                        }`}
                      >
                        <p>{msg.text}</p>
                        <span className={`block mt-1.5 text-[10px] text-right ${isBot ? 'text-slate-500' : 'text-blue-200'}`}>
                          {msg.time}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {isBotTyping && (
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
                      <Bot size={16} />
                    </div>
                    <div className="rounded-2xl rounded-tl-sm bg-[#070f1e] border border-white/10 px-4 py-3 text-xs text-slate-400 flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                      <span className="text-[11px] ml-1.5">Asisten sedang menganalisis...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Prompts Suggestions */}
              <div className="border-t border-white/[0.06] bg-[#070f1e]/70 px-4 py-2 flex items-center gap-2 overflow-x-auto scrollbar-none">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Saran:</span>
                {[
                  'Cara catat transaksi baru',
                  'Cetak struk laporan PDF',
                  'Aktifkan sensor saldo privasi',
                  'Metode anggaran 50/30/20',
                  'Cara backup data ke JSON',
                ].map((prompt, pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => handleSendChatMessage(prompt)}
                    className="rounded-full bg-white/5 border border-white/10 px-3 py-1 text-[11px] text-slate-300 hover:bg-blue-600/30 hover:text-blue-300 hover:border-blue-500/40 transition-all whitespace-nowrap cursor-pointer shrink-0"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {/* Chat Input Field */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendChatMessage();
                }}
                className="border-t border-white/[0.08] bg-[#081022] p-3 sm:p-4 flex items-center gap-2"
              >
                <input
                  type="text"
                  placeholder="Ketik pertanyaan seputar FinTrack (contoh: cara tambah dompet BCA)..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 rounded-2xl border border-white/10 bg-[#070f1e] px-4 py-3 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none transition-all"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isBotTyping}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
          )}

          {/* TAB 4: TIKET & PENGADUAN DUKUNGAN */}
          {helpTab === 'tiket' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form Pengajuan Tiket Baru */}
              <div className="lg:col-span-6 rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 sm:p-8 backdrop-blur-xl shadow-xl space-y-5">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Headphones size={18} className="text-blue-400" /> Ajukan Tiket Dukungan Teknis
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Sampaikan kendala sistem atau pertanyaan integrasi. Tim kami akan merespons melalui tiket & email.
                  </p>
                </div>

                {ticketSuccessMsg && (
                  <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    <span>{ticketSuccessMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSendTicket} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Subjek Kendala / Topik</label>
                    <input
                      type="text"
                      placeholder="Contoh: Kesalahan kalkulasi saldo mutasi e-Wallet"
                      value={ticketForm.subject}
                      onChange={(e) => setTicketForm(prev => ({ ...prev, subject: e.target.value }))}
                      required
                      className="w-full rounded-2xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">Kategori Masalah</label>
                      <select
                        value={ticketForm.category}
                        onChange={(e) => setTicketForm(prev => ({ ...prev, category: e.target.value }))}
                        className="w-full rounded-2xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white focus:border-blue-500 focus:outline-none transition-all cursor-pointer"
                      >
                        <option value="Transaksi & Saldo">Transaksi & Saldo</option>
                        <option value="Dompet & Rekening">Dompet & Rekening</option>
                        <option value="Anggaran & Target">Anggaran & Target</option>
                        <option value="Laporan & Cetak">Laporan & Cetak</option>
                        <option value="Keamanan & Akun">Keamanan & Akun</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">Tingkat Prioritas</label>
                      <select
                        value={ticketForm.priority}
                        onChange={(e) => setTicketForm(prev => ({ ...prev, priority: e.target.value }))}
                        className="w-full rounded-2xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white focus:border-blue-500 focus:outline-none transition-all cursor-pointer"
                      >
                        <option value="Rendah">Rendah (Pertanyaan Umum)</option>
                        <option value="Normal">Normal (Saran & Feedback)</option>
                        <option value="Tinggi">Tinggi (Fitur Terkendala)</option>
                        <option value="Kritis">Kritis / Mendesak (Bug Sistem)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Email Notifikasi Pengguna</label>
                    <input
                      type="email"
                      value={ticketForm.email}
                      onChange={(e) => setTicketForm(prev => ({ ...prev, email: e.target.value }))}
                      required
                      className="w-full rounded-2xl border border-white/10 bg-[#070f1e] px-4 py-2.5 text-xs text-white focus:border-blue-500 focus:outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Deskripsi Lengkap Kendala</label>
                    <textarea
                      rows={3}
                      placeholder="Jelaskan langkah yang Anda lakukan dan hasil error yang dialami..."
                      value={ticketForm.description}
                      onChange={(e) => setTicketForm(prev => ({ ...prev, description: e.target.value }))}
                      required
                      className="w-full rounded-2xl border border-white/10 bg-[#070f1e] p-3 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none transition-all resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={ticketSubmitting}
                    className="w-full rounded-2xl bg-blue-600 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {ticketSubmitting ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        <span>Mendaftarkan Tiket...</span>
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        <span>Kirim Tiket Pengaduan</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Riwayat Tiket Dukungan */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <LifeBuoy size={18} className="text-blue-400" /> Riwayat Tiket Anda
                  </h3>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-slate-300">
                    {tickets.length} Tiket
                  </span>
                </div>

                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {tickets.map(ticket => (
                    <div
                      key={ticket.id}
                      className="rounded-2xl border border-white/10 bg-[#0c152a]/80 p-5 backdrop-blur-md space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-blue-400 font-mono">
                            #{ticket.id}
                          </span>
                          <span className="rounded-lg bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-300 border border-white/[0.08]">
                            {ticket.category}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            ticket.priority === 'Kritis' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                            ticket.priority === 'Tinggi' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                            'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          }`}>
                            {ticket.priority}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            ticket.status === 'Selesai' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                            'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}>
                            {ticket.status}
                          </span>
                        </div>
                      </div>

                      <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">
                        {ticket.subject}
                      </h4>

                      <div className="rounded-xl border border-white/[0.06] bg-[#070f1e] p-3 text-xs text-slate-300 space-y-1">
                        <p className="text-[10px] font-bold text-blue-400">Respons Tim Dukungan Teknis:</p>
                        <p className="text-slate-300 leading-relaxed text-[11px]">{ticket.reply}</p>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                        <span>Dibuat: {ticket.date}</span>
                        <span>SLA Respon &lt; 15 Menit</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: STATUS SISTEM & DIAGNOSTIK */}
          {helpTab === 'status' && (
            <div className="space-y-6">
              {/* Overall Health Card */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 sm:p-8 backdrop-blur-xl shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                    <CheckCircle2 size={28} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-white">Semua Sistem FinTrack Beroperasi Normal</h3>
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Uptime 99.98% dalam 30 hari terakhir. Database lokal browser, modul mutasi, dan print engine aman.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRunDiagnostics}
                  disabled={diagRunning}
                  className="flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw size={14} className={diagRunning ? 'animate-spin' : ''} />
                  <span>{diagRunning ? 'Memindai Integritas...' : 'Jalankan Tes Diagnostik Sistem'}</span>
                </button>
              </div>

              {/* Progress Scanner Bar */}
              {diagRunning && (
                <div className="rounded-2xl border border-blue-500/30 bg-blue-600/10 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-blue-300">
                    <span>Memverifikasi Modul Sistem & Penyimpanan...</span>
                    <span>{diagProgress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${diagProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Diagnostic Grid Items */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    title: 'Database Local Storage',
                    detail: '0.2 ms Latency / 1.4 KB Digunakan',
                    status: 'Optimal (100%)',
                    icon: Database,
                    color: 'text-emerald-400',
                  },
                  {
                    title: 'Mutasi & Balance Ledger',
                    detail: `${data.transactions.length} Entri Mutasi Tersinkron`,
                    status: 'Tervalidasi',
                    icon: ReceiptText,
                    color: 'text-emerald-400',
                  },
                  {
                    title: 'Generator Struk Cetak',
                    detail: 'A4 & Thermal CSS Ready',
                    status: 'Normal',
                    icon: Printer,
                    color: 'text-emerald-400',
                  },
                  {
                    title: 'REST API Sync Webhook',
                    detail: pingStatus === 'online' ? `Latency: ${pingLatency}ms` : 'Endpoint Standby',
                    status: pingStatus === 'online' ? 'Online' : 'Standby',
                    icon: Server,
                    color: pingStatus === 'online' ? 'text-emerald-400' : 'text-blue-400',
                  },
                ].map((mod, idx) => {
                  const ModIcon = mod.icon;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-white/10 bg-[#0c152a]/80 p-5 backdrop-blur-md flex flex-col justify-between min-h-[135px]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                          {mod.title}
                        </span>
                        <ModIcon size={16} className={mod.color} />
                      </div>
                      <div className="mt-3">
                        <p className="text-sm font-bold text-white">{mod.status}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{mod.detail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Log Status Pembaruan Sistem */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 backdrop-blur-xl shadow-xl space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Riwayat Audit & Status Operasional
                </h4>
                <div className="space-y-2.5">
                  {[
                    { date: '11 Nov 2026 15:20 WIB', desc: 'Peningkatan modul cetak struk resmi laporan tanpa background hitam dan pembaruan logo dompet bank (BCA, Mandiri, GoPay, OVO).' },
                    { date: '11 Nov 2026 14:40 WIB', desc: 'Standarisasi font Inter & tipografi di seluruh dashboard, transaksi, anggaran, target tabungan, dan login.' },
                    { date: '11 Nov 2026 13:00 WIB', desc: 'Uji integritas memori lokal: 0 kesalahan pencatatan ledger mutasi saldo terdeteksi.' },
                  ].map((log, lIdx) => (
                    <div key={lIdx} className="flex items-start gap-3 text-xs border-b border-white/[0.04] pb-2.5 last:border-0 last:pb-0">
                      <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-mono text-blue-300 whitespace-nowrap shrink-0">
                        {log.date}
                      </span>
                      <span className="text-slate-300 leading-relaxed">{log.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: KONTAK & PUSAT UNDUHAN */}
          {helpTab === 'kontak' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Saluran Kontak Langsung */}
              <div className="lg:col-span-6 rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 sm:p-8 backdrop-blur-xl shadow-xl space-y-6">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <MessageCircle size={18} className="text-blue-400" /> Saluran Komunikasi Resmi
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Hubungi tim pengembang dan perwakilan layanan pelanggan FinTrack.
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      label: 'WhatsApp Business Support',
                      val: '+62 812-3456-7890',
                      sub: 'Siaga 24 Jam Nonstop / Fast Response',
                      icon: Smartphone,
                      actionText: 'Chat WhatsApp',
                      onClick: () => window.open('https://wa.me/6281234567890', '_blank'),
                    },
                    {
                      label: 'Email Layanan Pelanggan',
                      val: 'support@fintrack.local',
                      sub: 'SLA balasan maksimal 15 menit',
                      icon: Mail,
                      actionText: 'Kirim Email',
                      onClick: () => window.open('mailto:support@fintrack.local', '_blank'),
                    },
                    {
                      label: 'Komunitas FinTrack Discord',
                      val: 'discord.gg/fintrack-finance',
                      sub: 'Diskusi strategi budgeting & update fitur',
                      icon: Globe,
                      actionText: 'Gabung Komunitas',
                      onClick: () => window.open('https://discord.com', '_blank'),
                    },
                  ].map((ch, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-white/10 bg-[#070f1e] p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
                          <ch.icon size={18} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">{ch.label}</p>
                          <p className="text-[11px] font-mono text-blue-300">{ch.val}</p>
                          <p className="text-[10px] text-slate-400">{ch.sub}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={ch.onClick}
                        className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-blue-600 hover:text-white transition-all cursor-pointer whitespace-nowrap"
                      >
                        {ch.actionText}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pusat Unduhan Dokumen & Template */}
              <div className="lg:col-span-6 rounded-3xl border border-white/[0.08] bg-[#0c152a]/80 p-6 sm:p-8 backdrop-blur-xl shadow-xl space-y-6">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Download size={18} className="text-blue-400" /> Pusat Unduhan Resmi
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Unduh file panduan manual, format cheatsheet finansial, dan template impor transaksi.
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      title: 'Buku Manual Lengkap Pengguna (.txt)',
                      desc: 'Dokumentasi komprehensif alur kerja, tips rasio, dan fitur FinTrack.',
                      type: 'manual',
                      size: '4.2 KB',
                    },
                    {
                      title: 'Cheat Sheet Pola Anggaran 50/30/20 (.txt)',
                      desc: 'Panduan pembagian pos primer, gaya hidup, dan investasi masa depan.',
                      type: 'cheatsheet',
                      size: '2.8 KB',
                    },
                    {
                      title: 'Template CSV Impor Mutasi Transaksi (.csv)',
                      desc: 'Format spreadsheet standar untuk impor masal data pemasukan & pengeluaran.',
                      type: 'template',
                      size: '1.5 KB',
                    },
                  ].map((dl, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-white/10 bg-[#070f1e] p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          <FileText size={18} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">{dl.title}</p>
                          <p className="text-[11px] text-slate-400">{dl.desc}</p>
                          <span className="text-[10px] text-slate-500 font-mono">Ukuran: {dl.size}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDownloadManual(dl.type)}
                        className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 hover:scale-105 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                      >
                        <Download size={13} />
                        <span>Unduh</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL ANGGARAN */}
      {showBudgetModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-all duration-300"
          onMouseDown={e => e.target === e.currentTarget && setShowBudgetModal(false)}
        >
          <form
            onSubmit={handleAddBudget}
            className="modal-enter w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#0c152a] shadow-2xl transition-all duration-300"
          >
            {/* Header with Blue Gradient matching TransactionForm & Wallets */}
            <div
              className="relative p-6 text-white"
              style={{
                background: 'radial-gradient(circle at 75% 30%, #2563eb 0%, #1d4ed8 50%, #15258c 100%)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md border border-white/30">
                    <SlidersHorizontal size={16} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      Buat Anggaran Kategori Baru
                    </h2>
                    <p className="text-xs text-blue-100/80">
                      Tentukan batas maksimal pengeluaran per pos kategori.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBudgetModal(false)}
                  className="rounded-full p-2 text-white/80 hover:bg-white/20 hover:text-white transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Quick Category Selector Pills */}
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-black/25 p-1.5 backdrop-blur-md border border-white/15">
                {['Makanan', 'Transportasi', 'Belanja'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBudgetForm(f => ({ ...f, category: cat }))}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      budgetForm.category === cat
                        ? 'bg-white text-slate-900 shadow-md font-bold scale-[1.02]'
                        : 'text-white/80 hover:text-white hover:bg-white/15'
                    }`}
                  >
                    <span>{cat}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Form Body */}
            <div className="p-6 space-y-4 text-xs">
              {/* Batas Limit Maksimal */}
              <div>
                <label className="mb-1.5 block font-semibold text-slate-300">
                  Batas Limit Maksimal (Rp)
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="1"
                    value={budgetForm.limit}
                    onChange={e => setBudgetForm({ ...budgetForm, limit: e.target.value })}
                    required
                    placeholder="Contoh: 1500000"
                    className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-semibold text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Pilih Kategori */}
              <div>
                <label className="mb-1.5 block font-semibold text-slate-300">
                  Pilih Kategori Pos Pengeluaran
                </label>
                <div className="relative flex items-center">
                  <Tag size={16} className="absolute left-4 text-slate-500 pointer-events-none" />
                  <select
                    value={budgetForm.category}
                    onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-medium text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 transition-all"
                  >
                    {categoryOptions.expense.map(c => (
                      <option key={c} value={c} className="bg-[#0c152a] text-white">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowBudgetModal(false)}
                  className="rounded-xl border border-white/10 px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1d4ed8] px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-[#1e40af] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                >
                  Simpan Anggaran
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* MODAL TARGET TABUNGAN */}
      {showGoalModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-all duration-300"
          onMouseDown={e => e.target === e.currentTarget && setShowGoalModal(false)}
        >
          <form
            onSubmit={handleSaveGoal}
            className="modal-enter w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#0c152a] shadow-2xl transition-all duration-300"
          >
            {/* Header with Blue Gradient matching other modals */}
            <div
              className="relative p-6 text-white"
              style={{
                background: 'radial-gradient(circle at 75% 30%, #2563eb 0%, #1d4ed8 50%, #15258c 100%)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md border border-white/30">
                    <Target size={16} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight">
                      {editingGoalId ? 'Edit / Top-up Target Tabungan' : 'Tambah Target Impian Baru'}
                    </h2>
                    <p className="text-xs text-blue-100/80">
                      Rencanakan sasaran nominal dan pantau akumulasi tabungan Anda.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGoalModal(false)}
                  className="rounded-full p-2 text-white/80 hover:bg-white/20 hover:text-white transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Quick Preset Pills for Common Targets */}
              <div className="mt-5 grid grid-cols-4 gap-1.5 rounded-2xl bg-black/25 p-1.5 backdrop-blur-md border border-white/15 text-[11px]">
                {['Gadget', 'Liburan', 'Dana Darurat', 'Kendaraan'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGoalForm(f => ({ ...f, title: preset }))}
                    className={`flex items-center justify-center py-2 rounded-xl font-semibold transition-all duration-200 cursor-pointer ${
                      goalForm.title === preset
                        ? 'bg-white text-slate-900 shadow-md font-bold scale-[1.02]'
                        : 'text-white/80 hover:text-white hover:bg-white/15'
                    }`}
                  >
                    <span>{preset}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Form Body */}
            <div className="p-6 space-y-4 text-xs">
              {/* Nama Target Impian */}
              <div>
                <label className="mb-1.5 block font-semibold text-slate-300">
                  Nama Target / Rencana Impian
                </label>
                <div className="relative flex items-center">
                  <Target size={16} className="absolute left-4 text-slate-500 pointer-events-none" />
                  <input
                    type="text"
                    value={goalForm.title}
                    onChange={e => setGoalForm({ ...goalForm, title: e.target.value })}
                    required
                    placeholder="Contoh: MacBook Pro M3 / Liburan Bali"
                    className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-medium text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 transition-all"
                  />
                </div>
              </div>

              {/* Target Nominal (Rp) */}
              <div>
                <label className="mb-1.5 block font-semibold text-slate-300">
                  Target Nominal Akhir (Rp)
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="1"
                    value={goalForm.target}
                    onChange={e => setGoalForm({ ...goalForm, target: e.target.value })}
                    required
                    placeholder="15000000"
                    className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-semibold text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Dana Terkumpul Saat Ini (Rp) */}
              <div>
                <label className="mb-1.5 block font-semibold text-slate-300">
                  Dana Terkumpul Saat Ini (Rp)
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={goalForm.current}
                    onChange={e => setGoalForm({ ...goalForm, current: e.target.value })}
                    placeholder="0"
                    className="w-full rounded-xl border border-white/10 bg-[#070f1e] pl-11 pr-4 py-3 font-semibold text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowGoalModal(false)}
                  className="rounded-xl border border-white/10 px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1d4ed8] px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-[#1e40af] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                >
                  Simpan Target
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}
