class SensitiveData {
    constructor(data) { this.data = data; }
    getData() { return this.data; }
}

class DataMaskingProxy {
    constructor(realSubject, maskCharacter = '•') {
        this.realSubject = realSubject;
        this.maskCharacter = maskCharacter;
        this.isUnmasked = false;
    }

    getData() {
        return this.isUnmasked ? this.realSubject.getData() : this.maskCharacter.repeat(this.realSubject.getData().length);
    }

    unmask() { this.isUnmasked = true; return this.getData(); }
    mask() { this.isUnmasked = false; return this.getData(); }
    toggleMask() { this.isUnmasked = !this.isUnmasked; return this.getData(); }
}

module.exports = { SensitiveData, DataMaskingProxy };