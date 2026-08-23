import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Promoter, Post, SalaryPayment, MonthSalaryLedger } from '../types';
import {
  calculatePerformanceMetrics,
  formatCurrency,
  formatNumber,
  formatDealPeriodDisplay,
} from './calculations';

/**
 * Exports Promoter Performance Report to PDF
 */
export function exportPromoterPerformanceReportPDF(
  promoters: Promoter[],
  posts: Post[],
  payments: SalaryPayment[],
  agencyName: string = 'FW Marketing Agency'
) {
  const doc = new jsPDF('landscape', 'pt', 'a4');

  // Header Title
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(agencyName, 40, 45);

  doc.setFontSize(13);
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text('Promoter Performance & Marketing Summary Report', 40, 65);

  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(`Generated on: ${new Date().toLocaleString()} | Total Promoters: ${promoters.length}`, 40, 80);

  // Table Data
  const tableData = promoters.map((promoter) => {
    const promoterPosts = posts.filter((p) => p.promoterId === promoter.promoterId);
    const metrics = calculatePerformanceMetrics(promoterPosts);

    return [
      promoter.name,
      promoter.status.toUpperCase(),
      `${promoter.dealStartDate} to ${promoter.dealEndDate}`,
      metrics.totalPosts.toString(),
      formatNumber(metrics.likes.total),
      formatNumber(metrics.likes.average),
      formatNumber(metrics.likes.highest),
      formatNumber(metrics.retweets.total),
      formatNumber(metrics.retweets.average),
      formatNumber(metrics.comments.total),
      formatNumber(metrics.impressions.total),
      formatNumber(metrics.linkClicks.total),
      formatCurrency(promoter.salary),
    ];
  });

  autoTable(doc, {
    startY: 95,
    head: [[
      'Promoter', 'Status', 'Deal Period', 'Posts',
      'Tot Likes', 'Avg Likes', 'Max Likes',
      'Tot RT', 'Avg RT', 'Tot Comments',
      'Tot Imp', 'Tot Clicks', 'Salary/mo'
    ]],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    styles: {
      cellPadding: 4,
      valign: 'middle',
    },
  });

  doc.save(`${agencyName.replace(/\s+/g, '_')}_Performance_Report_${Date.now()}.pdf`);
}

/**
 * Exports Monthly Salary Ledger Report to PDF
 */
export function exportMonthlySalaryReportPDF(
  ledgers: MonthSalaryLedger[],
  selectedMonth: string,
  agencyName: string = 'FW Marketing Agency'
) {
  const doc = new jsPDF('portrait', 'pt', 'a4');

  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(agencyName, 40, 45);

  doc.setFontSize(13);
  doc.setTextColor(71, 85, 105);
  doc.text(`Monthly Salary & Dues Report — ${selectedMonth || 'All Months'}`, 40, 65);

  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 40, 80);

  const totalDue = ledgers.reduce((s, l) => s + l.salaryAmount, 0);
  const totalPaid = ledgers.reduce((s, l) => s + l.paidAmount, 0);
  const totalPending = ledgers.reduce((s, l) => s + l.pendingAmount, 0);

  const tableData = ledgers.map((l) => [
    l.promoterName,
    l.monthDisplay,
    formatCurrency(l.salaryAmount),
    formatCurrency(l.paidAmount),
    formatCurrency(l.pendingAmount),
    l.status.replace('_', ' ').toUpperCase(),
  ]);

  // Add Summary Row
  tableData.push([
    'TOTAL SUMMARY',
    '-',
    formatCurrency(totalDue),
    formatCurrency(totalPaid),
    formatCurrency(totalPending),
    '-',
  ]);

  autoTable(doc, {
    startY: 95,
    head: [['Promoter Name', 'Month', 'Salary Due', 'Paid Amount', 'Pending Amount', 'Status']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 9,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 9,
    },
    styles: {
      cellPadding: 5,
    },
  });

  doc.save(`${agencyName.replace(/\s+/g, '_')}_Salary_Report_${selectedMonth || 'All'}.pdf`);
}

/**
 * Export Single Promoter Full Dossier to PDF
 */
