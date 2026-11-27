<?php

namespace App\Support;

class ApiMessages
{
    public const SUPPORTED_LOCALES = ['id', 'en', 'ms', 'de', 'es', 'fr', 'nl', 'pt', 'ja', 'zh', 'hi'];

    /** @var array<string, array<string, string>> */
    private const MESSAGES = [
        'id' => [
            'default_wallet_name' => 'Utama',
            'default_register_wallet' => 'BCA Utama',
            'login_throttled' => 'Terlalu banyak percobaan login. Coba lagi dalam :seconds detik.',
            'login_invalid' => 'Email/Username atau kata sandi tidak cocok.',
            'logged_out' => 'Berhasil keluar.',
            'forgot_password_sent' => 'Jika email Anda terdaftar di sistem kami, instruksi reset kata sandi telah dikirimkan.',
            'reset_token_invalid' => 'Tautan reset password tidak valid atau telah kedaluwarsa.',
            'reset_token_expired' => 'Tautan reset password telah kedaluwarsa. Silakan ajukan kembali.',
            'password_updated_login' => 'Kata sandi berhasil diperbarui. Silakan login.',
            'password_mismatch' => 'Kata sandi saat ini tidak cocok.',
            'account_password_mismatch' => 'Kata sandi tidak cocok.',
            'ratio_total_100' => 'Total rasio anggaran (Needs + Wants + Savings) harus tepat 100%.',
            'pin_throttled' => 'Terlalu banyak percobaan PIN gagal. Coba lagi dalam :seconds detik.',
            'pin_mismatch' => 'PIN keamanan 6-digit tidak cocok.',
            'pin_required' => 'PIN keamanan 6-digit wajib diisi dan harus sesuai.',
            'pin_required_privacy' => 'PIN keamanan 6-digit wajib diisi dan harus sesuai untuk menonaktifkan Mode Privasi.',
            'pin_verified' => 'PIN berhasil diverifikasi.',
            'account_deleted' => 'Akun dan seluruh data Anda telah dihapus permanen.',
            'wallet_not_found' => 'Dompet tidak ditemukan pada akun Anda.',
            'wallet_duplicate' => 'Nama dompet sudah digunakan.',
            'wallet_duplicate_payload' => "Nama dompet ':name' duplikat. Gunakan nama unik untuk setiap dompet.",
            'wallet_has_transactions' => 'Dompet masih memiliki transaksi dan tidak dapat dihapus.',
            'wallet_min_one' => 'Minimal harus ada 1 dompet aktif pada akun Anda.',
            'wallet_transfer_same' => 'Dompet asal dan dompet tujuan harus berbeda.',
            'wallet_insufficient_balance' => 'Saldo dompet asal tidak mencukupi untuk transfer ini.',
            'transfer_edit_not_allowed' => 'Transaksi transfer tidak dapat diedit satuan. Hapus transfer lalu buat ulang.',
            'wallet_id_invalid' => 'Dompet ID :id tidak valid atau bukan milik akun Anda.',
            'wallet_cannot_delete_active' => 'Dompet yang masih memiliki transaksi aktif tidak dapat dihapus atau digantikan.',
            'budget_duplicate' => 'Kategori anggaran sudah digunakan.',
            'budget_limit_min' => 'Batas limit anggaran wajib diisi minimal :min.',
            'goal_exceed_target' => 'Saldo goal tidak boleh melebihi target.',
            'state_version_conflict' => 'Data di server telah diperbarui oleh sesi atau perangkat lain. Halaman akan disinkronkan.',
            'state_empty_tx_confirm' => 'Penghapusan seluruh transaksi memerlukan konfirmasi eksplisit (allow_empty: true).',
        ],
        'en' => [
            'default_wallet_name' => 'Main',
            'default_register_wallet' => 'Main Wallet',
            'login_throttled' => 'Too many login attempts. Please try again in :seconds seconds.',
            'login_invalid' => 'Email/Username or password is incorrect.',
            'logged_out' => 'Signed out successfully.',
            'forgot_password_sent' => 'If your email is registered, password reset instructions have been sent.',
            'reset_token_invalid' => 'The password reset link is invalid or has expired.',
            'reset_token_expired' => 'The password reset link has expired. Please request a new one.',
            'password_updated_login' => 'Password updated successfully. Please sign in.',
            'password_mismatch' => 'Current password does not match.',
            'account_password_mismatch' => 'Password does not match.',
            'ratio_total_100' => 'Total budget ratio (Needs + Wants + Savings) must equal exactly 100%.',
            'pin_throttled' => 'Too many failed PIN attempts. Please try again in :seconds seconds.',
            'pin_mismatch' => '6-digit security PIN does not match.',
            'pin_required' => 'A valid 6-digit security PIN is required.',
            'pin_required_privacy' => 'A valid 6-digit security PIN is required to disable Privacy Mode.',
            'pin_verified' => 'PIN verified successfully.',
            'account_deleted' => 'Your account and all associated data have been permanently deleted.',
            'wallet_not_found' => 'Wallet not found on your account.',
            'wallet_duplicate' => 'Wallet name is already in use.',
            'wallet_duplicate_payload' => "Duplicate wallet name ':name'. Use a unique name for each wallet.",
            'wallet_has_transactions' => 'Wallet still has transactions and cannot be deleted.',
            'wallet_min_one' => 'At least 1 active wallet is required on your account.',
            'wallet_transfer_same' => 'Source and destination wallets must be different.',
            'wallet_insufficient_balance' => 'Insufficient balance in source wallet for this transfer.',
            'transfer_edit_not_allowed' => 'Transfer transactions cannot be edited individually. Delete the transfer and create a new one.',
            'wallet_id_invalid' => 'Wallet ID :id is invalid or does not belong to your account.',
            'wallet_cannot_delete_active' => 'Wallets with active transactions cannot be deleted or replaced.',
            'budget_duplicate' => 'Budget category already exists.',
            'budget_limit_min' => 'Budget limit must be at least :min.',
            'goal_exceed_target' => 'Saved goal amount cannot exceed the target.',
            'state_version_conflict' => 'Server data was updated by another session or device. Page will synchronize.',
            'state_empty_tx_confirm' => 'Clearing all transactions requires explicit confirmation (allow_empty: true).',
        ],
        'ms' => [
            'default_wallet_name' => 'Utama',
            'default_register_wallet' => 'Dompet Utama',
            'login_throttled' => 'Terlalu banyak cubaan log masuk. Cuba lagi dalam :seconds saat.',
            'login_invalid' => 'E-mel/Nama pengguna atau kata laluan tidak sepadan.',
            'logged_out' => 'Berjaya log keluar.',
            'forgot_password_sent' => 'Jika e-mel anda berdaftar, arahan tetapan semula kata laluan telah dihantar.',
            'reset_token_invalid' => 'Pautan tetapan semula kata laluan tidak sah atau telah tamat tempoh.',
            'reset_token_expired' => 'Pautan tetapan semula kata laluan telah tamat tempoh. Sila mohon semula.',
            'password_updated_login' => 'Kata laluan berjaya dikemas kini. Sila log masuk.',
            'password_mismatch' => 'Kata laluan semasa tidak sepadan.',
            'account_password_mismatch' => 'Kata laluan tidak sepadan.',
            'ratio_total_100' => 'Jumlah nisbah bajet (Keperluan + Kehendak + Simpanan) mesti tepat 100%.',
            'pin_throttled' => 'Terlalu banyak cubaan PIN gagal. Cuba lagi dalam :seconds saat.',
            'pin_mismatch' => 'PIN keselamatan 6-digit tidak sepadan.',
            'pin_required' => 'PIN keselamatan 6-digit yang sah diperlukan.',
            'pin_required_privacy' => 'PIN keselamatan 6-digit diperlukan untuk mematikan Mod Privasi.',
            'pin_verified' => 'PIN berjaya disahkan.',
            'account_deleted' => 'Akaun dan semua data anda telah dipadamkan secara kekal.',
            'wallet_not_found' => 'Dompet tidak ditemui pada akaun anda.',
            'wallet_duplicate' => 'Nama dompet sudah digunakan.',
            'wallet_duplicate_payload' => "Nama dompet ':name' berulang. Gunakan nama unik.",
            'wallet_has_transactions' => 'Dompet masih mempunyai transaksi dan tidak boleh dipadamkan.',
            'transfer_edit_not_allowed' => 'Transaksi pindahan tidak boleh disunting secara berasingan. Padam pindahan dan buat semula.',
            'wallet_id_invalid' => 'ID Dompet :id tidak sah atau bukan milik akaun anda.',
            'wallet_cannot_delete_active' => 'Dompet yang mempunyai transaksi aktif tidak boleh dipadamkan.',
            'budget_duplicate' => 'Kategori bajet sudah digunakan.',
            'budget_limit_min' => 'Had bajet mestilah sekurang-kurangnya :min.',
            'goal_exceed_target' => 'Jumlah simpanan sasaran tidak boleh melebihi sasaran.',
            'state_version_conflict' => 'Data pelayan telah dikemas kini oleh sesi lain. Halaman akan disegerakkan.',
            'state_empty_tx_confirm' => 'Pemadaman semua transaksi memerlukan pengesahan eksplisit.',
        ],
        'de' => [
            'default_wallet_name' => 'Hauptkonto',
            'default_register_wallet' => 'Hauptkonto',
            'login_throttled' => 'Zu viele Anmeldeversuche. Bitte in :seconds Sekunden erneut versuchen.',
            'login_invalid' => 'E-Mail/Benutzername oder Passwort ist falsch.',
            'logged_out' => 'Erfolgreich abgemeldet.',
            'password_mismatch' => 'Aktuelles Passwort stimmt nicht überein.',
            'account_password_mismatch' => 'Passwort stimmt nicht überein.',
            'pin_throttled' => 'Zu viele fehlgeschlagene PIN-Versuche. Bitte in :seconds Sekunden erneut versuchen.',
            'pin_mismatch' => 'Die 6-stellige Sicherheits-PIN stimmt nicht überein.',
            'pin_required' => 'Eine gültige 6-stellige Sicherheits-PIN ist erforderlich.',
            'pin_required_privacy' => 'Zum Deaktivieren des Datenschutzmodus ist die 6-stellige PIN erforderlich.',
            'wallet_not_found' => 'Konto wurde nicht gefunden.',
            'wallet_duplicate' => 'Kontoname wird bereits verwendet.',
            'wallet_has_transactions' => 'Konto enthält noch Transaktionen und kann nicht gelöscht werden.',
            'budget_duplicate' => 'Budgetkategorie existiert bereits.',
            'goal_exceed_target' => 'Aktueller Betrag darf das Ziel nicht überschreiten.',
        ],
        'es' => [
            'default_wallet_name' => 'Principal',
            'default_register_wallet' => 'Cuenta Principal',
            'login_throttled' => 'Demasiados intentos de inicio de sesión. Inténtalo en :seconds segundos.',
            'login_invalid' => 'Correo/usuario o contraseña incorrectos.',
            'logged_out' => 'Sesión cerrada correctamente.',
            'password_mismatch' => 'La contraseña actual no coincide.',
            'account_password_mismatch' => 'La contraseña no coincide.',
            'pin_throttled' => 'Demasiados intentos fallidos de PIN. Inténtalo en :seconds segundos.',
            'pin_mismatch' => 'El PIN de seguridad de 6 dígitos no coincide.',
            'pin_required' => 'Se requiere un PIN de seguridad de 6 dígitos válido.',
            'pin_required_privacy' => 'Se requiere el PIN de 6 dígitos para desactivar el Modo Privacidad.',
            'wallet_not_found' => 'Billetera no encontrada en tu cuenta.',
            'wallet_duplicate' => 'El nombre de la billetera ya está en uso.',
            'wallet_has_transactions' => 'La billetera aún tiene transacciones y no puede eliminarse.',
            'budget_duplicate' => 'La categoría de presupuesto ya existe.',
            'goal_exceed_target' => 'El monto acumulado no puede superar la meta.',
        ],
        'fr' => [
            'default_wallet_name' => 'Principal',
            'default_register_wallet' => 'Compte Principal',
            'login_throttled' => 'Trop de tentatives de connexion. Réessayez dans :seconds secondes.',
            'login_invalid' => 'E-mail/identifiant ou mot de passe incorrect.',
            'logged_out' => 'Déconnexion réussie.',
            'password_mismatch' => 'Le mot de passe actuel ne correspond pas.',
            'account_password_mismatch' => 'Le mot de passe ne correspond pas.',
            'pin_throttled' => 'Trop de tentatives de code PIN échouées. Réessayez dans :seconds secondes.',
            'pin_mismatch' => 'Le code PIN à 6 chiffres ne correspond pas.',
            'pin_required' => 'Un code PIN à 6 chiffres valide est requis.',
            'pin_required_privacy' => 'Le code PIN à 6 chiffres est requis pour désactiver le mode confidentialité.',
            'wallet_not_found' => 'Portefeuille introuvable sur votre compte.',
            'wallet_duplicate' => 'Ce nom de portefeuille est déjà utilisé.',
            'wallet_has_transactions' => 'Ce portefeuille contient encore des transactions.',
            'budget_duplicate' => 'Cette catégorie de budget existe déjà.',
            'goal_exceed_target' => 'Le montant épargné ne peut pas dépasser l’objectif.',
        ],
        'nl' => [
            'default_wallet_name' => 'Hoofdrekening',
            'default_register_wallet' => 'Hoofdrekening',
            'login_throttled' => 'Te veel inlogpogingen. Probeer het over :seconds seconden opnieuw.',
            'login_invalid' => 'E-mail/gebruikersnaam of wachtwoord onjuist.',
            'logged_out' => 'Succesvol uitgelogd.',
            'password_mismatch' => 'Huidig wachtwoord komt niet overeen.',
            'account_password_mismatch' => 'Wachtwoord komt niet overeen.',
            'pin_throttled' => 'Te veel mislukte pincodepogingen. Probeer over :seconds seconden opnieuw.',
            'pin_mismatch' => '6-cijferige beveiligingspincode komt niet overeen.',
            'pin_required' => 'Een geldige 6-cijferige pincode is vereist.',
            'pin_required_privacy' => '6-cijferige pincode vereist om privacymodus uit te schakelen.',
            'wallet_not_found' => 'Portemonnee niet gevonden op uw account.',
            'wallet_duplicate' => 'Naam van portemonnee is al in gebruik.',
            'wallet_has_transactions' => 'Portemonnee bevat nog transacties en kan niet worden verwijderd.',
            'budget_duplicate' => 'Budgetcategorie bestaat al.',
            'goal_exceed_target' => 'Gespaard bedrag mag het doel niet overschrijden.',
        ],
        'pt' => [
            'default_wallet_name' => 'Principal',
            'default_register_wallet' => 'Carteira Principal',
            'login_throttled' => 'Muitas tentativas de login. Tente novamente em :seconds segundos.',
            'login_invalid' => 'E-mail/usuário ou senha incorretos.',
            'logged_out' => 'Sessão encerrada com sucesso.',
            'password_mismatch' => 'A senha atual não confere.',
            'account_password_mismatch' => 'A senha não confere.',
            'pin_throttled' => 'Muitas tentativas de PIN incorretas. Tente novamente em :seconds segundos.',
            'pin_mismatch' => 'O PIN de segurança de 6 dígitos não confere.',
            'pin_required' => 'Um PIN de segurança de 6 dígitos válido é obrigatório.',
            'pin_required_privacy' => 'O PIN de 6 dígitos é obrigatório para desativar o Modo Privacidade.',
            'wallet_not_found' => 'Carteira não encontrada na sua conta.',
            'wallet_duplicate' => 'O nome da carteira já está em uso.',
            'wallet_has_transactions' => 'A carteira ainda possui transações e não pode ser excluída.',
            'budget_duplicate' => 'A categoria de orçamento já existe.',
            'goal_exceed_target' => 'O valor acumulado não pode exceder a meta.',
        ],
        'ja' => [
            'default_wallet_name' => 'メイン',
            'default_register_wallet' => 'メインウォレット',
            'login_throttled' => 'ログイン試行回数が多すぎます。:seconds秒後に再試行してください。',
            'login_invalid' => 'メール/ユーザー名またはパスワードが正しくありません。',
            'logged_out' => 'ログアウトしました。',
            'password_mismatch' => '現在のパスワードが一致しません。',
            'account_password_mismatch' => 'パスワードが一致しません。',
            'pin_throttled' => 'PINの入力失敗が多すぎます。:seconds秒後に再試行してください。',
            'pin_mismatch' => '6桁のセキュリティPINが一致しません。',
            'pin_required' => '有効な6桁のセキュリティPINが必要です。',
            'pin_required_privacy' => 'プライバシーモードを解除するには6桁のPINが必要です。',
            'wallet_not_found' => 'ウォレットが見つかりません。',
            'wallet_duplicate' => 'このウォレット名は既に使用されています。',
            'wallet_has_transactions' => '取引が残っているウォレットは削除できません。',
            'budget_duplicate' => 'この予算カテゴリは既に登録されています。',
            'goal_exceed_target' => '貯蓄額は目標額を超えることはできません。',
        ],
        'zh' => [
            'default_wallet_name' => '主账户',
            'default_register_wallet' => '主钱包',
            'login_throttled' => '登录尝试次数过多，请在 :seconds 秒后重试。',
            'login_invalid' => '邮箱/用户名或密码不正确。',
            'logged_out' => '已成功退出登录。',
            'password_mismatch' => '当前密码不匹配。',
            'account_password_mismatch' => '密码不匹配。',
            'pin_throttled' => 'PIN 验证失败次数过多，请在 :seconds 秒后重试。',
            'pin_mismatch' => '6位安全 PIN 不正确。',
            'pin_required' => '必须输入有效的6位安全 PIN。',
            'pin_required_privacy' => '关闭隐私模式需要输入6位安全 PIN。',
            'wallet_not_found' => '未找到该钱包账户。',
            'wallet_duplicate' => '钱包名称已被使用。',
            'wallet_has_transactions' => '该钱包仍有交易记录，无法删除。',
            'budget_duplicate' => '该预算分类已存在。',
            'goal_exceed_target' => '当前金额不能超过目标金额。',
        ],
        'hi' => [
            'default_wallet_name' => 'मुख्य',
            'default_register_wallet' => 'मुख्य वॉलेट',
            'login_throttled' => 'बहुत अधिक लॉगिन प्रयास। कृपया :seconds सेकंड बाद पुनः प्रयास करें।',
            'login_invalid' => 'ईमेल/यूज़रनेम या पासवर्ड गलत है।',
            'logged_out' => 'सफलतापूर्वक लॉग आउट हो गए।',
            'password_mismatch' => 'वर्तमान पासवर्ड मेल नहीं खाता।',
            'account_password_mismatch' => 'पासवर्ड मेल नहीं खाता।',
            'pin_throttled' => 'बहुत अधिक गलत PIN प्रयास। कृपया :seconds सेकंड बाद पुनः प्रयास करें।',
            'pin_mismatch' => '6-अंकों का सुरक्षा PIN मेल नहीं खाता।',
            'pin_required' => 'मान्य 6-अंकों का सुरक्षा PIN आवश्यक है।',
            'pin_required_privacy' => 'प्राइवेसी मोड बंद करने के लिए 6-अंकों का PIN आवश्यक है।',
            'wallet_not_found' => 'आपके खाते में वॉलेट नहीं मिला।',
            'wallet_duplicate' => 'वॉलेट का नाम पहले से उपयोग में है।',
            'wallet_has_transactions' => 'इस वॉलेट में लेन-देन मौजूद हैं और इसे हटाया नहीं जा सकता।',
            'budget_duplicate' => 'बजट श्रेणी पहले से मौजूद है।',
            'goal_exceed_target' => 'बचत राशि लक्ष्य से अधिक नहीं हो सकती।',
        ],
    ];

    public static function resolveLocale(?string $header): string
    {
        if (! is_string($header) || trim($header) === '') {
            return 'id';
        }

        foreach (explode(',', $header) as $part) {
            $tag = strtolower(trim(explode(';', $part)[0] ?? ''));
            if ($tag === '') {
                continue;
            }
            $primary = explode('-', str_replace('_', '-', $tag))[0];
            if (in_array($primary, self::SUPPORTED_LOCALES, true)) {
                return $primary;
            }
        }

        return 'id';
    }

    public static function get(string $key, array $replace = [], ?string $locale = null): string
    {
        $resolved = $locale ?? app()->getLocale();
        if (! in_array($resolved, self::SUPPORTED_LOCALES, true)) {
            $resolved = 'id';
        }

        $template = self::MESSAGES[$resolved][$key]
            ?? ($resolved !== 'id' ? (self::MESSAGES['en'][$key] ?? null) : null)
            ?? self::MESSAGES['id'][$key]
            ?? $key;

        foreach ($replace as $name => $value) {
            $template = str_replace(':' . $name, (string) $value, $template);
        }

        return $template;
    }
}
