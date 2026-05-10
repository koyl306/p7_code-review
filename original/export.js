// export.js — exports reports to various formats
var db = require('./db');
var fs = require('fs');
var exec = require('child_process').exec;
async function exportUsers(format, filter) {
    var query = 'SELECT id, name, email, phone, address,
created_at FROM users';
    if (filter) query += ' WHERE ' + filter;
    var users = await db.query(query);
    if (format == 'csv') {
        var csv =
            'id,name,email,phone,address,created_at\n';
        for (var u of users.rows) {
            csv += u.id + ',' + u.name + ',' + u.email + ','
                + u.phone + ',' + u.address + ',' + u.created_at +
                '\n';
        }
        fs.writeFileSync('/tmp/export.csv', csv);
        return '/tmp/export.csv';
    } else if (format == 'pdf') {
        fs.writeFileSync('/tmp/export.json',
            JSON.stringify(users.rows));
        exec('node generate-pdf.js /tmp/export.json
            / tmp /export.pdf');
return '/tmp/export.pdf';
    } else if (format == 'excel') {
        // TODO: implement excel export
    }
}
module.exports = { exportUsers };