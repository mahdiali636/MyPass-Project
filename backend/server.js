const express = require('express');
const cors = require('cors');
const path = require('path');
const DatabaseManager = require('./src/DatabaseManager');
const SessionManager = require('./src/SessionManager');
const PasswordBuilder = require('./src/PasswordBuilder');
const { NotificationManager, WeakPasswordObserver } = require('./src/NotificationManager');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend/public')));

const dbManager = new DatabaseManager();
const sessionManager = SessionManager.getInstance();
const notificationManager = new NotificationManager();
notificationManager.subscribe('weak_password', new WeakPasswordObserver());

function checkPasswordStrength(password) {
    const weaknesses = [];
    if (password.length < 8) weaknesses.push('too short');
    if (!password.match(/[a-z]/)) weaknesses.push('no lowercase');
    if (!password.match(/[A-Z]/)) weaknesses.push('no uppercase');
    if (!password.match(/[0-9]/)) weaknesses.push('no numbers');
    if (!password.match(/[^a-zA-Z0-9]/)) weaknesses.push('no symbols');
    return { isStrong: weaknesses.length === 0, weaknesses };
}

function authenticate(req, res, next) {
    const sessionId = req.headers.authorization;
    const session = sessionManager.getSession(sessionId);
    if (!session) return res.status(401).json({ error: 'Invalid session' });
    req.user = session.userData;
    req.sessionId = sessionId;
    next();
}

// Routes
app.post('/api/register', async (req, res) => {
    try {
        const { email, masterPassword, securityQuestions } = req.body;
        const strength = checkPasswordStrength(masterPassword);
        
        if (!strength.isStrong) {
            notificationManager.notify('weak_password', { email, weaknesses: strength.weaknesses });
            return res.status(400).json({ error: 'Weak password', weaknesses: strength.weaknesses });
        }

        const user = await dbManager.createUser(email, masterPassword, securityQuestions);
        res.json({ message: 'User created', user });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await dbManager.validateUser(email, password);
        if (user) {
            const sessionId = sessionManager.createSession(user.id, { id: user.id, email: user.email });
            res.json({ message: 'Login successful', sessionId, user: { id: user.id, email: user.email } });
        } else {
            res.status(401).json({ error: 'Invalid credentials' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Login failed' });
    }
});

app.post('/api/generate-password', (req, res) => {
    const { length = 16, uppercase = true, lowercase = true, numbers = true, symbols = true } = req.body;
    const password = new PasswordBuilder()
        .setLength(length).setUppercase(uppercase).setLowercase(lowercase)
        .setNumbers(numbers).setSymbols(symbols).build();
    res.json({ password });
});

app.get('/api/vault/items', authenticate, async (req, res) => {
    try {
        const items = await dbManager.getVaultItems(req.user.id);
        res.json({ items: items.map(item => ({ ...item, data: JSON.parse(item.data) })) });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch items' });
    }
});

app.post('/api/vault/items', authenticate, async (req, res) => {
    try {
        const { type, name, data } = req.body;
        const item = await dbManager.createVaultItem(req.user.id, type, name, data);
        res.json({ item });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create item' });
    }
});

app.delete('/api/vault/items/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await dbManager.deleteVaultItem(id, req.user.id);
        res.json({ message: 'Item deleted', changes: result.changes });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete item' });
    }
});

app.post('/api/logout', authenticate, (req, res) => {
    sessionManager.destroySession(req.sessionId);
    res.json({ message: 'Logged out' });
});

app.listen(PORT, () => {
    console.log(`MyPass server running on http://localhost:${PORT}`);
    console.log('Make sure to create: backend/data/ folder for database');
});