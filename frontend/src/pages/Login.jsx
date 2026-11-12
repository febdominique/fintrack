import React, { useState, useEffect } from 'react';
import { 
  Eye, EyeOff, Check, Sparkles, AlertCircle, CheckCircle2, ArrowRight, ArrowLeft, 
  ShieldCheck, Lock, Wallet, Sliders, Smartphone, User, Mail, KeyRound, RefreshCw, X,
  Globe, ChevronDown, Search, Loader2
} from 'lucide-react';
import { authService } from '../services/authService';
import { apiErrorMessage } from '../services/api';

// Diktionari Lengkap Multi-Bahasa (i18n) untuk Seluruh Komponen Halaman Login & Sign Up
const translations = {
  id: {
    code: 'ID',
    flag: '🇮🇩',
    name: 'Bahasa Indonesia',
    brand: 'Fintrack Financial Management',
    heroBadge: 'Kelola Keuangan Anda',
    heroTitle: 'Start your Journey',
    steps: [
      { num: 1, title: 'Masuk atau daftarkan akun Anda', desc: 'Ikuti langkah mudah berikut untuk mulai mengatur arus kas dan anggaran Anda.' },
      { num: 2, title: 'Atur saldo dompet & anggaran', desc: 'Kelola alokasi saldo rekening, e-wallet, dan pos pengeluaran bulanan.' },
      { num: 3, title: 'Pantau laporan transaksi harian', desc: 'Dapatkan grafik real-time dan insight keuangan Anda secara otomatis.' },
    ],
    welcomeBack: 'Welcome Back',
    loginSubtitle: 'Masuk ke akun FinTrack Anda untuk melanjutkan.',
    loginFailed: 'Gagal Masuk',
    defaultCreds: 'Kredensial Default Tersedia',
    useDemo: 'Gunakan Akun Demo',
    loginSuccess: 'Kredensial valid! Mengalihkan ke Dashboard FinTrack...',
    emailLabel: 'Alamat Email',
    nameLabel: 'Nama Pengguna',
    usernameLabel: 'Username',
    passwordLabel: 'Password',
    forgotPassword: 'Lupa password?',
    forgotPasswordTitle: 'Lupa Password?',
    forgotPasswordSubtitle: 'Masukkan Email anda untuk reset password',
    forgotPasswordBtn: 'Kirim',
    backToLogin: 'Kembali Ke Halaman Login',
    forgotPasswordPlaceholder: 'Masukkan Email',
    demoPasswordNotice: 'Password default akun demo adalah: fintrack123',
    passwordHelp: 'Minimal 8 karakter, kombinasi huruf kecil, angka, dan simbol.',
    continueBtn: 'Continue',
    processingLogin: 'Memproses Masuk...',
    noAccount: 'Belum punya akun?',
    signUpLink: 'Sign up',
    orContinueWith: 'Or continue with',
    signInGoogle: 'Sign in with Google',
    signInApple: 'Sign in with Apple',
    signInFacebook: 'Sign in with Facebook',
    termsNotice: 'Dengan melanjutkan, Anda menyetujui Kebijakan Privasi dan Ketentuan Layanan Fintrack Financial Management.',
    errorRequired: 'Alamat email atau username wajib diisi.',
    errorPassword: 'Password akun tidak boleh kosong.',
    errorWrongCreds: 'Email atau password yang Anda masukkan salah. Silakan periksa kembali atau gunakan Akun Demo resmi.',
    
    // Sign up
    joinUs: 'Join Us',
    signUpSubtitle: 'Daftarkan akun finansial dan siapkan dompet pertama Anda.',
    alreadyHaveAccount: 'Sudah punya akun?',
    logInLink: 'Log in',
    step1Label: 'Kredensial',
    step2Label: 'Preferensi',
    step3Label: 'Keamanan',
    phoneLabel: 'Nomor Telepon',
    fullNameLabel: 'Nama Lengkap',
    fullNamePlaceholder: 'Contoh: Yoga May Suhendra',
    usernameTaken: 'Sudah dipakai',
    usernameAvailable: 'Tersedia',
    emailTaken: 'Email sudah terdaftar',
    passwordStrengthLabel: 'Kekuatan:',
    strengthLevels: { empty: 'Kosong', weak: 'Lemah', fair: 'Cukup', strong: 'Kuat', veryStrong: 'Sangat Kuat' },
    passwordPlaceholder: 'Minimal 8 karakter',
    confirmPasswordLabel: 'Konfirmasi Password',
    confirmPasswordPlaceholder: 'Ketik ulang password',
    passwordMatch: 'Password cocok ✓',
    passwordMismatch: 'Belum cocok ✕',
    nextFinancial: 'Lanjut ke Preferensi Finansial',
    currencyLabel: 'Mata Uang Utama',
    currencyOptions: { idr: 'Rupiah (Rp)', usd: 'Dollar ($)', eur: 'Euro (€)', sgd: 'SGD (S$)' },
    paydayCycleLabel: 'Siklus / Tanggal Gajian Bulanan',
    paydayOptions: { end: 'Tgl 25 (Akhir Bulan)', start: 'Tgl 1 (Awal Bulan)', mid: 'Tgl 15 (Tengah Bulan)' },
    initialWalletSetup: 'Setup Dompet / Rekening Perdana',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: 'Tunai' },
    walletNameLabel: 'Nama Rekening',
    walletNamePlaceholder: 'Contoh: BCA Utama',
    initialBalanceLabel: 'Saldo Awal (Rp)',
    backBtn: 'Kembali',
    nextSecurity: 'Lanjut ke Pengamanan',
    pinLabel: 'PIN Transaksi 6-Digit (Otorisasi Mutasi)',
    pinHelp: 'PIN digunakan untuk mengonfirmasi perubahan saldo dan transaksi besar.',
    twoFactorLabel: 'Otentikasi Dua Faktor (2FA)',
    twoFactorDesc: 'Kirim kode verifikasi OTP saat login dari browser baru.',
    privacyModeLabel: 'Mode Privasi Saldo',
    privacyModeDesc: 'Samarkan nominal (••••) secara default saat buka dashboard.',
    summaryTitle: 'Ringkasan Profil Anda:',
    summaryName: 'Nama:',
    summaryWallet: 'Dompet Perdana:',
    termsAgree: 'Saya menyetujui Ketentuan Layanan dan Kebijakan Privasi Fintrack Financial Management.',
    submittingRegister: 'Mendaftarkan Akun...',
    finishRegister: 'Selesaikan Pendaftaran & Masuk',

    // Modal
    selectLanguage: 'Pilih Bahasa & Wilayah',
    selectLanguageSub: 'Pilih preferensi bahasa tampilan untuk sistem FinTrack.',
    searchPlaceholder: 'Cari bahasa atau negara...',
    regions: { americas: 'The Americas', europe: 'Europe', asia: 'Asia' },

    // Validation errors
    errNameReq: 'Nama lengkap wajib diisi.',
    errUserMin: 'Username minimal 3 karakter.',
    errUserTaken: 'Username tersebut sudah digunakan oleh akun lain.',
    errEmailReq: 'Alamat email valid wajib diisi.',
    errEmailTaken: 'Email sudah terdaftar. Silakan login atau gunakan email lain.',
    errPwdMin: 'Password minimal 8 karakter dengan kombinasi angka/simbol.',
    errPwdMismatch: 'Konfirmasi password tidak cocok.',
    errWalletReq: 'Nama dompet / rekening pertama tidak boleh kosong.',
    errTermsReq: 'Anda wajib menyetujui Ketentuan Layanan & Kebijakan Privasi.',
    errPinReq: 'PIN Transaksi wajib 6 digit angka.',
  },

  en: {
    code: 'EN',
    flag: '🇺🇸',
    name: 'English (US)',
    brand: 'Fintrack Financial Management',
    heroBadge: 'Manage Your Finances',
    heroTitle: 'Start your Journey',
    steps: [
      { num: 1, title: 'Sign in or register your account', desc: 'Follow these simple steps to start managing your cash flow and budget.' },
      { num: 2, title: 'Set up wallets & budget limits', desc: 'Organize your bank accounts, e-wallets, and monthly spending categories.' },
      { num: 3, title: 'Track daily transactions report', desc: 'Get automated real-time charts and smart financial insights.' },
    ],
    welcomeBack: 'Welcome Back',
    loginSubtitle: 'Sign in to your FinTrack account to continue.',
    loginFailed: 'Sign In Failed',
    defaultCreds: 'Default Credentials Available',
    useDemo: 'Use Demo Account',
    loginSuccess: 'Valid credentials! Redirecting to FinTrack Dashboard...',
    emailLabel: 'Email Address',
    nameLabel: 'Full Name',
    usernameLabel: 'Username',
    passwordLabel: 'Password',
    forgotPassword: 'Forgot password?',
    forgotPasswordTitle: 'Forgot Password?',
    forgotPasswordSubtitle: 'Enter your email to reset password',
    forgotPasswordBtn: 'Send',
    backToLogin: 'Back to Login',
    forgotPasswordPlaceholder: 'Enter your email',
    demoPasswordNotice: 'Default demo account password is: fintrack123',
    passwordHelp: 'Minimum 8 characters, combining lowercase, numbers, and symbols.',
    continueBtn: 'Continue',
    processingLogin: 'Signing In...',
    noAccount: "Don't have an account?",
    signUpLink: 'Sign up',
    orContinueWith: 'Or continue with',
    signInGoogle: 'Sign in with Google',
    signInApple: 'Sign in with Apple',
    signInFacebook: 'Sign in with Facebook',
    termsNotice: 'By continuing, you agree to the Privacy Policy and Terms of Service of Fintrack Financial Management.',
    errorRequired: 'Email address or username is required.',
    errorPassword: 'Password cannot be empty.',
    errorWrongCreds: 'The email or password you entered is incorrect. Please check again or use the official Demo Account.',

    joinUs: 'Join Us',
    signUpSubtitle: 'Create your financial account and set up your first wallet.',
    alreadyHaveAccount: 'Already have an account?',
    logInLink: 'Log in',
    step1Label: 'Credentials',
    step2Label: 'Preferences',
    step3Label: 'Security',
    phoneLabel: 'Phone Number',
    fullNameLabel: 'Full Name',
    fullNamePlaceholder: 'E.g., John Doe',
    usernameTaken: 'Already taken',
    usernameAvailable: 'Available',
    emailTaken: 'Email already registered',
    passwordStrengthLabel: 'Strength:',
    strengthLevels: { empty: 'Empty', weak: 'Weak', fair: 'Fair', strong: 'Strong', veryStrong: 'Very Strong' },
    passwordPlaceholder: 'At least 8 characters',
    confirmPasswordLabel: 'Confirm Password',
    confirmPasswordPlaceholder: 'Re-type password',
    passwordMatch: 'Password matches ✓',
    passwordMismatch: 'Does not match ✕',
    nextFinancial: 'Continue to Financial Preferences',
    currencyLabel: 'Main Currency',
    currencyOptions: { idr: 'Rupiah (Rp)', usd: 'Dollar ($)', eur: 'Euro (€)', sgd: 'SGD (S$)' },
    paydayCycleLabel: 'Monthly Payday Cycle',
    paydayOptions: { end: 'Day 25 (End of Month)', start: 'Day 1 (Start of Month)', mid: 'Day 15 (Mid Month)' },
    initialWalletSetup: 'Setup Initial Wallet / Account',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: 'Cash' },
    walletNameLabel: 'Account Name',
    walletNamePlaceholder: 'E.g., Main Checking',
    initialBalanceLabel: 'Initial Balance',
    backBtn: 'Back',
    nextSecurity: 'Continue to Security',
    pinLabel: '6-Digit Transaction PIN (Mutation Auth)',
    pinHelp: 'PIN is used to authorize balance updates and large transactions.',
    twoFactorLabel: 'Two-Factor Authentication (2FA)',
    twoFactorDesc: 'Send OTP verification code when signing in from a new browser.',
    privacyModeLabel: 'Balance Privacy Mode',
    privacyModeDesc: 'Obfuscate amounts (••••) by default when opening dashboard.',
    summaryTitle: 'Your Profile Summary:',
    summaryName: 'Name:',
    summaryWallet: 'First Wallet:',
    termsAgree: 'I agree to the Terms of Service and Privacy Policy of Fintrack Financial Management.',
    submittingRegister: 'Registering Account...',
    finishRegister: 'Complete Registration & Sign In',

    selectLanguage: 'Select Location & Language',
    selectLanguageSub: 'Choose your preferred display language for FinTrack.',
    searchPlaceholder: 'Search language or country...',
    regions: { americas: 'The Americas', europe: 'Europe', asia: 'Asia' },

    errNameReq: 'Full name is required.',
    errUserMin: 'Username must be at least 3 characters.',
    errUserTaken: 'Username is already taken by another account.',
    errEmailReq: 'Valid email address is required.',
    errEmailTaken: 'Email is already registered. Please log in or use another email.',
    errPwdMin: 'Password must be at least 8 characters with numbers/symbols.',
    errPwdMismatch: 'Confirm password does not match.',
    errWalletReq: 'First wallet name cannot be empty.',
    errTermsReq: 'You must agree to the Terms of Service & Privacy Policy.',
    errPinReq: 'Transaction PIN must be 6 digits.',
  },

  es: {
    code: 'ES',
    flag: '🇪🇸',
    name: 'Español',
    brand: 'Fintrack Gestión Financiera',
    heroBadge: 'Gestiona tus finanzas',
    heroTitle: 'Comienza tu viaje',
    steps: [
      { num: 1, title: 'Inicia sesión o regístrate', desc: 'Sigue estos pasos para comenzar a gestionar tu flujo de efectivo y presupuesto.' },
      { num: 2, title: 'Configura carteras y límites', desc: 'Organiza cuentas bancarias, billeteras y categorías mensuales de gastos.' },
      { num: 3, title: 'Monitorea transacciones diarias', desc: 'Obtén gráficos e información financiera inteligente en tiempo real.' },
    ],
    welcomeBack: 'Bienvenido de nuevo',
    loginSubtitle: 'Inicia sesión en tu cuenta FinTrack para continuar.',
    loginFailed: 'Error al iniciar sesión',
    defaultCreds: 'Credenciales predeterminadas disponibles',
    useDemo: 'Usar cuenta demo',
    loginSuccess: '¡Credenciales válidas! Redirigiendo al panel de FinTrack...',
    emailLabel: 'Correo electrónico',
    nameLabel: 'Nombre completo',
    usernameLabel: 'Nombre de usuario',
    passwordLabel: 'Contraseña',
    forgotPassword: '¿Olvidaste tu contraseña?',
    demoPasswordNotice: 'La contraseña de demostración es: fintrack123',
    passwordHelp: 'Mínimo 8 caracteres, combinando minúsculas, números y símbolos.',
    continueBtn: 'Continuar',
    processingLogin: 'Iniciando sesión...',
    noAccount: '¿No tienes una cuenta?',
    signUpLink: 'Regístrate',
    orContinueWith: 'O continuar con',
    signInGoogle: 'Continuar con Google',
    signInApple: 'Continuar con Apple',
    signInFacebook: 'Continuar con Facebook',
    termsNotice: 'Al continuar, aceptas la Política de Privacidad y Términos de Servicio de FinTrack Financial Management.',
    errorRequired: 'El correo electrónico o nombre de usuario es obligatorio.',
    errorPassword: 'La contraseña no puede estar vacía.',
    errorWrongCreds: 'El correo o contraseña es incorrecto. Verifique o use la Cuenta Demo oficial.',

    joinUs: 'Únete a nosotros',
    signUpSubtitle: 'Crea tu cuenta financiera y configura tu primera cartera.',
    alreadyHaveAccount: '¿Ya tienes una cuenta?',
    logInLink: 'Iniciar sesión',
    step1Label: 'Credenciales',
    step2Label: 'Preferencias',
    step3Label: 'Seguridad',
    phoneLabel: 'Número de teléfono',
    fullNameLabel: 'Nombre completo',
    fullNamePlaceholder: 'Ej: Juan Pérez',
    usernameTaken: 'Ya está en uso',
    usernameAvailable: 'Disponible',
    emailTaken: 'Correo ya registrado',
    passwordStrengthLabel: 'Seguridad:',
    strengthLevels: { empty: 'Vacío', weak: 'Débil', fair: 'Regular', strong: 'Fuerte', veryStrong: 'Muy fuerte' },
    passwordPlaceholder: 'Mínimo 8 caracteres',
    confirmPasswordLabel: 'Confirmar contraseña',
    confirmPasswordPlaceholder: 'Reescribe la contraseña',
    passwordMatch: 'Contraseña coincide ✓',
    passwordMismatch: 'No coincide ✕',
    nextFinancial: 'Continuar a Preferencias',
    currencyLabel: 'Moneda principal',
    currencyOptions: { idr: 'Rupia (Rp)', usd: 'Dólar ($)', eur: 'Euro (€)', sgd: 'SGD (S$)' },
    paydayCycleLabel: 'Ciclo de pago mensual',
    paydayOptions: { end: 'Día 25 (Fin de mes)', start: 'Día 1 (Inicio de mes)', mid: 'Día 15 (Mitad de mes)' },
    initialWalletSetup: 'Configurar cartera / cuenta inicial',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: 'Efectivo' },
    walletNameLabel: 'Nombre de cuenta',
    walletNamePlaceholder: 'Ej: Cuenta Principal',
    initialBalanceLabel: 'Saldo inicial',
    backBtn: 'Volver',
    nextSecurity: 'Continuar a Seguridad',
    pinLabel: 'PIN de transacción de 6 dígitos',
    pinHelp: 'El PIN se usa para autorizar cambios de saldo y transacciones grandes.',
    twoFactorLabel: 'Autenticación de dos factores (2FA)',
    twoFactorDesc: 'Enviar código OTP al iniciar sesión desde un nuevo navegador.',
    privacyModeLabel: 'Modo de privacidad de saldo',
    privacyModeDesc: 'Ocultar montos (••••) por defecto al abrir el panel.',
    summaryTitle: 'Resumen de su perfil:',
    summaryName: 'Nombre:',
    summaryWallet: 'Primera Cartera:',
    termsAgree: 'Acepto los Términos de Servicio y la Política de Privacidad de FinTrack Financial Management.',
    submittingRegister: 'Registrando cuenta...',
    finishRegister: 'Completar registro e iniciar sesión',

    selectLanguage: 'Seleccionar ubicación e idioma',
    selectLanguageSub: 'Elige tu idioma de visualización preferido para FinTrack.',
    searchPlaceholder: 'Buscar idioma o país...',
    regions: { americas: 'Las Américas', europe: 'Europa', asia: 'Asia' },

    errNameReq: 'El nombre completo es obligatorio.',
    errUserMin: 'El nombre de usuario debe tener al menos 3 caracteres.',
    errUserTaken: 'El nombre de usuario ya está en uso por otra cuenta.',
    errEmailReq: 'Se requiere una dirección de correo válida.',
    errEmailTaken: 'El correo ya está registrado. Inicie sesión o use otro.',
    errPwdMin: 'La contraseña debe tener al menos 8 caracteres con números/símbolos.',
    errPwdMismatch: 'La confirmación de la contraseña no coincide.',
    errWalletReq: 'El nombre de la primera cartera no puede estar vacío.',
    errTermsReq: 'Debe aceptar los Términos de Servicio y Política de Privacidad.',
    errPinReq: 'El PIN de transacción debe tener 6 dígitos.',
  },

  de: {
    code: 'DE',
    flag: '🇩🇪',
    name: 'Deutsch',
    brand: 'Fintrack Finanzmanagement',
    heroBadge: 'Finanzen verwalten',
    heroTitle: 'Beginnen Sie Ihre Reise',
    steps: [
      { num: 1, title: 'Anmelden oder Registrieren', desc: 'Befolgen Sie diese einfachen Schritte zur Verwaltung Ihres Cashflows und Budgets.' },
      { num: 2, title: 'Konten & Budgets einrichten', desc: 'Verwalten Sie Bankkonten, Wallets und monatliche Ausgabenkategorien.' },
      { num: 3, title: 'Tägliche Berichte überwachen', desc: 'Erhalten Sie automatisierte Echtzeit-Finanzberichte und intelligente Einblicke.' },
    ],
    welcomeBack: 'Willkommen zurück',
    loginSubtitle: 'Melden Sie sich an, um mit FinTrack fortzufahren.',
    loginFailed: 'Anmeldung fehlgeschlagen',
    defaultCreds: 'Standard-Anmeldedaten verfügbar',
    useDemo: 'Demo-Konto verwenden',
    loginSuccess: 'Gültige Anmeldedaten! Weiterleitung zum Dashboard...',
    emailLabel: 'E-Mail-Adresse',
    nameLabel: 'Vollständiger Name',
    usernameLabel: 'Benutzername',
    passwordLabel: 'Passwort',
    forgotPassword: 'Passwort vergessen?',
    demoPasswordNotice: 'Das Standard-Passwort für das Demo-Konto lautet: fintrack123',
    passwordHelp: 'Mindestens 8 Zeichen mit Kleinbuchstaben, Zahlen und Symbolen.',
    continueBtn: 'Weiter',
    processingLogin: 'Anmelden...',
    noAccount: 'Noch kein Konto?',
    signUpLink: 'Registrieren',
    orContinueWith: 'Oder fortfahren mit',
    signInGoogle: 'Mit Google anmelden',
    signInApple: 'Mit Apple anmelden',
    signInFacebook: 'Mit Facebook anmelden',
    termsNotice: 'Mit dem Fortfahren akzeptieren Sie die Datenschutzrichtlinie und Nutzungsbedingungen von FinTrack.',
    errorRequired: 'E-Mail oder Benutzername erforderlich.',
    errorPassword: 'Passwort darf nicht leer sein.',
    errorWrongCreds: 'Falsche Anmeldedaten. Bitte überprüfen oder Demo-Konto verwenden.',

    joinUs: 'Konto erstellen',
    signUpSubtitle: 'Erstellen Sie Ihr Finanzkonto und richten Sie Ihre erste Wallet ein.',
    alreadyHaveAccount: 'Bereits ein Konto?',
    logInLink: 'Anmelden',
    step1Label: 'Zugangsdaten',
    step2Label: 'Präferenzen',
    step3Label: 'Sicherheit',
    phoneLabel: 'Telefonnummer',
    fullNameLabel: 'Vollständiger Name',
    fullNamePlaceholder: 'Z.B. Max Mustermann',
    usernameTaken: 'Bereits vergeben',
    usernameAvailable: 'Verfügbar',
    emailTaken: 'E-Mail bereits registriert',
    passwordStrengthLabel: 'Stärke:',
    strengthLevels: { empty: 'Leer', weak: 'Schwach', fair: 'Mittel', strong: 'Stark', veryStrong: 'Sehr stark' },
    passwordPlaceholder: 'Mindestens 8 Zeichen',
    confirmPasswordLabel: 'Passwort bestätigen',
    confirmPasswordPlaceholder: 'Passwort wiederholen',
    passwordMatch: 'Passwort stimmt überein ✓',
    passwordMismatch: 'Stimmt nicht überein ✕',
    nextFinancial: 'Weiter zu Finanzeinstellungen',
    currencyLabel: 'Hauptwährung',
    currencyOptions: { idr: 'Rupiah (Rp)', usd: 'Dollar ($)', eur: 'Euro (€)', sgd: 'SGD (S$)' },
    paydayCycleLabel: 'Monatlicher Zahltag',
    paydayOptions: { end: 'Tag 25 (Monatsende)', start: 'Tag 1 (Monatsanfang)', mid: 'Tag 15 (Monatsmitte)' },
    initialWalletSetup: 'Erstes Konto / Wallet einrichten',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: 'Bargeld' },
    walletNameLabel: 'Kontoname',
    walletNamePlaceholder: 'Z.B. Girokonto',
    initialBalanceLabel: 'Startguthaben',
    backBtn: 'Zurück',
    nextSecurity: 'Weiter zu Sicherheit',
    pinLabel: '6-stellige Transaktions-PIN',
    pinHelp: 'PIN zur Bestätigung von Saldoänderungen und großen Transaktionen.',
    twoFactorLabel: 'Zwei-Faktor-Authentifizierung (2FA)',
    twoFactorDesc: 'OTP-Code senden bei Anmeldung über einen neuen Browser.',
    privacyModeLabel: 'Guthaben-Datenschutzmodus',
    privacyModeDesc: 'Beträge (••••) standardmäßig beim Öffnen ausblenden.',
    summaryTitle: 'Ihre Profilübersicht:',
    summaryName: 'Name:',
    summaryWallet: 'Erste Wallet:',
    termsAgree: 'Ich akzeptiere die Nutzungsbedingungen und Datenschutzrichtlinie von FinTrack.',
    submittingRegister: 'Konto wird registriert...',
    finishRegister: 'Registrierung abschließen',

    selectLanguage: 'Standort & Sprache auswählen',
    selectLanguageSub: 'Wählen Sie Ihre bevorzugte Anzeigesprache für FinTrack.',
    searchPlaceholder: 'Sprache oder Land suchen...',
    regions: { americas: 'Amerika', europe: 'Europa', asia: 'Asien' },

    errNameReq: 'Vollständiger Name ist erforderlich.',
    errUserMin: 'Benutzername muss mindestens 3 Zeichen lang sein.',
    errUserTaken: 'Benutzername ist bereits vergeben.',
    errEmailReq: 'Gültige E-Mail-Adresse erforderlich.',
    errEmailTaken: 'E-Mail bereits registriert. Bitte anmelden.',
    errPwdMin: 'Passwort muss mindestens 8 Zeichen lang sein.',
    errPwdMismatch: 'Passwörter stimmen nicht überein.',
    errWalletReq: 'Name des ersten Kontos darf nicht leer sein.',
    errTermsReq: 'Sie müssen den Nutzungsbedingungen zustimmen.',
    errPinReq: 'Transaktions-PIN muss 6-stellig sein.',
  },

  fr: {
    code: 'FR',
    flag: '🇫🇷',
    name: 'Français',
    brand: 'Fintrack Gestion Financière',
    heroBadge: 'Gérez vos finances',
    heroTitle: 'Commencez votre voyage',
    steps: [
      { num: 1, title: 'Connectez-vous ou inscrivez-vous', desc: 'Suivez ces étapes simples pour gérer votre trésorerie et votre budget.' },
      { num: 2, title: 'Configurez portefeuilles & budgets', desc: 'Gérez comptes bancaires, portefeuilles électroniques et catégories de dépenses.' },
      { num: 3, title: 'Suivez vos rapports quotidiens', desc: 'Obtenez des graphiques financiers en temps réel et des analyses intelligentes.' },
    ],
    welcomeBack: 'Bienvenue',
    loginSubtitle: 'Connectez-vous à votre compte FinTrack pour continuer.',
    loginFailed: 'Échec de connexion',
    defaultCreds: 'Identifiants par défaut disponibles',
    useDemo: 'Utiliser le compte démo',
    loginSuccess: 'Identifiants valides ! Redirection vers le tableau de bord...',
    emailLabel: 'Adresse E-mail',
    nameLabel: 'Nom complet',
    usernameLabel: "Nom d'utilisateur",
    passwordLabel: 'Mot de passe',
    forgotPassword: 'Mot de passe oublié ?',
    demoPasswordNotice: 'Le mot de passe de démonstration est : fintrack123',
    passwordHelp: 'Au moins 8 caractères avec minuscules, chiffres et symboles.',
    continueBtn: 'Continuer',
    processingLogin: 'Connexion en cours...',
    noAccount: 'Pas encore de compte ?',
    signUpLink: "S'inscrire",
    orContinueWith: 'Ou continuer avec',
    signInGoogle: 'Continuer avec Google',
    signInApple: 'Continuer avec Apple',
    signInFacebook: 'Continuer avec Facebook',
    termsNotice: "En continuant, vous acceptez la Politique de confidentialité et les Conditions d'utilisation de FinTrack.",
    errorRequired: "L'e-mail ou le nom d'utilisateur est requis.",
    errorPassword: 'Le mot de passe ne peut pas être vide.',
    errorWrongCreds: 'Identifiants incorrects. Veuillez réessayer ou utiliser le compte démo.',

    joinUs: 'Rejoignez-nous',
    signUpSubtitle: 'Créez votre compte financier et configurez votre premier portefeuille.',
    alreadyHaveAccount: 'Vous avez déjà un compte ?',
    logInLink: 'Se connecter',
    step1Label: 'Identifiants',
    step2Label: 'Préférences',
    step3Label: 'Sécurité',
    phoneLabel: 'Numéro de téléphone',
    fullNameLabel: 'Nom complet',
    fullNamePlaceholder: 'Ex: Jean Dupont',
    usernameTaken: 'Déjà pris',
    usernameAvailable: 'Disponible',
    emailTaken: 'E-mail déjà enregistré',
    passwordStrengthLabel: 'Force :',
    strengthLevels: { empty: 'Vide', weak: 'Faible', fair: 'Moyen', strong: 'Fort', veryStrong: 'Très fort' },
    passwordPlaceholder: 'Au moins 8 caractères',
    confirmPasswordLabel: 'Confirmer mot de passe',
    confirmPasswordPlaceholder: 'Retapez le mot de passe',
    passwordMatch: 'Mots de passe identiques ✓',
    passwordMismatch: 'Ne correspond pas ✕',
    nextFinancial: 'Continuer vers les préférences',
    currencyLabel: 'Devise principale',
    currencyOptions: { idr: 'Roupiah (Rp)', usd: 'Dollar ($)', eur: 'Euro (€)', sgd: 'SGD (S$)' },
    paydayCycleLabel: 'Cycle de paie mensuel',
    paydayOptions: { end: 'Jour 25 (Fin de mois)', start: 'Jour 1 (Début de mois)', mid: 'Jour 15 (Milieu de mois)' },
    initialWalletSetup: 'Configuration initiale du portefeuille',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: 'Espèces' },
    walletNameLabel: 'Nom du compte',
    walletNamePlaceholder: 'Ex: Compte Courant',
    initialBalanceLabel: 'Solde initial',
    backBtn: 'Retour',
    nextSecurity: 'Continuer vers la sécurité',
    pinLabel: 'Code PIN à 6 chiffres (Transaction)',
    pinHelp: 'Le code PIN confirme les changements de solde et les transactions importantes.',
    twoFactorLabel: 'Authentification à deux facteurs (2FA)',
    twoFactorDesc: 'Envoyer un code OTP lors de la connexion depuis un nouveau navigateur.',
    privacyModeLabel: 'Mode confidentialité du solde',
    privacyModeDesc: 'Masquer les montants (••••) par défaut à l’ouverture.',
    summaryTitle: 'Résumé de votre profil :',
    summaryName: 'Nom :',
    summaryWallet: 'Premier Portefeuille :',
    termsAgree: "J'accepte les Conditions d'utilisation et la Politique de confidentialité de FinTrack.",
    submittingRegister: 'Inscription en cours...',
    finishRegister: "Terminer l'inscription",

    selectLanguage: 'Sélectionner la région et langue',
    selectLanguageSub: 'Choisissez la langue d’affichage pour FinTrack.',
    searchPlaceholder: 'Rechercher une langue ou un pays...',
    regions: { americas: 'Les Amériques', europe: 'Europe', asia: 'Asie' },

    errNameReq: 'Le nom complet est requis.',
    errUserMin: "Le nom d'utilisateur doit comporter au moins 3 caractères.",
    errUserTaken: "Ce nom d'utilisateur est déjà pris.",
    errEmailReq: 'Une adresse e-mail valide est requise.',
    errEmailTaken: 'Cet e-mail est déjà enregistré. Veuillez vous connecter.',
    errPwdMin: 'Le mot de passe doit comporter au moins 8 caractères.',
    errPwdMismatch: 'Les mots de passe ne correspondent pas.',
    errWalletReq: 'Le nom du premier portefeuille ne peut pas être vide.',
    errTermsReq: "Vous devez accepter les Conditions d'utilisation.",
    errPinReq: 'Le code PIN doit comporter 6 chiffres.',
  },

  ja: {
    code: 'JA',
    flag: '🇯🇵',
    name: '日本語',
    brand: 'Fintrack 財務管理',
    heroBadge: '資産と財務を管理',
    heroTitle: '旅を始めましょう',
    steps: [
      { num: 1, title: 'アカウントにログインまたは登録', desc: 'キャッシュフローと予算管理を始めるための簡単なステップ。' },
      { num: 2, title: 'ウォレット残高と予算の設定', desc: '銀行口座、電子マネー、月々の支出カテゴリを整理。' },
      { num: 3, title: '取引レポートのモニタリング', desc: 'リアルタイムのグラフとスマートな財務インサイトを自動取得。' },
    ],
    welcomeBack: 'おかえりなさい',
    loginSubtitle: '続行するにはFinTrackアカウントにログインしてください。',
    loginFailed: 'ログイン失敗',
    defaultCreds: 'デフォルト認証情報を使用可能',
    useDemo: 'デモアカウントを使用',
    loginSuccess: '認証成功！ダッシュボードへ移動中...',
    emailLabel: 'メールアドレス',
    nameLabel: '氏名',
    usernameLabel: 'ユーザー名',
    passwordLabel: 'パスワード',
    forgotPassword: 'パスワードをお忘れですか？',
    demoPasswordNotice: 'デフォルトのデモパスワードは: fintrack123',
    passwordHelp: '小文字、数字、記号を含む8文字以上。',
    continueBtn: '続ける',
    processingLogin: 'ログイン中...',
    noAccount: 'アカウントをお持ちではありませんか？',
    signUpLink: '新規登録',
    orContinueWith: 'または以下でログイン',
    signInGoogle: 'Googleでログイン',
    signInApple: 'Appleでサインイン',
    signInFacebook: 'Facebookでログイン',
    termsNotice: '続行することにより、FinTrackのプライバシーポリシーと利用規約に同意したことになります。',
    errorRequired: 'メールアドレスまたはユーザー名は必須です。',
    errorPassword: 'パスワードを入力してください。',
    errorWrongCreds: 'メールアドレスまたはパスワードが正しくありません。デモアカウントをお試しください。',

    joinUs: 'アカウント作成',
    signUpSubtitle: 'FinTrackアカウントを作成し、最初のウォレットを設定します。',
    alreadyHaveAccount: 'すでにアカウントをお持ちですか？',
    logInLink: 'ログイン',
    step1Label: '認証情報',
    step2Label: '設定',
    step3Label: 'セキュリティ',
    phoneLabel: '電話番号',
    fullNameLabel: '氏名',
    fullNamePlaceholder: '例: 山田太郎',
    usernameTaken: '既に使用されています',
    usernameAvailable: '利用可能',
    emailTaken: '登録済みのメールアドレス',
    passwordStrengthLabel: '強度:',
    strengthLevels: { empty: '未入力', weak: '弱い', fair: '普通', strong: '強い', veryStrong: '非常に強い' },
    passwordPlaceholder: '8文字以上',
    confirmPasswordLabel: 'パスワードの確認',
    confirmPasswordPlaceholder: 'パスワードを再入力',
    passwordMatch: 'パスワード一致 ✓',
    passwordMismatch: '不一致 ✕',
    nextFinancial: '財務設定へ進む',
    currencyLabel: '主要通貨',
    currencyOptions: { idr: 'ルピア (Rp)', usd: '米ドル ($)', eur: 'ユーロ (€)', sgd: 'シンガポールドル (S$)' },
    paydayCycleLabel: '月給支払い日',
    paydayOptions: { end: '25日 (月末)', start: '1日 (月初)', mid: '15日 (月中)' },
    initialWalletSetup: '初期ウォレットの設定',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: '現金' },
    walletNameLabel: '口座名',
    walletNamePlaceholder: '例: メイン口座',
    initialBalanceLabel: '初期残高',
    backBtn: '戻る',
    nextSecurity: 'セキュリティ設定へ進む',
    pinLabel: '6桁の取引PIN（出金・承認用）',
    pinHelp: '残高の変更や重要な取引の承認にPINが使用されます。',
    twoFactorLabel: '二要素認証 (2FA)',
    twoFactorDesc: '新しいブラウザからログインする際にOTP認証コードを送信。',
    privacyModeLabel: '残高プライバシーモード',
    privacyModeDesc: 'ダッシュボードを開いた際に金額を非表示（••••）にする。',
    summaryTitle: 'プロフィール概要:',
    summaryName: '氏名:',
    summaryWallet: '初期ウォレット:',
    termsAgree: 'FinTrackの利用規約およびプライバシーポリシーに同意します。',
    submittingRegister: 'アカウント登録中...',
    finishRegister: '登録を完了してログイン',

    selectLanguage: '地域と言語の選択',
    selectLanguageSub: 'FinTrackの表示言語を選択してください。',
    searchPlaceholder: '言語または国を検索...',
    regions: { americas: 'アメリカ大陸', europe: 'ヨーロッパ', asia: 'アジア' },

    errNameReq: '氏名は必須です。',
    errUserMin: 'ユーザー名は3文字以上必要です。',
    errUserTaken: 'このユーザー名は既に使用されています。',
    errEmailReq: '有効なメールアドレスを入力してください。',
    errEmailTaken: 'このメールアドレスは既に登録されています。',
    errPwdMin: 'パスワードは8文字以上で設定してください。',
    errPwdMismatch: 'パスワードが一致しません。',
    errWalletReq: '初期ウォレット名を入力してください。',
    errTermsReq: '利用規約への同意が必要です。',
    errPinReq: '取引PINは6桁の数字である必要があります。',
  },

  nl: {
    code: 'NL',
    flag: '🇳🇱',
    name: 'Nederlands',
    brand: 'Fintrack Financieel Beheer',
    heroBadge: 'Beheer uw financiën',
    heroTitle: 'Begin uw reis',
    steps: [
      { num: 1, title: 'Inloggen of account aanmaken', desc: 'Volg deze stappen om uw cashflow en budget te beheren.' },
      { num: 2, title: 'Wallets & budgetten instellen', desc: 'Beheer bankrekeningen, e-wallets en maandelijkse categorieën.' },
      { num: 3, title: 'Dagelijkse rapporten volgen', desc: 'Ontvang geautomatiseerde real-time grafieken en inzichten.' },
    ],
    welcomeBack: 'Welkom terug',
    loginSubtitle: 'Log in op uw FinTrack-account om door te gaan.',
    loginFailed: 'Inloggen mislukt',
    defaultCreds: 'Standaardgegevens beschikbaar',
    useDemo: 'Gebruik demo-account',
    loginSuccess: 'Geldige gegevens! Doorsturen naar FinTrack Dashboard...',
    emailLabel: 'E-mailadres',
    nameLabel: 'Volledige naam',
    usernameLabel: 'Gebruikersnaam',
    passwordLabel: 'Wachtwoord',
    forgotPassword: 'Wachtwoord vergeten?',
    demoPasswordNotice: 'Het standaard demo-wachtwoord is: fintrack123',
    passwordHelp: 'Minimaal 8 tekens met kleine letters, cijfers en symbolen.',
    continueBtn: 'Doorgaan',
    processingLogin: 'Inloggen...',
    noAccount: 'Nog geen account?',
    signUpLink: 'Registreren',
    orContinueWith: 'Of ga verder met',
    signInGoogle: 'Inloggen met Google',
    signInApple: 'Inloggen met Apple',
    signInFacebook: 'Inloggen met Facebook',
    termsNotice: 'Door door te gaan gaat u akkoord met het Privacybeleid en de Voorwaarden van FinTrack.',
    errorRequired: 'E-mailadres of gebruikersnaam is verplicht.',
    errorPassword: 'Wachtwoord mag niet leeg zijn.',
    errorWrongCreds: 'Onjuist e-mailadres of wachtwoord. Controleer of gebruik het demo-account.',

    joinUs: 'Doe mee',
    signUpSubtitle: 'Maak uw financiële account aan en stel uw eerste wallet in.',
    alreadyHaveAccount: 'Al een account?',
    logInLink: 'Inloggen',
    step1Label: 'Inloggegevens',
    step2Label: 'Voorkeuren',
    step3Label: 'Beveiliging',
    phoneLabel: 'Telefoonnummer',
    fullNameLabel: 'Volledige naam',
    fullNamePlaceholder: 'Bijv. Jan Jansen',
    usernameTaken: 'Al in gebruik',
    usernameAvailable: 'Beschikbaar',
    emailTaken: 'E-mail al geregistreerd',
    passwordStrengthLabel: 'Sterkte:',
    strengthLevels: { empty: 'Leeg', weak: 'Zwak', fair: 'Redelijk', strong: 'Sterk', veryStrong: 'Zeer sterk' },
    passwordPlaceholder: 'Minimaal 8 tekens',
    confirmPasswordLabel: 'Bevestig wachtwoord',
    confirmPasswordPlaceholder: 'Typ wachtwoord opnieuw',
    passwordMatch: 'Wachtwoord komt overeen ✓',
    passwordMismatch: 'Komt niet overeen ✕',
    nextFinancial: 'Doorgaan naar financiële voorkeuren',
    currencyLabel: 'Hoofdvaluta',
    currencyOptions: { idr: 'Roepia (Rp)', usd: 'Dollar ($)', eur: 'Euro (€)', sgd: 'SGD (S$)' },
    paydayCycleLabel: 'Maandelijkse betaaldag',
    paydayOptions: { end: 'Dag 25 (Einde van de maand)', start: 'Dag 1 (Begin van de maand)', mid: 'Dag 15 (Midden van de maand)' },
    initialWalletSetup: 'Eerste wallet / rekening instellen',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: 'Contant' },
    walletNameLabel: 'Rekeningnaam',
    walletNamePlaceholder: 'Bijv. Betaalrekening',
    initialBalanceLabel: 'Beginsaldo',
    backBtn: 'Terug',
    nextSecurity: 'Doorgaan naar beveiliging',
    pinLabel: '6-cijferige transactie-PIN',
    pinHelp: 'PIN wordt gebruikt om saldo-updates en grote transacties te autoriseren.',
    twoFactorLabel: 'Tweefactorauthenticatie (2FA)',
    twoFactorDesc: 'Stuur een OTP-code bij inloggen vanaf een nieuwe browser.',
    privacyModeLabel: 'Saldo privacy modus',
    privacyModeDesc: 'Verberg bedragen (••••) standaard bij het openen van het dashboard.',
    summaryTitle: 'Uw profieloverzicht:',
    summaryName: 'Naam:',
    summaryWallet: 'Eerste wallet:',
    termsAgree: 'Ik ga akkoord met de Servicevoorwaarden en het Privacybeleid van FinTrack.',
    submittingRegister: 'Account registreren...',
    finishRegister: 'Registratie voltooien en inloggen',

    selectLanguage: 'Selecteer locatie en taal',
    selectLanguageSub: 'Kies uw weergavetaal voor FinTrack.',
    searchPlaceholder: 'Zoek taal of land...',
    regions: { americas: 'Amerika', europe: 'Europa', asia: 'Azië' },

    errNameReq: 'Volledige naam is verplicht.',
    errUserMin: 'Gebruikersnaam moet minimaal 3 tekens zijn.',
    errUserTaken: 'Deze gebruikersnaam is al bezet.',
    errEmailReq: 'Geldig e-mailadres is verplicht.',
    errEmailTaken: 'E-mailadres is al geregistreerd.',
    errPwdMin: 'Wachtwoord moet minimaal 8 tekens lang zijn.',
    errPwdMismatch: 'Wachtwoorden komen niet overeen.',
    errWalletReq: 'Naam van de eerste wallet mag niet leeg zijn.',
    errTermsReq: 'U moet akkoord gaan met de voorwaarden.',
    errPinReq: 'Transactie-PIN moet 6 cijfers bevatten.',
  },

  hi: {
    code: 'HI',
    flag: '🇮🇳',
    name: 'हिन्दी (Hindi)',
    brand: 'Fintrack Financial Management',
    heroBadge: 'अपने वित्त का प्रबंधन करें',
    heroTitle: 'Start your Journey',
    steps: [
      { num: 1, title: 'साइन इन करें या अपना खाता पंजीकृत करें', desc: 'अपने नकदी प्रवाह और बजट का प्रबंधन शुरू करने के लिए इन आसान चरणों का पालन करें।' },
      { num: 2, title: 'वॉलेट और बजट सीमा निर्धारित करें', desc: 'अपने बैंक खातों, ई-वॉलेट और मासिक खर्च श्रेणियों को व्यवस्थित करें।' },
      { num: 3, title: 'दैनिक लेनदेन रिपोर्ट ट्रैक करें', desc: 'स्वचालित रीयल-टाइम चार्ट और स्मार्ट वित्तीय अंतर्दृष्टि प्राप्त करें।' },
    ],
    welcomeBack: 'वापसी पर स्वागत है',
    loginSubtitle: 'जारी रखने के लिए अपने FinTrack खाते में साइन इन करें।',
    loginFailed: 'साइन इन विफल हुआ',
    defaultCreds: 'डिफ़ॉल्ट क्रेडेंशियल्स उपलब्ध हैं',
    useDemo: 'डेमो खाते का उपयोग करें',
    loginSuccess: 'क्रेडेंशियल्स मान्य हैं! FinTrack डैशबोर्ड पर पुनर्निर्देशित किया जा रहा है...',
    emailLabel: 'ईमेल पता',
    nameLabel: 'पूरा नाम',
    usernameLabel: 'उपयोगकर्ता नाम (Username)',
    passwordLabel: 'पासवर्ड',
    forgotPassword: 'पासवर्ड भूल गए?',
    demoPasswordNotice: 'डिफ़ॉल्ट डेमो खाता पासवर्ड है: fintrack123',
    passwordHelp: 'कम से कम 8 अक्षर, छोटे अक्षर, संख्याएँ और प्रतीकों का संयोजन।',
    continueBtn: 'जारी रखें (Continue)',
    processingLogin: 'साइन इन हो रहा है...',
    noAccount: 'खाता नहीं है?',
    signUpLink: 'साइन अप करें (Sign up)',
    orContinueWith: 'या इसके साथ जारी रखें',
    signInGoogle: 'Google के साथ साइन इन करें',
    signInApple: 'Apple के साथ साइन in करें',
    signInFacebook: 'Facebook के साथ साइन in करें',
    termsNotice: 'जारी रखकर, आप Fintrack Financial Management की गोपनीयता नीति और सेवा की शर्तों से सहमत होते हैं।',
    errorRequired: 'ईमेल पता या उपयोगकर्ता नाम आवश्यक है।',
    errorPassword: 'पासवर्ड खाली नहीं हो सकता।',
    errorWrongCreds: 'आपके द्वारा दर्ज किया गया ईमेल या पासवर्ड गलत है। कृपया पुनः जांचें या आधिकारिक डेमो खाते का उपयोग करें।',

    joinUs: 'हमारे साथ जुड़ें (Join Us)',
    signUpSubtitle: 'अपना वित्तीय खाता बनाएं और अपना पहला वॉलेट सेट करें।',
    alreadyHaveAccount: 'क्या आपके पास पहले से एक खाता है?',
    logInLink: 'लॉग इन करें (Log in)',
    step1Label: 'क्रेडेंशियल्स',
    step2Label: 'प्राथमिकताएं',
    step3Label: 'सुरक्षा',
    phoneLabel: 'फ़ोन नंबर',
    fullNameLabel: 'पूरा नाम',
    fullNamePlaceholder: 'उदा. राहुल शर्मा',
    usernameTaken: 'पहले से उपयोग में है',
    usernameAvailable: 'उपलब्ध है',
    emailTaken: 'ईमेल पहले से पंजीकृत है',
    passwordStrengthLabel: 'मजबूती:',
    strengthLevels: { empty: 'खाली', weak: 'कमज़ोर', fair: 'मध्यम', strong: 'मजबूत', veryStrong: 'अत्यंत मजबूत' },
    passwordPlaceholder: 'कम से कम 8 अक्षर',
    confirmPasswordLabel: 'पासवर्ड की पुष्टि करें',
    confirmPasswordPlaceholder: 'पासवर्ड पुनः दर्ज करें',
    passwordMatch: 'पासवर्ड मेल खाता है ✓',
    passwordMismatch: 'पासवर्ड मेल नहीं खाता ✕',
    nextFinancial: 'वित्तीय प्राथमिकताओं पर आगे बढ़ें',
    currencyLabel: 'मुख्य मुद्रा',
    currencyOptions: { idr: 'रुपया (Rp)', usd: 'डॉलर ($)', eur: 'यूरो (€)', sgd: 'SGD (S$)', inr: 'भारतीय रुपया (₹)' },
    paydayCycleLabel: 'मासिक वेतन चक्र',
    paydayOptions: { end: 'दिन 25 (महीने का अंत)', start: 'दिन 1 (महीने की शुरुआत)', mid: 'दिन 15 (महीने का मध्य)' },
    initialWalletSetup: 'पहला वॉलेट / खाता सेट करें',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: 'नकद (Cash)' },
    walletNameLabel: 'खाते का नाम',
    walletNamePlaceholder: 'उदा. मुख्य खाता',
    initialBalanceLabel: 'प्रारंभिक शेष',
    backBtn: 'वापस (Back)',
    nextSecurity: 'सुरक्षा पर आगे बढ़ें',
    pinLabel: '6-अंकीय लेनदेन पिन (Transaction PIN)',
    pinHelp: 'शेष राशि अपडेट और बड़े लेनदेन को अधिकृत करने के लिए पिन का उपयोग किया जाता है।',
    twoFactorLabel: 'द्वि-कारक प्रमाणीकरण (2FA)',
    twoFactorDesc: 'नए ब्राउज़र से साइन इन करते समय OTP सत्यापन कोड भेजें।',
    privacyModeLabel: 'शेष राशि गोपनीयता मोड',
    privacyModeDesc: 'डैशबोर्ड खोलते समय डिफ़ॉल्ट रूप से राशियों को छिपाएं (••••)।',
    summaryTitle: 'आपकी प्रोफ़ाइल का सारांश:',
    summaryName: 'नाम:',
    summaryWallet: 'पहला वॉलेट:',
    termsAgree: 'मैं Fintrack Financial Management की सेवा की शर्तों और गोपनीयता नीति से सहमत हूँ।',
    submittingRegister: 'खाता पंजीकृत हो रहा है...',
    finishRegister: 'पंजीकरण पूरा करें और साइन इन करें',

    selectLanguage: 'स्थान और भाषा चुनें',
    selectLanguageSub: 'FinTrack के लिए अपनी पसंदीदा प्रदर्शन भाषा चुनें।',
    searchPlaceholder: 'भाषा या देश खोजें...',
    regions: { americas: 'The Americas', europe: 'Europe', asia: 'Asia' },

    errNameReq: 'पूरा नाम आवश्यक है।',
    errUserMin: 'उपयोगकर्ता नाम कम से कम 3 अक्षरों का होना चाहिए।',
    errUserTaken: 'यह उपयोगकर्ता नाम पहले से ही किसी अन्य खाते द्वारा लिया जा चुका है।',
    errEmailReq: 'वैध ईमेल पता आवश्यक है।',
    errEmailTaken: 'ईमेल पहले से पंजीकृत है। कृपया लॉग इन करें या अन्य ईमेल का उपयोग करें।',
    errPwdMin: 'पासवर्ड कम से कम 8 अक्षरों का संख्याओं/प्रतीकों के साथ होना चाहिए।',
    errPwdMismatch: 'पुष्टि किया गया पासवर्ड मेल नहीं खाता है।',
    errWalletReq: 'पहले वॉलेट का नाम खाली नहीं हो सकता।',
    errTermsReq: 'आपको सेवा की शर्तों और गोपनीयता नीति से सहमत होना होगा।',
    errPinReq: 'लेनदेन पिन 6 अंकों का होना चाहिए।',
  },

  pt: {
    code: 'PT',
    flag: '🇧🇷',
    name: 'Português',
    brand: 'Fintrack Financial Management',
    heroBadge: 'Gerencie Suas Finanças',
    heroTitle: 'Start your Journey',
    steps: [
      { num: 1, title: 'Entre ou cadastre sua conta', desc: 'Siga estas etapas simples para começar a gerenciar seu fluxo de caixa e orçamento.' },
      { num: 2, title: 'Configure carteiras e limites de orçamento', desc: 'Organize suas contas bancárias, carteiras digitais e categorias de gastos mensais.' },
      { num: 3, title: 'Acompanhe relatórios diários de transações', desc: 'Obtenha gráficos automáticos em tempo real e insights financeiros inteligentes.' },
    ],
    welcomeBack: 'Bem-vindo de volta',
    loginSubtitle: 'Faça login na sua conta FinTrack para continuar.',
    loginFailed: 'Falha no Login',
    defaultCreds: 'Credenciais Padrão Disponíveis',
    useDemo: 'Usar Conta Demo',
    loginSuccess: 'Credenciais válidas! Redirecionando para o Painel FinTrack...',
    emailLabel: 'Endereço de E-mail',
    nameLabel: 'Nome de Usuário',
    usernameLabel: 'Nome de Usuário (Username)',
    passwordLabel: 'Senha',
    forgotPassword: 'Esqueceu a senha?',
    demoPasswordNotice: 'A senha padrão da conta demo é: fintrack123',
    passwordHelp: 'Mínimo de 8 caracteres, combinando letras minúsculas, números e símbolos.',
    continueBtn: 'Continuar (Continue)',
    processingLogin: 'Entrando...',
    noAccount: 'Não tem uma conta?',
    signUpLink: 'Cadastre-se (Sign up)',
    orContinueWith: 'Ou continue com',
    signInGoogle: 'Entrar com Google',
    signInApple: 'Entrar com Apple',
    signInFacebook: 'Entrar com Facebook',
    termsNotice: 'Ao continuar, você concorda com a Política de Privacidade e os Termos de Serviço da Fintrack Financial Management.',
    errorRequired: 'Endereço de e-mail ou nome de usuário é obrigatório.',
    errorPassword: 'A senha não pode estar vazia.',
    errorWrongCreds: 'O e-mail ou senha inseridos estão incorretos. Verifique novamente ou use a Conta Demo oficial.',

    joinUs: 'Junte-se a nós (Join Us)',
    signUpSubtitle: 'Crie sua conta financeira e configure sua primeira carteira.',
    alreadyHaveAccount: 'Já possui uma conta?',
    logInLink: 'Entrar (Log in)',
    step1Label: 'Credenciais',
    step2Label: 'Preferências',
    step3Label: 'Segurança',
    phoneLabel: 'Número de Telefone',
    fullNameLabel: 'Nome Completo',
    fullNamePlaceholder: 'Ex.: Carlos Silva',
    usernameTaken: 'Já em uso',
    usernameAvailable: 'Disponível',
    emailTaken: 'E-mail já cadastrado',
    passwordStrengthLabel: 'Força:',
    strengthLevels: { empty: 'Vazio', weak: 'Fraco', fair: 'Razoável', strong: 'Forte', veryStrong: 'Muito Forte' },
    passwordPlaceholder: 'No mínimo 8 caracteres',
    confirmPasswordLabel: 'Confirmar Senha',
    confirmPasswordPlaceholder: 'Digite a senha novamente',
    passwordMatch: 'As senhas coincidem ✓',
    passwordMismatch: 'As senhas não coincidem ✕',
    nextFinancial: 'Continuar para Preferências Financeiras',
    currencyLabel: 'Moeda Principal',
    currencyOptions: { idr: 'Rupia (Rp)', usd: 'Dólar ($)', eur: 'Euro (€)', sgd: 'Dólar de Cingapura (S$)', brl: 'Real (R$)' },
    paydayCycleLabel: 'Ciclo Mensal de Pagamento',
    paydayOptions: { end: 'Dia 25 (Fim do mês)', start: 'Dia 1 (Início do mês)', mid: 'Dia 15 (Meio do mês)' },
    initialWalletSetup: 'Configurar Carteira Inicial / Conta',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: 'Dinheiro (Cash)' },
    walletNameLabel: 'Nome da Conta',
    walletNamePlaceholder: 'Ex.: Conta Corrente',
    initialBalanceLabel: 'Saldo Inicial',
    backBtn: 'Voltar (Back)',
    nextSecurity: 'Continuar para Segurança',
    pinLabel: 'PIN de Transação de 6 Dígitos',
    pinHelp: 'O PIN é usado para autorizar atualizações de saldo e grandes transações.',
    twoFactorLabel: 'Autenticação de Dois Fatores (2FA)',
    twoFactorDesc: 'Enviar código OTP ao fazer login de um novo navegador.',
    privacyModeLabel: 'Modo de Privacidade de Saldo',
    privacyModeDesc: 'Ocultar valores (••••) por padrão ao abrir o painel.',
    summaryTitle: 'Resumo do seu Perfil:',
    summaryName: 'Nome:',
    summaryWallet: 'Primeira Carteira:',
    termsAgree: 'Concordo com os Termos de Serviço e a Política de Privacidade da Fintrack Financial Management.',
    submittingRegister: 'Cadastrando Conta...',
    finishRegister: 'Concluir Cadastro e Entrar',

    selectLanguage: 'Selecionar Localização e Idioma',
    selectLanguageSub: 'Escolha o idioma de exibição de sua preferência para o FinTrack.',
    searchPlaceholder: 'Pesquisar idioma ou país...',
    regions: { americas: 'The Americas', europe: 'Europe', asia: 'Asia' },

    errNameReq: 'O nome completo é obrigatório.',
    errUserMin: 'O nome de usuário deve ter pelo menos 3 caracteres.',
    errUserTaken: 'Este nome de usuário já está em uso.',
    errEmailReq: 'Um endereço de e-mail válido é obrigatório.',
    errEmailTaken: 'Este e-mail já está cadastrado. Faça login ou use outro e-mail.',
    errPwdMin: 'A senha deve ter pelo menos 8 caracteres com números/símbolos.',
    errPwdMismatch: 'As senhas não coincidem.',
    errWalletReq: 'O nome da primeira carteira não pode estar vazio.',
    errTermsReq: 'Você deve concordar com os Termos de Serviço e a Política de Privacidade.',
    errPinReq: 'O PIN de transação deve ter 6 dígitos.',
  },

  ms: {
    code: 'MS',
    flag: '🇸🇬',
    name: 'Bahasa Melayu',
    brand: 'Fintrack Financial Management',
    heroBadge: 'Urus Kewangan Anda',
    heroTitle: 'Start your Journey',
    steps: [
      { num: 1, title: 'Log masuk atau daftar akaun anda', desc: 'Ikuti langkah mudah ini untuk mula mengurus aliran tunai dan belanjawan anda.' },
      { num: 2, title: 'Sediakan dompet & had belanjawan', desc: 'Susun akaun bank, e-dompet, dan kategori perbelanjaan bulanan anda.' },
      { num: 3, title: 'Jejak laporan transaksi harian', desc: 'Dapatkan carta masa nyata automatik dan cerapan kewangan pintar.' },
    ],
    welcomeBack: 'Selamat Kembali',
    loginSubtitle: 'Log masuk ke akaun FinTrack anda untuk meneruskan.',
    loginFailed: 'Log Masuk Gagal',
    defaultCreds: 'Kelayakan Lalai Tersedia',
    useDemo: 'Gunakan Akaun Demo',
    loginSuccess: 'Kelayakan sah! Mengalihkan ke Papan Pemuka FinTrack...',
    emailLabel: 'Alamat Emel',
    nameLabel: 'Nama Penuh',
    usernameLabel: 'Nama Pengguna (Username)',
    passwordLabel: 'Kata Laluan',
    forgotPassword: 'Lupa kata laluan?',
    demoPasswordNotice: 'Kata laluan akaun demo lalai ialah: fintrack123',
    passwordHelp: 'Minimum 8 aksara, gabungan huruf kecil, nombor dan simbol.',
    continueBtn: 'Teruskan (Continue)',
    processingLogin: 'Memproses Log Masuk...',
    noAccount: 'Belum mempunyai akaun?',
    signUpLink: 'Daftar (Sign up)',
    orContinueWith: 'Atau teruskan dengan',
    signInGoogle: 'Log masuk dengan Google',
    signInApple: 'Log masuk dengan Apple',
    signInFacebook: 'Log masuk dengan Facebook',
    termsNotice: 'Dengan meneruskan, anda bersetuju dengan Dasar Privasi dan Terma Perkhidmatan Fintrack Financial Management.',
    errorRequired: 'Alamat emel atau nama pengguna diperlukan.',
    errorPassword: 'Kata laluan tidak boleh kosong.',
    errorWrongCreds: 'Emel atau kata laluan yang dimasukkan tidak betul. Sila semak semula atau gunakan Akaun Demo rasmi.',

    joinUs: 'Sertai Kami (Join Us)',
    signUpSubtitle: 'Cipta akaun kewangan anda dan sediakan dompet pertama anda.',
    alreadyHaveAccount: 'Sudah mempunyai akaun?',
    logInLink: 'Log masuk (Log in)',
    step1Label: 'Kelayakan',
    step2Label: 'Keutamaan',
    step3Label: 'Keselamatan',
    phoneLabel: 'Nombor Telefon',
    fullNameLabel: 'Nama Penuh',
    fullNamePlaceholder: 'Cth., Ahmad Razali',
    usernameTaken: 'Telah digunakan',
    usernameAvailable: 'Boleh digunakan',
    emailTaken: 'Emel sudah didaftarkan',
    passwordStrengthLabel: 'Kekuatan:',
    strengthLevels: { empty: 'Kosong', weak: 'Lemah', fair: 'Sederhana', strong: 'Kuat', veryStrong: 'Sangat Kuat' },
    passwordPlaceholder: 'Sekurang-kurangnya 8 aksara',
    confirmPasswordLabel: 'Sahkan Kata Laluan',
    confirmPasswordPlaceholder: 'Taip semula kata laluan',
    passwordMatch: 'Kata laluan sepadan ✓',
    passwordMismatch: 'Kata laluan tidak sepadan ✕',
    nextFinancial: 'Teruskan ke Keutamaan Kewangan',
    currencyLabel: 'Mata Wang Utama',
    currencyOptions: { idr: 'Rupiah (Rp)', usd: 'Dolar ($)', eur: 'Euro (€)', sgd: 'Dolar Singapura (S$)' },
    paydayCycleLabel: 'Kitaran Hari Gaji Bulanan',
    paydayOptions: { end: 'Hari ke-25 (Akhir Bulan)', start: 'Hari pertama (Awal Bulan)', mid: 'Hari ke-15 (Pertengahan Bulan)' },
    initialWalletSetup: 'Sediakan Dompet / Akaun Pertama',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: 'Tunai (Cash)' },
    walletNameLabel: 'Nama Akaun',
    walletNamePlaceholder: 'Cth., Akaun Semasa',
    initialBalanceLabel: 'Baki Awal',
    backBtn: 'Kembali (Back)',
    nextSecurity: 'Teruskan ke Keselamatan',
    pinLabel: 'PIN Transaksi 6 Digit',
    pinHelp: 'PIN digunakan untuk mengesahkan kemas kini baki dan transaksi besar.',
    twoFactorLabel: 'Pengesahan Dua Faktor (2FA)',
    twoFactorDesc: 'Hantar kod pengesahan OTP semasa log masuk dari pelayar baharu.',
    privacyModeLabel: 'Mod Privasi Baki',
    privacyModeDesc: 'Sembunyikan jumlah (••••) secara lalai apabila membuka papan pemuka.',
    summaryTitle: 'Ringkasan Profil Anda:',
    summaryName: 'Nama:',
    summaryWallet: 'Dompet Pertama:',
    termsAgree: 'Saya bersetuju dengan Terma Perkhidmatan dan Dasar Privasi Fintrack Financial Management.',
    submittingRegister: 'Mendaftarkan Akaun...',
    finishRegister: 'Selesaikan Pendaftaran & Log Masuk',

    selectLanguage: 'Pilih Lokasi & Bahasa',
    selectLanguageSub: 'Pilih bahasa paparan pilihan anda untuk FinTrack.',
    searchPlaceholder: 'Cari bahasa atau negara...',
    regions: { americas: 'The Americas', europe: 'Europe', asia: 'Asia' },

    errNameReq: 'Nama penuh diperlukan.',
    errUserMin: 'Nama pengguna mestilah sekurang-kurangnya 3 aksara.',
    errUserTaken: 'Nama pengguna tersebut telah digunakan.',
    errEmailReq: 'Alamat emel yang sah diperlukan.',
    errEmailTaken: 'Emel telah didaftarkan. Sila log masuk atau gunakan emel lain.',
    errPwdMin: 'Kata laluan mestilah sekurang-kurangnya 8 aksara dengan nombor/simbol.',
    errPwdMismatch: 'Pengesahan kata laluan tidak sepadan.',
    errWalletReq: 'Nama dompet pertama tidak boleh kosong.',
    errTermsReq: 'Anda mesti bersetuju dengan Terma Perkhidmatan & Dasar Privasi.',
    errPinReq: 'PIN Transaksi mestilah 6 digit nombor.',
  },

  zh: {
    code: 'ZH',
    flag: '🇨🇳',
    name: '简体中文',
    brand: 'Fintrack Financial Management',
    heroBadge: '管理您的财务',
    heroTitle: 'Start your Journey',
    steps: [
      { num: 1, title: '登录或注册您的账户', desc: '按照以下简单步骤开始管理您的现金流和预算。' },
      { num: 2, title: '设置钱包和预算限额', desc: '组织您的银行账户、电子钱包和每月支出类别。' },
      { num: 3, title: '跟踪每日交易报告', desc: '获取自动化实时图表和智能财务洞察。' },
    ],
    welcomeBack: '欢迎回来',
    loginSubtitle: '登录您的 FinTrack 账户以继续。',
    loginFailed: '登录失败',
    defaultCreds: '可用默认凭据',
    useDemo: '使用演示账户',
    loginSuccess: '凭据有效！正在跳转至 FinTrack 控制台...',
    emailLabel: '电子邮箱地址',
    nameLabel: '完整姓名',
    usernameLabel: '用户名 (Username)',
    passwordLabel: '密码',
    forgotPassword: '忘记密码？',
    demoPasswordNotice: '默认演示账户密码为：fintrack123',
    passwordHelp: '至少 8 个字符，包含小写字母、数字和符号。',
    continueBtn: '继续 (Continue)',
    processingLogin: '正在登录...',
    noAccount: '还没有账户？',
    signUpLink: '立即注册 (Sign up)',
    orContinueWith: '或通过以下方式继续',
    signInGoogle: '使用 Google 登录',
    signInApple: '使用 Apple 登录',
    signInFacebook: '使用 Facebook 登录',
    termsNotice: '继续即表示您同意 Fintrack Financial Management 的隐私政策和服务条款。',
    errorRequired: '电子邮箱或用户名必填。',
    errorPassword: '密码不能为空。',
    errorWrongCreds: '您输入的邮箱或密码有误，请重新检查或使用官方演示账户。',

    joinUs: '加入我们 (Join Us)',
    signUpSubtitle: '创建您的财务账户并设置您的第一个钱包。',
    alreadyHaveAccount: '已有账户？',
    logInLink: '立即登录 (Log in)',
    step1Label: '账户凭据',
    step2Label: '偏好设置',
    step3Label: '安全设置',
    phoneLabel: '电话号码',
    fullNameLabel: '完整姓名',
    fullNamePlaceholder: '例如：张伟',
    usernameTaken: '已被占用',
    usernameAvailable: '可用',
    emailTaken: '邮箱已被注册',
    passwordStrengthLabel: '密码强度：',
    strengthLevels: { empty: '空', weak: '弱', fair: '一般', strong: '强', veryStrong: '非常强' },
    passwordPlaceholder: '至少 8 个字符',
    confirmPasswordLabel: '确认密码',
    confirmPasswordPlaceholder: '再次输入密码',
    passwordMatch: '密码匹配 ✓',
    passwordMismatch: '密码不匹配 ✕',
    nextFinancial: '继续设置财务偏好',
    currencyLabel: '主要货币',
    currencyOptions: { idr: '印尼卢比 (Rp)', usd: '美元 ($)', eur: '欧元 (€)', cny: '人民币 (¥)', sgd: '新加坡元 (S$)' },
    paydayCycleLabel: '每月发薪周期',
    paydayOptions: { end: '每月 25 日 (月末)', start: '每月 1 日 (月初)', mid: '每月 15 日 (月中)' },
    initialWalletSetup: '设置初始钱包 / 账户',
    walletTypes: { bca: 'BCA', mandiri: 'Mandiri', gopay: 'GoPay', ovo: 'OVO', cash: '现金 (Cash)' },
    walletNameLabel: '账户名称',
    walletNamePlaceholder: '例如：常用储蓄卡',
    initialBalanceLabel: '初始余额',
    backBtn: '返回 (Back)',
    nextSecurity: '继续设置安全项',
    pinLabel: '6 位交易安全 PIN 码',
    pinHelp: 'PIN 码用于授权余额变更和大额交易。',
    twoFactorLabel: '双重身份验证 (2FA)',
    twoFactorDesc: '从新浏览器登录时发送 OTP 验证码。',
    privacyModeLabel: '余额隐私模式',
    privacyModeDesc: '打开控制台时默认隐藏金额 (••••)。',
    summaryTitle: '您的个人资料摘要：',
    summaryName: '姓名：',
    summaryWallet: '首个钱包：',
    termsAgree: '我同意 Fintrack Financial Management 的服务条款和隐私政策。',
    submittingRegister: '正在注册账户...',
    finishRegister: '完成注册并登录',

    selectLanguage: '选择地区与语言',
    selectLanguageSub: '选择您偏好的 FinTrack 显示语言。',
    searchPlaceholder: '搜索语言或国家/地区...',
    regions: { americas: 'The Americas', europe: 'Europe', asia: 'Asia' },

    errNameReq: '必须填写完整姓名。',
    errUserMin: '用户名至少需要 3 个字符。',
    errUserTaken: '该用户名已被其他账户占用。',
    errEmailReq: '必须填写有效的电子邮箱。',
    errEmailTaken: '该邮箱已注册，请直接登录或使用其他邮箱。',
    errPwdMin: '密码必须至少 8 个字符，并包含数字/符号。',
    errPwdMismatch: '确认密码不匹配。',
    errWalletReq: '首个钱包名称不能为空。',
    errTermsReq: '您必须同意服务条款和隐私政策。',
    errPinReq: '交易 PIN 码必须为 6 位数字。',
  },
};

