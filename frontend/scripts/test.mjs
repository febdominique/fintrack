import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseTransactionsCsv, rebaseCsvImportPreview } from '../src/utils/csvImport.js';
import { COUNTRY_WALLET_PRESETS, EWALLET_KEYWORDS, classifyWalletCategory, getWalletLogo } from '../src/utils/constants.js';
import {
  getActiveCycleRange,
  localTodayStr,
  normalizeAmountInput,
  hasDecimalOrSubUnit,
  getEditableAmountStep,
  normalizeEditableAmount,
  isValidIsoDate,
  isDateInCycleRange,
  isOverBudget,
  compareTransactionsDesc,
  isTransferTx,
  aggregateCategorySpending,
  computeWalletStats,
  money,
  setMoneyConfig,
  syncMoneyConfigFromUser,
  isPrivacyMode,
  readResetLinkParams,
  clearResetLinkParams,
} from '../src/utils/helpers.js';
import { validateBackupPayload } from '../src/utils/backupValidation.js';
import { apiErrorMessage, setActiveApiMessages } from '../src/services/api.js';
import api from '../src/services/api.js';
import { authService } from '../src/services/authService.js';
import { stateService, extractVersion, unwrapItem } from '../src/services/stateService.js';

const EN_CATEGORIES = {
  Makanan: 'Food',
  Transportasi: 'Transport',
  Belanja: 'Shopping',
  Tagihan: 'Bills',
  Hiburan: 'Entertainment',
  Kesehatan: 'Health',
  Lainnya: 'Other',
  Gaji: 'Salary',
};

test('parseTransactionsCsv parses thousand-separated single dot amounts like 50.000', () => {
  const csv = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-11-10,Makan Siang,Makanan,Pengeluaran,50.000,Utama',
    '10/11/2026,Bonus,Gaji,Pemasukan,1.500.000,Utama',
    '2026-11-11,Kopi,Makanan,Pengeluaran,25000.00,Utama',
  ].join('\n');

  const res = parseTransactionsCsv(csv, { wallets: [{ id: 1, name: 'Utama', balance: 0 }], transactions: [] }, 'IDR');
  assert.equal(res.addedCount, 3);
  assert.equal(res.normalizedData.transactions[0].amount, 50000);
  assert.equal(res.normalizedData.transactions[1].amount, 1500000);
  assert.equal(res.normalizedData.transactions[2].amount, 25000);

  const usdCsv = [
    'Date,Title,Category,Type,Amount,Wallet',
    '2026-11-10,Laptop,Shopping,Expense,1.250,Main',
    '2026-11-10,Coffee,Food,Expense,12.50,Main',
    '2026-11-10,Tip,Food,Expense,0.500,Main',
  ].join('\n');
  const usdRes = parseTransactionsCsv(usdCsv, { wallets: [{ id: 1, name: 'Main', balance: 0 }], transactions: [] }, 'USD');
  assert.equal(usdRes.normalizedData.transactions[0].amount, 1250);
  assert.equal(usdRes.normalizedData.transactions[1].amount, 12.5);
  assert.equal(usdRes.normalizedData.transactions[2].amount, 0.5);
});

test('parseTransactionsCsv rejects impossible calendar dates with row number', () => {
  const invalidIsoCsv = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-02-31,Salah Tanggal,Makanan,Pengeluaran,50000,Utama',
  ].join('\n');

  assert.throws(
    () => parseTransactionsCsv(invalidIsoCsv, { wallets: [{ name: 'Utama', balance: 0 }], transactions: [] }, 'IDR'),
    /Baris 2.*2026-02-31/
  );

  const invalidDmyCsv = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-11-10,Valid,Makanan,Pengeluaran,10000,Utama',
    '31/02/2026,Salah DMY,Makanan,Pengeluaran,20000,Utama',
  ].join('\n');

  assert.throws(
    () => parseTransactionsCsv(invalidDmyCsv, { wallets: [{ name: 'Utama', balance: 0 }], transactions: [] }, 'IDR'),
    /Baris 3.*31\/02\/2026/
  );

  // Leap year 2024-02-29 is valid, non-leap 2026-02-29 is invalid
  assert.equal(isValidIsoDate('2024-02-29'), true);
  assert.equal(isValidIsoDate('2026-02-29'), false);
});

test('parseTransactionsCsv maps translated categories back to canonical keys case-insensitively', () => {
  const csv = [
    'Date,Title,Category,Type,Amount,Wallet',
    '2026-11-10,Lunch,Food,Expense,45.000,Main',
    '2026-11-10,Shoes,shopping,Expense,150.000,Main',
    '2026-11-10,Electric,BILLS,Expense,200.000,Main',
    '2026-11-10,Metro,Transport,Expense,25.000,Main',
    '2026-11-10,Custom,Hobi Khusus,Expense,10.000,Main',
  ].join('\n');

  const res = parseTransactionsCsv(
    csv,
    { wallets: [{ id: 1, name: 'Main', balance: 0 }], transactions: [] },
    'IDR',
    EN_CATEGORIES
  );

  assert.deepEqual(
    res.normalizedData.transactions.map((t) => t.category),
    ['Makanan', 'Belanja', 'Tagihan', 'Transportasi', 'Hobi Khusus']
  );
});

test('validateBackupPayload rejects impossible calendar dates', () => {
  assert.throws(
    () => validateBackupPayload({
      wallets: [{ name: 'Utama', balance: 0 }],
      transactions: [{ title: 'Bad', type: 'expense', category: 'Makanan', amount: 1000, date: '2026-02-31' }],
    }),
    /Tanggal transaksi #1/
  );
});

test('getActiveCycleRange clamps day 31 safely in February (common & leap year)', () => {
  const midFeb2026 = getActiveCycleRange(31, new Date(2026, 1, 15));
  assert.equal(midFeb2026.start, '2026-01-31');
  assert.equal(midFeb2026.nextStart, '2026-02-28');

  const endFeb2026 = getActiveCycleRange(31, new Date(2026, 1, 28));
  assert.equal(endFeb2026.start, '2026-02-28');
  assert.equal(endFeb2026.nextStart, '2026-03-31');

  const leapFeb2024 = getActiveCycleRange(31, new Date(2024, 1, 29));
  assert.equal(leapFeb2024.start, '2024-02-29');
  assert.equal(leapFeb2024.nextStart, '2024-03-31');
});

