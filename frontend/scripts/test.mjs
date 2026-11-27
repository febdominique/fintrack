import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTransactionsCsv } from '../src/utils/csvImport.js';
import { getActiveCycleRange, normalizeAmountInput, isValidIsoDate, isTransferTx } from '../src/utils/helpers.js';
import { validateBackupPayload } from '../src/utils/backupValidation.js';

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
  assert.equal(normalizeAmountInput(12.345, 'USD'), 12.35);
  assert.equal(normalizeAmountInput(12.344, 'EUR'), 12.34);
  assert.equal(normalizeAmountInput('not-a-number', 'IDR'), 0);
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

test('isTransferTx detects Transfer category case-insensitively and backup preserves transfer_group_id', () => {
  assert.equal(isTransferTx({ category: 'Transfer' }), true);
  assert.equal(isTransferTx({ category: ' transfer ' }), true);
  assert.equal(isTransferTx({ category: 'Makanan' }), false);
  assert.equal(isTransferTx(null), false);

  const gid = '550e8400-e29b-41d4-a716-446655440000';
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
