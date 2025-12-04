const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');

class DatabaseManager {
    constructor() {
        this.db = null;
        this.init();
    }

    init() {
        const dbPath = path.join(__dirname, '..', 'data', 'mypass.db');
        this.db = new sqlite3.Database(dbPath, (err) => {
            if (err) console.error('Database error:', err);
            else this.createTables();
        });
    }

    createTables() {
        this.db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                master_password_hash TEXT NOT NULL,
                security_questions TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        this.db.run(`
            CREATE TABLE IF NOT EXISTS vault_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                type TEXT NOT NULL,
                name TEXT NOT NULL,
                data TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        `);
    }

    async createUser(email, masterPassword, securityQuestions) {
        return new Promise((resolve, reject) => {
            const passwordHash = bcrypt.hashSync(masterPassword, 12);
            const questionsJson = JSON.stringify(securityQuestions);

            this.db.run(
                `INSERT INTO users (email, master_password_hash, security_questions) VALUES (?, ?, ?)`,
                [email, passwordHash, questionsJson],
                function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID, email });
                }
            );
        });
    }

    async validateUser(email, password) {
        return new Promise((resolve, reject) => {
            this.db.get(
                `SELECT * FROM users WHERE email = ?`,
                [email],
                (err, row) => {
                    if (err) reject(err);
                    else if (!row) resolve(null);
                    else {
                        const isValid = bcrypt.compareSync(password, row.master_password_hash);
                        resolve(isValid ? row : null);
                    }
                }
            );
        });
    }

    async getVaultItems(userId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                `SELECT * FROM vault_items WHERE user_id = ? ORDER BY updated_at DESC`,
                [userId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows || []);
                }
            );
        });
    }

    async createVaultItem(userId, type, name, data) {
        return new Promise((resolve, reject) => {
            const dataJson = JSON.stringify(data);
            this.db.run(
                `INSERT INTO vault_items (user_id, type, name, data) VALUES (?, ?, ?, ?)`,
                [userId, type, name, dataJson],
                function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID, type, name, data });
                }
            );
        });
    }

    async updateVaultItem(itemId, userId, updates) {
        return new Promise((resolve, reject) => {
            const dataJson = JSON.stringify(updates.data);
            this.db.run(
                `UPDATE vault_items SET name = ?, data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?`,
                [updates.name, dataJson, itemId, userId],
                function(err) {
                    if (err) reject(err);
                    else resolve({ changes: this.changes });
                }
            );
        });
    }

    async deleteVaultItem(itemId, userId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                `DELETE FROM vault_items WHERE id = ? AND user_id = ?`,
                [itemId, userId],
                function(err) {
                    if (err) reject(err);
                    else resolve({ changes: this.changes });
                }
            );
        });
    }
}

module.exports = DatabaseManager;