test('normalizeAmountInput rounds by currency fraction digits', () => {
  assert.equal(normalizeAmountInput(12345.6, 'IDR'), 12346);
  assert.equal(normalizeAmountInput(12345.6, 'JPY'), 12346);
  assert.equal(normalizeAmountInput(12.345, 'USD'), 12.35);
  assert.equal(normalizeAmountInput(12.345, 'CNY'), 12.35);
  assert.equal(normalizeAmountInput(12.344, 'EUR'), 12.34);
  assert.equal(normalizeAmountInput('not-a-number', 'IDR'), 0);

  const jpyCsv = [
    'Date,Title,Category,Type,Amount,Wallet',
    '2026-11-27,Ramen,Food,Expense,1.250,MUFG',
  ].join('\n');
  const jpyRes = parseTransactionsCsv(jpyCsv, { wallets: [{ id: 1, name: 'MUFG', balance: 0 }], transactions: [] }, 'JPY');
  assert.equal(jpyRes.normalizedData.transactions[0].amount, 1250);
});

test('parseTransactionsCsv rejects unknown or typo transaction types with row number', () => {
  const typoCsv = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-11-10,Gaji Salah Ketik,Gaji,pemasukkan,500000,Utama',
  ].join('\n');

  assert.throws(
    () => parseTransactionsCsv(typoCsv, { wallets: [{ name: 'Utama', balance: 0 }], transactions: [] }, 'IDR'),
    /Baris 2: tipe "pemasukkan" tidak valid/
  );

  const unknownCsv = [
    'Date,Title,Category,Type,Amount,Wallet',
    '2026-11-10,Lunch,Food,Expense,10000,Main',
    '2026-11-11,Refund,Other,credit,25000,Main',
  ].join('\n');

  assert.throws(
    () => parseTransactionsCsv(unknownCsv, { wallets: [{ name: 'Main', balance: 0 }], transactions: [] }, 'IDR'),
    /Baris 3: tipe "credit" tidak valid/
  );

  // Localized German template keywords still parse cleanly
  const deCsv = [
    'Datum,Titel,Kategorie,Typ,Betrag,Konto',
    '2026-11-10,Gehalt,Gaji,Einnahme,2500,Main',
    '2026-11-11,Kaffee,Makanan,Ausgabe,5,Main',
  ].join('\n');
  const deRes = parseTransactionsCsv(deCsv, { wallets: [{ name: 'Main', balance: 0 }], transactions: [] }, 'EUR');
  assert.deepEqual(
    deRes.normalizedData.transactions.map((t) => t.type),
    ['income', 'expense']
  );
});

test('isTransferTx relies on transfer_group_id (not manual Transfer category) and backup preserves it', () => {
  const gid = '550e8400-e29b-41d4-a716-446655440000';
  assert.equal(isTransferTx({ category: 'Transfer', transfer_group_id: gid }), true);
  assert.equal(isTransferTx({ category: 'Transfer' }), false);
  assert.equal(isTransferTx({ category: ' transfer ', transfer_group_id: '   ' }), false);
  assert.equal(isTransferTx({ category: 'Makanan' }), false);
  assert.equal(isTransferTx(null), false);

  const validated = validateBackupPayload({
    wallets: [{ name: 'BCA', balance: 100000 }],
    transactions: [
      { title: 'Transfer ke GoPay', type: 'expense', category: 'Transfer', amount: 50000, date: '2026-11-27', transfer_group_id: gid },
    ],
  });
  assert.equal(validated.transactions[0].transfer_group_id, gid);
});

test('backupValidation and csvImport enforce 5000 max transactions limit', () => {
  const tx = { title: 'Item', type: 'expense', category: 'Makanan', amount: 1000, date: '2026-11-27' };
  const overLimit = Array.from({ length: 5001 }, () => tx);
  assert.throws(
    () => validateBackupPayload({ wallets: [{ name: 'Utama', balance: 0 }], transactions: overLimit }),
    /Daftar transaksi tidak valid/
  );

  const csv = ['Tanggal,Judul,Kategori,Tipe,Nominal,Dompet', '2026-11-27,Item,Makanan,Pengeluaran,1000,Utama'].join('\n');
  assert.throws(
    () => parseTransactionsCsv(csv, { wallets: [{ name: 'Utama', balance: 0 }], transactions: Array.from({ length: 5000 }, () => tx) }, 'IDR'),
    /5\.000/
  );
});

test('parseTransactionsCsv handles Rp. prefix cleanly and supports localized csvErrors', () => {
  const csv = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-11-27,Belanja,Belanja,Pengeluaran,"Rp. 50000",Utama',
    '2026-11-27,Makan,Makanan,Pengeluaran,"Rp. 75.000",Utama',
  ].join('\n');

  const res = parseTransactionsCsv(csv, { wallets: [{ id: 1, name: 'Utama', balance: 0 }], transactions: [] }, 'IDR');
  assert.equal(res.normalizedData.transactions[0].amount, 50000);
  assert.equal(res.normalizedData.transactions[1].amount, 75000);

  const negativeCsv = [
    'Date,Title,Category,Type,Amount,Wallet',
    '2026-11-27,Invalid,Food,Expense,"-Rp. 50000",Main',
  ].join('\n');
  assert.throws(
    () => parseTransactionsCsv(
      negativeCsv,
      { wallets: [{ name: 'Main', balance: 0 }], transactions: [] },
      'IDR',
      null,
      { invalidAmount: 'Row {row}: invalid amount "{value}" (min {min}).' }
    ),
    /Row 2: invalid amount "-Rp\. 50000" \(min 1\)\./
  );
});

test('localTodayStr and getActiveCycleRange respect explicit timeZone', () => {
  // 2026-11-27 02:00 UTC = 2026-11-26 21:00 America/New_York & 2026-11-27 09:00 Asia/Jakarta
  const utcInstant = new Date('2026-11-27T02:00:00Z');
  assert.equal(localTodayStr(utcInstant, 'America/New_York'), '2026-11-26');
  assert.equal(localTodayStr(utcInstant, 'Asia/Jakarta'), '2026-11-27');

  // Cycle day 27: NY is still Nov 26 (cycle Oct 27 -> Nov 27), Jakarta is Nov 27 (cycle Nov 27 -> Dec 27)
  const nyRange = getActiveCycleRange(27, utcInstant, 'America/New_York');
  const idRange = getActiveCycleRange(27, utcInstant, 'Asia/Jakarta');
  assert.equal(nyRange.start, '2026-10-27');
  assert.equal(idRange.start, '2026-11-27');
});

test('aggregateCategorySpending merges categories case-insensitively and excludes linked transfers only', () => {
  const { spentByKey, categories } = aggregateCategorySpending([
    { type: 'expense', category: 'Makanan', amount: 10000, date: '2026-11-27' },
    { type: 'expense', category: 'makanan', amount: 15000, date: '2026-11-27' },
    { type: 'expense', category: ' MAKANAN ', amount: 5000, date: '2026-11-27' },
    { type: 'expense', category: 'Transfer', amount: 99999, date: '2026-11-27', transfer_group_id: '550e8400-e29b-41d4-a716-446655440000' },
    { type: 'expense', category: 'Transfer', amount: 20000, date: '2026-11-27' },
    { type: 'income', category: 'Gaji', amount: 500000, date: '2026-11-27' },
  ]);

  assert.equal(spentByKey.get('makanan'), 30000);
  assert.equal(spentByKey.get('transfer'), 20000);
  assert.equal(categories.length, 2);
  assert.equal(categories[0].key, 'Makanan');
  assert.equal(categories[0].value, 30000);
  assert.equal(categories[1].key, 'Transfer');
  assert.equal(categories[1].value, 20000);
});

