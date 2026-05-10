/**
 * Characterization Test Suite - Approval Testing Style
 * 
 * These tests use approval testing (snapshot) style to document the EXACT
 * current behavior of the exportUsers() function. The snapshots serve as
 * "approvals" that verify the function produces the same outputs.
 * 
 * When the function behavior changes, Jest will show the diff and ask for
 * approval of the new output. This ensures no accidental changes to behavior.
 * 
 * Approval Testing Philosophy:
 * - Capture the actual output exactly as-is
 * - Use snapshots as the "approved" output
 * - Any change to output requires explicit approval (jest -u)
 * - Great for detecting unintended side effects
 * 
 * Reference: Emily Bache - "Approval Testing"
 */

const fs = require('fs');
const { exec } = require('child_process');
const db = require('./db');
const { exportUsers } = require('./export');

jest.mock('fs');
jest.mock('child_process');
jest.mock('./db');

describe('exportUsers - Approval Testing Style Characterization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('CSV Export - Approval: Empty Dataset', () => {
    it('approves CSV output when result set is empty', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot();
    });

    it('approves CSV structure: header only, no data rows', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect({
        type: 'CSV',
        dataset: 'empty',
        rowCount: csvContent.split('\n').length - 1,
        content: csvContent
      }).toMatchSnapshot();
    });
  });

  describe('CSV Export - Approval: Single Row', () => {
    it('approves CSV output format with single user record', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'John Doe',
            email: 'john@example.com',
            phone: '555-1234',
            address: '123 Main Street',
            created_at: '2024-01-15T10:30:00Z'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [filePath, csvContent] = fs.writeFileSync.mock.calls[0];
      expect({
        filePath,
        content: csvContent
      }).toMatchSnapshot();
    });

    it('approves exact CSV field separator and row terminator', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test',
            email: 'test@example.com',
            phone: '123',
            address: 'Addr',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      const lines = csvContent.split('\n');
      expect({
        headerLine: lines[0],
        firstDataLine: lines[1],
        hasTrailingNewline: csvContent.endsWith('\n'),
        totalLines: lines.length
      }).toMatchSnapshot();
    });

    it('approves CSV preserves field order: id,name,email,phone,address,created_at', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 999,
            name: 'Alice',
            email: 'alice@example.com',
            phone: '555-9999',
            address: '999 Oak Ave',
            created_at: '2024-12-31'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-field-order');
    });
  });

  describe('CSV Export - Approval: Multiple Rows', () => {
    it('approves CSV output format with three users', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Alice Johnson',
            email: 'alice@example.com',
            phone: '111-1111',
            address: '100 Oak Avenue',
            created_at: '2024-01-01'
          },
          {
            id: 2,
            name: 'Bob Smith',
            email: 'bob@example.com',
            phone: '222-2222',
            address: '200 Pine Road',
            created_at: '2024-01-02'
          },
          {
            id: 3,
            name: 'Carol White',
            email: 'carol@example.com',
            phone: '333-3333',
            address: '300 Elm Street',
            created_at: '2024-01-03'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-three-rows');
    });

    it('approves CSV row count and structure', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User1', email: 'u1@example.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' },
          { id: 2, name: 'User2', email: 'u2@example.com', phone: '222', address: 'Addr2', created_at: '2024-01-02' },
          { id: 3, name: 'User3', email: 'u3@example.com', phone: '333', address: 'Addr3', created_at: '2024-01-03' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      const lines = csvContent.split('\n').filter(l => l);
      expect({
        headerCount: 1,
        dataRowCount: lines.length - 1,
        totalLines: lines.length,
        structure: lines.map((line, idx) => ({
          lineNumber: idx,
          fieldCount: line.split(',').length,
          preview: line.substring(0, 50)
        }))
      }).toMatchSnapshot();
    });
  });

  describe('CSV Export - Approval: Special Characters', () => {
    it('approves CSV handling of commas in field values (unescaped)', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Smith, Jr.',
            email: 'smith@example.com',
            phone: '555-1234',
            address: '123 Main St, Suite 456',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-with-commas');
    });

    it('approves CSV handling of quotes in field values', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'O\'Brien "The Great"',
            email: 'obrien@example.com',
            phone: '555-1234',
            address: 'Address "Special"',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-with-quotes');
    });

    it('approves CSV handling of unicode characters', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'José García',
            email: 'jose@example.com',
            phone: '555-1234',
            address: 'Avenida España',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-unicode');
    });

    it('approves CSV handling of null values as "null" string', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test',
            email: null,
            phone: '555-1234',
            address: 'Addr',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-null-value');
    });

    it('approves CSV handling of undefined values as "undefined" string', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test',
            email: undefined,
            phone: '555-1234',
            address: 'Addr',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-undefined-value');
    });

    it('approves CSV handling of newlines in field values (breaks CSV)', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test',
            email: 'test@example.com',
            phone: '555-1234',
            address: 'Line 1\nLine 2',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-with-newlines');
    });
  });

  describe('CSV Export - Approval: Data Types', () => {
    it('approves CSV conversion of numeric values', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 12345,
            name: 'Test',
            email: 'test@example.com',
            phone: 5551234,
            address: 'Addr',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-numeric-fields');
    });

    it('approves CSV conversion of boolean values', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test',
            email: 'test@example.com',
            phone: true,
            address: false,
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-boolean-fields');
    });

    it('approves CSV handling of zero values', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 0,
            name: 'Zero',
            email: 'zero@example.com',
            phone: '0',
            address: '0',
            created_at: '0'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-zero-values');
    });

    it('approves CSV handling of empty strings', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: '',
            email: '',
            phone: '',
            address: '',
            created_at: ''
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, csvContent] = fs.writeFileSync.mock.calls[0];
      expect(csvContent).toMatchSnapshot('csv-empty-strings');
    });
  });

  describe('PDF Export - Approval: JSON Intermediate Format', () => {
    it('approves JSON output for empty result set', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [filePath, jsonContent] = fs.writeFileSync.mock.calls[0];
      expect({
        filePath,
        content: jsonContent,
        parsed: JSON.parse(jsonContent)
      }).toMatchSnapshot('pdf-empty-json');
    });

    it('approves JSON output structure with single record', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'John',
            email: 'john@example.com',
            phone: '555-1234',
            address: '123 Main',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, jsonContent] = fs.writeFileSync.mock.calls[0];
      expect(jsonContent).toMatchSnapshot('pdf-single-record-json');
    });

    it('approves JSON output structure with multiple records', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Alice', email: 'alice@example.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' },
          { id: 2, name: 'Bob', email: 'bob@example.com', phone: '222', address: 'Addr2', created_at: '2024-01-02' },
          { id: 3, name: 'Carol', email: 'carol@example.com', phone: '333', address: 'Addr3', created_at: '2024-01-03' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, jsonContent] = fs.writeFileSync.mock.calls[0];
      expect(jsonContent).toMatchSnapshot('pdf-multiple-records-json');
    });

    it('approves JSON preserves all object properties', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test',
            email: 'test@example.com',
            phone: '123',
            address: 'Addr',
            created_at: '2024-01-01',
            extra_field: 'preserved',
            another_field: 12345
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, jsonContent] = fs.writeFileSync.mock.calls[0];
      const parsed = JSON.parse(jsonContent);
      expect({
        fieldCount: Object.keys(parsed[0]).length,
        hasExtraField: 'extra_field' in parsed[0],
        hasAnotherField: 'another_field' in parsed[0],
        content: jsonContent
      }).toMatchSnapshot('pdf-extra-properties-json');
    });

    it('approves JSON handling of special characters', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'O\'Brien, Jr.',
            email: 'obrien@example.com',
            phone: '555-1234',
            address: '123 "Main" Street',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, jsonContent] = fs.writeFileSync.mock.calls[0];
      expect(jsonContent).toMatchSnapshot('pdf-special-chars-json');
    });

    it('approves JSON valid formatting and structure', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Test1', email: 'test1@example.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' },
          { id: 2, name: 'Test2', email: 'test2@example.com', phone: '222', address: 'Addr2', created_at: '2024-01-02' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, jsonContent] = fs.writeFileSync.mock.calls[0];
      expect({
        isValidJson: (() => {
          try {
            JSON.parse(jsonContent);
            return true;
          } catch {
            return false;
          }
        })(),
        isArray: Array.isArray(JSON.parse(jsonContent)),
        arrayLength: JSON.parse(jsonContent).length,
        content: jsonContent
      }).toMatchSnapshot('pdf-json-validity');
    });
  });

  describe('Side Effects - Approval: File Write Operations', () => {
    it('approves that fs.writeFileSync is called exactly once for CSV', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect({
        callCount: fs.writeFileSync.mock.calls.length,
        calledWith: fs.writeFileSync.mock.calls.map(call => ({
          path: call[0],
          contentLength: call[1].length
        }))
      }).toMatchSnapshot('csv-write-operations');
    });

    it('approves exact file path for CSV export', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [path] = fs.writeFileSync.mock.calls[0];
      expect({
        path,
        isUnixPath: path.startsWith('/'),
        isTmpDirectory: path.includes('/tmp/'),
        filename: path.split('/').pop()
      }).toMatchSnapshot('csv-file-path');
    });

    it('approves exact file path for PDF JSON export', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [path] = fs.writeFileSync.mock.calls[0];
      expect({
        path,
        isUnixPath: path.startsWith('/'),
        isTmpDirectory: path.includes('/tmp/'),
        filename: path.split('/').pop(),
        extension: path.split('.').pop()
      }).toMatchSnapshot('pdf-json-file-path');
    });

    it('approves that fs.writeFileSync is called once for PDF', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 1, name: 'Test', email: 'test@example.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect({
        callCount: fs.writeFileSync.mock.calls.length,
        path: fs.writeFileSync.mock.calls[0][0],
        contentType: typeof fs.writeFileSync.mock.calls[0][1]
      }).toMatchSnapshot('pdf-write-operations');
    });

    it('approves that fs.writeFileSync is NOT called for excel format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('excel');

      expect({
        callCount: fs.writeFileSync.mock.calls.length,
        wasCalled: fs.writeFileSync.mock.calls.length > 0
      }).toMatchSnapshot('excel-no-write-operations');
    });
  });

  describe('Side Effects - Approval: Synchronous Behavior', () => {
    it('approves that writeFileSync blocks execution (synchronous)', async () => {
      const executionLog = [];

      db.query.mockImplementation(() => {
        executionLog.push('query-start');
        const result = Promise.resolve({ rows: [] });
        executionLog.push('query-end');
        return result;
      });

      fs.writeFileSync.mockImplementation(() => {
        executionLog.push('write-start');
        // Simulate some work
        for (let i = 0; i < 1000; i++) {}
        executionLog.push('write-end');
      });

      await exportUsers('csv');

      expect({
        executionOrder: executionLog,
        writeIsBlocking: 
          executionLog.indexOf('write-start') < executionLog.indexOf('write-end')
      }).toMatchSnapshot('synchronous-execution-order');
    });

    it('approves execution order: query -> write -> return', async () => {
      const calls = [];

      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => calls.push('write'));

      const result = await exportUsers('csv');

      calls.push('returned');
      expect({
        executionSequence: calls,
        returnValue: result
      }).toMatchSnapshot('csv-execution-sequence');
    });

    it('approves execution order for PDF: query -> write -> exec -> return', async () => {
      const calls = [];

      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => calls.push('write'));
      exec.mockImplementation(() => calls.push('exec'));

      const result = await exportUsers('pdf');

      calls.push('returned');
      expect({
        executionSequence: calls,
        returnValue: result
      }).toMatchSnapshot('pdf-execution-sequence');
    });
  });

  describe('Side Effects - Approval: exec() Command Execution', () => {
    it('approves that exec is called exactly once for PDF', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect({
        callCount: exec.mock.calls.length,
        commandIncludesGeneratePdf: exec.mock.calls[0][0].includes('generate-pdf.js'),
        commandIncludesInputPath: exec.mock.calls[0][0].includes('/tmp/export.json')
      }).toMatchSnapshot('pdf-exec-calls');
    });

    it('approves the exact exec command structure', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const command = exec.mock.calls[0][0];
      expect({
        command,
        startsWithNode: command.includes('node'),
        includesScript: command.includes('generate-pdf.js'),
        includesInputFile: command.includes('/tmp/export.json'),
        argumentCount: exec.mock.calls[0].length
      }).toMatchSnapshot('pdf-exec-command');
    });

    it('approves that exec is NOT called for CSV', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('csv');

      expect({
        callCount: exec.mock.calls.length,
        wasCalled: exec.mock.calls.length > 0
      }).toMatchSnapshot('csv-no-exec');
    });

    it('approves that exec is NOT called for excel format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('excel');

      expect({
        callCount: exec.mock.calls.length,
        wasCalled: exec.mock.calls.length > 0
      }).toMatchSnapshot('excel-no-exec');
    });
  });

  describe('Side Effects - Approval: Database Query', () => {
    it('approves that db.query is called exactly once', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'id > 5');

      expect({
        callCount: db.query.mock.calls.length,
        queryIncludesFilter: db.query.mock.calls[0][0].includes('WHERE id > 5')
      }).toMatchSnapshot('db-query-calls');
    });

    it('approves db.query called even for unsupported excel format (wasteful)', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('excel');

      expect({
        queryCallCount: db.query.mock.calls.length,
        wasCalled: db.query.mock.calls.length > 0
      }).toMatchSnapshot('excel-wasteful-query');
    });

    it('approves exact query structure passed to db.query', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'status = "active"');

      const query = db.query.mock.calls[0][0];
      expect({
        query,
        hasSelectClause: query.includes('SELECT'),
        hasFromUsers: query.includes('FROM users'),
        hasWhereClause: query.includes('WHERE'),
        hasFilter: query.includes('status = "active"')
      }).toMatchSnapshot('db-query-structure');
    });
  });

  describe('Return Values - Approval: Path Strings', () => {
    it('approves CSV export returns exact path string', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv');

      expect({
        result,
        type: typeof result,
        isString: typeof result === 'string',
        path: result
      }).toMatchSnapshot('csv-return-value');
    });

    it('approves PDF export returns path string', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('pdf');

      expect({
        result,
        type: typeof result,
        isString: typeof result === 'string',
        path: result
      }).toMatchSnapshot('pdf-return-value');
    });

    it('approves return path is different from written path for PDF', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const returnValue = await exportUsers('pdf');
      const writtenPath = fs.writeFileSync.mock.calls[0][0];

      expect({
        returnValue,
        writtenPath,
        areDifferent: returnValue !== writtenPath,
        returnHasPdfExt: returnValue.endsWith('.pdf'),
        writtenHasJsonExt: writtenPath.endsWith('.json')
      }).toMatchSnapshot('pdf-path-mismatch');
    });

    it('approves excel format returns undefined', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('excel');

      expect({
        result,
        isUndefined: result === undefined,
        type: typeof result
      }).toMatchSnapshot('excel-return-value');
    });
  });

  describe('Comprehensive Approval Tests - Integration Scenarios', () => {
    it('approves complete CSV export workflow with filter', async () => {
      const testData = [
        { id: 100, name: 'Premium User', email: 'premium@example.com', phone: '555-0001', address: '100 Premium Lane', created_at: '2024-01-10' },
        { id: 101, name: 'Gold User', email: 'gold@example.com', phone: '555-0002', address: '101 Gold Street', created_at: '2024-01-11' }
      ];

      db.query.mockResolvedValue({ rows: testData });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv', 'tier = "premium"');

      const [writePath, csvContent] = fs.writeFileSync.mock.calls[0];
      expect({
        queryExecuted: db.query.mock.calls.length === 1,
        filterInQuery: db.query.mock.calls[0][0].includes('tier = "premium"'),
        filePath: writePath,
        csvContent,
        returnValue: result,
        fileWriteCallCount: fs.writeFileSync.mock.calls.length
      }).toMatchSnapshot('csv-complete-workflow');
    });

    it('approves complete PDF export workflow with data', async () => {
      const testData = [
        { id: 50, name: 'Report User', email: 'report@example.com', phone: '555-5050', address: '50 Report Ave', created_at: '2024-02-01' }
      ];

      db.query.mockResolvedValue({ rows: testData });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('pdf', 'created_at > "2024-01-15"');

      const [jsonPath, jsonContent] = fs.writeFileSync.mock.calls[0];
      const execCommand = exec.mock.calls[0][0];

      expect({
        queryExecuted: db.query.mock.calls.length === 1,
        jsonPath,
        jsonContent,
        execCalled: exec.mock.calls.length === 1,
        execCommand,
        returnValue: result,
        operations: {
          dbQuery: 1,
          fileWrite: 1,
          processExec: 1
        }
      }).toMatchSnapshot('pdf-complete-workflow');
    });

    it('approves multiple sequential operations maintain isolation', async () => {
      db.query.mockResolvedValue({ rows: [{ id: 1, name: 'Test', email: 'test@example.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result1 = await exportUsers('csv', 'filter1');
      jest.clearAllMocks();

      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result2 = await exportUsers('pdf', 'filter2');
      jest.clearAllMocks();

      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result3 = await exportUsers('csv', 'filter3');

      expect({
        result1,
        result2,
        result3,
        allAreStringsOrUndefined: [result1, result2, result3].every(r => typeof r === 'string' || r === undefined)
      }).toMatchSnapshot('sequential-operations');
    });
  });

  describe('Snapshot Baseline - Approval Lock', () => {
    it('establishes baseline approval: CSV header format is locked', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content.split('\n')[0]).toMatchSnapshot('csv-header-baseline');
    });

    it('establishes baseline approval: JSON array format is locked', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot('json-empty-array-baseline');
    });

    it('establishes baseline approval: /tmp paths are locked', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('csv');
      const csvPath = fs.writeFileSync.mock.calls[0][0];

      jest.clearAllMocks();
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');
      const jsonPath = fs.writeFileSync.mock.calls[0][0];

      expect({
        csvPath,
        jsonPath
      }).toMatchSnapshot('file-paths-baseline');
    });

    it('establishes baseline approval: Return values are locked', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const csvReturn = await exportUsers('csv');
      const pdfReturn = await exportUsers('pdf');
      const excelReturn = await exportUsers('excel');

      expect({
        csvReturn,
        pdfReturn,
        excelReturn
      }).toMatchSnapshot('return-values-baseline');
    });
  });
});
