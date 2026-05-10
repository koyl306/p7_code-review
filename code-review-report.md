## [CRITICAL] Issue 1: SQL Injection in Query Construction

**Location**: row 8.

**Description**: User-controlled input is concatenated directly into the SQL query using string concatenation. This allows attackers to inject arbitrary SQL statements.

**AI Comment**: User-controlled input is concatenated directly into SQL. Risk: attackers can execute arbitrary SQL.

**My Assessment**: Agree. This is a critical security vulnerability because malicious input could modify or destroy database data.

**Fix Applied**: Yes

**Code Before:**

```js
var query = 'SELECT id, name, email, phone, address, created_at FROM users';
if (filter) query += ' WHERE ' + filter;
var users = await db.query(query);
```

**Code After:**

```js
let query = `
    SELECT
        id,
        name,
        email,
        phone,
        address,
        created_at
    FROM users
`;

const params = [];
const conditions = [];

if (filters.email) {
    params.push(filters.email);
    conditions.push(`email = $${params.length}`);
}

if (conditions.length > 0) {
    query += ` WHERE ${conditions.join(' AND ')}`;
}

const users = await db.query(query, params);
```

---

## [HIGH] Issue 2: CSV Injection Vulnerability

**Location**: row 14.

**Description**: Exported CSV fields are not sanitized. Spreadsheet applications may execute malicious formulas embedded in exported values.

**AI Comment**: If a value begins with =, +, -, or @, opening the CSV in Excel can execute formulas.

**My Assessment**: Agree. CSV injection can lead to command execution or data exfiltration when files are opened in Excel.

**Fix Applied**: Yes

**Code Before:**

```js
csv += u.id + ',' + u.name + ',' + u.email + ','
    + u.phone + ',' + u.address + ',' + u.created_at +
    '\n';
```

**Code After:**

```js
function sanitizeCsvField(value) {
    if (value == null) return '';

    let str = String(value);

    if (/^[=+\-@]/.test(str)) {
        str = "'" + str;
    }

    str = str.replace(/"/g, '""');

    return `"${str}"`;
}
```

---

## [HIGH] Issue 3: Improper CSV Escaping

**Location**: row 14.

**Description**: CSV values containing commas, quotes, or newlines are not escaped correctly, causing malformed exports.

**AI Comment**: Fields containing commas, quotes, or newlines will corrupt the CSV format.

**My Assessment**: Agree. This breaks compatibility with CSV parsers and spreadsheet applications.

**Fix Applied**: Yes

**Code Before:**

```js
csv += u.name + ',' + u.email;
```

**Code After:**

```js
const rows = users.rows.map(u => [
    sanitizeCsvField(u.id),
    sanitizeCsvField(u.name),
    sanitizeCsvField(u.email),
    sanitizeCsvField(u.phone),
    sanitizeCsvField(u.address),
    sanitizeCsvField(u.created_at)
].join(','));
```

---

## [HIGH] Issue 4: Unsafe Use of exec()

**Location**: row 23.

**Description**: The code uses `exec()` with a shell command string, which may allow command injection.

**AI Comment**: Multiple requests overwrite each other.

**My Assessment**: Agree. `exec()` invokes a shell and is unsafe when handling dynamic values.

**Fix Applied**: Yes

**Code Before:**

```js
exec('node generate-pdf.js /tmp/export.json /tmp/export.pdf');
```

**Code After:**

```js
await runProcess('node', [
    'generate-pdf.js',
    jsonPath,
    pdfPath
]);
```

---

## [HIGH] Issue 5: Shared Temporary File Paths

**Location**: row 21.

**Description**: Static filenames inside `/tmp` allow multiple exports to overwrite each other.

**AI Comment**: Two simultaneous exports can corrupt files because filenames are shared.

**My Assessment**: Agree. Concurrent requests may corrupt exports or leak user data.

**Fix Applied**: Yes

**Code Before:**

```js
fs.writeFileSync('/tmp/export.csv', csv);
return '/tmp/export.csv';
```

**Code After:**

```js
function generateTempFile(ext) {
    return path.join(
        os.tmpdir(),
        `export-${crypto.randomUUID()}.${ext}`
    );
}

const filePath = generateTempFile('csv');
```

---

## [MEDIUM] Issue 6: Async Race Condition in PDF Export

**Location**: row 23.

**Description**: The function returns before the PDF generation process finishes.

**AI Comment**: Using exec() with shell strings is dangerous.

**My Assessment**: Agree. Consumers may try to access a PDF file that does not exist yet.

**Fix Applied**: Yes

**Code Before:**

```js
exec('node generate-pdf.js ...');
return '/tmp/export.pdf';
```

**Code After:**

```js
await runProcess('node', [
    'generate-pdf.js',
    jsonPath,
    pdfPath
]);

return pdfPath;
```

