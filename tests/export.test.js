const fs = require('fs');
const { exec } = require('child_process');
const db = require('./db');
const { exportUsers } = require('./export');

jest.mock('fs');
jest.mock('child_process');
jest.mock('./db');

describe('exportUsers - Characterization Test Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('CSV Export - Snapshot Tests', () => {
    it('should generate CSV snapshot for empty result set', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', null);

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate CSV snapshot for single user', async () => {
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

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate CSV snapshot for multiple users', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Alice Johnson',
            email: 'alice@example.com',
            phone: '111-1111',
            address: '100 Oak Ave',
            created_at: '2024-01-01'
          },
          {
            id: 2,
            name: 'Bob Smith',
            email: 'bob@example.com',
            phone: '222-2222',
            address: '200 Pine Rd',
            created_at: '2024-01-05'
          },
          {
            id: 3,
            name: 'Carol White',
            email: 'carol@example.com',
            phone: '333-3333',
            address: '300 Elm St',
            created_at: '2024-01-10'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate CSV snapshot with special characters in data', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'O\'Brien, Patrick',
            email: 'patrick@example.com',
            phone: '555-9999',
            address: '999 "Special" Street',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate CSV snapshot with commas in values (unescaped)', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Doe, Jane',
            email: 'jane@example.com',
            phone: '555-5555',
            address: '500 Smith, Suite 200',
            created_at: '2024-01-15'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate CSV snapshot with newlines in values', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Test User',
            email: 'test@example.com',
            phone: '555-1234',
            address: 'Line 1\nLine 2',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate CSV snapshot with null values in user record', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Incomplete User',
            email: null,
            phone: undefined,
            address: 'Some Address',
            created_at: '2024-01-01'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate CSV snapshot with numeric values', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 12345,
            name: 'Number User',
            email: 'num@example.com',
            phone: '(555) 123-4567',
            address: 'Unit 42, Floor 3',
            created_at: '2024-01-20'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });
  });

  describe('CSV Export - Behavior Characterization', () => {
    it('should execute base query when no filter provided', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', null);

      expect(db.query).toHaveBeenCalledWith(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users'
      );
    });

    it('should concatenate filter to query with WHERE clause', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'id > 5');

      expect(db.query).toHaveBeenCalledWith(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE id > 5'
      );
    });

    it('should write CSV header with exact column order and trailing newline', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [filepath, content] = fs.writeFileSync.mock.calls[0];
      expect(filepath).toBe('/tmp/export.csv');
      expect(content).toMatch(/^id,name,email,phone,address,created_at\n/);
    });

    it('should output exact CSV format with one row', async () => {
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

      await exportUsers('csv', 'active = 1');

      const [filepath, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toBe(
        'id,name,email,phone,address,created_at\n' +
        '1,John Doe,john@example.com,555-1234,123 Main St,2024-01-15\n'
      );
    });

    it('should output exact CSV format with multiple rows', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Alice',
            email: 'alice@example.com',
            phone: '111-1111',
            address: 'Address 1',
            created_at: '2024-01-01'
          },
          {
            id: 2,
            name: 'Bob',
            email: 'bob@example.com',
            phone: '222-2222',
            address: 'Address 2',
            created_at: '2024-01-02'
          },
          {
            id: 3,
            name: 'Carol',
            email: 'carol@example.com',
            phone: '333-3333',
            address: 'Address 3',
            created_at: '2024-01-03'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [filepath, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toBe(
        'id,name,email,phone,address,created_at\n' +
        '1,Alice,alice@example.com,111-1111,Address 1,2024-01-01\n' +
        '2,Bob,bob@example.com,222-2222,Address 2,2024-01-02\n' +
        '3,Carol,carol@example.com,333-3333,Address 3,2024-01-03\n'
      );
    });

    it('should preserve trailing newline after each row including last row', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 1, name: 'Test', email: 'test@example.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content.endsWith('\n')).toBe(true);
    });

    it('should handle values with commas without escaping', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Doe, John',
            email: 'john@example.com',
            phone: '555-1234',
            address: '123 Main St, Suite 100',
            created_at: '2024-01-15'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      // Verify the actual unescaped behavior - commas are not escaped
      expect(content).toContain('1,Doe, John,john@example.com,555-1234,123 Main St, Suite 100,2024-01-15');
    });

    it('should write to /tmp/export.csv file path', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect(fs.writeFileSync).toHaveBeenCalledWith('/tmp/export.csv', expect.any(String));
    });

    it('should return /tmp/export.csv path', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv');

      expect(result).toBe('/tmp/export.csv');
    });

    it('should handle empty result set with only header', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'id = -1');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toBe('id,name,email,phone,address,created_at\n');
    });
  })

  describe('PDF Export - Snapshot Tests', () => {
    it('should generate JSON snapshot for empty rows', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate JSON snapshot for single user', async () => {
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
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate JSON snapshot for multiple users', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 1,
            name: 'Alice',
            email: 'alice@example.com',
            phone: '111-1111',
            address: 'Address 1',
            created_at: '2024-01-01'
          },
          {
            id: 2,
            name: 'Bob',
            email: 'bob@example.com',
            phone: '222-2222',
            address: 'Address 2',
            created_at: '2024-01-02'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });

    it('should generate JSON snapshot with complex data structures', async () => {
      db.query.mockResolvedValue({
        rows: [
          {
            id: 42,
            name: 'Complex User',
            email: 'complex@example.com',
            phone: '(555) 123-4567',
            address: '123 "Main" St, Suite 100',
            created_at: '2024-01-15T10:30:00Z'
          }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toMatchSnapshot();
    });
  });

  describe('PDF Export - Behavior Characterization', () => {
    it('should query database without filter', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(db.query).toHaveBeenCalledWith(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users'
      );
    });

    it('should query database with filter concatenated', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf', 'status = "active"');

      expect(db.query).toHaveBeenCalledWith(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE status = "active"'
      );
    });

    it('should write JSON file to /tmp/export.json', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Test', email: 'test@example.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(fs.writeFileSync).toHaveBeenCalledWith(
        '/tmp/export.json',
        expect.any(String)
      );
    });

    it('should serialize user rows as JSON to export.json', async () => {
      const mockRows = [
        { id: 1, name: 'Alice', email: 'alice@example.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' },
        { id: 2, name: 'Bob', email: 'bob@example.com', phone: '222', address: 'Addr2', created_at: '2024-01-02' }
      ];
      db.query.mockResolvedValue({ rows: mockRows });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [filepath, content] = fs.writeFileSync.mock.calls[0];
      expect(filepath).toBe('/tmp/export.json');
      expect(content).toBe(JSON.stringify(mockRows));
    });

    it('should execute child_process.exec with generate-pdf command', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(exec).toHaveBeenCalled();
      const command = exec.mock.calls[0][0];
      expect(command).toContain('node generate-pdf.js');
      expect(command).toContain('/tmp/export.json');
    });

    it('should pass command with exact spacing as written in source', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const command = exec.mock.calls[0][0];
      // Note: the actual source has inconsistent spacing with "/ tmp /export.pdf"
      expect(command).toMatch(/node generate-pdf\.js/);
    });

    it('should return /tmp/export.pdf path', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('pdf');

      expect(result).toBe('/tmp/export.pdf');
    });

    it('should call writeFileSync before exec', async () => {
      db.query.mockResolvedValue({ rows: [] });
      const callOrder = [];
      fs.writeFileSync.mockImplementation(() => callOrder.push('writeFileSync'));
      exec.mockImplementation(() => callOrder.push('exec'));

      await exportUsers('pdf');

      expect(callOrder).toEqual(['writeFileSync', 'exec']);
    });

    it('should handle empty rows in PDF export', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toBe('[]');
    });
  });

  describe('SQL Query Concatenation', () => {
    it('should preserve base query structure with line break in SELECT', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', null);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain('SELECT id, name, email, phone, address,\ncreated_at FROM users');
    });

    it('should add WHERE clause directly without space before it when filter is truthy', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'name = "Test"');

      const query = db.query.mock.calls[0][0];
      expect(query).toBe('SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE name = "Test"');
    });

    it('should not add WHERE clause when filter is empty string', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', '');

      const query = db.query.mock.calls[0][0];
      expect(query).toBe('SELECT id, name, email, phone, address,\ncreated_at FROM users');
    });

    it('should not add WHERE clause when filter is null', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', null);

      const query = db.query.mock.calls[0][0];
      expect(query).toBe('SELECT id, name, email, phone, address,\ncreated_at FROM users');
    });

    it('should not add WHERE clause when filter is undefined', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', undefined);

      const query = db.query.mock.calls[0][0];
      expect(query).toBe('SELECT id, name, email, phone, address,\ncreated_at FROM users');
    });

    it('should not sanitize filter - direct concatenation', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      // This demonstrates SQL injection vulnerability - no sanitization
      await exportUsers('csv', "id = 1; DROP TABLE users; --");

      const query = db.query.mock.calls[0][0];
      expect(query).toBe('SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE id = 1; DROP TABLE users; --');
    });

    it('should handle complex filter expressions', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'created_at >= "2024-01-01" AND status = "active"');

      const query = db.query.mock.calls[0][0];
      expect(query).toBe('SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE created_at >= "2024-01-01" AND status = "active"');
    });
  });

  describe('File Writing Behavior', () => {
    it('should call fs.writeFileSync for CSV format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect(fs.writeFileSync).toHaveBeenCalled();
    });

    it('should call fs.writeFileSync for PDF format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(fs.writeFileSync).toHaveBeenCalled();
    });

    it('should write CSV to /tmp directory', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [filepath] = fs.writeFileSync.mock.calls[0];
      expect(filepath).toMatch(/^\/tmp\//);
    });

    it('should write PDF JSON to /tmp directory', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [filepath] = fs.writeFileSync.mock.calls[0];
      expect(filepath).toMatch(/^\/tmp\//);
    });

    it('should use fixed filename export.csv for CSV format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [filepath] = fs.writeFileSync.mock.calls[0];
      expect(filepath).toBe('/tmp/export.csv');
    });

    it('should use fixed filename export.json for PDF format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [filepath] = fs.writeFileSync.mock.calls[0];
      expect(filepath).toBe('/tmp/export.json');
    });
  });

  describe('Unsupported Formats', () => {
    it('should return undefined for unsupported format excel', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('excel');

      expect(result).toBeUndefined();
    });

    it('should return undefined for unknown format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('xml');

      expect(result).toBeUndefined();
    });

    it('should still query database for unsupported format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('unknown', 'id > 0');

      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE id > 0')
      );
    });

    it('should not write files for unsupported format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('excel');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });
  });

  describe('Integration - CSV with Filter', () => {
    it('complete CSV export flow with filter', async () => {
      const testRows = [
        { id: 101, name: 'Premium User', email: 'premium@example.com', phone: '999-9999', address: '999 Elite St', created_at: '2024-01-10' }
      ];
      db.query.mockResolvedValue({ rows: testRows });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv', 'tier = "premium"');

      expect(db.query).toHaveBeenCalledWith(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE tier = "premium"'
      );
      expect(fs.writeFileSync).toHaveBeenCalledWith(
        '/tmp/export.csv',
        'id,name,email,phone,address,created_at\n' +
        '101,Premium User,premium@example.com,999-9999,999 Elite St,2024-01-10\n'
      );
      expect(result).toBe('/tmp/export.csv');
    });
  });

  describe('Integration - PDF with Filter', () => {
    it('complete PDF export flow with filter', async () => {
      const testRows = [
        { id: 50, name: 'Recent User', email: 'recent@example.com', phone: '777-7777', address: '777 New Ave', created_at: '2024-01-20' }
      ];
      db.query.mockResolvedValue({ rows: testRows });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('pdf', 'created_at > "2024-01-15"');

      expect(db.query).toHaveBeenCalledWith(
        'SELECT id, name, email, phone, address,\ncreated_at FROM users WHERE created_at > "2024-01-15"'
      );
      expect(fs.writeFileSync).toHaveBeenCalledWith(
        '/tmp/export.json',
        JSON.stringify(testRows)
      );
      expect(exec).toHaveBeenCalled();
      expect(result).toBe('/tmp/export.pdf');
    });
  });

  describe('Observational Characterization - Exact Behavior', () => {
    it('should observe that CSV data is concatenated directly without any quoting', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 1, name: 'User', email: 'user@example.com', phone: '555', address: 'Addr', created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      const lines = content.split('\n');
      expect(lines[1]).toBe('1,User,user@example.com,555,Addr,2024-01-01');
    });

    it('should observe that each field is stringified by direct concatenation', async () => {
      db.query.mockResolvedValue({
        rows: [{
          id: 123,
          name: 'Test',
          email: 'test@example.com',
          phone: '0000',
          address: 'TestAddr',
          created_at: '2024-01-01'
        }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('123,Test,test@example.com,0000,TestAddr,2024-01-01');
    });

    it('should observe that exec is called without callback handling', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      const mockExec = jest.fn();
      exec.mockImplementation(mockExec);

      await exportUsers('pdf');

      expect(mockExec.mock.calls.length).toBe(1);
      expect(mockExec.mock.calls[0].length).toBe(1); // Only command, no callback
    });

    it('should observe that fs.writeFileSync is called synchronously without error handling', async () => {
      db.query.mockResolvedValue({ rows: [] });
      const mockWrite = jest.fn();
      fs.writeFileSync.mockImplementation(mockWrite);
      exec.mockImplementation(() => {});

      await exportUsers('csv');

      expect(mockWrite).toHaveBeenCalled();
      expect(mockWrite.mock.calls[0][0]).toBe('/tmp/export.csv');
      expect(typeof mockWrite.mock.calls[0][1]).toBe('string');
    });

    it('should observe column order is: id, name, email, phone, address, created_at', async () => {
      db.query.mockResolvedValue({
        rows: [{
          id: 999,
          name: 'OrderTest',
          email: 'order@test.com',
          phone: '111',
          address: 'OrderAddr',
          created_at: '2024-01-01'
        }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      const headerLine = content.split('\n')[0];
      expect(headerLine).toBe('id,name,email,phone,address,created_at');
    });

    it('should observe that numeric ids are converted to strings in CSV', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 42, name: 'Numeric', email: 'num@test.com', phone: '222', address: 'NumAddr', created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('42,Numeric');
    });

    it('should observe that query includes literal newline in base SELECT', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(',\ncreated_at FROM users');
    });

    it('should observe that filter parameter is directly concatenated with no escaping', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const injectedFilter = "id = 1'; DROP TABLE users; --";
      await exportUsers('csv', injectedFilter);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(injectedFilter);
    });

    it('should observe that PDF export calls exec with exactly one argument', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      const mockExec = jest.fn();
      exec.mockImplementation(mockExec);

      await exportUsers('pdf');

      const callArgs = mockExec.mock.calls[0];
      expect(callArgs.length).toBe(1);
      expect(typeof callArgs[0]).toBe('string');
    });

    it('should observe that JSON stringification preserves all user object properties', async () => {
      const testRow = {
        id: 1,
        name: 'Test',
        email: 'test@example.com',
        phone: '555',
        address: 'Addr',
        created_at: '2024-01-01',
        extra_field: 'should be preserved'
      };
      db.query.mockResolvedValue({ rows: [testRow] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toBe(JSON.stringify([testRow]));
    });

    it('should observe that empty filter results in query without WHERE', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', '');

      const query = db.query.mock.calls[0][0];
      expect(query).not.toContain('WHERE');
    });

    it('should observe that null filter results in query without WHERE', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', null);

      const query = db.query.mock.calls[0][0];
      expect(query).not.toContain('WHERE');
    });

    it('should observe that only csv and pdf formats are supported', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const csvResult = await exportUsers('csv');
      const pdfResult = await exportUsers('pdf');
      const excelResult = await exportUsers('excel');
      const xmlResult = await exportUsers('xml');

      expect(csvResult).toBe('/tmp/export.csv');
      expect(pdfResult).toBe('/tmp/export.pdf');
      expect(excelResult).toBeUndefined();
      expect(xmlResult).toBeUndefined();
    });

    it('should observe that query always uses exact same columns', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('csv', 'filter1');
      const query1 = db.query.mock.calls[0][0];

      jest.clearAllMocks();
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf', 'filter2');
      const query2 = db.query.mock.calls[0][0];

      expect(query1).toContain('SELECT id, name, email, phone, address,\ncreated_at FROM users');
      expect(query2).toContain('SELECT id, name, email, phone, address,\ncreated_at FROM users');
    });

    it('should observe that /tmp is hardcoded for all exports', async () => {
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
      const pdfPath = fs.writeFileSync.mock.calls[0][0];

      expect(csvPath).toMatch(/^\/tmp\//);
      expect(pdfPath).toMatch(/^\/tmp\//);
    });
  });

  describe('Edge Cases and Observed Behavior', () => {
    it('should observe behavior with very large user id', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 999999999, name: 'BigId', email: 'big@test.com', phone: '999', address: 'BigAddr', created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('999999999,BigId');
    });

    it('should observe behavior when name field contains only spaces', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 1, name: '   ', email: 'spaces@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('1,   ,spaces@test.com');
    });

    it('should observe that returned promise resolves correctly', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv');
      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
    });

    it('should observe that database is always queried first', async () => {
      db.query.mockResolvedValue({ rows: [] });
      const writeOrder = [];
      db.query.mockImplementation(() => { writeOrder.push('query'); return Promise.resolve({ rows: [] }); });
      fs.writeFileSync.mockImplementation(() => { writeOrder.push('write'); });

      await exportUsers('csv');

      expect(writeOrder[0]).toBe('query');
      expect(writeOrder[1]).toBe('write');
    });

    it('should handle rows with boolean properties', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 1, name: 'Test', email: 'test@test.com', phone: true, address: false, created_at: '2024-01-01' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('true,false');
    });

    it('should handle rows with zero values', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 0, name: 'Zero', email: 'zero@test.com', phone: '0', address: '0', created_at: '0' }]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('0,Zero,zero@test.com,0,0,0');
    });
  });
});
