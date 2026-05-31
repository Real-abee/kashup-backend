const db = require("../../config/firestore");
const PDFDocument = require("pdfkit");
const { calculateOpeningBalance, calculatePeriodSummary } = require("./statement.utils");

/**
 * Generate a statement for a user within a date range
 * @param {string} userId
 * @param {string} startDate - ISO string
 * @param {string} endDate - ISO string
 */
async function getUserStatement({ userId, startDate, endDate }) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  // 1️⃣ Ledger entries BEFORE period → opening balance
  const beforeSnap = await db
    .collection("ledger_entries")
    .where("userId", "==", userId)
    .where("timestamp", "<", start)
    .get();

  const beforeEntries = beforeSnap.docs.map(doc => doc.data());
  const openingBalance = calculateOpeningBalance(beforeEntries);

  // 2️⃣ Ledger entries DURING period
  const periodSnap = await db
    .collection("ledger_entries")
    .where("userId", "==", userId)
    .where("timestamp", ">=", start)
    .where("timestamp", "<=", end)
    .orderBy("timestamp", "desc")
    .get();

  const periodEntries = periodSnap.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    timestamp: doc.data().timestamp.toDate(),
  }));

  const summary = calculatePeriodSummary(periodEntries);

  const closingBalance = openingBalance + summary.totalCredits - summary.totalDebits;

  return {
    period: { start: startDate, end: endDate },
    balances: { opening: openingBalance, closing: closingBalance },
    summary,
    transactions: periodEntries,
  };
}

/**
 * Generate PDF for statement
 * @param {string} userId
 * @param {string} startDate
 * @param {string} endDate
 * @param {Response} res - Express response to pipe PDF
 */
async function generateStatementPDF({ userId, startDate, endDate, res }) {
  const statement = await getUserStatement({ userId, startDate, endDate });

  const doc = new PDFDocument({ margin: 50 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=statement-${userId}-${startDate}-${endDate}.pdf`
  );

  doc.pipe(res);

  // HEADER
  doc.fontSize(22).text("KASHUP", { align: "center" });
  doc.fontSize(14).text("Account Statement", { align: "center" });
  doc.moveDown();
  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
  doc.moveDown();

  // PERIOD
  doc.fontSize(12).text(`Period: ${startDate} to ${endDate}`);
  doc.text(`Opening Balance: NGN ${Number(statement.balances.opening).toLocaleString()}`);
  doc.text(`Closing Balance: NGN ${Number(statement.balances.closing).toLocaleString()}`);
  doc.text(`Total Credits: NGN ${Number(statement.summary.totalCredits).toLocaleString()}`);
  doc.text(`Total Debits: NGN ${Number(statement.summary.totalDebits).toLocaleString()}`);
  doc.moveDown();
  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
  doc.moveDown();

  // TRANSACTIONS TABLE
  doc.fontSize(14).text("Transactions", { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(12);
  statement.transactions.forEach(txn => {
    doc.text(
      `${txn.timestamp.toLocaleString()} | ${txn.type} | NGN ${Number(txn.amount).toLocaleString()} | ${txn.narration || ""}`
    );
  });

  doc.moveDown();
  doc.text("This statement is system-generated and does not require a signature.", { align: "center" });
  doc.end();
}

module.exports = {
  getUserStatement,
  generateStatementPDF,
};