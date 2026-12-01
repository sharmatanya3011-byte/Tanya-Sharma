import * as XLSX from 'xlsx';
import { EmployeeRecord } from '../types/hr';

export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export interface ParseResult {
  records: EmployeeRecord[];
  error: string | null;
  sourceLabel: string;
}

function normalizeDateCell(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const mm = String(parsed.m).padStart(2, '0');
      const dd = String(parsed.d).padStart(2, '0');
      return `${mm}/${dd}/${parsed.y}`;
    }
  }
  return String(value).trim();
}

function toNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const n = Number(String(val ?? '').trim());
  return Number.isFinite(n) ? n : fallback;
}

function normalizeYesNo(val: unknown): 'Yes' | 'No' {
  const s = String(val ?? '').trim().toLowerCase();
  return s === 'yes' || s === 'true' || s === '1' ? 'Yes' : 'No';
}

function mapRawRows(rawRows: Record<string, unknown>[], sourceLabel: string): ParseResult {
  if (!rawRows || rawRows.length === 0) {
    return { records: [], error: 'The uploaded file has no data rows.', sourceLabel };
  }

  const firstRowKeys = Object.keys(rawRows[0]).map((k) => k.trim());
  const missing = REQUIRED_COLUMNS.filter((col) => !firstRowKeys.includes(col));
  if (missing.length > 0) {
    return {
      records: [],
      error: `Missing required columns: ${missing.join(', ')}. Please upload a file matching the HR_Attrition_Dataset schema.`,
      sourceLabel,
    };
  }

  const records: EmployeeRecord[] = rawRows
    .map((row) => {
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(row)) {
        clean[k.trim()] = v;
      }

      const id = String(clean.Employee_ID ?? '').trim();
      if (!id) return null;

      const attrition = normalizeYesNo(clean.Attrition);
      return {
        Employee_ID: id,
        Department: String(clean.Department ?? 'Unknown').trim(),
        Job_Level: String(clean.Job_Level ?? 'Unknown').trim(),
        Location: String(clean.Location ?? 'Unknown').trim(),
        Gender: String(clean.Gender ?? 'Unknown').trim(),
        Age: toNum(clean.Age),
        Tenure_Years: toNum(clean.Tenure_Years),
        Annual_CTC_Lakh: toNum(clean.Annual_CTC_Lakh),
        Work_Mode: String(clean.Work_Mode ?? 'Unknown').trim(),
        Commute_Minutes: toNum(clean.Commute_Minutes),
        Overtime: normalizeYesNo(clean.Overtime),
        Job_Satisfaction: toNum(clean.Job_Satisfaction),
        Work_Life_Balance: toNum(clean.Work_Life_Balance),
        Manager_Rating: toNum(clean.Manager_Rating),
        Performance_Rating: toNum(clean.Performance_Rating),
        Years_Since_Promotion: toNum(clean.Years_Since_Promotion),
        Training_Hours: toNum(clean.Training_Hours),
        Attrition: attrition,
        Exit_Date: attrition === 'Yes' ? normalizeDateCell(clean.Exit_Date) : '',
        Exit_Type: attrition === 'Yes' ? String(clean.Exit_Type ?? '').trim() : '',
        Exit_Reason: attrition === 'Yes' ? String(clean.Exit_Reason ?? '').trim() : '',
      } as EmployeeRecord;
    })
    .filter((r): r is EmployeeRecord => r !== null);

  if (records.length === 0) {
    return { records: [], error: 'No valid employee records found in the file.', sourceLabel };
  }

  return { records, error: null, sourceLabel };
}

export function parseCsvText(csvText: string, sourceLabel = 'Built-in Dataset'): ParseResult {
  try {
    const workbook = XLSX.read(csvText, { type: 'string' });
    const firstSheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    return mapRawRows(rawRows, sourceLabel);
  } catch {
    return {
      records: [],
      error: 'Unable to parse the CSV file. Ensure it uses comma-separated values with standard headers.',
      sourceLabel,
    };
  }
}

export async function parseUploadedFile(file: File): Promise<ParseResult> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx') && !lower.endsWith('.xls')) {
    return {
      records: [],
      error: 'Unsupported file format. Please upload a .csv, .xlsx, or .xls file.',
      sourceLabel: file.name,
    };
  }

  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    // Prefer a sheet containing Employee_ID if multiple sheets exist (e.g. Data + Data Dictionary)
    let chosenSheet = workbook.SheetNames[0];
    for (const name of workbook.SheetNames) {
      const sheet = workbook.Sheets[name];
      const preview = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '', range: 0 });
      if (preview.length > 0 && Object.keys(preview[0]).some((k) => k.trim() === 'Employee_ID')) {
        chosenSheet = name;
        break;
      }
    }
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[chosenSheet], {
      defval: '',
    });
    return mapRawRows(rawRows, file.name);
  } catch {
    return {
      records: [],
      error: `Could not read "${file.name}". Verify the workbook is not corrupted or password-protected.`,
      sourceLabel: file.name,
    };
  }
}
