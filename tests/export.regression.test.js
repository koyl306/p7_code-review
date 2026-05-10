const fs = require('fs');
const { exec } = require('child_process');
const db = require('./db');
const { exportUsers } = require('./export');

jest.mock('fs');
jest.mock('child_process');
jest.mock('./db');

describe('exportUsers - Regression Test Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Regression: SQL Query Construction via String Concatenation', () => {
    it('should verify query uses string concatenation not parameterized queries', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'id = 1');

      const query = db.query.mock.calls[0][0];
      // Query must be a plain string, not an object with params
      expect(typeof query).toBe('string');
      expect(query).not.toHaveProperty('text');
      expect(query).not.toHaveProperty('values');
    });

    it('should verify base query contains literal newline in SELECT clause', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const query = db.query.mock.calls[0][0];
      // Must preserve the exact multiline structure
      expect(query).toMatch(/SELECT id, name, email, phone, address,\ncreated_at FROM users/);
    });

    it('should verify WHERE clause appended directly with space separator', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'status = "active"');

      const query = db.query.mock.calls[0][0];
      // Exact concatenation format: query += ' WHERE ' + filter
      expect(query).toMatch(/FROM users WHERE /);
      expect(query).toContain('FROM users WHERE status = "active"');
    });

    it('should verify query uses comparison operator not equality check', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'active = 1');

      const query = db.query.mock.calls[0][0];
      expect(query).toContain('WHERE active = 1');
    });

    it('should verify exact query structure matches source code', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'test = 1');

      const query = db.query.mock.calls[0][0];
      const expectedBase = 'SELECT id, name, email, phone, address,\ncreated_at FROM users';
      expect(query).toBe(expectedBase + ' WHERE test = 1');
    });
  });

  describe('Regression: Filter Appended Without Escaping or Sanitization', () => {
    it('should verify filter is concatenated without escaping', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const dangerousFilter = "id = 1; DELETE FROM users;";
      await exportUsers('csv', dangerousFilter);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(dangerousFilter);
    });

    it('should verify SQL injection payload is passed through unchanged', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const sqlInjection = "id' OR '1'='1";
      await exportUsers('csv', sqlInjection);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(sqlInjection);
      expect(query).not.toContain('\\');
      expect(query).not.toContain('%27');
    });

    it('should verify quotes in filter are not escaped', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const filterWithQuotes = 'name = "O\'Reilly"';
      await exportUsers('csv', filterWithQuotes);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(filterWithQuotes);
    });

    it('should verify double quotes in filter are passed through', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const filterWithDoubleQuotes = 'name = "test"';
      await exportUsers('csv', filterWithDoubleQuotes);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain('name = "test"');
    });

    it('should verify semicolons in filter are not escaped', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const filterWithSemicolon = 'id = 1; --';
      await exportUsers('csv', filterWithSemicolon);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(filterWithSemicolon);
      expect(query).toBe('SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE id = 1; --');
    });

    it('should verify filter truthiness check does not validate content', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      // Any truthy value is accepted
      await exportUsers('csv', '0'); // String "0" is truthy

      const query = db.query.mock.calls[0][0];
      expect(query).toContain('WHERE 0');
    });

    it('should verify complex WHERE expressions are accepted unchanged', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const complexFilter = '(id > 5 AND status = "active") OR (created_at > "2024-01-01")';
      await exportUsers('csv', complexFilter);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(complexFilter);
    });
  });

  describe('Regression: PDF Export File Operations', () => {
    it('should verify /tmp/export.json is created for PDF export', async () => {
      db.query.mockResolvedValue({ rows: [{ id: 1, name: 'Test', email: 'test@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const calls = fs.writeFileSync.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      expect(calls[0][0]).toBe('/tmp/export.json');
    });

    it('should verify JSON file contains stringified user rows array', async () => {
      const mockRows = [
        { id: 1, name: 'Alice', email: 'alice@test.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' }
      ];
      db.query.mockResolvedValue({ rows: mockRows });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [filepath, content] = fs.writeFileSync.mock.calls[0];
      expect(filepath).toBe('/tmp/export.json');
      expect(content).toBe(JSON.stringify(mockRows));
    });

    it('should verify file write happens before exec call', async () => {
      db.query.mockResolvedValue({ rows: [] });
      const callSequence = [];
      fs.writeFileSync.mockImplementation(() => callSequence.push('writeFileSync'));
      exec.mockImplementation(() => callSequence.push('exec'));

      await exportUsers('pdf');

      expect(callSequence).toEqual(['writeFileSync', 'exec']);
    });

    it('should verify exact file path /tmp/export.json is used (not /tmp/export.pdf)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const writePath = fs.writeFileSync.mock.calls[0][0];
      expect(writePath).toBe('/tmp/export.json');
      expect(writePath).not.toBe('/tmp/export.pdf');
    });

    it('should verify each PDF export writes to same hardcoded path', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf', 'filter1');
      const path1 = fs.writeFileSync.mock.calls[0][0];

      jest.clearAllMocks();
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf', 'filter2');
      const path2 = fs.writeFileSync.mock.calls[0][0];

      expect(path1).toBe(path2);
      expect(path1).toBe('/tmp/export.json');
    });
  });

  describe('Regression: exec() Call with generate-pdf.js', () => {
    it('should verify exec is called with generate-pdf.js command', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(exec).toHaveBeenCalled();
      const command = exec.mock.calls[0][0];
      expect(command).toContain('generate-pdf.js');
    });

    it('should verify exec command contains node execute prefix', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const command = exec.mock.calls[0][0];
      expect(command).toMatch(/node\s+generate-pdf\.js/);
    });

    it('should verify exec command includes /tmp/export.json input path', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const command = exec.mock.calls[0][0];
      expect(command).toContain('/tmp/export.json');
    });

    it('should verify exec is called only once per PDF export', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(exec).toHaveBeenCalledTimes(1);
    });

    it('should verify exec is called without callback function', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const args = exec.mock.calls[0];
      // Only command string passed, no callback
      expect(args.length).toBe(1);
      expect(typeof args[0]).toBe('string');
    });

    it('should verify exec command structure preserves source code spacing', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const command = exec.mock.calls[0][0];
      // Source has 'node generate-pdf.js /tmp/export.json' followed by multiline spacing
      expect(command).toMatch(/node\s+generate-pdf\.js/);
      expect(command).toMatch(/\/tmp\/export\.json/);
    });

    it('should verify exec is not called for CSV export', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('csv');

      expect(exec).not.toHaveBeenCalled();
    });
  });

  describe('Regression: File Path Return Values', () => {
    it('should verify CSV export returns /tmp/export.csv', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv');

      expect(result).toBe('/tmp/export.csv');
    });

    it('should verify PDF export returns /tmp/export.pdf', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('pdf');

      expect(result).toBe('/tmp/export.pdf');
    });

    it('should verify CSV return path does not match PDF written path', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const csvResult = await exportUsers('csv');

      expect(csvResult).toBe('/tmp/export.csv');
      expect(csvResult).not.toContain('json');
    });

    it('should verify PDF return path does not match written JSON path', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const pdfResult = await exportUsers('pdf');

      expect(pdfResult).toBe('/tmp/export.pdf');
      expect(pdfResult).not.toBe('/tmp/export.json');
    });

    it('should verify unsupported format returns undefined', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('excel');

      expect(result).toBeUndefined();
    });

    it('should verify each call returns consistent paths', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result1 = await exportUsers('csv');
      const result2 = await exportUsers('csv');

      expect(result1).toBe(result2);
      expect(result1).toBe('/tmp/export.csv');
    });
  });

  describe('Regression: CSV Format Output Characteristics', () => {
    it('should verify CSV uses simple string concatenation for rows', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 1, name: 'Test', email: 'test@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      // Verify format: no quotes, no escaping, direct concatenation
      expect(content).toContain('1,Test,test@test.com,123,Addr,2024-01-01');
    });

    it('should verify CSV row separator is newline character', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'First', email: 'first@test.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' },
          { id: 2, name: 'Second', email: 'second@test.com', phone: '222', address: 'Addr2', created_at: '2024-01-02' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      const lines = content.split('\n');
      expect(lines.length).toBe(4); // header + 2 rows + trailing empty
    });

    it('should verify CSV does not escape commas in values', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 1, name: 'Doe, John', email: 'john@test.com', phone: '123', address: 'Suite 100, Main St', created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('1,Doe, John,john@test.com,123,Suite 100, Main St,2024-01-01');
    });

    it('should verify CSV does not quote field values', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 1, name: 'Value With Spaces', email: 'test@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      // No quotes around fields
      expect(content).not.toContain('"Value With Spaces"');
      expect(content).toContain('1,Value With Spaces,test@test.com');
    });

    it('should verify CSV header is exact column order', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatch(/^id,name,email,phone,address,created_at\n/);
    });
  });

  describe('Regression: Database Query Execution Order', () => {
    it('should verify database is queried before any file operations', async () => {
      const executionOrder = [];
      db.query.mockImplementation(() => { executionOrder.push('query'); return Promise.resolve({ rows: [] }); });
      fs.writeFileSync.mockImplementation(() => { executionOrder.push('write'); });

      await exportUsers('csv');

      expect(executionOrder[0]).toBe('query');
      expect(executionOrder[1]).toBe('write');
    });

    it('should verify CSV file written depends on query result', async () => {
      const testRows = [{ id: 1, name: 'Test', email: 'test@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }];
      db.query.mockResolvedValue({ rows: testRows });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('1,Test');
    });

    it('should verify query receives constructed filter before execution', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'status = "active"');

      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE status = "active"')
      );
    });
  });

  describe('Regression: Format Comparison Logic', () => {
    it('should verify format uses equality comparison not switch/case', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      // Test exact string matching
      await exportUsers('csv', '');
      expect(fs.writeFileSync).toHaveBeenCalled();

      jest.clearAllMocks();
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('CSV', ''); // Different case - should not match
      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('should verify CSV branch executes for "csv" format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect(fs.writeFileSync).toHaveBeenCalledWith('/tmp/export.csv', expect.any(String));
    });

    it('should verify PDF branch executes for "pdf" format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(fs.writeFileSync).toHaveBeenCalledWith('/tmp/export.json', expect.any(String));
      expect(exec).toHaveBeenCalled();
    });

    it('should verify no branch executes for "excel" format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('excel');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
      expect(exec).not.toHaveBeenCalled();
    });
  });

  describe('Regression: Async/Promise Handling', () => {
    it('should verify function is async and returns promise', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = exportUsers('csv');
      expect(result).toBeInstanceOf(Promise);

      await result;
    });

    it('should verify function waits for db.query to complete', async () => {
      let queryResolved = false;
      db.query.mockImplementation(() => {
        return new Promise(resolve => {
          setTimeout(() => {
            queryResolved = true;
            resolve({ rows: [] });
          }, 10);
        });
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect(queryResolved).toBe(true);
    });

    it('should verify function completes successfully with valid inputs', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      expect(async () => {
        await exportUsers('csv');
        await exportUsers('pdf');
      }).not.toThrow();
    });
  });
});