// Opsi Pilihan Wilayah & Negara dengan ID Unik per Negara
const locationOptions = [
  // The Americas
  { id: 'en-US', country: 'United States', name: 'English (US)', flag: '🇺🇸', region: 'The Americas', code: 'US', lang: 'en' },
  { id: 'es-MX', country: 'México', name: 'Español (México)', flag: '🇲🇽', region: 'The Americas', code: 'MX', lang: 'es' },
  { id: 'pt-BR', country: 'Brasil (Brazil)', name: 'Português', flag: '🇧🇷', region: 'The Americas', code: 'BR', lang: 'pt' },
  { id: 'es-CO', country: 'Colombia', name: 'Español', flag: '🇨🇴', region: 'The Americas', code: 'CO', lang: 'es' },
  { id: 'es-AR', country: 'Argentina', name: 'Español', flag: '🇦🇷', region: 'The Americas', code: 'AR', lang: 'es' },
  { id: 'es-CL', country: 'Chile', name: 'Español', flag: '🇨🇱', region: 'The Americas', code: 'CL', lang: 'es' },
  // Europe
  { id: 'en-GB', country: 'United Kingdom', name: 'English (UK)', flag: '🇬🇧', region: 'Europe', code: 'UK', lang: 'en' },
  { id: 'de-DE', country: 'Deutschland', name: 'Deutsch', flag: '🇩🇪', region: 'Europe', code: 'DE', lang: 'de' },
  { id: 'fr-FR', country: 'France', name: 'Français', flag: '🇫🇷', region: 'Europe', code: 'FR', lang: 'fr' },
  { id: 'es-ES', country: 'España', name: 'Español', flag: '🇪🇸', region: 'Europe', code: 'ES', lang: 'es' },
  { id: 'nl-NL', country: 'Nederland', name: 'Nederlands', flag: '🇳🇱', region: 'Europe', code: 'NL', lang: 'nl' },
  { id: 'de-AT', country: 'Österreich', name: 'Deutsch', flag: '🇦🇹', region: 'Europe', code: 'AT', lang: 'de' },
  // Asia
  { id: 'id-ID', country: 'Indonesia', name: 'Bahasa Indonesia', flag: '🇮🇩', region: 'Asia', code: 'ID', lang: 'id' },
  { id: 'ms-SG', country: 'Singapore', name: 'Bahasa Melayu', flag: '🇸🇬', region: 'Asia', code: 'SG', lang: 'ms' },
  { id: 'ja-JP', country: '日本 (Japan)', name: '日本語', flag: '🇯🇵', region: 'Asia', code: 'JA', lang: 'ja' },
  { id: 'zh-CN', country: '中国大陆 (Mainland China)', name: '简体中文', flag: '🇨🇳', region: 'Asia', code: 'CN', lang: 'zh' },
  { id: 'hi-IN', country: 'India', name: 'हिन्दी (Hindi)', flag: '🇮🇳', region: 'Asia', code: 'IN', lang: 'hi' },
];

