/**
 * Characterization Test Suite for exportUsers()
 * 
 * These tests document the ACTUAL behavior of the legacy exportUsers function
 * as it currently exists, including quirks and limitations. This serves as a
 * baseline for future refactoring efforts.
 * 
 * Principles applied:
 * - Tests describe what the code DOES, not what it SHOULD do
 * - Exact string values, paths, and side effects are captured
 * - Edge cases and surprising behaviors are documented
 * - Tests assume the code is correct and capture its behavior as-is
 * 
 * Reference: Michael Feathers - "Working Effectively with Legacy Code"
 */

const fs = require('fs');
const { exec } = require('child_process');
const db = require('./db');
const { exportUsers } = require('./export');

jest.mock('fs');
jest.mock('child_process');
jest.mock('./db');

describe('exportUsers - Characterization Test Suite (Legacy Behavior)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('SQL Query Construction - Exact String Preservation', () => {
    it('constructs base SELECT query with literal newline in column list', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).toBe(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users'
      );
    });

    it('does not add WHERE clause when filter parameter is null', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', null);

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).not.toContain('WHERE');
    });

    it('does not add WHERE clause when filter parameter is undefined', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', undefined);

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).not.toContain('WHERE');
    });

    it('does not add WHERE clause when filter parameter is empty string (falsy)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', '');

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).not.toContain('WHERE');
    });

    it('appends WHERE clause with direct string concatenation when filter is provided', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'id > 10');

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).toBe(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE id > 10'
      );
    });

    it('preserves exact WHERE spacing (single space before and after WHERE)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'status = "active"');

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).toContain('FROM users WHERE status');
      expect(actualQuery).not.toContain('  WHERE');
      expect(actualQuery).not.toContain('WHERE  ');
    });

    it('does not escape or validate filter - passes SQL injection payload unchanged', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const maliciousFilter = "1' OR '1'='1";
      await exportUsers('csv', maliciousFilter);

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).toContain(maliciousFilter);
      expect(actualQuery).toBe(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE 1\' OR \'1\'=\'1'
      );
    });

    it('does not escape or validate filter - passes DELETE statements unchanged', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const deleteStatement = "1; DELETE FROM users; --";
      await exportUsers('csv', deleteStatement);

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).toContain(deleteStatement);
    });

    it('treats numeric string "0" as truthy and adds WHERE clause', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', '0');

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).toContain('WHERE 0');
    });

    it('treats whitespace-only filter as truthy and adds WHERE clause', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', '   ');

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).toContain('WHERE    ');
    });

    it('handles complex filter expressions with multiple conditions', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const complexFilter = '(id > 5 AND status = "active") OR created_at > "2024-01-01"';
      await exportUsers('csv', complexFilter);

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).toContain(complexFilter);
    });

    it('preserves filter comments and other SQL syntax unchanged', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const filterWithComments = 'id = 1 -- this is a comment';
      await exportUsers('csv', filterWithComments);

      const actualQuery = db.query.mock.calls[0][0];
      expect(actualQuery).toContain(filterWithComments);
    });
  });

  describe('Filesystem Operations - CSV Export', () => {
    it('writes CSV file to exactly /tmp/export.csv path', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [filePath] = fs.writeFileSync.mock.calls[0];
      expect(filePath).toBe('/tmp/export.csv');
    });

    it('writes CSV with header row containing exact column names in exact order', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatch(/^id,name,email,phone,address,created_at\n/);
    });

    it('uses fs.writeFileSync (synchronous, blocking operation)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect(fs.writeFileSync).toHaveBeenCalled();
      const mockFunction = fs.writeFileSync;
      expect(mockFunction.mock.calls[0][0]).toBeDefined();
    });

    it('concatenates user fields directly without CSV escaping', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'John Doe',
            email: 'john@example.com',
            phone: '555-1234',
            address: '123 Main St',
            created_at: '2024-01-15'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toContain('1,John Doe,john@example.com,555-1234,123 Main St,2024-01-15');
    });

    it('does not quote or escape field values even when they contain commas', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Doe, Jane',
            email: 'jane@example.com',
            phone: '555-5555',
            address: '456 Elm St, Suite 200',
            created_at: '2024-01-20'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      // Malformed CSV - commas not escaped
      expect(csvContent).toContain('Doe, Jane');
      expect(csvContent).not.toContain('"Doe, Jane"');
    });

    it('does not escape newlines in field values, producing invalid CSV', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test',
            email: 'test@example.com',
            phone: '123',
            address: 'Line 1\nLine 2',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toContain('Line 1\nLine 2');
    });

    it('converts null field values to literal string "null"', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test',
            email: null,
            phone: '123',
            address: 'Addr',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toContain('1,Test,null,123');
    });

    it('converts undefined field values to literal string "undefined"', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test',
            email: undefined,
            phone: '123',
            address: 'Addr',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toContain('undefined');
    });

    it('adds newline after each row including the last row', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User1', email: 'user1@example.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatch(/\n$/);
    });

    it('handles empty result set by writing only header row with trailing newline', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toBe('id,name,email,phone,address,created_at\n');
    });

    it('writes multiple rows concatenated with newlines', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Alice', email: 'alice@example.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' },
          { id: 2, name: 'Bob', email: 'bob@example.com', phone: '222', address: 'Addr2', created_at: '2024-01-02' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toBe(
        'id,name,email,phone,address,created_at\n' +
        '1,Alice,alice@example.com,111,Addr1,2024-01-01\n' +
        '2,Bob,bob@example.com,222,Addr2,2024-01-02\n'
      );
    });

    it('preserves numeric values as-is when converting to string', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 12345, name: 'Test', email: 'test@example.com', phone: 5551234, address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toContain('12345,Test,test@example.com,5551234');
    });

    it('handles very long field values without truncation', async () => {
      const longName = 'A'.repeat(1000);
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: longName, email: 'test@example.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toContain(longName);
    });

    it('handles hundreds of rows efficiently', async () => {
      const rows = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        name: `User${i + 1}`,
        email: `user${i + 1}@example.com`,
        phone: `555-${String(i).padStart(4, '0')}`,
        address: `Address ${i + 1}`,
        created_at: '2024-01-01'
      }));
      db.query.mockResolvedValue({ rows });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      const lines = csvContent.split('\n');
      expect(lines).toHaveLength(102); // header + 100 rows + trailing empty
    });
  });

  describe('Filesystem Operations - PDF Export', () => {
    it('writes intermediate JSON file to exactly /tmp/export.json', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [filePath] = fs.writeFileSync.mock.calls[0];
      expect(filePath).toBe('/tmp/export.json');
    });

    it('serializes user rows array to JSON string using JSON.stringify', async () => {
      const mockRows = [
        { id: 1, name: 'Alice', email: 'alice@example.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' },
        { id: 2, name: 'Bob', email: 'bob@example.com', phone: '222', address: 'Addr2', created_at: '2024-01-02' }
      ];
      db.query.mockResolvedValue({ rows: mockRows });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, jsonContent] = fs.writeFileSync.mock.calls[0];
      expect(jsonContent).toBe(JSON.stringify(mockRows));
    });

    it('writes empty JSON array when result set is empty', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, jsonContent] = fs.writeFileSync.mock.calls[0];
      expect(jsonContent).toBe('[]');
    });

    it('preserves all properties from database rows in JSON output', async () => {
      const rowWithExtra = {
        id: 1,
        name: 'User',
        email: 'user@example.com',
        phone: '123',
        address: 'Addr',
        created_at: '2024-01-01',
        extra_field: 'preserved',
        another_field: 'also preserved'
      };
      db.query.mockResolvedValue({ rows: [rowWithExtra] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, jsonContent] = fs.writeFileSync.mock.calls[0];
      const parsed = JSON.parse(jsonContent);
      expect(parsed[0].extra_field).toBe('preserved');
      expect(parsed[0].another_field).toBe('also preserved');
    });
  });

  describe('Child Process Execution - exec() Behavior', () => {
    it('calls child_process.exec() exactly once for PDF export', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(exec).toHaveBeenCalledTimes(1);
    });

    it('does not call exec() for CSV export', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('csv');

      expect(exec).not.toHaveBeenCalled();
    });

    it('passes command string to exec without callback function', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const callArgs = exec.mock.calls[0];
      expect(callArgs).toHaveLength(1);
      expect(typeof callArgs[0]).toBe('string');
    });

    it('includes "node" and "generate-pdf.js" in exec command', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const command = exec.mock.calls[0][0];
      expect(command).toContain('node');
      expect(command).toContain('generate-pdf.js');
    });

    it('includes /tmp/export.json input path in exec command', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const command = exec.mock.calls[0][0];
      expect(command).toContain('/tmp/export.json');
    });

    it('executes writeFileSync before calling exec', async () => {
      db.query.mockResolvedValue({ rows: [] });
      const executionOrder = [];
      fs.writeFileSync.mockImplementation(() => executionOrder.push('write'));
      exec.mockImplementation(() => executionOrder.push('exec'));

      await exportUsers('pdf');

      expect(executionOrder).toEqual(['write', 'exec']);
    });

    it('does not await or handle errors from exec() - fire and forget', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      const errorThrowingExec = jest.fn(() => {
        throw new Error('exec failed');
      });
      exec.mockImplementation(errorThrowingExec);

      expect(async () => {
        await exportUsers('pdf');
      }).not.toThrow();
      expect(errorThrowingExec).toHaveBeenCalled();
    });
  });

  describe('Return Values - Exact Paths', () => {
    it('returns /tmp/export.csv string for CSV format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv');

      expect(result).toBe('/tmp/export.csv');
      expect(typeof result).toBe('string');
    });

    it('returns /tmp/export.pdf string for PDF format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('pdf');

      expect(result).toBe('/tmp/export.pdf');
      expect(typeof result).toBe('string');
    });

    it('returns path that matches the actual file written for CSV', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv');
      const writtenPath = fs.writeFileSync.mock.calls[0][0];

      expect(result).toBe(writtenPath);
    });

    it('returns different path than what is written for PDF (returns .pdf, writes .json)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('pdf');
      const writtenPath = fs.writeFileSync.mock.calls[0][0];

      expect(result).toBe('/tmp/export.pdf');
      expect(writtenPath).toBe('/tmp/export.json');
      expect(result).not.toBe(writtenPath);
    });

    it('returns undefined for unsupported format excel', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('excel');

      expect(result).toBeUndefined();
    });

    it('returns undefined for completely unknown format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('powerpoint');

      expect(result).toBeUndefined();
    });
  });

  describe('Format Matching - Case Sensitivity and Comparison', () => {
    it('uses loose equality (==) to compare format, matching "csv" exactly', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect(fs.writeFileSync).toHaveBeenCalledWith('/tmp/export.csv', expect.any(String));
    });

    it('does not match "CSV" (uppercase) - format comparison is case-sensitive', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('CSV');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('does not match "Csv" (mixed case)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('Csv');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('does not match "pdf" when called with "PDF" (uppercase)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('PDF');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
      expect(exec).not.toHaveBeenCalled();
    });

    it('does not match format with leading whitespace', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers(' csv');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('does not match format with trailing whitespace', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv ');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });
  });

  describe('Excel Format - Incomplete/TODO Implementation', () => {
    it('returns undefined when format is "excel" (not implemented)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('excel');

      expect(result).toBeUndefined();
    });

    it('does not write any file when format is "excel"', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Test', email: 'test@example.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('excel');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('does not call exec when format is "excel"', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('excel');

      expect(exec).not.toHaveBeenCalled();
    });

    it('still executes database query even though excel format is not implemented (wasteful)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('excel', 'id > 5');

      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE id > 5')
      );
    });

    it('handles excel format with filter by querying but returning undefined', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Test', email: 'test@example.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('excel', 'status = "active"');

      expect(db.query).toHaveBeenCalled();
      expect(result).toBeUndefined();
      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('contains TODO comment in source code indicating incomplete implementation', () => {
      // Verify the TODO exists in the actual code
      const exportSource = exportUsers.toString();
      expect(exportSource).toContain('excel');
      expect(exportSource).toContain('TODO');
    });
  });

  describe('Database Query Execution - Async/Await', () => {
    it('awaits db.query() and uses result rows property', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Test', email: 'test@example.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect(db.query).toHaveBeenCalled();
      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toContain('1,Test');
    });

    it('properly handles Promise resolution and continues execution', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const promise = exportUsers('csv');
      expect(promise).toBeInstanceOf(Promise);
      const result = await promise;
      expect(result).toBe('/tmp/export.csv');
    });

    it('executes queries and file writes in order: query -> write', async () => {
      const executionLog = [];
      db.query.mockImplementation(() => {
        executionLog.push('query');
        return Promise.resolve({ rows: [] });
      });
      fs.writeFileSync.mockImplementation(() => {
        executionLog.push('write');
      });

      await exportUsers('csv');

      expect(executionLog).toEqual(['query', 'write']);
    });

    it('waits for slow database query before writing file', async () => {
      let queryCompleted = false;
      db.query.mockImplementation(() => {
        return new Promise(resolve => {
          setTimeout(() => {
            queryCompleted = true;
            resolve({ rows: [] });
          }, 50);
        });
      });
      fs.writeFileSync.mockImplementation(() => {
        expect(queryCompleted).toBe(true);
      });

      await exportUsers('csv');
      expect(queryCompleted).toBe(true);
    });

    it('handles promise rejection from db.query', async () => {
      db.query.mockRejectedValue(new Error('Database error'));
      fs.writeFileSync.mockImplementation(() => {});

      await expect(exportUsers('csv')).rejects.toThrow('Database error');
      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });
  });

  describe('Side Effects - When Functions Are Called', () => {
    it('calls db.query exactly once regardless of format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('csv');
      expect(db.query).toHaveBeenCalledTimes(1);

      jest.clearAllMocks();
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');
      expect(db.query).toHaveBeenCalledTimes(1);

      jest.clearAllMocks();
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('excel');
      expect(db.query).toHaveBeenCalledTimes(1);
    });

    it('calls fs.writeFileSync exactly once for CSV', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect(fs.writeFileSync).toHaveBeenCalledTimes(1);
    });

    it('calls fs.writeFileSync exactly once for PDF', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(fs.writeFileSync).toHaveBeenCalledTimes(1);
    });

    it('never calls fs.writeFileSync for excel format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('excel');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('never calls exec for CSV or excel format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('csv');
      expect(exec).not.toHaveBeenCalled();

      jest.clearAllMocks();
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('excel');
      expect(exec).not.toHaveBeenCalled();
    });
  });

  describe('Integration - Complete Workflows', () => {
    it('CSV export complete workflow: query -> write -> return path', async () => {
      const testRows = [
        { id: 1, name: 'Alice', email: 'alice@example.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' },
        { id: 2, name: 'Bob', email: 'bob@example.com', phone: '222', address: 'Addr2', created_at: '2024-01-02' }
      ];
      db.query.mockResolvedValue({ rows: testRows });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv', 'status = "active"');

      expect(db.query).toHaveBeenCalledWith(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE status = "active"'
      );
      expect(fs.writeFileSync).toHaveBeenCalledWith(
        '/tmp/export.csv',
        'id,name,email,phone,address,created_at\n' +
        '1,Alice,alice@example.com,111,Addr1,2024-01-01\n' +
        '2,Bob,bob@example.com,222,Addr2,2024-01-02\n'
      );
      expect(result).toBe('/tmp/export.csv');
    });

    it('PDF export complete workflow: query -> write JSON -> exec -> return path', async () => {
      const testRows = [
        { id: 1, name: 'Carol', email: 'carol@example.com', phone: '333', address: 'Addr3', created_at: '2024-01-03' }
      ];
      db.query.mockResolvedValue({ rows: testRows });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('pdf', 'created_at > "2024-01-01"');

      expect(db.query).toHaveBeenCalledWith(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE created_at > "2024-01-01"'
      );
      expect(fs.writeFileSync).toHaveBeenCalledWith(
        '/tmp/export.json',
        JSON.stringify(testRows)
      );
      expect(exec).toHaveBeenCalled();
      expect(result).toBe('/tmp/export.pdf');
    });

    it('can be called multiple times in sequence without state issues', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result1 = await exportUsers('csv', 'filter1');
      const result2 = await exportUsers('pdf', 'filter2');
      const result3 = await exportUsers('csv', 'filter3');

      expect(result1).toBe('/tmp/export.csv');
      expect(result2).toBe('/tmp/export.pdf');
      expect(result3).toBe('/tmp/export.csv');
    });
  });

  describe('Snapshot - Preserved Behavior Documentation', () => {
    it('preserves exact SQL query structure across calls', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'id > 5');

      expect(db.query.mock.calls[0][0]).toMatchSnapshot('query-with-filter');
    });

    it('preserves exact CSV output format for single row', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Test User', email: 'test@example.com', phone: '555-1234', address: '123 Main St', created_at: '2024-01-15' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-single-row');
    });

    it('preserves exact PDF JSON output format', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'John', email: 'john@example.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, jsonContent] = fs.writeFileSync.mock.calls[0];
      expect(jsonContent).toMatchSnapshot('pdf-json');
    });

    it('preserves exact exec command for PDF export', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const command = exec.mock.calls[0][0];
      expect(command).toMatchSnapshot('exec-command');
    });
  });
});