test('computeWalletStats and money() formatting work with privacy mode and separators', () => {
  const stats = computeWalletStats(
    [{ id: 1, name: 'BCA', balance: 100000 }, { id: 2, name: 'Cash', balance: 50000 }],
    [
      { wallet_id: 1, type: 'income', amount: 25000 },
      { wallet_id: 1, type: 'expense', amount: 10000 },
      { wallet: 'cash', type: 'expense', amount: 5000 },
    ]
  );
  assert.equal(stats[0].currentBalance, 115000);
  assert.equal(stats[1].currentBalance, 45000);

  setMoneyConfig({ currency: 'IDR', numberFormat: 'comma', privacyMode: false });
  assert.match(money(-15000), /15,000/);

  setMoneyConfig({ currency: 'IDR', numberFormat: 'dot', privacyMode: true });
  assert.equal(money(-15000), '-Rp •••••••');
  assert.match(money(15000, { ignorePrivacy: true }), /15\.000/);

  assert.match(money(15500.5, { currency: 'USD', numberFormat: 'comma', ignorePrivacy: true }), /15,500\.50/);
  assert.match(money(15500, { currency: 'CNY', numberFormat: 'comma', ignorePrivacy: true }), /15,500/);
  assert.match(money(155000.6, { currency: 'JPY', numberFormat: 'comma', ignorePrivacy: true }), /155,001/);
  assert.match(money(15500.25, { currency: 'EUR', numberFormat: 'dot', ignorePrivacy: true }), /15\.500,25/);

  setMoneyConfig({ currency: 'IDR', numberFormat: 'dot', privacyMode: false });
});

