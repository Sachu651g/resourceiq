import { parse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import { RawNeed, RowError, NeedCategory } from '../models';

const VALID_CATEGORIES: NeedCategory[] = [
  'Food', 'Medical', 'Education', 'Shelter',
  'Mental Health', 'Infrastructure', 'Employment',
];

export interface ParseResult {
  records: RawNeed[];
  errors: RowError[];
}

/**
 * Parses a CSV or Excel buffer into RawNeed records.
 * Skips rows with missing required fields and collects errors.
 */
export class CsvParser {
  parse(buffer: Buffer, filename: string): ParseResult {
    const ext = filename.toLowerCase().split('.').pop();
    if (ext === 'xlsx' || ext === 'xls') {
      return this.parseExcel(buffer);
    }
    return this.parseCsv(buffer);
  }

  private parseCsv(buffer: Buffer): ParseResult {
    let rows: Record<string, string>[];
    try {
      rows = parse(buffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        cast: false,
      }) as Record<string, string>[];
    } catch (err) {
      return {
        records: [],
        errors: [{ row: 0, reason: `CSV parse error: ${(err as Error).message}` }],
      };
    }
    return this.processRows(rows);
  }

  private parseExcel(buffer: Buffer): ParseResult {
    let rows: Record<string, string>[];
    try {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        return { records: [], errors: [{ row: 0, reason: 'Excel file has no sheets' }] };
      }
      const sheet = workbook.Sheets[sheetName];
      rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: '' });
    } catch (err) {
      return {
        records: [],
        errors: [{ row: 0, reason: `Excel parse error: ${(err as Error).message}` }],
      };
    }
    return this.processRows(rows);
  }

  private processRows(rows: Record<string, string>[]): ParseResult {
    const records: RawNeed[] = [];
    const errors: RowError[] = [];

    rows.forEach((row, index) => {
      const rowNum = index + 2; // 1-indexed, +1 for header row
      const result = this.validateRow(row, rowNum);
      if (result.error) {
        errors.push({ row: rowNum, reason: result.error });
      } else if (result.record) {
        records.push(result.record);
      }
    });

    return { records, errors };
  }

  private validateRow(
    row: Record<string, string>,
    rowNum: number
  ): { record?: RawNeed; error?: string } {
    const get = (keys: string[]): string => {
      for (const key of keys) {
        const found = Object.keys(row).find(
          k => k.toLowerCase().replace(/[\s_]/g, '') === key.toLowerCase().replace(/[\s_]/g, '')
        );
        if (found && row[found] !== undefined && row[found] !== '') {
          return String(row[found]).trim();
        }
      }
      return '';
    };

    const latStr = get(['latitude', 'lat']);
    const lngStr = get(['longitude', 'lng', 'long']);
    const description = get(['severitydescription', 'description', 'severity', 'details', 'need']);
    const populationStr = get(['affectedpopulation', 'population', 'affected', 'count']);
    const categoryRaw = get(['category', 'type', 'needtype']);

    const missing: string[] = [];
    if (!latStr) missing.push('latitude');
    if (!lngStr) missing.push('longitude');
    if (!description) missing.push('severityDescription');
    if (!populationStr) missing.push('affectedPopulation');

    if (missing.length > 0) {
      return { error: `Row ${rowNum}: missing required fields: ${missing.join(', ')}` };
    }

    const latitude = parseFloat(latStr);
    const longitude = parseFloat(lngStr);
    const affectedPopulation = parseInt(populationStr, 10);

    if (isNaN(latitude) || latitude < -90 || latitude > 90) {
      return { error: `Row ${rowNum}: invalid latitude "${latStr}"` };
    }
    if (isNaN(longitude) || longitude < -180 || longitude > 180) {
      return { error: `Row ${rowNum}: invalid longitude "${lngStr}"` };
    }
    if (isNaN(affectedPopulation) || affectedPopulation < 1) {
      return { error: `Row ${rowNum}: invalid affectedPopulation "${populationStr}" (must be integer >= 1)` };
    }

    const normalizedCategory = VALID_CATEGORIES.find(
      c => c.toLowerCase() === categoryRaw.toLowerCase()
    );

    const record: RawNeed = {
      latitude,
      longitude,
      severityDescription: description,
      affectedPopulation,
      category: normalizedCategory || categoryRaw || undefined,
    };

    return { record };
  }
}
