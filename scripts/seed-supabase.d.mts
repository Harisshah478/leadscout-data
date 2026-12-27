export declare const TABLE_COLUMNS: Record<string, string[]>;
export declare function parseCsv(text: string): Record<string, string>[];
export declare function parseCsvStream(
  source: AsyncIterable<Uint8Array | string>,
  options?: { batchSize?: number; limit?: number; offset?: number },
): AsyncGenerator<Record<string, string>[]>;
export declare function normaliseHeader(header: string, table?: string): string;
export declare function detectTable(filePath: string, override?: string | null): string | null;
export declare function parseValue(column: string, raw: unknown): unknown;
export declare function rowId(table: string, row: Record<string, unknown>, index?: number): string;
export interface NormalisedRow {
  id: string;
  extra: Record<string, unknown>;
  [key: string]: unknown;
}
export declare function normaliseRow(
  table: string,
  raw: Record<string, unknown>,
  index?: number,
): NormalisedRow;
export declare function readRecords(filePath: string): Record<string, unknown>[];
export declare function loadEnvFile(filePath: string): Record<string, string>;
export declare function dataFiles(dir: string): string[];