test('COUNTRY_WALLET_PRESETS covers all locations, keeps ID, US, CN, JP, FR, ES & DE logos intact, and classifies non-ID banks vs e-wallets', () => {
  const locations = JSON.parse(
    fs.readFileSync(new URL('../src/i18n/locationOptions.json', import.meta.url), 'utf8')
  );

  assert.deepEqual(COUNTRY_WALLET_PRESETS.ID, [
    { key: 'BCA', label: 'BCA', category: 'bank', logo: '/logos/bca.png' },
    { key: 'Mandiri', label: 'Mandiri', category: 'bank', logo: '/logos/mandiri.png' },
    { key: 'BRI', label: 'BRI', category: 'bank', logo: '/logos/bri.png' },
    { key: 'BNI', label: 'BNI', category: 'bank', logo: '/logos/bni.jpg' },
    { key: 'BSI', label: 'BSI', category: 'bank', logo: '/logos/bsi.jpg' },
    { key: 'GoPay', label: 'GoPay', category: 'ewallet', logo: '/logos/gopay.png' },
    { key: 'OVO', label: 'OVO', category: 'ewallet', logo: '/logos/ovo.png' },
    { key: 'DANA', label: 'DANA', category: 'ewallet', logo: '/logos/dana.png' },
  ]);

  assert.deepEqual(COUNTRY_WALLET_PRESETS.US, [
    { key: 'Chase', label: 'Chase', category: 'bank', logo: '/logos/chase.png' },
    { key: 'Bank of America', label: 'Bank of America', category: 'bank', logo: '/logos/bank-of-america.png' },
    { key: 'Wells Fargo', label: 'Wells Fargo', category: 'bank', logo: '/logos/wells-fargo.webp' },
    { key: 'Citibank', label: 'Citibank', category: 'bank', logo: '/logos/citibank.png' },
    { key: 'Capital One', label: 'Capital One', category: 'bank', logo: '/logos/capital-one.png' },
    { key: 'Venmo', label: 'Venmo', category: 'ewallet', logo: '/logos/venmo.png' },
    { key: 'PayPal', label: 'PayPal', category: 'ewallet', logo: '/logos/paypal.png' },
    { key: 'Cash App', label: 'Cash App', category: 'ewallet', logo: '/logos/cash-app.png' },
  ]);

  assert.deepEqual(COUNTRY_WALLET_PRESETS.CN, [
    { key: 'ICBC', label: 'ICBC (工商银行)', category: 'bank', logo: '/logos/icbc.png' },
    { key: 'CCB', label: 'CCB (建设银行)', category: 'bank', logo: '/logos/ccb.png' },
    { key: 'BOC', label: 'BOC (中国银行)', category: 'bank', logo: '/logos/boc.png' },
    { key: 'ABC', label: 'ABC (农业银行)', category: 'bank', logo: '/logos/abc.png' },
    { key: 'CMB', label: 'CMB (招商银行)', category: 'bank', logo: '/logos/cmb.png' },
    { key: 'Alipay', label: 'Alipay (支付宝)', category: 'ewallet', logo: '/logos/alipay.png' },
    { key: 'WeChat Pay', label: 'WeChat Pay (微信支付)', category: 'ewallet', logo: '/logos/wechat-pay.png' },
    { key: 'UnionPay', label: 'UnionPay (云闪付)', category: 'ewallet', logo: '/logos/unionpay.webp' },
  ]);

  assert.deepEqual(COUNTRY_WALLET_PRESETS.JP, [
    { key: 'MUFG', label: 'MUFG (三菱UFJ銀行)', category: 'bank', logo: '/logos/mufg.png' },
    { key: 'SMBC', label: 'SMBC (三井住友銀行)', category: 'bank', logo: '/logos/smbc.png' },
    { key: 'Mizuho', label: 'Mizuho (みずほ銀行)', category: 'bank', logo: '/logos/mizuho.png' },
    { key: 'Rakuten Bank', label: 'Rakuten Bank (楽天銀行)', category: 'bank', logo: '/logos/rakuten.png' },
    { key: 'Japan Post Bank', label: 'Japan Post Bank (ゆうちょ銀行)', category: 'bank', logo: '/logos/japan-post-bank.png' },
    { key: 'PayPay', label: 'PayPay', category: 'ewallet', logo: '/logos/paypay.png' },
    { key: 'Suica', label: 'Suica', category: 'ewallet', logo: '/logos/suica.svg' },
    { key: 'Rakuten Pay', label: 'Rakuten Pay (楽天ペイ)', category: 'ewallet', logo: '/logos/rakuten.png' },
  ]);

  assert.deepEqual(COUNTRY_WALLET_PRESETS.FR, [
    { key: 'BNP Paribas', label: 'BNP Paribas', category: 'bank', logo: '/logos/bnp-paribas.png' },
    { key: 'Crédit Agricole', label: 'Crédit Agricole', category: 'bank', logo: '/logos/credit-agricole.png' },
    { key: 'Société Générale', label: 'Société Générale', category: 'bank', logo: '/logos/societe-generale.png' },
    { key: 'BoursoBank', label: 'BoursoBank', category: 'bank', logo: '/logos/boursobank.png' },
    { key: 'La Banque Postale', label: 'La Banque Postale', category: 'bank', logo: '/logos/la-banque-postale.png' },
    { key: 'Lydia', label: 'Lydia', category: 'ewallet', logo: '/logos/lydia.png' },
    { key: 'PayPal', label: 'PayPal', category: 'ewallet', logo: '/logos/paypal.png' },
    { key: 'Revolut', label: 'Revolut', category: 'ewallet', logo: '/logos/revolut.png' },
  ]);

  assert.deepEqual(COUNTRY_WALLET_PRESETS.ES, [
    { key: 'Santander', label: 'Santander', category: 'bank', logo: '/logos/santander.png' },
    { key: 'BBVA', label: 'BBVA', category: 'bank', logo: '/logos/bbva.png' },
    { key: 'CaixaBank', label: 'CaixaBank', category: 'bank', logo: '/logos/caixabank.png' },
    { key: 'Sabadell', label: 'Sabadell', category: 'bank', logo: '/logos/sabadell.png' },
    { key: 'Bankinter', label: 'Bankinter', category: 'bank', logo: '/logos/bankinter.png' },
    { key: 'Bizum', label: 'Bizum', category: 'ewallet', logo: '/logos/bizum.png' },
    { key: 'Revolut', label: 'Revolut', category: 'ewallet', logo: '/logos/revolut.png' },
    { key: 'PayPal', label: 'PayPal', category: 'ewallet', logo: '/logos/paypal.png' },
  ]);

  assert.deepEqual(COUNTRY_WALLET_PRESETS.DE, [
    { key: 'Sparkasse', label: 'Sparkasse', category: 'bank', logo: '/logos/sparkasse.png' },
    { key: 'Deutsche Bank', label: 'Deutsche Bank', category: 'bank', logo: '/logos/deutsche-bank.png' },
    { key: 'Commerzbank', label: 'Commerzbank', category: 'bank', logo: '/logos/commerzbank.png' },
    { key: 'ING', label: 'ING', category: 'bank', logo: '/logos/ing.png' },
    { key: 'N26', label: 'N26', category: 'bank', logo: '/logos/n26.png' },
    { key: 'PayPal', label: 'PayPal', category: 'ewallet', logo: '/logos/paypal.png' },
    { key: 'Klarna', label: 'Klarna', category: 'ewallet', logo: '/logos/klarna.png' },
    { key: 'Revolut', label: 'Revolut', category: 'ewallet', logo: '/logos/revolut.png' },
  ]);

  for (const loc of locations) {
    const presets = COUNTRY_WALLET_PRESETS[loc.code];
    assert.ok(Array.isArray(presets) && presets.length > 0, `Missing presets for ${loc.code}`);
    const banks = presets.filter((p) => p.category === 'bank');
    const ewallets = presets.filter((p) => p.category === 'ewallet');
    assert.ok(banks.length > 0 && ewallets.length > 0, `Expected bank & ewallet presets for ${loc.code}`);

    for (const item of presets) {
      assert.ok(item.logo, `Missing logo on ${loc.code} preset ${item.key}`);
      const logoFile = new URL(`../public${item.logo}`, import.meta.url);
      assert.equal(fs.existsSync(logoFile), true, `Missing logo file ${item.logo} for ${loc.code}:${item.key}`);
      assert.equal(getWalletLogo(item.key), item.logo, `Preset ${item.key} did not resolve to ${item.logo}`);
      assert.equal(getWalletLogo(item.label), item.logo, `Preset ${item.label} did not resolve to ${item.logo}`);

      if (loc.code !== 'ID') {
        const text = `${item.key} ${item.label}`.toLowerCase();
        const isEwalletMatch = EWALLET_KEYWORDS.some((kw) => text.includes(kw));
        if (item.category === 'ewallet') {
          assert.equal(isEwalletMatch, true, `E-wallet ${item.key} did not match EWALLET_KEYWORDS`);
        } else {
          assert.equal(isEwalletMatch, false, `Bank ${item.key} falsely matched EWALLET_KEYWORDS`);
        }
      }
    }
  }

  assert.equal(getWalletLogo('Chase Bank'), '/logos/chase.png');
  assert.equal(getWalletLogo('BofA'), '/logos/bank-of-america.png');
  assert.equal(getWalletLogo('WellsFargo'), '/logos/wells-fargo.webp');
  assert.equal(getWalletLogo('Citi Checking'), '/logos/citibank.png');
  assert.equal(getWalletLogo('CapitalOne'), '/logos/capital-one.png');
  assert.equal(getWalletLogo('Venmo Balance'), '/logos/venmo.png');
  assert.equal(getWalletLogo('PayPal USD'), '/logos/paypal.png');
  assert.equal(getWalletLogo('CashApp'), '/logos/cash-app.png');
  assert.equal(getWalletLogo('Industrial and Commercial Bank of China'), '/logos/icbc.png');
  assert.equal(getWalletLogo('中国工商银行'), '/logos/icbc.png');
  assert.equal(getWalletLogo('China Construction Bank'), '/logos/ccb.png');
  assert.equal(getWalletLogo('建设银行'), '/logos/ccb.png');
  assert.equal(getWalletLogo('Bank of China'), '/logos/boc.png');
  assert.equal(getWalletLogo('中国银行'), '/logos/boc.png');
  assert.equal(getWalletLogo('Agricultural Bank of China'), '/logos/abc.png');
  assert.equal(getWalletLogo('农业银行'), '/logos/abc.png');
  assert.equal(getWalletLogo('China Merchants Bank'), '/logos/cmb.png');
  assert.equal(getWalletLogo('招商银行'), '/logos/cmb.png');
  assert.equal(getWalletLogo('Alipay Wallet'), '/logos/alipay.png');
  assert.equal(getWalletLogo('支付宝'), '/logos/alipay.png');
  assert.equal(getWalletLogo('WeChatPay'), '/logos/wechat-pay.png');
  assert.equal(getWalletLogo('微信支付'), '/logos/wechat-pay.png');
  assert.equal(getWalletLogo('Union Pay'), '/logos/unionpay.webp');
  assert.equal(getWalletLogo('云闪付'), '/logos/unionpay.webp');
  assert.equal(getWalletLogo('Mitsubishi UFJ'), '/logos/mufg.png');
  assert.equal(getWalletLogo('三菱UFJ銀行'), '/logos/mufg.png');
  assert.equal(getWalletLogo('Sumitomo Mitsui'), '/logos/smbc.png');
  assert.equal(getWalletLogo('三井住友銀行'), '/logos/smbc.png');
  assert.equal(getWalletLogo('Mizuho Bank'), '/logos/mizuho.png');
  assert.equal(getWalletLogo('みずほ銀行'), '/logos/mizuho.png');
  assert.equal(getWalletLogo('Rakuten Bank'), '/logos/rakuten.png');
  assert.equal(getWalletLogo('楽天銀行'), '/logos/rakuten.png');
  assert.equal(getWalletLogo('Yucho Bank'), '/logos/japan-post-bank.png');
  assert.equal(getWalletLogo('ゆうちょ銀行'), '/logos/japan-post-bank.png');
  assert.equal(getWalletLogo('PayPay Balance'), '/logos/paypay.png');
  assert.equal(getWalletLogo('Mobile Suica'), '/logos/suica.svg');
  assert.equal(getWalletLogo('モバイルSuica'), '/logos/suica.svg');
  assert.equal(getWalletLogo('Rakuten Pay'), '/logos/rakuten.png');
  assert.equal(getWalletLogo('楽天ペイ'), '/logos/rakuten.png');
  assert.equal(getWalletLogo('BNP'), '/logos/bnp-paribas.png');
  assert.equal(getWalletLogo('BNP Paribas'), '/logos/bnp-paribas.png');
  assert.equal(getWalletLogo('Credit Agricole'), '/logos/credit-agricole.png');
  assert.equal(getWalletLogo('Crédit Agricole'), '/logos/credit-agricole.png');
  assert.equal(getWalletLogo('Societe Generale'), '/logos/societe-generale.png');
  assert.equal(getWalletLogo('Société Générale'), '/logos/societe-generale.png');
  assert.equal(getWalletLogo('BoursoBank'), '/logos/boursobank.png');
  assert.equal(getWalletLogo('Boursorama'), '/logos/boursobank.png');
  assert.equal(getWalletLogo('Banque Postale'), '/logos/la-banque-postale.png');
  assert.equal(getWalletLogo('La Banque Postale'), '/logos/la-banque-postale.png');
  assert.equal(getWalletLogo('Lydia Pay'), '/logos/lydia.png');
  assert.equal(getWalletLogo('Revolut EUR'), '/logos/revolut.png');
  assert.equal(getWalletLogo('Banco Santander'), '/logos/santander.png');
  assert.equal(getWalletLogo('BBVA España'), '/logos/bbva.png');
  assert.equal(getWalletLogo('La Caixa'), '/logos/caixabank.png');
  assert.equal(getWalletLogo('Banco Sabadell'), '/logos/sabadell.png');
  assert.equal(getWalletLogo('Bankinter'), '/logos/bankinter.png');
  assert.equal(getWalletLogo('Bizum'), '/logos/bizum.png');
  assert.equal(getWalletLogo('Sparkasse Girokonto'), '/logos/sparkasse.png');
  assert.equal(getWalletLogo('Deutsche Bank'), '/logos/deutsche-bank.png');
  assert.equal(getWalletLogo('Commerzbank'), '/logos/commerzbank.png');
  assert.equal(getWalletLogo('ING-DiBa'), '/logos/ing.png');
  assert.equal(getWalletLogo('ING Bank'), '/logos/ing.png');
  assert.equal(getWalletLogo('N26 Metal'), '/logos/n26.png');
  assert.equal(getWalletLogo('Klarna Pay'), '/logos/klarna.png');

  assert.equal(getWalletLogo('Purchase'), null);
  assert.equal(getWalletLogo('Citizen Bank'), null);
  assert.equal(getWalletLogo('Cash'), null);
  assert.equal(getWalletLogo('Checking'), null);
  assert.equal(getWalletLogo('Banking'), null);
});

