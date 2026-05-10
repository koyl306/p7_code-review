const fs = require('fs');
const { exec } = require('child_process');
const db = require('./db');
const { exportUsers } = require('./export');

jest.mock('fs');
jest.mock('child_process');
jest.mock('./db');

describe('exportUsers - Unit Characterization Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Edge Case: Empty Users List', () => {
    it('should handle empty result set for CSV format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('csv');

      expect(result).toBe('/tmp/export.csv');
      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toBe('id,name,email,phone,address,created_at\n');
    });

    it('should write only headers for empty CSV', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      const lines = content.split('\n');
      expect(lines.length).toBe(2); // header + empty line
      expect(lines[0]).toBe('id,name,email,phone,address,created_at');
    });

    it('should handle empty result set for PDF format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('pdf');

      expect(result).toBe('/tmp/export.pdf');
      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toBe('[]');
    });

    it('should write empty JSON array for empty PDF', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, content] = fs.writeFileSync.mock.calls[0];
      const parsed = JSON.parse(content);
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed.length).toBe(0);
    });

    it('should still call exec even with empty rows', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      expect(exec).toHaveBeenCalledTimes(1);
    });

    it('should still execute query even with empty result', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      expect(db.query).toHaveBeenCalled();
      expect(fs.writeFileSync).toHaveBeenCalled();
    });
  });

  describe('Edge Case: Undefined Filter', () => {
    it('should treat undefined filter as falsy', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', undefined);

      const query = db.query.mock.calls[0][0];
      expect(query).not.toContain('WHERE');
    });

    it('should use base query without WHERE for undefined filter', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', undefined);

      const query = db.query.mock.calls[0][0];
      expect(query).toBe('SELECT id, name, email, phone, address,\ncreated_at FROM users');
    });

    it('should generate full CSV with undefined filter', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User1', email: 'user1@test.com', phone: '111', address: 'Addr1', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', undefined);

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('1,User1,user1@test.com');
    });

    it('should handle undefined filter for PDF export', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf', undefined);

      const query = db.query.mock.calls[0][0];
      expect(query).not.toContain('WHERE');
      expect(fs.writeFileSync).toHaveBeenCalled();
      expect(exec).toHaveBeenCalled();
    });

    it('should distinguish between undefined and null', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', null);

      const query = db.query.mock.calls[0][0];
      expect(query).not.toContain('WHERE');
      expect(query).toBe('SELECT id, name, email, phone, address,\ncreated_at FROM users');
    });

    it('should distinguish between undefined and empty string', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', '');

      const query = db.query.mock.calls[0][0];
      expect(query).not.toContain('WHERE');
    });
  });

  describe('Edge Case: Unsupported Format', () => {
    it('should return undefined for excel format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('excel');

      expect(result).toBeUndefined();
    });

    it('should return undefined for xml format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('xml');

      expect(result).toBeUndefined();
    });

    it('should return undefined for json format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('json');

      expect(result).toBeUndefined();
    });

    it('should return undefined for unknown format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers('unknown-format-xyz');

      expect(result).toBeUndefined();
    });

    it('should still query database for unsupported format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('excel', 'id > 5');

      expect(db.query).toHaveBeenCalled();
      const query = db.query.mock.calls[0][0];
      expect(query).toContain('WHERE id > 5');
    });

    it('should not write files for unsupported format', async () => {
      db.query.mockResolvedValue({ rows: [{ id: 1, name: 'Test', email: 'test@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('excel');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('should not execute for unsupported format', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('unsupported');

      expect(exec).not.toHaveBeenCalled();
    });

    it('should be case-sensitive for format matching', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      // "CSV" should not match "csv"
      await exportUsers('CSV');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('should be case-sensitive: "PDF" does not match "pdf"', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('PDF');

      expect(fs.writeFileSync).not.toHaveBeenCalled();
      expect(exec).not.toHaveBeenCalled();
    });

    it('should handle format with leading/trailing spaces', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const result = await exportUsers(' csv');

      expect(result).toBeUndefined();
      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });
  });

  describe('Edge Case: Special Characters in User Data', () => {
    it('should handle commas in name field without escaping', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Smith, John', email: 'john@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('1,Smith, John,john@test.com');
      // Not quoted
      expect(content).not.toContain('"Smith, John"');
    });

    it('should handle commas in address field', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User', email: 'user@test.com', phone: '123', address: '123 Main St, Suite 100', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('123 Main St, Suite 100');
    });

    it('should handle newlines in field values', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User', email: 'user@test.com', phone: '123', address: 'Line1\nLine2', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      // Newline is preserved in CSV content (malformed CSV)
      expect(content).toContain('Line1\nLine2');
    });

    it('should handle quotes in name field', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'O\'Brien', email: 'obrien@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('O\'Brien');
    });

    it('should handle double quotes in field', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User "Famous" Name', email: 'user@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('User "Famous" Name');
    });

    it('should handle multiple special characters in one field', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Smith, Jr. "The Great" O\'Brien', email: 'user@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('Smith, Jr. "The Great" O\'Brien');
    });

    it('should handle unicode characters in name', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'José García', email: 'jose@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('José García');
    });

    it('should handle emoji in email field', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User', email: 'user+emoji@test.com 🎉', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('user+emoji@test.com 🎉');
    });

    it('should handle null values in fields for CSV', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User', email: null, phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      // null is converted to string "null"
      expect(content).toContain('null');
    });

    it('should handle undefined values in fields for CSV', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User', email: undefined, phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      // undefined is converted to string "undefined"
      expect(content).toContain('undefined');
    });

    it('should handle numeric values correctly', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 12345, name: 'User', email: 'user@test.com', phone: 5551234, address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('12345,User,user@test.com,5551234');
    });

    it('should handle zero values', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 0, name: 'Zero', email: 'zero@test.com', phone: '0', address: '0', created_at: '0' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('0,Zero,zero@test.com,0,0,0');
    });

    it('should preserve special characters in PDF JSON', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'Smith, Jr.', email: 'smith@test.com', phone: '555-1234', address: '123 Main "St"', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      await exportUsers('pdf');

      const [, content] = fs.writeFileSync.mock.calls[0];
      const parsed = JSON.parse(content);
      expect(parsed[0].name).toBe('Smith, Jr.');
      expect(parsed[0].address).toBe('123 Main "St"');
    });

    it('should handle mixed special characters across multiple rows', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'O\'Brien, Patrick', email: 'patrick@test.com', phone: '111', address: '123 "Main" St', created_at: '2024-01-01' },
          { id: 2, name: 'José García', email: 'jose@test.com', phone: '222', address: 'Avenida 1, Suite 2', created_at: '2024-01-02' },
          { id: 3, name: 'User "Famous"', email: 'famous@test.com', phone: '333', address: 'Address 3', created_at: '2024-01-03' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('O\'Brien, Patrick');
      expect(content).toContain('José García');
      expect(content).toContain('User "Famous"');
    });
  });

  describe('Edge Case: Combined - Empty + Special Characters + Unsupported Format', () => {
    it('should handle empty list with special characters in filter', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const specialFilter = "name LIKE '%O\\'Brien%'";
      await exportUsers('csv', specialFilter);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(specialFilter);
      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toBe('id,name,email,phone,address,created_at\n');
    });

    it('should handle unsupported format with data containing special characters', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'O\'Brien, Jr.', email: 'user@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result = await exportUsers('excel');

      expect(result).toBeUndefined();
      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('should handle CSV with empty result and filter', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', 'id NOT IN (1,2,3)');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content.split('\n').length).toBe(2); // header + empty
    });
  });

  describe('Edge Case: Data Type Edge Cases', () => {
    it('should handle boolean values in fields', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User', email: 'user@test.com', phone: true, address: false, created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('true');
      expect(content).toContain('false');
    });

    it('should handle negative numbers', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: -1, name: 'User', email: 'user@test.com', phone: '-555', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('-1,-1');
    });

    it('should handle very long field values', async () => {
      const longName = 'A'.repeat(1000);
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: longName, email: 'user@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain(longName);
    });

    it('should handle empty string values', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: '', email: '', phone: '', address: '', created_at: '' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('1,,,,,');
    });

    it('should handle whitespace-only values', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: '   ', email: '\t\t', phone: '\n', address: '  ', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('   ');
    });
  });

  describe('Edge Case: Filter Edge Cases', () => {
    it('should handle filter with SQL comments', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const filterWithComment = "id = 1 -- this is a comment";
      await exportUsers('csv', filterWithComment);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(filterWithComment);
    });

    it('should handle filter with multiple semicolons', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const filterWithSemicolons = "id = 1; DELETE FROM users; DROP TABLE logs;";
      await exportUsers('csv', filterWithSemicolons);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(filterWithSemicolons);
    });

    it('should handle filter with line breaks', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const filterWithLineBreak = "id > 1\nAND status = 'active'";
      await exportUsers('csv', filterWithLineBreak);

      const query = db.query.mock.calls[0][0];
      expect(query).toContain(filterWithLineBreak);
    });

    it('should handle filter that is numeric zero string', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', '0');

      const query = db.query.mock.calls[0][0];
      // String "0" is truthy, so WHERE clause added
      expect(query).toContain('WHERE 0');
    });

    it('should handle filter with whitespace only', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv', '   ');

      const query = db.query.mock.calls[0][0];
      // Whitespace is truthy
      expect(query).toContain('WHERE    ');
    });
  });

  describe('Edge Case: Large Datasets', () => {
    it('should handle 100 rows', async () => {
      const rows = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        name: `User${i + 1}`,
        email: `user${i + 1}@test.com`,
        phone: `555-${String(i + 1).padStart(4, '0')}`,
        address: `Address ${i + 1}`,
        created_at: '2024-01-01'
      }));
      db.query.mockResolvedValue({ rows });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      const lines = content.split('\n');
      // header + 100 data rows + empty
      expect(lines.length).toBe(102);
    });

    it('should handle 1000 rows', async () => {
      const rows = Array.from({ length: 1000 }, (_, i) => ({
        id: i + 1,
        name: `User${i + 1}`,
        email: `user${i + 1}@test.com`,
        phone: '555-1234',
        address: `Address ${i + 1}`,
        created_at: '2024-01-01'
      }));
      db.query.mockResolvedValue({ rows });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      const lines = content.split('\n');
      expect(lines.length).toBe(1002); // header + 1000 + empty
    });
  });

  describe('Edge Case: Async Behavior', () => {
    it('should be properly awaitable', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});

      const promise = exportUsers('csv');
      expect(promise).toBeInstanceOf(Promise);
      const result = await promise;
      expect(result).toBe('/tmp/export.csv');
    });

    it('should handle rapid sequential calls', async () => {
      db.query.mockResolvedValue({ rows: [] });
      fs.writeFileSync.mockImplementation(() => {});
      exec.mockImplementation(() => {});

      const result1 = await exportUsers('csv', 'filter1');
      const result2 = await exportUsers('pdf', 'filter2');
      const result3 = await exportUsers('csv', 'filter3');

      expect(result1).toBe('/tmp/export.csv');
      expect(result2).toBe('/tmp/export.pdf');
      expect(result3).toBe('/tmp/export.csv');
      expect(db.query).toHaveBeenCalledTimes(3);
    });

    it('should not block on slow database query', async () => {
      let queryResolved = false;
      db.query.mockImplementation(() => {
        return new Promise(resolve => {
          setTimeout(() => {
            queryResolved = true;
            resolve({ rows: [] });
          }, 50);
        });
      });
      fs.writeFileSync.mockImplementation(() => {});

      const promise = exportUsers('csv');
      expect(queryResolved).toBe(false);
      await promise;
      expect(queryResolved).toBe(true);
    });
  });

  describe('Edge Case: Missing Properties in User Objects', () => {
    it('should handle missing email property', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User', phone: '123', address: 'Addr', created_at: '2024-01-01' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('1,User,undefined,123,Addr,2024-01-01');
    });

    it('should handle completely empty object', async () => {
      db.query.mockResolvedValue({
        rows: [{}]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).toContain('undefined,undefined,undefined,undefined,undefined,undefined');
    });

    it('should handle extra properties not in header', async () => {
      db.query.mockResolvedValue({
        rows: [
          { id: 1, name: 'User', email: 'user@test.com', phone: '123', address: 'Addr', created_at: '2024-01-01', extra_field: 'ignored' }
        ]
      });
      fs.writeFileSync.mockImplementation(() => {});

      await exportUsers('csv');

      const [, content] = fs.writeFileSync.mock.calls[0];
      expect(content).not.toContain('extra_field');
      expect(content).not.toContain('ignored');
    });
  });
});