---

## [MEDIUM] Issue 7: No Error Handling

**Location**: row 23.

**Description**: Database, filesystem, and child process failures are not caught.

**AI Comment**: This line contains malformed spacing/newlines:

**My Assessment**: Agree. Unhandled exceptions may crash the application.

**Fix Applied**: Yes

**Code Before:**

```js
var users = await db.query(query);
```

**Code After:**

```js
try {
    users = await db.query(query, params);
} catch (err) {
    throw new Error(`Database error: ${err.message}`);
}
```

---

## [LOW] Issue 8: Blocking File Operations

**Location**: row 19.

**Description**: `writeFileSync()` blocks the Node.js event loop.

**AI Comment**: The function returns before PDF generation finishes:

**My Assessment**: Agree. Synchronous filesystem operations reduce scalability under load.

**Fix Applied**: Yes

**Code Before:**

```js
fs.writeFileSync('/tmp/export.csv', csv);
```

**Code After:**

```js
await fs.writeFile(filePath, csv, 'utf8');
```

---

## [LOW] Issue 9: Deprecated var Usage

**Location**: row 2.

**Description**: The code uses `var` instead of `const` and `let`.

**AI Comment**: Any DB/file/process failure crashes the function.

**My Assessment**: Agree. `var` introduces function-scoped behavior and weakens maintainability.

**Fix Applied**: Yes

**Code Before:**

```js
var db = require('./db');
var fs = require('fs');
var exec = require('child_process').exec;
```

**Code After:**

```js
const db = require('./db');
const fs = require('fs/promises');
const { spawn } = require('child_process');
```

---

## [MEDIUM] Issue 10: Missing Input Validation

**Location**: row 10.

**Description**: The `format` argument is not validated before use.

**AI Comment**: Using var causes scope problems and weak maintainability.

**My Assessment**: Agree. Invalid input may produce undefined behavior.

**Fix Applied**: Yes

**Code Before:**

```js
if (format == 'csv') {
```

**Code After:**

```js
const allowedFormats = ['csv', 'pdf', 'excel'];

if (!allowedFormats.includes(format)) {
    throw new Error('Invalid export format');
}
```

---

## [LOW] Issue 11: Broken Command String Formatting

**Location**: row 10.

**Description**: The PDF generation command contains malformed whitespace and line breaks.

**AI Comment**: Unexpected values are silently ignored.

**My Assessment**: Agree. The command may fail to execute correctly.

**Fix Applied**: Yes

**Code Before:**

```js
exec('node generate-pdf.js /tmp/export.json
    / tmp /export.pdf');
```

**Code After:**

```js
await runProcess('node', [
    'generate-pdf.js',
    jsonPath,
    pdfPath
]);
```

---

## [LOW] Issue 12: Unimplemented Excel Export

**Location**: row 26.

**Description**: The Excel export branch exists but contains no implementation.

**AI Comment**: The function advertises Excel export but does nothing.

**My Assessment**: Agree. The API advertises unsupported functionality.

**Fix Applied**: Partially

**Code Before:**

```js
} else if (format == 'excel') {
    // TODO: implement excel export
}
```

**Code After:**

```js
if (format === 'excel') {
    throw new Error('Excel export not implemented yet');
}
```

---

## [MEDIUM] Issue 13: Lack of Separation of Concerns

**Location**: row 5.

**Description**: Querying, formatting, process management, and file handling are mixed in one large function.

**AI Comment**: Exports phone/address/email without authorization checks.

**My Assessment**: Agree. This reduces maintainability and testability.

**Fix Applied**: Yes

**Code Before:**

```js
async function exportUsers(format, filter) {
    // all logic combined here
}
```

**Code After:**

```js
function sanitizeCsvField(value) { ... }

function generateTempFile(ext) { ... }

function runProcess(command, args) { ... }

async function exportUsers(format, filters = {}) {
    // orchestrates helpers
}
```

---

## [LOW] Issue 14: No Temporary File Cleanup

**Location**: row 18.

**Description**: Export files remain in the temp directory indefinitely.

**AI Comment**: Blocks the event loop.

**My Assessment**: Agree. This can waste disk space over time.

**Fix Applied**: No

**Code Before:**

```js
return '/tmp/export.csv';
```

**Code After:**

```js
// No cleanup implemented yet
return filePath;
```

---

## [MEDIUM] Issue 15: Sensitive Data Export Without Authorization

**Location**: row 6.

**Description**: Personally identifiable information such as email, phone, and address are exported without permission checks.

**AI Comment**: Temporary files accumulate indefinitely.

**My Assessment**: Agree. Exporting sensitive data should require authorization validation.

**Fix Applied**: No

**Code Before:**

```js
SELECT id, name, email, phone, address, created_at FROM users
```

**Code After:**

```js
// Authorization layer not implemented yet
```
