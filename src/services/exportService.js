const logger = require('../logger/logger');

class ExportService {
  async exportToExcel(data, filename) {
    logger.info(`Exporting data to Excel: ${filename}`);
    // Use exceljs or similar
    return {
      filename,
      buffer: Buffer.from('EXCEL_CONTENT_MOCK'),
    };
  }

  async exportToCsv(data, filename) {
    logger.info(`Exporting data to CSV: ${filename}`);
    const csv = data.map(row => Object.values(row).join(',')).join('\n');
    return {
      filename,
      buffer: Buffer.from(csv),
    };
  }
}

module.exports = new ExportService();
