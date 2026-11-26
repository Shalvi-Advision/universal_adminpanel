// Shared CSV export helpers — originally written inline in
// src/pages/reports/procurement.tsx, promoted here once the Reports section
// grew enough pages to need the same logic repeatedly.

// Quotes every field so a value with a comma in it (product names routinely
// have one — "Kantoli (Whole Vegetables)") can't be mistaken for a column
// break, and escapes literal quotes the way CSV requires.
export const csvCell = (value: string | number | boolean | null | undefined): string =>
  `"${String(value ?? '').replace(/"/g, '""')}"`;

export const buildCsv = (
  header: string[],
  rows: (string | number | boolean | null | undefined)[][]
): string => {
  const lines = [
    header.map(csvCell).join(','),
    ...rows.map((row) => row.map(csvCell).join(',')),
  ];
  return lines.join('\r\n');
};

export const downloadCsv = (csv: string, filename: string) => {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
