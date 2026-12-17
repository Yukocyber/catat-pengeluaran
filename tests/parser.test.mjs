import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFinancialText, extractAmount } from '../js/parser.js';

test('extracts slang and abbreviated Indonesian amounts', () => {
  assert.equal(extractAmount('kopi 28rb').amount, 28000);
  assert.equal(extractAmount('parkir goceng').amount, 5000);
  assert.equal(extractAmount('jajan ceban').amount, 10000);
  assert.equal(extractAmount('gaji 8,5 juta').amount, 8500000);
  assert.equal(extractAmount('bonus 1.2jt').amount, 1200000);
  assert.equal(extractAmount('bayar listrik Rp 350.000').amount, 350000);
  assert.equal(extractAmount('setengah juta buat ortu').amount, 500000);
});

test('splits multi-item chat into multiple transactions with shared payment method', () => {
  const res = parseFinancialText('beli kopi kenangan 28rb sama roti 15k pake qris');
  assert.equal(res.transactions.length, 2);
  assert.equal(res.transactions[0].amount, 28000);
  assert.equal(res.transactions[0].category, 'makan');
  assert.equal(res.transactions[0].paymentMethod, 'QRIS');
  assert.equal(res.transactions[1].amount, 15000);
  assert.equal(res.transactions[1].paymentMethod, 'QRIS');
});

test('detects income and bank method accurately', () => {
  const res = parseFinancialText('gajian masuk 8,5jt ke bca');
  assert.equal(res.transactions.length, 1);
  assert.equal(res.transactions[0].type, 'income');
  assert.equal(res.transactions[0].amount, 8500000);
  assert.equal(res.transactions[0].category, 'gaji');
  assert.equal(res.transactions[0].paymentMethod, 'BCA');
});

test('detects chat commands', () => {
  assert.equal(parseFinancialText('cek saldo').command.type, 'balance');
  assert.equal(parseFinancialText('ringkasan hari ini').command.type, 'summary');
  assert.equal(parseFinancialText('hapus terakhir').command.type, 'undo');
  assert.equal(parseFinancialText('cek dompet').command.type, 'wallets');

  const budgetCmd = parseFinancialText('set budget 5,5jt').command;
  assert.equal(budgetCmd.type, 'set_budget');
  assert.equal(budgetCmd.amount, 5500000);

  const catCmd = parseFinancialText('cek pengeluaran makan').command;
  assert.equal(catCmd.type, 'category_query');
  assert.equal(catCmd.categoryId, 'makan');
});

test('categorizes Indonesian snacks like pisang goreng as makan', () => {
  const res = parseFinancialText('beli pisang goreng 15rb qris');
  assert.equal(res.transactions.length, 1);
  assert.equal(res.transactions[0].category, 'makan');
});

test('parses wallet-to-wallet transfers accurately', () => {
  const r1 = parseFinancialText('pindah 500rb dari bca ke gopay');
  assert.equal(r1.transactions.length, 1);
  assert.equal(r1.transactions[0].type, 'transfer');
  assert.equal(r1.transactions[0].fromWallet, 'BCA');
  assert.equal(r1.transactions[0].toWallet, 'GoPay');
  assert.equal(r1.transactions[0].amount, 500000);

  const r2 = parseFinancialText('top up dana 200rb dari mandiri');
  assert.equal(r2.transactions.length, 1);
  assert.equal(r2.transactions[0].type, 'transfer');
  assert.equal(r2.transactions[0].fromWallet, 'Mandiri');
  assert.equal(r2.transactions[0].toWallet, 'DANA');
  assert.equal(r2.transactions[0].amount, 200000);

  const r3 = parseFinancialText('tarik tunai 300rb dari bca');
  assert.equal(r3.transactions.length, 1);
  assert.equal(r3.transactions[0].type, 'transfer');
  assert.equal(r3.transactions[0].fromWallet, 'BCA');
  assert.equal(r3.transactions[0].toWallet, 'Tunai');
  assert.equal(r3.transactions[0].amount, 300000);
});
