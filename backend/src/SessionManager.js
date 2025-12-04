class SessionManager {
    constructor() {
        if (SessionManager.instance) return SessionManager.instance;
        
        this.activeSessions = new Map();
        this.inactivityTimeout = 5 * 60 * 1000; 
        SessionManager.instance = this;
    }

    static getInstance() {
        if (!SessionManager.instance) SessionManager.instance = new SessionManager();
        return SessionManager.instance;
    }

    createSession(userId, userData) {
        const sessionId = Math.random().toString(36).substring(2);
        const session = {
            id: sessionId,
            userId,
            userData,
            lastActivity: Date.now(),
            timeout: setTimeout(() => this.destroySession(sessionId), this.inactivityTimeout)
        };
        this.activeSessions.set(sessionId, session);
        return sessionId;
    }

    getSession(sessionId) {
        const session = this.activeSessions.get(sessionId);
        if (session) {
            session.lastActivity = Date.now();
            clearTimeout(session.timeout);
            session.timeout = setTimeout(() => this.destroySession(sessionId), this.inactivityTimeout);
        }
        return session;
    }

    destroySession(sessionId) {
        const session = this.activeSessions.get(sessionId);
        if (session) {
            clearTimeout(session.timeout);
            this.activeSessions.delete(sessionId);
        }
    }
}

module.exports = SessionManager;