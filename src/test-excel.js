const ExcelJS = require('exceljs');

class TestExcelError extends Error {}

const headers = ['Savol', 'A', 'B', 'C', 'D', 'To‘g‘ri javob'];
const normalize = (text) => text.toLowerCase().replace(/[‘’'ʻʼ`\s]/g, '');

async function templateBuffer() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Testlar');
  sheet.addRow(headers);
  sheet.addRow(['Namuna savol. To‘ldirishdan oldin ushbu qatorni o‘chiring.', 'Birinchi variant', 'Ikkinchi variant', 'Uchinchi variant', 'To‘rtinchi variant', 'B']);
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.columns.forEach((column, i) => { column.width = i === 0 ? 65 : i === 5 ? 20 : 30; });
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF167D66' } };
  sheet.getRow(1).height = 28;
  sheet.getRow(2).height = 48;
  sheet.eachRow((row) => { row.alignment = { vertical: 'top', wrapText: true }; });
  for (let row = 2; row <= 101; row++) {
    sheet.getCell(row, 6).dataValidation = {
      type: 'list', allowBlank: true, formulae: ['"A,B,C,D"'],
      showErrorMessage: true, error: 'A, B, C yoki D harfini tanlang.',
    };
  }
  return workbook.xlsx.writeBuffer();
}

async function parseTestExcel(buffer) {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new TestExcelError('Excel faylini o‘qib bo‘lmadi. Namuna asosida .xlsx fayl yuboring.');
  }
  const sheet = workbook.getWorksheet('Testlar') || workbook.worksheets[0];
  if (!sheet) throw new TestExcelError('Faylda jadval mavjud emas.');
  if (headers.some((header, i) => normalize(sheet.getRow(1).getCell(i + 1).text) !== normalize(header))) {
    throw new TestExcelError('Birinchi qatordagi ustunlar Savol, A, B, C, D, To‘g‘ri javob bo‘lishi kerak.');
  }
  const questions = [];
  const errors = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const values = Array.from({ length: 6 }, (_, i) => row.getCell(i + 1).text.trim());
    if (!values.some(Boolean)) return;
    if (questions.length >= 100) {
      if (!errors.includes('Bitta testda 100 tagacha savol bo‘lishi mumkin.')) errors.push('Bitta testda 100 tagacha savol bo‘lishi mumkin.');
      return;
    }
    const [prompt, ...tail] = values;
    const options = tail.slice(0, 4);
    const correct = ['A', 'B', 'C', 'D'].indexOf(values[5].toUpperCase());
    if (!prompt || prompt.length > 1000) errors.push(rowNumber + '-qatorda savol bo‘sh yoki 1000 belgidan uzun.');
    if (options.some((option) => !option || option.length > 250)) errors.push(rowNumber + '-qatorda to‘rtta variant to‘ldirilsin. Har biri 250 belgigacha.');
    if (new Set(options).size !== 4) errors.push(rowNumber + '-qatorda variantlar takrorlangan.');
    if (correct < 0) errors.push(rowNumber + '-qatorda to‘g‘ri javob A, B, C yoki D bo‘lsin.');
    questions.push({ prompt, options, correct });
  });
  if (errors.length) throw new TestExcelError(errors.slice(0, 10).join('\n') + (errors.length > 10 ? '\nYana ' + (errors.length - 10) + ' ta xato mavjud.' : ''));
  if (!questions.length) throw new TestExcelError('Jadvalga kamida bitta savol kiriting.');
  return questions;
}

module.exports = { templateBuffer, parseTestExcel, TestExcelError };