export default function Login({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  // Bahasa & Lokasi State (Dengan ID Unik per Negara Agar Tidak Bentrok)
  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      return localStorage.getItem('fintrack_location') || 'id-ID';
    } catch (e) {
      return 'id-ID';
    }
  });
  const [showLangModal, setShowLangModal] = useState(false);
  const [langSearch, setLangSearch] = useState('');

  const currentLocation = locationOptions.find((l) => l.id === selectedLocation) || 
    locationOptions.find((l) => l.id === 'id-ID') || 
    locationOptions[0];

  const t = translations[currentLocation.lang] || translations.id;

  // Status ketersediaan dari server
  const [loginUsernameExists, setLoginUsernameExists] = useState(null);
  const [regAvailability, setRegAvailability] = useState({ username_taken: false, email_taken: false });
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Reset Password (dari tautan email: /?reset_token=...&email=...)
  const resetParams = new URLSearchParams(window.location.search);
  const [resetToken] = useState(resetParams.get('reset_token') || '');
  const [resetEmail] = useState(resetParams.get('email') || '');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const isResetMode = Boolean(resetToken && resetEmail);

  // Login States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginName, setLoginName] = useState('');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginShowPassword, setLoginShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginShake, setLoginShake] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  // Forgot Password States
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [isSendingForgot, setIsSendingForgot] = useState(false);

  // Sign Up Multi-Step Wizard States
  const [regStep, setRegStep] = useState(1);
  const [regPhone, setRegPhone] = useState('+62 812 3456 7890');
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regShowPassword, setRegShowPassword] = useState(false);
  const [regCurrency, setRegCurrency] = useState('IDR');
  const [regPayday, setRegPayday] = useState('25');
  const [regWalletType, setRegWalletType] = useState('BCA');
  const [regWalletName, setRegWalletName] = useState('BCA Utama');
  const [regInitialBalance, setRegInitialBalance] = useState('10000000');
  const [regPin, setRegPin] = useState('123456');
  const [reg2FA, setReg2FA] = useState(true);
  const [regPrivacyMode, setRegPrivacyMode] = useState(false);
  const [regAgreeTerms, setRegAgreeTerms] = useState(true);
  const [regError, setRegError] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);

  // Auto transition hero step cards setiap 4.5 detik
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const triggerShake = () => {
    setLoginShake(true);
    setTimeout(() => setLoginShake(false), 500);
  };

  // Cek ketersediaan username/email ke server (debounce 400ms)
  useEffect(() => {
    const username = loginUsername.trim();
    if (!username) { setLoginUsernameExists(null); return; }
    const timer = setTimeout(async () => {
      try {
        const res = await authService.checkAvailability({ username });
        setLoginUsernameExists(res.username_taken);
      } catch { setLoginUsernameExists(null); }
    }, 400);
    return () => clearTimeout(timer);
  }, [loginUsername]);

  useEffect(() => {
    const username = regUsername.trim();
    const email = regEmail.trim();
    if (username.length < 3 && email.length < 5) { setRegAvailability({ username_taken: false, email_taken: false }); return; }
    const timer = setTimeout(async () => {
      try {
        const res = await authService.checkAvailability({
          username: username.length >= 3 ? username : undefined,
          email: email.length >= 5 ? email : undefined,
        });
        setRegAvailability(res);
      } catch { /* abaikan, server tetap memvalidasi saat submit */ }
    }, 400);
    return () => clearTimeout(timer);
  }, [regUsername, regEmail]);

  // Login Submit Handler (API Laravel)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    const target = (loginEmail || loginUsername || '').trim();
    const targetPwd = loginPassword || '';

    if (!target) {
      setLoginError(t.errorRequired);
      triggerShake();
      return;
    }

    if (!targetPwd) {
      setLoginError(t.errorPassword);
      triggerShake();
      return;
    }

    setLoginSubmitting(true);
    try {
      const user = await authService.login(target, targetPwd);
      setLoginSuccess(true);
      setTimeout(() => onLogin(user), 400);
    } catch (err) {
      setLoginError(apiErrorMessage(err, t.errorWrongCreds));
      triggerShake();
    } finally {
      setLoginSubmitting(false);
    }
  };

  // Helper 1-Click Gunakan Akun Demo (akun hasil seeder backend)
  const handleUseDemoAccount = () => {
    setLoginEmail('demo@fintrack.local');
    setLoginName('Yoga May Suhendra');
    setLoginUsername('yogamays');
    setLoginPassword('fintrack123');
    setLoginError('');
  };

  // Reset Password Submit (token dari email)
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetError('');
    if (resetPassword.length < 8) { setResetError(t.errPwdMin); return; }
    if (resetPassword !== resetConfirm) { setResetError(t.errPwdMismatch); return; }
    setResetSubmitting(true);
    try {
      const res = await authService.resetPassword({
        token: resetToken,
        email: resetEmail,
        password: resetPassword,
        password_confirmation: resetConfirm,
      });
      setResetSuccess(res.message || 'Password berhasil diubah. Silakan login.');
      window.history.replaceState({}, '', window.location.pathname);
    } catch (err) {
      setResetError(apiErrorMessage(err, 'Tautan reset tidak valid atau sudah kedaluwarsa.'));
    } finally {
      setResetSubmitting(false);
    }
  };

  // Forgot Password Submit Handler (email dikirim oleh backend Laravel)
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    const targetEmail = (forgotEmail || '').trim().toLowerCase();
    if (!targetEmail) {
      setForgotError(t.errEmailReq || 'Silakan masukkan alamat email Anda.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setForgotError('Format alamat email tidak valid.');
      return;
    }

    setIsSendingForgot(true);
    try {
      const res = await authService.forgotPassword(targetEmail);
      setForgotSuccess(
        res.message || `Tautan reset password telah dikirim ke ${targetEmail}. Periksa kotak masuk atau folder spam.`
      );
    } catch (err) {
      setForgotError(apiErrorMessage(err, 'Gagal mengirim email reset password.'));
    } finally {
      setIsSendingForgot(false);
    }
  };

  // Password Strength Calculator
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: t.strengthLevels.empty, color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) score++;

    if (score <= 1) return { score: 1, label: t.strengthLevels.weak, color: 'bg-rose-500', width: '25%' };
    if (score === 2) return { score: 2, label: t.strengthLevels.fair, color: 'bg-amber-500', width: '50%' };
    if (score === 3) return { score: 3, label: t.strengthLevels.strong, color: 'bg-blue-500', width: '75%' };
    return { score: 4, label: t.strengthLevels.veryStrong, color: 'bg-emerald-500', width: '100%' };
  };

  const isLoginUsernameMatch = loginUsername.trim().length > 0 && loginUsernameExists === true;

  const pwdStrength = getPasswordStrength(regPassword);
  const isUsernameTaken = regUsername.length >= 3 && regAvailability.username_taken;
  const isEmailTaken = regEmail.length >= 5 && regAvailability.email_taken;

  // Sign Up Multi-Step Next Handler
  const handleNextRegStep = () => {
    setRegError('');

    if (regStep === 1) {
      if (!regFullName.trim()) {
        setRegError(t.errNameReq);
        return;
      }
      if (!regUsername.trim() || regUsername.length < 3) {
        setRegError(t.errUserMin);
        return;
      }
      if (isUsernameTaken) {
        setRegError(t.errUserTaken);
        return;
      }
      if (!regEmail.trim() || !regEmail.includes('@')) {
        setRegError(t.errEmailReq);
        return;
      }
      if (isEmailTaken) {
        setRegError(t.errEmailTaken);
        return;
      }
      if (regPassword.length < 8) {
        setRegError(t.errPwdMin);
        return;
      }
      if (regPassword !== regConfirmPassword) {
        setRegError(t.errPwdMismatch);
        return;
      }
      setRegStep(2);
    } else if (regStep === 2) {
      if (!regWalletName.trim()) {
        setRegError(t.errWalletReq);
        return;
      }
      setRegStep(3);
    }
  };

  // Sign Up Final Submission
  const handleFinalRegister = async (e) => {
    e.preventDefault();
    setRegError('');

    if (!regAgreeTerms) {
      setRegError(t.errTermsReq);
      return;
    }

    if (!regPin || regPin.length < 6) {
      setRegError(t.errPinReq);
      return;
    }

    setRegSubmitting(true);

    try {
      const user = await authService.register({
        name: regFullName.trim(),
        username: regUsername.trim().toLowerCase(),
        email: regEmail.trim().toLowerCase(),
        phone: regPhone.trim(),
        password: regPassword,
        password_confirmation: regConfirmPassword,
        currency: regCurrency,
        payday_cycle: Number(regPayday),
        wallet_name: regWalletName.trim(),
        wallet_type: regWalletType,
        initial_balance: Number(regInitialBalance) || 0,
        pin: regPin,
        two_factor: reg2FA,
        privacy_mode: regPrivacyMode,
      });
      onLogin(user);
    } catch (err) {
      setRegError(apiErrorMessage(err, 'Pendaftaran gagal. Periksa kembali data Anda.'));
    } finally {
      setRegSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row bg-white selection:bg-blue-600 selection:text-white">
      {/* Left Panel: Signature Deep Navy / Night Mesh Gradient (Anti-glare & Eye-friendly) */}
      <div
        className="relative flex flex-col justify-start overflow-hidden p-8 sm:p-12 lg:p-14 lg:w-[50%] min-h-[480px] lg:min-h-screen text-white"
        style={{
          background:
            'radial-gradient(circle at 60% 35%, #1e3a8a 0%, #1e40af 40%, #172554 75%, #0f172a 100%)',
        }}
      >
        {/* Decorative subtle ambient drift animations (anti-glare) */}
        <div
          className="pointer-events-none absolute -top-20 -left-20 h-80 w-80 rounded-full blur-3xl animate-drift-1 bg-blue-700/20"
        />
        <div
          className="pointer-events-none absolute top-1/3 right-5 h-72 w-72 rounded-full blur-3xl animate-drift-2 bg-indigo-600/15"
        />

        {/* Brand Logo with hover transition & continuous ambient animation */}
        <div className="relative z-10 flex items-center gap-3.5 transition-transform duration-300 hover:translate-x-1 cursor-default animate-float-slow">
          <div className="relative flex items-center justify-center">
            {/* Soft pulsing aura ring */}
            <div className="absolute -inset-1.5 rounded-full blur-md animate-pulse bg-blue-400/20" />
            <img
              src="/logo-ft.png?v=6"
              alt="FinTrack Logo"
              className="relative h-14 w-14 sm:h-16 sm:w-16 object-contain drop-shadow-md transition-transform duration-500 hover:scale-110 hover:rotate-6"
            />
          </div>
          <div className="flex flex-col">
            <span className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-sm">
              {t.brand}
            </span>
          </div>
        </div>

        {/* Hero Section (Posisi langsung di bawah header brand logo & beranimasi bergerak) */}
        <div className="relative z-10 mt-8 sm:mt-10 lg:mt-12 transition-all">
          {/* Pill Badge dengan animasi mengambang (floating animation) */}
          <div className="animate-float-slow inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium backdrop-blur-md border border-white/15 bg-white/10 text-white shadow-lg shadow-blue-950/20 transition-all duration-300 hover:scale-105 cursor-default">
            <span>{t.heroBadge}</span>
            <Sparkles size={13} className="text-amber-300 animate-spin" style={{ animationDuration: '8s' }} />
          </div>

          {/* Hero Heading with subtle animated glow shimmer */}
          <h1 className="mt-4 text-2xl sm:text-3xl lg:text-[40px] font-bold tracking-tight text-white leading-tight animate-shimmer-text">
            {t.heroTitle}
          </h1>
          <p
            key={`step-desc-${activeStep}`}
            className="mt-2 text-xs sm:text-sm max-w-md min-h-[38px] leading-relaxed animate-text-fade-slide text-blue-100/90"
          >
            {t.steps[activeStep].desc}
          </p>

          {/* 3 Step Cards with Interactive & Auto Transition + Moving Floating Animation */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {t.steps.map((step, idx) => {
              const isActive = activeStep === idx;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`relative overflow-hidden flex flex-col justify-between rounded-2xl p-4 text-left min-h-[128px] transition-all duration-500 ease-out cursor-pointer ${
                    isActive
                      ? 'animate-float-card animate-glow-pulse bg-white text-slate-900 shadow-xl ring-2 ring-white/90 scale-[1.02]'
                      : 'bg-white/10 text-white backdrop-blur-md border border-white/15 hover:bg-white/20 hover:-translate-y-1'
                  }`}
                >
                  {/* Moving animated progress bar countdown on active card */}
                  {isActive && (
                    <div className="absolute top-0 left-0 right-0 h-1.5 overflow-hidden bg-blue-100/90">
                      <div
                        key={`progress-${activeStep}`}
                        className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 animate-step-progress"
                      />
                    </div>
                  )}

                  <div
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition-all duration-300 ${
                      isActive
                        ? 'bg-[#1e40af] text-white shadow-md scale-110 ring-2 ring-blue-300'
                        : 'bg-white/20 text-white'
                    }`}
                  >
                    {step.num}
                  </div>
                  <p
                    className={`mt-4 text-xs leading-snug transition-colors duration-300 ${
                      isActive
                        ? 'text-slate-900 font-bold'
                        : 'text-blue-100 font-medium'
                    }`}
                  >
                    {step.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Panel: Form Container */}
      <div className="relative flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 lg:w-[50%] min-h-screen overflow-y-auto bg-white text-slate-800">
        
        {/* Top Header Bar with Language Selector */}
        <div className="absolute top-6 right-6 sm:right-10 z-20">
          <button
            type="button"
            onClick={() => setShowLangModal(true)}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 hover:border-slate-300 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer backdrop-blur-sm"
            title={t.selectLanguage}
          >
            <Globe size={15} className="text-blue-500" />
            <span className="text-sm leading-none">{currentLocation.flag}</span>
            <span className="font-bold text-slate-800">{currentLocation.code}</span>
            <ChevronDown size={13} className="text-slate-400" />
          </button>
        </div>

        <div className={`mx-auto w-full transition-all duration-300 ${isRegister ? 'max-w-[440px]' : 'max-w-[390px]'}`}>
          
          {/* Title Header */}
          <div className="text-center">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {isResetMode
                ? 'Reset Password'
                : isForgotPassword
                ? (t.forgotPasswordTitle || 'Lupa Password?')
                : isRegister
                ? t.joinUs
                : t.welcomeBack}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {isResetMode
                ? `Buat password baru untuk ${resetEmail}`
                : isForgotPassword
                ? (t.forgotPasswordSubtitle || 'Masukkan Email anda untuk reset password')
                : isRegister
                ? t.signUpSubtitle
                : t.loginSubtitle}
            </p>
          </div>

          {/* ========================================= */}
          {/* MODE 4: RESET PASSWORD (dari tautan email) */}
          {/* ========================================= */}
          {isResetMode && (
            <div className="mt-6 space-y-4 animate-fade-in">
              {resetSuccess && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-start gap-2.5 shadow-sm">
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                  <p className="flex-1 text-[11px] font-normal leading-relaxed text-emerald-700">{resetSuccess}</p>
                </div>
              )}
              {resetError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/95 p-4 text-xs font-semibold text-rose-800 flex items-start gap-2.5 animate-shake shadow-sm">
                  <AlertCircle size={18} className="text-rose-500 shrink-0 mt-0.5" />
                  <p className="flex-1 text-[11px] font-normal leading-relaxed text-rose-700">{resetError}</p>
                </div>
              )}

              {!resetSuccess ? (
                <form onSubmit={handleResetSubmit} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-800">Password Baru</label>
                    <input
                      type="password"
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      required
                      minLength={8}
                      placeholder="Minimal 8 karakter"
                      className="w-full rounded-xl px-3.5 py-3 text-xs font-medium bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-800">Konfirmasi Password Baru</label>
                    <input
                      type="password"
                      value={resetConfirm}
                      onChange={(e) => setResetConfirm(e.target.value)}
                      required
                      placeholder="Ulangi password baru"
                      className="w-full rounded-xl px-3.5 py-3 text-xs font-medium bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resetSubmitting}
                    className="w-full rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] py-3.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {resetSubmitting ? <><Loader2 size={16} className="animate-spin" /><span>Menyimpan...</span></> : <span>Simpan Password Baru</span>}
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => window.location.replace(window.location.pathname)}
                  className="w-full rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] py-3.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                >
                  {t.backToLogin || 'Kembali Ke Halaman Login'}
                </button>
              )}
            </div>
          )}

          {/* ========================================= */}
          {/* MODE 3: FORGOT PASSWORD FORM (Sesuai Referensi & Desain FinTrack) */}
          {/* ========================================= */}
          {!isResetMode && isForgotPassword && (
            <div className="mt-6 space-y-4 animate-fade-in">
              {/* Notifikasi Sukses Reset */}
              {forgotSuccess && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-start gap-2.5 shadow-sm">
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-bold">Instruksi Terkirim</p>
                    <p className="mt-0.5 text-[11px] font-normal leading-relaxed text-emerald-700">
                      {forgotSuccess}
                    </p>
                  </div>
                </div>
              )}

              {/* Notifikasi Gagal / Belum Terdaftar */}
              {forgotError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/95 p-4 text-xs font-semibold text-rose-800 flex items-start gap-2.5 animate-shake shadow-sm">
                  <AlertCircle size={18} className="text-rose-500 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-bold">Email Tidak Ditemukan</p>
                    <p className="mt-0.5 text-[11px] font-normal leading-relaxed text-rose-700">
                      {forgotError}
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                {/* Field Email */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-800">
                    {t.emailLabel || 'Email'}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        if (forgotError) setForgotError('');
                        if (forgotSuccess) setForgotSuccess('');
                      }}
                      required
                      placeholder={t.forgotPasswordPlaceholder || 'Masukkan Email'}
                      className={`w-full rounded-xl pl-3.5 pr-10 py-3 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                        forgotError
                          ? 'bg-rose-50/50 border border-rose-300 ring-2 ring-rose-200 text-slate-800'
                          : 'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                      }`}
                    />
                    <Mail size={16} className="absolute right-3.5 text-slate-400" />
                  </div>
                </div>

                {/* Tombol Kirim */}
                <button
                  type="submit"
                  disabled={isSendingForgot}
                  className="w-full rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] py-3.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isSendingForgot ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Mengirim Email...</span>
                    </>
                  ) : (
                    <>
                      <span>{t.forgotPasswordBtn || 'Kirim'}</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>

                {/* Link Kembali Ke Halaman Login */}
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(false);
                      setForgotError('');
                      setForgotSuccess('');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-all cursor-pointer"
                  >
                    <ArrowLeft size={14} />
                    <span>{t.backToLogin || 'Kembali Ke Halaman Login'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ========================================= */}
          {/* MODE 1: LOGIN FORM WITH NOTIFICATION      */}
          {/* ========================================= */}
          {!isResetMode && !isRegister && !isForgotPassword && (
            <div className="mt-6 space-y-4">
              {/* Notifikasi Error Input Salah */}
              {loginError && (
                <div className={`rounded-2xl border p-4 text-xs shadow-sm animate-shake space-y-2.5 ${
                  'border-rose-200 bg-rose-50/95 text-rose-800'
                }`}>
                  <div className="flex items-start gap-2.5">
                    <AlertCircle size={18} className="text-rose-500 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className={`font-bold text-rose-900`}>{t.loginFailed}</p>
                      <p className={`mt-0.5 text-[11px] leading-relaxed text-rose-700`}>
                        {loginError}
                      </p>
                    </div>
                  </div>
                  <div className={`flex items-center justify-between pt-2 border-t border-rose-200/60`}>
                    <span className={`text-[10px] font-medium text-rose-600`}>{t.defaultCreds}</span>
                    <button
                      type="button"
                      onClick={handleUseDemoAccount}
                      className="rounded-lg bg-rose-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-rose-700 shadow-sm transition-all cursor-pointer"
                    >
                      {t.useDemo}
                    </button>
                  </div>
                </div>
              )}

              {/* Notifikasi Login Sukses */}
              {loginSuccess && (
                <div className={`rounded-2xl border p-4 text-xs font-semibold flex items-center gap-2.5 ${
                  'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}>
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                  <span>{t.loginSuccess}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className={`space-y-4 ${loginShake ? 'animate-shake' : ''}`}>
                {/* Email Address */}
                <div>
                  <label className={`mb-1.5 block text-xs font-semibold text-slate-800`}>
                    {t.emailLabel}
                  </label>
                  <input
                    type="text"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      if (loginError) setLoginError('');
                    }}
                    required
                    className={`w-full rounded-xl px-3.5 py-3 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                      loginError
                        ? 'bg-rose-50/50 border border-rose-300 ring-2 ring-rose-200'
                        : 'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                    }`}
                    placeholder="demo@fintrack.local"
                  />
                </div>

                {/* Nama Pengguna & Username Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={`mb-1.5 block text-xs font-semibold text-slate-800`}>
                      {t.nameLabel}
                    </label>
                    <input
                      type="text"
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      className={`w-full rounded-xl px-3.5 py-3 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                        'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                      }`}
                      placeholder="Yoga May Suhendra"
                    />
                  </div>
                  <div>
                    <label className={`mb-1.5 block text-xs font-semibold text-slate-800`}>
                      {t.usernameLabel}
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={loginUsername}
                        onChange={(e) => {
                          setLoginUsername(e.target.value);
                          if (loginError) setLoginError('');
                        }}
                        className={`w-full rounded-xl pl-3.5 pr-8 py-3 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                          loginUsername.trim().length > 0
                            ? isLoginUsernameMatch
                              ? 'bg-[#f4f5f7] border border-emerald-400 text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-emerald-500/20'
                              : 'bg-rose-50/40 border border-rose-300 text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-rose-500/20'
                            : 'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                        }`}
                        placeholder="yogamays"
                      />
                      {loginUsername.trim().length > 0 && (
                        isLoginUsernameMatch ? (
                          <Check size={14} className="absolute right-3 text-emerald-500" />
                        ) : (
                          <X size={14} className="absolute right-3 text-rose-500" />
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className={`block text-xs font-semibold text-slate-800`}>
                      {t.passwordLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(true);
                        setIsRegister(false);
                        setForgotEmail(loginEmail || '');
                        setForgotError('');
                        setForgotSuccess('');
                      }}
                      className="text-[11px] font-medium text-blue-500 hover:underline cursor-pointer"
                    >
                      {t.forgotPassword}
                    </button>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type={loginShowPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        if (loginError) setLoginError('');
                      }}
                      required
                      className={`w-full rounded-xl pl-3.5 pr-10 py-3 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                        loginError
                          ? 'bg-rose-50/50 border border-rose-300 ring-2 ring-rose-200'
                          : 'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                      }`}
                      placeholder="••••••••••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setLoginShowPassword(!loginShowPassword)}
                      className="absolute right-3 text-slate-400 hover:text-slate-300 transition-colors cursor-pointer"
                    >
                      {loginShowPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <p className={`mt-2 text-[10px] leading-relaxed text-slate-400`}>
                    {t.passwordHelp}
                  </p>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loginSuccess || loginSubmitting}
                  className="mt-2 w-full rounded-xl bg-[#1d4ed8] py-3.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1e40af] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loginSuccess || loginSubmitting ? t.processingLogin : t.continueBtn}
                </button>
              </form>

              {/* Switch to Sign Up */}
              <p className="mt-4 text-center text-xs text-slate-500">
                {t.noAccount}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(true);
                    setLoginError('');
                  }}
                  className="font-bold text-blue-500 hover:underline cursor-pointer"
                >
                  {t.signUpLink}
                </button>
              </p>

              {/* Ketentuan Layanan & Kebijakan Privasi (di bawah Belum punya akun? Sign up) */}
              <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-400 max-w-sm mx-auto">
                {t.termsNotice}
              </p>
            </div>
          )}

          {/* ========================================= */}
          {/* MODE 2: SIGN UP WIZARD (FITUR KOMPLEKS)   */}
          {/* ========================================= */}
          {!isResetMode && isRegister && !isForgotPassword && (
            <div className="mt-6 space-y-5">
              {/* Stepper Progress Bar */}
              <div className="flex items-center justify-between relative px-2">
                <div className={`absolute left-6 right-6 top-3.5 h-0.5 bg-slate-200 -z-0`} />
                <div
                  className="absolute left-6 top-3.5 h-0.5 bg-blue-600 transition-all duration-300 -z-0"
                  style={{ width: regStep === 1 ? '0%' : regStep === 2 ? '50%' : '100%' }}
                />

                {[
                  { step: 1, label: t.step1Label },
                  { step: 2, label: t.step2Label },
                  { step: 3, label: t.step3Label },
                ].map((s) => {
                  const isDone = regStep > s.step;
                  const isCurrent = regStep === s.step;
                  return (
                    <div key={s.step} className="flex flex-col items-center z-10">
                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                          isDone
                            ? 'bg-blue-600 text-white'
                            : isCurrent
                            ? 'bg-blue-600 text-white ring-4 ring-blue-500/30 shadow'
                            : 'bg-white text-slate-400 border border-slate-300'
                        }`}
                      >
                        {isDone ? <Check size={13} /> : s.step}
                      </div>
                      <span className={`mt-1 text-[10px] font-semibold ${isCurrent ? 'text-blue-500' : 'text-slate-400'}`}>
                        {s.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Error Box Sign Up */}
              {regError && (
                <div className={`rounded-2xl border p-3 text-xs flex items-center gap-2 animate-shake ${
                  'border-rose-200 bg-rose-50 text-rose-800'
                }`}>
                  <AlertCircle size={16} className="text-rose-500 shrink-0" />
                  <span>{regError}</span>
                </div>
              )}

              {/* STEP 1: INFORMASI AKUN & KREDENSIAL */}
              {regStep === 1 && (
                <div className="space-y-3.5">
                  {/* Phone */}
                  <div>
                    <label className={`mb-1 block text-xs font-semibold text-slate-800`}>
                      {t.phoneLabel}
                    </label>
                    <div className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 transition-all ${
                      'bg-[#f4f5f7] focus-within:ring-2 focus-within:ring-blue-600/30'
                    }`}>
                      <span className="text-sm leading-none">{currentLocation.flag}</span>
                      <input
                        type="text"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className={`w-full bg-transparent text-xs font-medium placeholder-slate-400 focus:outline-none text-slate-800 placeholder-slate-400`}
                        placeholder="+62 812 0000 0000"
                      />
                    </div>
                  </div>

                  {/* Full Name & Username */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`mb-1 block text-xs font-semibold text-slate-800`}>
                        {t.fullNameLabel}
                      </label>
                      <input
                        type="text"
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        required
                        className={`w-full rounded-xl px-3.5 py-2.5 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                          'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                        }`}
                        placeholder={t.fullNamePlaceholder}
                      />
                    </div>
                    <div>
                      <label className={`mb-1 block text-xs font-semibold flex items-center justify-between text-slate-800`}>
                        <span>{t.usernameLabel}</span>
                        {regUsername.length >= 3 && (
                          <span className={`text-[10px] font-bold ${isUsernameTaken ? 'text-rose-500' : 'text-emerald-500'}`}>
                            {isUsernameTaken ? t.usernameTaken : t.usernameAvailable}
                          </span>
                        )}
                      </label>
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          required
                          className={`w-full rounded-xl pl-3.5 pr-8 py-2.5 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                            regUsername.length >= 3
                              ? isUsernameTaken
                                ? 'bg-rose-50/40 border border-rose-300 text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-rose-500/20'
                                : 'bg-[#f4f5f7] border border-emerald-400 text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-emerald-500/20'
                              : 'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                          }`}
                          placeholder="username"
                        />
                        {regUsername.length >= 3 && (
                          isUsernameTaken ? (
                            <X size={14} className="absolute right-3 text-rose-500" />
                          ) : (
                            <Check size={14} className="absolute right-3 text-emerald-500" />
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className={`mb-1 block text-xs font-semibold flex items-center justify-between text-slate-800`}>
                      <span>{t.emailLabel}</span>
                      {isEmailTaken && <span className="text-[10px] font-bold text-rose-500">{t.emailTaken}</span>}
                    </label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                      className={`w-full rounded-xl px-3.5 py-2.5 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                        'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                      }`}
                      placeholder="user@domain.com"
                    />
                  </div>

                  {/* Password with Strength Indicator */}
                  <div>
                    <label className={`mb-1 block text-xs font-semibold flex items-center justify-between text-slate-800`}>
                      <span>{t.passwordLabel}</span>
                      {regPassword && (
                        <span className={`text-[10px] font-bold text-slate-600`}>
                          {t.passwordStrengthLabel} <span className={pwdStrength.score >= 3 ? 'text-emerald-500' : 'text-amber-500'}>{pwdStrength.label}</span>
                        </span>
                      )}
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={regShowPassword ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        required
                        className={`w-full rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                          'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                        }`}
                        placeholder={t.passwordPlaceholder}
                      />
                      <button
                        type="button"
                        onClick={() => setRegShowPassword(!regShowPassword)}
                        className="absolute right-3 text-slate-400 hover:text-slate-300 transition-colors cursor-pointer"
                      >
                        {regShowPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>

                    {/* Progress Bar Strength */}
                    <div className={`mt-1.5 h-1.5 w-full rounded-full overflow-hidden bg-slate-100`}>
                      <div
                        className={`h-full ${pwdStrength.color} transition-all duration-300`}
                        style={{ width: pwdStrength.width || '0%' }}
                      />
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className={`mb-1 block text-xs font-semibold flex items-center justify-between text-slate-800`}>
                      <span>{t.confirmPasswordLabel}</span>
                      {regConfirmPassword && (
                        <span className={`text-[10px] font-bold ${regPassword === regConfirmPassword ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {regPassword === regConfirmPassword ? t.passwordMatch : t.passwordMismatch}
                        </span>
                      )}
                    </label>
                    <input
                      type={regShowPassword ? 'text' : 'password'}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      required
                      className={`w-full rounded-xl px-3.5 py-2.5 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                        'bg-[#f4f5f7] border border-transparent text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-blue-600/30'
                      }`}
                      placeholder={t.confirmPasswordPlaceholder}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleNextRegStep}
                    className="mt-2 w-full rounded-xl bg-[#1d4ed8] py-3 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1e40af] hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{t.nextFinancial}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}

              {/* STEP 2: PREFERENSI FINANSIAL & DOMPET PERDANA */}
              {regStep === 2 && (
                <div className="space-y-4">
                  {/* Currency Selection */}
                  <div>
                    <label className={`mb-1.5 block text-xs font-semibold text-slate-800`}>
                      {t.currencyLabel}
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { code: 'IDR', label: t.currencyOptions.idr },
                        { code: 'USD', label: t.currencyOptions.usd },
                        { code: 'EUR', label: t.currencyOptions.eur },
                        { code: 'SGD', label: t.currencyOptions.sgd },
                      ].map((curr) => (
                        <button
                          key={curr.code}
                          type="button"
                          onClick={() => setRegCurrency(curr.code)}
                          className={`rounded-xl p-2.5 text-center text-xs font-bold transition-all border cursor-pointer ${
                            regCurrency === curr.code
                              ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="block text-sm">{curr.code}</span>
                          <span className={`text-[9px] font-normal text-slate-500`}>{curr.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Payday Cycle */}
                  <div>
                    <label className={`mb-1.5 block text-xs font-semibold text-slate-800`}>
                      {t.paydayCycleLabel}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: '25', label: t.paydayOptions.end },
                        { val: '1', label: t.paydayOptions.start },
                        { val: '15', label: t.paydayOptions.mid },
                      ].map((cycle) => (
                        <button
                          key={cycle.val}
                          type="button"
                          onClick={() => setRegPayday(cycle.val)}
                          className={`rounded-xl p-2 text-center text-xs font-bold transition-all border cursor-pointer ${
                            regPayday === cycle.val
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {cycle.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Initial Wallet Setup */}
                  <div className={`rounded-2xl border p-3.5 space-y-3 border-slate-200 bg-slate-50/50`}>
                    <div className="flex items-center gap-2">
                      <Wallet size={16} className="text-blue-500" />
                      <span className={`text-xs font-bold text-slate-800`}>{t.initialWalletSetup}</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { key: 'BCA', label: t.walletTypes.bca },
                        { key: 'Mandiri', label: t.walletTypes.mandiri },
                        { key: 'GoPay', label: t.walletTypes.gopay },
                        { key: 'OVO', label: t.walletTypes.ovo },
                        { key: 'Tunai', label: t.walletTypes.cash },
                      ].map((w) => (
                        <button
                          key={w.key}
                          type="button"
                          onClick={() => {
                            setRegWalletType(w.key);
                            setRegWalletName(`${w.key} Utama`);
                          }}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all border cursor-pointer ${
                            regWalletType === w.key
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={`block text-[11px] font-semibold mb-1 text-slate-700`}>
                          {t.walletNameLabel}
                        </label>
                        <input
                          type="text"
                          value={regWalletName}
                          onChange={(e) => setRegWalletName(e.target.value)}
                          className={`w-full rounded-xl border px-3 py-2 text-xs font-medium focus:outline-none transition-all ${
                            'bg-white border-slate-200 text-slate-800 focus:ring-2 focus:ring-blue-600/30'
                          }`}
                          placeholder={t.walletNamePlaceholder}
                        />
                      </div>
                      <div>
                        <label className={`block text-[11px] font-semibold mb-1 text-slate-700`}>
                          {t.initialBalanceLabel}
                        </label>
                        <input
                          type="number"
                          value={regInitialBalance}
                          onChange={(e) => setRegInitialBalance(e.target.value)}
                          className={`w-full rounded-xl border px-3 py-2 text-xs font-medium focus:outline-none transition-all ${
                            'bg-white border-slate-200 text-slate-800 focus:ring-2 focus:ring-blue-600/30'
                          }`}
                          placeholder="10000000"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Navigation Buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setRegStep(1)}
                      className={`rounded-xl border px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <ArrowLeft size={14} />
                      <span>{t.backBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextRegStep}
                      className="flex-1 rounded-xl bg-[#1d4ed8] py-3 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1e40af] transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{t.nextSecurity}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: KEAMANAN & FINALISASI */}
              {regStep === 3 && (
                <form onSubmit={handleFinalRegister} className="space-y-4">
                  {/* Security PIN */}
                  <div>
                    <label className={`mb-1 block text-xs font-semibold flex items-center gap-1.5 text-slate-800`}>
                      <KeyRound size={14} className="text-blue-500" />
                      <span>{t.pinLabel}</span>
                    </label>
                    <input
                      type="password"
                      maxLength={6}
                      value={regPin}
                      onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ''))}
                      required
                      className={`w-full rounded-xl px-3.5 py-2.5 text-center tracking-[0.5em] text-sm font-bold focus:outline-none transition-all ${
                        'bg-[#f4f5f7] border border-transparent text-slate-800 focus:ring-2 focus:ring-blue-600/30'
                      }`}
                      placeholder="••••••"
                    />
                    <p className={`mt-1 text-[10px] text-slate-500`}>
                      {t.pinHelp}
                    </p>
                  </div>

                  {/* Toggles */}
                  <div className={`space-y-2.5 rounded-2xl border p-3.5 border-slate-200 bg-slate-50/50`}>
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <p className={`text-xs font-bold text-slate-800`}>{t.twoFactorLabel}</p>
                        <p className={`text-[10px] text-slate-500`}>{t.twoFactorDesc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={reg2FA}
                        onChange={(e) => setReg2FA(e.target.checked)}
                        className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                      />
                    </label>

                    <label className={`flex items-center justify-between cursor-pointer pt-2 border-t border-slate-200/60`}>
                      <div>
                        <p className={`text-xs font-bold text-slate-800`}>{t.privacyModeLabel}</p>
                        <p className={`text-[10px] text-slate-500`}>{t.privacyModeDesc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={regPrivacyMode}
                        onChange={(e) => setRegPrivacyMode(e.target.checked)}
                        className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                      />
                    </label>
                  </div>

                  {/* Ringkasan Akun Baru */}
                  <div className={`rounded-2xl border p-3 text-xs space-y-1 ${
                    'border-blue-100 bg-blue-50/60 text-blue-900'
                  }`}>
                    <p className={`font-bold text-[11px] uppercase tracking-wider text-blue-800`}>{t.summaryTitle}</p>
                    <p className="text-[11px]">{t.summaryName} <span className="font-semibold">{regFullName || 'User'}</span> ({regEmail})</p>
                    <p className="text-[11px]">{t.summaryWallet} <span className="font-semibold">{regWalletName}</span> ({regCurrency} {Number(regInitialBalance).toLocaleString()})</p>
                  </div>

                  {/* Agree Terms Checkbox */}
                  <label className={`flex items-start gap-2 text-xs cursor-pointer text-slate-600`}>
                    <input
                      type="checkbox"
                      checked={regAgreeTerms}
                      onChange={(e) => setRegAgreeTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-[11px] leading-snug">
                      {t.termsAgree}
                    </span>
                  </label>

                  {/* Navigation Buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setRegStep(2)}
                      className={`rounded-xl border px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <ArrowLeft size={14} />
                      <span>{t.backBtn}</span>
                    </button>
                    <button
                      type="submit"
                      disabled={regSubmitting}
                      className="flex-1 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {regSubmitting ? (
                        <>
                          <RefreshCw size={14} className="animate-spin" />
                          <span>{t.submittingRegister}</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={15} />
                          <span>{t.finishRegister}</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Switch to Login */}
              <p className={`mt-4 text-center text-xs text-slate-500`}>
                {t.alreadyHaveAccount}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setRegError('');
                  }}
                  className="font-bold text-blue-500 hover:underline cursor-pointer"
                >
                  {t.logInLink}
                </button>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* NVIDIA-STYLE SELECT LOCATION & LANGUAGE MODAL            */}
      {/* ======================================================== */}
      {showLangModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md animate-fade-in"
          onClick={() => setShowLangModal(false)}
        >
          <div
            className={`w-full max-w-2xl rounded-3xl border p-6 sm:p-8 shadow-2xl transition-all max-h-[90vh] flex flex-col ${
              'border-slate-200 bg-white text-slate-800'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`flex items-center justify-between border-b pb-4 border-slate-100`}>
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600`}>
                  <Globe size={20} />
                </div>
                <div>
                  <h3 className={`text-lg font-bold text-slate-900`}>{t.selectLanguage}</h3>
                  <p className={`text-xs text-slate-500`}>{t.selectLanguageSub}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLangModal(false)}
                className={`rounded-full p-2 transition-all cursor-pointer ${
                  'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                }`}
              >
                <X size={18} />
              </button>
            </div>

            {/* Search Filter */}
            <div className="relative mt-4">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                value={langSearch}
                onChange={(e) => setLangSearch(e.target.value)}
                className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-xs font-medium placeholder-slate-400 focus:outline-none transition-all ${
                  'border-slate-200 bg-slate-50 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600'
                }`}
              />
              {langSearch && (
                <button
                  type="button"
                  onClick={() => setLangSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Regions Grid (Sesuai Referensi NVIDIA) */}
            <div className="mt-5 flex-1 overflow-y-auto pr-1 space-y-6">
              {[
                { regionKey: 'The Americas', label: t.regions.americas },
                { regionKey: 'Europe', label: t.regions.europe },
                { regionKey: 'Asia', label: t.regions.asia },
              ].map(({ regionKey, label }) => {
                const regionLangs = locationOptions.filter(
                  (l) =>
                    l.region === regionKey &&
                    (l.name.toLowerCase().includes(langSearch.toLowerCase()) ||
                      l.country.toLowerCase().includes(langSearch.toLowerCase()))
                );
                if (regionLangs.length === 0) return null;

                return (
                  <div key={regionKey}>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                      {label}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {regionLangs.map((item) => {
                        const isCurrent = selectedLocation === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSelectedLocation(item.id);
                              try {
                                localStorage.setItem('fintrack_location', item.id);
                                localStorage.setItem('fintrack_language', item.lang);
                              } catch (e) {}
                              setShowLangModal(false);
                            }}
                            className={`flex items-center justify-between rounded-xl border p-3 text-left transition-all cursor-pointer ${
                              isCurrent
                                ? 'border-blue-600 bg-blue-50/70 text-blue-900 shadow-sm ring-1 ring-blue-500'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:scale-[1.01]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-xl leading-none shrink-0">{item.flag}</span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold leading-tight truncate">{item.country}</p>
                                <p className={`text-[10px] truncate text-slate-500`}>{item.name}</p>
                              </div>
                            </div>
                            {isCurrent && <Check size={14} className="text-blue-500 shrink-0 ml-1.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
// FinTrack Login Component ready
