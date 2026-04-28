import { Need } from '../models';

const CSV_HEADERS = ['latitude', 'longitude', 'address', 'category', 'severityDescription', 'affectedPopulation'];

function escapeField(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Serializes an array of Need records to a CSV string.
 * Used for round-trip testing and future export feature.
 */
export function exportNeedsToCsv(needs: Need[]): string {
  const header = CSV_HEADERS.join(',') + '\n';

  if (needs.length === 0) return header;

  const dataRows = needs.map(need => {
    const fields = [
      need.location.latitude,
      need.location.longitude,
      need.address || '',
      need.category,
      need.severityDescription,
      need.affectedPopulation,
    ];
    return fields.map(escapeField).join(',');
  });

  return header + dataRows.join('\n') + '\n';
}
