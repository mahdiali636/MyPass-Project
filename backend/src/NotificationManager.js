class NotificationManager {
    constructor() { this.observers = new Map(); }

    subscribe(eventType, observer) {
        if (!this.observers.has(eventType)) this.observers.set(eventType, []);
        this.observers.get(eventType).push(observer);
    }

    notify(eventType, data) {
        const observers = this.observers.get(eventType);
        if (observers) observers.forEach(observer => observer.update(data));
    }
}

class WeakPasswordObserver {
    update(data) {
        console.log(`Weak password warning for: ${data.email} - Issues: ${data.weaknesses.join(', ')}`);
    }
}

module.exports = { NotificationManager, WeakPasswordObserver };