test('editable decimal helpers preserve legacy decimal/sub-unit amounts after switching to IDR/JPY', () => {
  assert.equal(hasDecimalOrSubUnit(12.5), true);
  assert.equal(hasDecimalOrSubUnit(0.4), true);
  assert.equal(hasDecimalOrSubUnit(100), false);
  assert.equal(hasDecimalOrSubUnit(0), false);

  assert.equal(getEditableAmountStep('12.5', 12.5, 'IDR'), '0.01');
  assert.equal(getEditableAmountStep('0.4', 0.4, 'JPY'), '0.01');
  assert.equal(getEditableAmountStep('15000', 12.5, 'IDR'), '0.01');
  assert.equal(getEditableAmountStep('100.5', 100, 'IDR'), '1');
  assert.equal(getEditableAmountStep('10.25', 10.5, 'IDR'), '0.01');
  assert.equal(getEditableAmountStep('15000', 15000, 'IDR'), '1');
  assert.equal(getEditableAmountStep('15000', null, 'IDR'), '1');
  assert.equal(getEditableAmountStep('10', null, 'USD'), '0.01');

  assert.equal(normalizeEditableAmount('12.5', 12.5, 'IDR'), 12.5);
  assert.equal(normalizeEditableAmount('0.4', 0.4, 'JPY'), 0.4);
  assert.equal(normalizeEditableAmount('0.75', 0.4, 'IDR'), 0.75);
  assert.equal(normalizeEditableAmount('50000', 12.5, 'IDR'), 50000);
  assert.equal(normalizeEditableAmount('12345.6', null, 'IDR'), 12346);
  assert.equal(normalizeEditableAmount('12.345', null, 'USD'), 12.35);
});

test('parseTransactionsCsv handles RFC-4180 newlines and escaped quotes inside quoted fields', () => {
  const csv = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-11-28,"Transfer\nTagihan",Tagihan,Pengeluaran,150.000,BCA',
    '2026-11-29,"Bayar ""VIP""\r\nListrik",Tagihan,Pengeluaran,"250.000",BCA',
  ].join('\n');

  const res = parseTransactionsCsv(csv, { wallets: [{ id: 1, name: 'BCA', balance: 0 }], transactions: [] }, 'IDR');
  assert.equal(res.addedCount, 2);
  assert.equal(res.normalizedData.transactions[0].title, 'Transfer\nTagihan');
  assert.equal(res.normalizedData.transactions[0].amount, 150000);
  assert.equal(res.normalizedData.transactions[1].title, 'Bayar "VIP"\nListrik');
  assert.equal(res.normalizedData.transactions[1].amount, 250000);

  const semiCsv = 'Tanggal;Judul;Kategori;Tipe;Nominal;Dompet\n2026-11-30;"Makan\nMalam";Makanan;Pengeluaran;45000;BCA';
  const semiRes = parseTransactionsCsv(semiCsv, { wallets: [{ id: 1, name: 'BCA', balance: 0 }], transactions: [] }, 'IDR');
  assert.equal(semiRes.addedCount, 1);
  assert.equal(semiRes.normalizedData.transactions[0].title, 'Makan\nMalam');
});