export function exportSinglePromoterDossierPDF(
  promoter: Promoter,
  posts: Post[],
  payments: SalaryPayment[],
  ledgers: MonthSalaryLedger[],
  agencyName: string = 'FW Marketing Agency'
) {
  const doc = new jsPDF('portrait', 'pt', 'a4');
  const metrics = calculatePerformanceMetrics(posts);

  // Brand Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 80, 'F');

  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(agencyName, 40, 35);

  doc.setFontSize(11);
  doc.setTextColor(148, 163, 184);
  doc.text(`Promoter Performance Dossier & Payment Ledger`, 40, 55);

  // Promoter Details Card
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(promoter.name, 40, 110);

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Status: ${promoter.status.toUpperCase()} | Joining Date: ${promoter.joiningDate}`, 40, 125);
  doc.text(`Deal Period: ${formatDealPeriodDisplay(promoter.dealStartDate, promoter.dealMonths || 1)} (${promoter.dealStartDate} to ${promoter.dealEndDate})`, 40, 138);
  doc.text(`Twitter: ${promoter.twitterFollowers.toLocaleString()} followers (${promoter.twitterLink || 'N/A'})`, 40, 151);
  doc.text(`Telegram: ${promoter.telegramFollowers.toLocaleString()} followers (${promoter.telegramLink || 'N/A'})`, 40, 164);
  doc.text(`Monthly Salary: ${formatCurrency(promoter.salary)}`, 40, 177);

  // Metrics Table
  const metricsData = [
    ['Likes', formatNumber(metrics.likes.total), formatNumber(metrics.likes.average), formatNumber(metrics.likes.highest)],
    ['Retweets', formatNumber(metrics.retweets.total), formatNumber(metrics.retweets.average), formatNumber(metrics.retweets.highest)],
    ['Comments', formatNumber(metrics.comments.total), formatNumber(metrics.comments.average), formatNumber(metrics.comments.highest)],
    ['Impressions', formatNumber(metrics.impressions.total), formatNumber(metrics.impressions.average), formatNumber(metrics.impressions.highest)],
    ['Link Clicks', formatNumber(metrics.linkClicks.total), formatNumber(metrics.linkClicks.average), formatNumber(metrics.linkClicks.highest)],
  ];

  autoTable(doc, {
    startY: 195,
    head: [['Metric', 'Total', 'Average / Post', 'Highest on Single Post']],
    body: metricsData,
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59] },
  });

  // Salary Ledger Table
  const finalY = (doc as any).lastAutoTable?.finalY || 320;
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Monthly Salary Ledger', 40, finalY + 25);

  const ledgerData = ledgers.map((l) => [
    l.monthDisplay,
    formatCurrency(l.salaryAmount),
    formatCurrency(l.paidAmount),
    formatCurrency(l.pendingAmount),
    l.status.replace('_', ' ').toUpperCase(),
  ]);

  autoTable(doc, {
    startY: finalY + 35,
    head: [['Month', 'Salary Due', 'Paid Amount', 'Pending', 'Status']],
    body: ledgerData,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85] },
  });

  doc.save(`${promoter.name.replace(/\s+/g, '_')}_Dossier.pdf`);
}

/**
 * Exports Promoter Performance Report to Excel (.xlsx)
 */
export function exportPromoterPerformanceReportExcel(
  promoters: Promoter[],
  posts: Post[],
  agencyName: string = 'FW Marketing Agency'
) {
  const rows = promoters.map((p) => {
    const promoterPosts = posts.filter((post) => post.promoterId === p.promoterId);
    const metrics = calculatePerformanceMetrics(promoterPosts);

    return {
      'Promoter Name': p.name,
      Status: p.status,
      'Twitter Followers': p.twitterFollowers,
      'Telegram Followers': p.telegramFollowers,
      'Deal Start': p.dealStartDate,
      'Deal Months': p.dealMonths,
      'Deal End': p.dealEndDate,
      'Monthly Salary': p.salary,
      'Total Posts': metrics.totalPosts,
      'Total Likes': metrics.likes.total,
      'Avg Likes': metrics.likes.average,
      'Max Likes': metrics.likes.highest,
      'Total Retweets': metrics.retweets.total,
      'Avg Retweets': metrics.retweets.average,
      'Max Retweets': metrics.retweets.highest,
      'Total Comments': metrics.comments.total,
      'Avg Comments': metrics.comments.average,
      'Total Impressions': metrics.impressions.total,
      'Avg Impressions': metrics.impressions.average,
      'Total Link Clicks': metrics.linkClicks.total,
      'Avg Link Clicks': metrics.linkClicks.average,
      Remarks: p.remarks || '',
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Promoters Performance');
  XLSX.writeFile(wb, `${agencyName.replace(/\s+/g, '_')}_Performance_${Date.now()}.xlsx`);
}

/**
 * Exports Salary Ledger to Excel (.xlsx)
 */
export function exportSalaryReportExcel(
  ledgers: MonthSalaryLedger[],
  agencyName: string = 'FW Marketing Agency'
) {
  const rows = ledgers.map((l) => ({
    Promoter: l.promoterName,
    Month: l.monthDisplay,
    'Salary Due (INR)': l.salaryAmount,
    'Paid Amount (INR)': l.paidAmount,
    'Pending Amount (INR)': l.pendingAmount,
    Status: l.status.toUpperCase(),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Salary Ledger');
  XLSX.writeFile(wb, `${agencyName.replace(/\s+/g, '_')}_Salary_Ledger_${Date.now()}.xlsx`);
}
