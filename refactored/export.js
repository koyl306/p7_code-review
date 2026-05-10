// export.js
// Secure export service for user reports

const db = require('./db');

const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const { spawn } = require('child_process');

// =====================================================
// Constants
// =====================================================

const ALLOWED_FORMATS = ['csv', 'pdf', 'excel'];

const EXPORT_COLUMNS = [
    'id',
    'name',
    'email',
    'phone',
    'address',
    'created_at'
];

// =====================================================
// Utility Functions
// =====================================================

function validateFormat(format) {
    if (!ALLOWED_FORMATS.includes(format)) {
        throw new Error(`Unsupported export format: ${format}`);
    }
}

function validatePermissions(currentUser) {
    if (!currentUser || currentUser.role !== 'admin') {
        throw new Error('Unauthorized export attempt');
    }
}

function generateTempFile(extension) {
    return path.join(
        os.tmpdir(),
        `export-${crypto.randomUUID()}.${extension}`
    );
}

function sanitizeCsvField(value) {
    if (value === null || value === undefined) {
        return '""';
    }

    let str = String(value);

    // Prevent CSV injection attacks
    if (/^[=+\-@]/.test(str)) {
        str = `'${str}`;
    }

    // Escape quotes
    str = str.replace(/"/g, '""');

    return `"${str}"`;
}

async function cleanupFile(filePath) {
    try {
        await fs.unlink(filePath);
    } catch (err) {
        // Ignore cleanup failures
    }
}

function runProcess(command, args) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            shell: false,
            stdio: 'inherit'
        });

        child.on('error', reject);

        child.on('close', code => {
            if (code !== 0) {
                reject(
                    new Error(
                        `Process exited with code ${code}`
                    )
                );
            } else {
                resolve();
            }
        });
    });
}

// =====================================================
// Query Builder
// =====================================================

function buildUserQuery(filters = {}) {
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

    const conditions = [];
    const params = [];

    if (filters.email) {
        params.push(filters.email);
        conditions.push(`email = $${params.length}`);
    }

    if (filters.name) {
        params.push(`%${filters.name}%`);
        conditions.push(`name ILIKE $${params.length}`);
    }

    if (filters.createdAfter) {
        params.push(filters.createdAfter);
        conditions.push(
            `created_at >= $${params.length}`
        );
    }

    if (conditions.length > 0) {
        query += `
            WHERE ${conditions.join(' AND ')}
        `;
    }

    query += `
        ORDER BY created_at DESC
    `;

    return { query, params };
}

// =====================================================
// CSV Export
// =====================================================

async function exportCsv(rows) {
    const filePath = generateTempFile('csv');

    const header = EXPORT_COLUMNS.join(',');

    const body = rows.map(row => {
        return EXPORT_COLUMNS.map(column => {
            return sanitizeCsvField(row[column]);
        }).join(',');
    });

    const csv = [header, ...body].join('\n');

    await fs.writeFile(filePath, csv, {
        encoding: 'utf8'
    });

    return filePath;
}

// =====================================================
// PDF Export
// =====================================================

async function exportPdf(rows) {
    const jsonPath = generateTempFile('json');
    const pdfPath = generateTempFile('pdf');

    try {
        await fs.writeFile(
            jsonPath,
            JSON.stringify(rows, null, 2),
            {
                encoding: 'utf8'
            }
        );

        await runProcess('node', [
            'generate-pdf.js',
            jsonPath,
            pdfPath
        ]);

        return pdfPath;
    } finally {
        await cleanupFile(jsonPath);
    }
}

// =====================================================
// Excel Export
// =====================================================

async function exportExcel(rows) {
    // Placeholder until real XLSX generation is implemented

    throw new Error(
        'Excel export is not implemented yet'
    );
}

// =====================================================
// Main Export Service
// =====================================================

async function exportUsers({
    format,
    filters = {},
    currentUser
}) {
    validatePermissions(currentUser);

    validateFormat(format);

    const { query, params } =
        buildUserQuery(filters);

    let result;

    try {
        result = await db.query(query, params);
    } catch (err) {
        throw new Error(
            `Database query failed: ${err.message}`
        );
    }

    const rows = result.rows || [];

    switch (format) {
        case 'csv':
            return await exportCsv(rows);

        case 'pdf':
            return await exportPdf(rows);

        case 'excel':
            return await exportExcel(rows);

        default:
            throw new Error(
                `Unhandled format: ${format}`
            );
    }
}

module.exports = {
    exportUsers
};