test('validateBackupPayload rejects duplicate wallet names case-insensitively', () => {
  assert.throws(
    () => validateBackupPayload({
      wallets: [
        { name: 'BCA Utama', balance: 100000 },
        { name: '  bca utama  ', balance: 50000 },
      ],
    }),
    /duplikat/i
  );

  assert.throws(
    () => validateBackupPayload(
      {
        wallets: [
          { name: 'Cash', balance: 1000 },
          { name: 'cash', balance: 2000 },
        ],
      },
      { walletDuplicate: 'Duplicate wallet "{name}" at #{idx}.' }
    ),
    /Duplicate wallet "cash" at #2\./
  );
});

test('apiErrorMessage preserves backend 429 countdown messages and falls back when generic', () => {
  setActiveApiMessages({ rateLimited: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.' });

  const countdownMsg = 'Terlalu banyak percobaan PIN gagal. Coba lagi dalam 890 detik.';
  assert.equal(
    apiErrorMessage({ response: { status: 429, data: { message: countdownMsg, retry_after: 890 } } }),
    countdownMsg
  );

  const loginThrottleMsg = 'Terlalu banyak percobaan login. Coba lagi dalam 45 detik.';
  assert.equal(
    apiErrorMessage({ response: { status: 429, data: { message: loginThrottleMsg } } }),
    loginThrottleMsg
  );

  assert.equal(
    apiErrorMessage({ response: { status: 429, data: { message: 'Too Many Attempts.' } } }),
    'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  );

  assert.equal(
    apiErrorMessage({ response: { status: 429, data: {} } }),
    'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  );
});

test('classifyWalletCategory prioritizes e-wallet keywords over cash (Cash App)', () => {
  assert.equal(classifyWalletCategory('Cash App'), 'ewallet');
  assert.equal(classifyWalletCategory('Cash'), 'cash');
  assert.equal(classifyWalletCategory('Uang Tunai', ['Uang Tunai']), 'cash');
  assert.equal(classifyWalletCategory('BCA'), 'bank');

  for (const presets of Object.values(COUNTRY_WALLET_PRESETS)) {
    for (const item of presets) {
      assert.equal(classifyWalletCategory(item.key), item.category);
      assert.equal(classifyWalletCategory(item.label), item.category);
    }
  }
});

test('api client uses Sanctum HttpOnly cookie credentials without localStorage Bearer token', async () => {
  assert.equal(api.defaults.withCredentials, true);
  assert.equal(api.defaults.withXSRFToken, true);
  const apiModule = await import('../src/services/api.js');
  assert.equal('TOKEN_KEY' in apiModule, false);
  const apiSource = fs.readFileSync(new URL('../src/services/api.js', import.meta.url), 'utf8');
  assert.equal(apiSource.includes('Authorization'), false);
});

test('money() normalizes negative zero (-0 and tiny negative values) without minus sign', () => {
  setMoneyConfig({ currency: 'IDR', numberFormat: 'dot', privacyMode: false });
  assert.equal(money(-0), money(0));
  assert.equal(money(-0.4), money(0));
  assert.doesNotMatch(money(-0), /-/);
  assert.doesNotMatch(money(-0.4), /-/);

  assert.equal(money(-0, { currency: 'USD', numberFormat: 'comma' }), money(0, { currency: 'USD', numberFormat: 'comma' }));
  assert.equal(money(-0.001, { currency: 'USD', numberFormat: 'comma' }), money(0, { currency: 'USD', numberFormat: 'comma' }));
  assert.doesNotMatch(money(-0.001, { currency: 'USD', numberFormat: 'comma' }), /-/);

  setMoneyConfig({ currency: 'IDR', numberFormat: 'dot', privacyMode: true });
  assert.equal(money(-0), 'Rp •••••••');
  assert.equal(money(-0.4), 'Rp •••••••');
  assert.equal(money(-15000), '-Rp •••••••');
  setMoneyConfig({ currency: 'IDR', numberFormat: 'dot', privacyMode: false });
});

test('authService.logout propagates server/network errors and clears local user on success or 401', async () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  const prevPost = api.post;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };

  try {
    // 500 error: throws and keeps local session
    store.set('fintrack_user', JSON.stringify({ id: 1 }));
    api.post = async () => {
      const err = new Error('Server error');
      err.response = { status: 500 };
      throw err;
    };
    await assert.rejects(() => authService.logout(), /Server error/);
    assert.ok(store.has('fintrack_user'));

    // Network error: throws and keeps local session
    api.post = async () => { throw new Error('Network down'); };
    await assert.rejects(() => authService.logout(), /Network down/);
    assert.ok(store.has('fintrack_user'));

    // 401: session already expired server-side -> clears local user cleanly
    api.post = async () => {
      const err = new Error('Unauthenticated');
      err.response = { status: 401 };
      throw err;
    };
    await authService.logout();
    assert.equal(store.has('fintrack_user'), false);

    // 200 OK: clears local user cleanly
    store.set('fintrack_user', JSON.stringify({ id: 1 }));
    api.post = async () => ({ data: { message: 'ok' } });
    await authService.logout();
    assert.equal(store.has('fintrack_user'), false);
  } finally {
    api.post = prevPost;
    globalThis.localStorage = prevStorage;
  }
});

test('validateBackupPayload rejects duplicate budget categories case-insensitively', () => {
  assert.throws(
    () => validateBackupPayload({
      wallets: [{ name: 'Utama', balance: 0 }],
      budgets: [
        { category: 'Makanan', limit: 500000 },
        { category: '  makanan  ', limit: 750000 },
      ],
    }),
    /duplikat/i
  );

  assert.throws(
    () => validateBackupPayload(
      {
        wallets: [{ name: 'Main', balance: 0 }],
        budgets: [
          { category: 'Food', limit: 100 },
          { category: 'food', limit: 200 },
        ],
      },
      { budgetDuplicate: 'Duplicate budget "{category}" at #{idx}.' }
    ),
    /Duplicate budget "food" at #2\./
  );

  const ok = validateBackupPayload({
    wallets: [{ name: 'Utama', balance: 0 }],
    budgets: [
      { category: ' Makanan ', limit: 500000 },
      { category: 'Transportasi', limit_amount: 300000 },
    ],
  });
  assert.deepEqual(ok.budgets, [
    { category: 'Makanan', limit: 500000 },
    { category: 'Transportasi', limit: 300000 },
  ]);
});

test('stateService helpers extractVersion and unwrapItem normalize API responses', async () => {
  assert.equal(extractVersion({ headers: { 'x-state-version': '7' } }), 7);
  assert.equal(extractVersion({ headers: { 'x-state-version': 12 } }), 12);
  assert.equal(extractVersion({ headers: { 'x-state-version': '0' } }), null);
  assert.equal(extractVersion({ headers: { 'x-state-version': '-3' } }), null);
  assert.equal(extractVersion({ headers: { 'x-state-version': 'invalid' } }), null);
  assert.equal(extractVersion({ headers: {} }), null);
  assert.equal(extractVersion(null), null);

  assert.deepEqual(unwrapItem({ data: { data: { id: 1, title: 'Kopi' } } }), { id: 1, title: 'Kopi' });
  assert.deepEqual(unwrapItem({ data: { id: 2, name: 'BCA' } }), { id: 2, name: 'BCA' });
  assert.equal(unwrapItem(undefined), undefined);

  const prevPost = api.post;
  try {
    api.post = async () => ({
      data: { data: { id: 99, title: 'Bonus' } },
      headers: { 'x-state-version': '15' },
    });
    const created = await stateService.createTransaction({ title: 'Bonus' });
    assert.deepEqual(created, { item: { id: 99, title: 'Bonus' }, stateVersion: 15 });
  } finally {
    api.post = prevPost;
  }
});

test('rebaseCsvImportPreview re-merges CSV rows onto fresh server state on 409 conflict', () => {
  const rawCsvText = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-12-01,Kopi,Makanan,Pengeluaran,25.000,BCA',
    '2026-12-02,Ojek,Transportasi,Pengeluaran,15.000,GoPay',
  ].join('\n');

  const initialPreview = {
    isCsv: true,
    rawCsvText,
    fileName: 'import.csv (+2 CSV)',
    exportedAt: null,
    counts: { wallets: 2, transactions: 2, budgets: 0, goals: 0 },
    normalizedData: { wallets: [], transactions: [], budgets: [], goals: [] },
  };

  const freshServerState = {
    wallets: [{ id: 1, name: 'BCA', balance: 100000 }],
    transactions: [{ id: 50, title: 'Gaji Sesi Lain', type: 'income', category: 'Gaji', amount: 5000000, wallet_id: 1, wallet: 'BCA', date: '2026-12-01' }],
    budgets: [{ id: 10, category: 'Makanan', limit: 1000000 }],
    goals: [{ id: 20, title: 'Dana Darurat', target: 10000000, current: 2000000 }],
  };

  const rebased = rebaseCsvImportPreview(
    initialPreview,
    { current_version: 9, state: freshServerState },
    'IDR',
    EN_CATEGORIES
  );

  assert.equal(rebased.nextVersion, 9);
  assert.equal(rebased.nextPreview.fileName, 'import.csv (+2 CSV)');
  assert.deepEqual(rebased.nextPreview.counts, { wallets: 2, transactions: 3, budgets: 1, goals: 1 });
  assert.equal(rebased.nextPreview.normalizedData.transactions[0].wallet_id, 1);
  assert.equal(rebased.nextPreview.normalizedData.transactions[2].title, 'Gaji Sesi Lain');
  assert.equal(rebased.nextPreview.normalizedData.wallets[1].name, 'GoPay');

  // Missing state, invalid version, or non-CSV preview returns null
  assert.equal(rebaseCsvImportPreview(initialPreview, { current_version: 9 }, 'IDR'), null);
  assert.equal(rebaseCsvImportPreview(initialPreview, { current_version: 0, state: freshServerState }, 'IDR'), null);
  assert.equal(rebaseCsvImportPreview({ ...initialPreview, isCsv: false }, { current_version: 9, state: freshServerState }, 'IDR'), null);

  // Exceeding 5000 tx limit after rebasing onto fresh state throws
  const fullServerState = {
    wallets: [{ id: 1, name: 'BCA', balance: 0 }],
    transactions: Array.from({ length: 4999 }, () => ({
      title: 'Existing',
      type: 'expense',
      category: 'Makanan',
      amount: 1000,
      date: '2026-12-01',
    })),
    budgets: [],
    goals: [],
  };
  assert.throws(
    () => rebaseCsvImportPreview(initialPreview, { current_version: 10, state: fullServerState }, 'IDR'),
    /5\.000/
  );
});

test('readResetLinkParams and clearResetLinkParams parse and strip query or hash reset links', () => {
  assert.deepEqual(
    readResetLinkParams({ hash: '#reset_token=abc123&email=user%40example.com', search: '' }),
    { token: 'abc123', email: 'user@example.com' }
  );
  assert.deepEqual(
    readResetLinkParams({ hash: '', search: '?reset_token=xyz&email=a%40b.com&keep=1' }),
    { token: 'xyz', email: 'a@b.com' }
  );
  assert.deepEqual(readResetLinkParams({ hash: '', search: '' }), { token: '', email: '' });

  let replacedUrl = null;
  clearResetLinkParams({
    location: { pathname: '/login', search: '?reset_token=xyz&email=a%40b.com&keep=1', hash: '#section' },
    history: { replaceState: (_s, _t, url) => { replacedUrl = url; } },
    document: { title: 'FinTrack' },
  });
  assert.equal(replacedUrl, '/login?keep=1#section');

  clearResetLinkParams({
    location: { pathname: '/', search: '', hash: '#/reset_token=abc&email=a%40b.com' },
    history: { replaceState: (_s, _t, url) => { replacedUrl = url; } },
    document: { title: 'FinTrack' },
  });
  assert.equal(replacedUrl, '/');
});

test('syncMoneyConfigFromUser updates formatter config synchronously and resets on null user', () => {
  syncMoneyConfigFromUser({
    currency: 'USD',
    privacy_mode: true,
    preferences: { number_format: 'comma' },
  });
  assert.equal(isPrivacyMode(), true);
  assert.equal(money(1234.5), '$ •••••••');
  assert.match(money(1234.5, { ignorePrivacy: true }), /1,234\.50/);

  syncMoneyConfigFromUser(null);
  assert.equal(isPrivacyMode(), false);
  assert.match(money(15000), /15\.000/);
});

test('validateBackupPayload rejects transactions referencing unknown wallet name or wallet_id', () => {
  assert.throws(
    () => validateBackupPayload({
      wallets: [{ id: 1, name: 'BCA', balance: 0 }],
      transactions: [{ title: 'Kopi', type: 'expense', category: 'Makanan', amount: 20000, wallet: 'Dompet Fiktif' }],
    }),
    /Dompet transaksi #1/
  );

  assert.throws(
    () => validateBackupPayload({
      wallets: [{ id: 1, name: 'BCA', balance: 0 }],
      transactions: [{ title: 'Kopi', type: 'expense', category: 'Makanan', amount: 20000, wallet_id: 999 }],
    }),
    /Dompet transaksi #1/
  );

  const valid = validateBackupPayload({
    wallets: [{ id: 10, name: 'BCA', balance: 50000 }],
    transactions: [
      { title: 'Kopi', type: 'expense', category: 'Makanan', amount: 20000, wallet: 'bca', wallet_id: 10 },
    ],
  });
  assert.equal(valid.transactions[0].wallet, 'bca');
  assert.equal(valid.transactions[0].wallet_id, 10);
});

test('authService.verifyPin posts payload to /pin/verify', async () => {
  const prevPost = api.post;
  let captured = null;
  try {
    api.post = async (url, payload) => {
      captured = { url, payload };
      return { data: { verified: true } };
    };
    const res = await authService.verifyPin({ pin: '123456' });
    assert.deepEqual(captured, { url: '/pin/verify', payload: { pin: '123456' } });
    assert.deepEqual(res, { verified: true });
  } finally {
    api.post = prevPost;
  }
});

test('validateBackupPayload enforces >500 entity caps, goal current <= target, and strips cross-account IDs', () => {
  const wallets501 = Array.from({ length: 501 }, (_, i) => ({ name: `Wallet ${i + 1}`, balance: 0 }));
  assert.throws(() => validateBackupPayload({ wallets: wallets501 }), /Daftar dompet tidak valid/);

  const budgets501 = Array.from({ length: 501 }, (_, i) => ({ category: `Cat ${i + 1}`, limit: 100 }));
  assert.throws(
    () => validateBackupPayload({ wallets: [{ name: 'Utama', balance: 0 }], budgets: budgets501 }),
    /Daftar anggaran tidak valid/
  );

  const goals501 = Array.from({ length: 501 }, (_, i) => ({ title: `Goal ${i + 1}`, target: 100, current: 0 }));
  assert.throws(
    () => validateBackupPayload({ wallets: [{ name: 'Utama', balance: 0 }], goals: goals501 }),
    /Daftar target tidak valid/
  );

  assert.throws(
    () => validateBackupPayload({
      wallets: [{ name: 'Utama', balance: 0 }],
      goals: [{ title: 'Laptop', target: 1000, current: 1500 }],
    }),
    /melebihi target/i
  );

  const exported = {
    app: 'FinTrack',
    source_user_id: 42,
    data: {
      wallets: [{ id: 10, name: 'BCA', balance: 100000 }],
      transactions: [{ id: 99, title: 'Kopi', type: 'expense', category: 'Makanan', amount: 25000, wallet_id: 10, date: '2026-12-01' }],
      budgets: [{ id: 5, category: 'Makanan', limit: 500000 }],
      goals: [{ id: 7, title: 'Dana Darurat', target: 1000000, current: 200000 }],
    },
  };

  // Same user preserves IDs
  const sameUser = validateBackupPayload(exported, {}, { currentUserId: 42 });
  assert.equal(sameUser.wallets[0].id, 10);
  assert.equal(sameUser.transactions[0].id, 99);
  assert.equal(sameUser.transactions[0].wallet_id, 10);
  assert.equal(sameUser.budgets[0].id, 5);
  assert.equal(sameUser.goals[0].id, 7);

  // Different user strips IDs and resolves wallet name from wallet_id
  const otherUser = validateBackupPayload(exported, {}, { currentUserId: 99 });
  assert.equal('id' in otherUser.wallets[0], false);
  assert.equal('id' in otherUser.transactions[0], false);
  assert.equal('wallet_id' in otherUser.transactions[0], false);
  assert.equal(otherUser.transactions[0].wallet, 'BCA');
  assert.equal('id' in otherUser.budgets[0], false);
  assert.equal('id' in otherUser.goals[0], false);

  // Unknown/missing source_user_id also strips IDs when currentUserId is provided
  const legacyNoSource = validateBackupPayload({ data: exported.data }, {}, { currentUserId: 42 });
  assert.equal('id' in legacyNoSource.wallets[0], false);
  assert.equal('id' in legacyNoSource.transactions[0], false);
  assert.equal(legacyNoSource.transactions[0].wallet, 'BCA');
});

test('parseTransactionsCsv handles European 1.250,50 amounts and rejects >500 wallets, empty title, and incomplete columns', () => {
  const euroCsv = [
    'Date;Title;Category;Type;Amount;Wallet',
    '2026-12-01;Hotel;Belanja;Expense;1.250,50;N26',
  ].join('\n');
  const euroRes = parseTransactionsCsv(euroCsv, { wallets: [{ id: 1, name: 'N26', balance: 0 }], transactions: [] }, 'EUR');
  assert.equal(euroRes.normalizedData.transactions[0].amount, 1250.5);

  const emptyTitleCsv = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-12-01,   ,Makanan,Pengeluaran,10000,Utama',
  ].join('\n');
  assert.throws(
    () => parseTransactionsCsv(emptyTitleCsv, { wallets: [{ name: 'Utama', balance: 0 }], transactions: [] }, 'IDR'),
    /Baris 2: judul transaksi tidak boleh kosong/
  );

  const incompleteCsv = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-12-01,Kopi,Makanan,Pengeluaran',
  ].join('\n');
  assert.throws(
    () => parseTransactionsCsv(incompleteCsv, { wallets: [{ name: 'Utama', balance: 0 }], transactions: [] }, 'IDR'),
    /Baris 2: format kolom CSV tidak lengkap/
  );

  const existing500Wallets = Array.from({ length: 500 }, (_, i) => ({ name: `W${i + 1}`, balance: 0 }));
  const overWalletCsv = [
    'Tanggal,Judul,Kategori,Tipe,Nominal,Dompet',
    '2026-12-01,Kopi,Makanan,Pengeluaran,10000,NewWallet501',
  ].join('\n');
  assert.throws(
    () => parseTransactionsCsv(overWalletCsv, { wallets: existing500Wallets, transactions: [] }, 'IDR'),
    /500/
  );
});

test('isDateInCycleRange treats nextStart as exclusive boundary and isOverBudget tolerates IEEE 754 float error', () => {
  const range = { start: '2026-11-25', nextStart: '2026-12-25' };
  assert.equal(isDateInCycleRange('2026-11-24', range), false);
  assert.equal(isDateInCycleRange('2026-11-25', range), true);
  assert.equal(isDateInCycleRange('2026-12-24', range), true);
  assert.equal(isDateInCycleRange('2026-12-25', range), false);

  assert.equal(isOverBudget(0.1 + 0.2, 0.3), false);
  assert.equal(isOverBudget(0.3, 0.3), false);
  assert.equal(isOverBudget(0.31, 0.3), true);
});

test('compareTransactionsDesc sorts by ISO date descending then numeric/string id descending', () => {
  const list = [
    { id: '2', date: '2026-11-20' },
    { id: '10', date: '2026-11-20' },
    { id: '1', date: '2026-11-25' },
    { id: '99', date: '2026-10-01' },
  ];
  assert.deepEqual(
    [...list].sort(compareTransactionsDesc).map((t) => t.id),
    ['1', '10', '2', '99']
  );
});
