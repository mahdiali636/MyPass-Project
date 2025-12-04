class PasswordBuilder {
    constructor() { this.reset(); }

    reset() {
        this.password = '';
        this.requirements = { length: 16, uppercase: true, lowercase: true, numbers: true, symbols: true };
    }

    setLength(length) { this.requirements.length = length; return this; }
    setUppercase(include) { this.requirements.uppercase = include; return this; }
    setLowercase(include) { this.requirements.lowercase = include; return this; }
    setNumbers(include) { this.requirements.numbers = include; return this; }
    setSymbols(include) { this.requirements.symbols = include; return this; }

    build() {
        const chars = {
            uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            lowercase: 'abcdefghijklmnopqrstuvwxyz',
            numbers: '0123456789',
            symbols: '!@#$%^&*'
        };

        let characterPool = '';
        let password = '';

        Object.keys(chars).forEach(type => {
            if (this.requirements[type]) {
                characterPool += chars[type];
                password += chars[type][Math.floor(Math.random() * chars[type].length)];
            }
        });

        const remainingLength = this.requirements.length - password.length;
        for (let i = 0; i < remainingLength; i++) {
            password += characterPool[Math.floor(Math.random() * characterPool.length)];
        }

        this.password = password.split('').sort(() => Math.random() - 0.5).join('');
        return this.password;
    }
}

module.exports = PasswordBuilder;