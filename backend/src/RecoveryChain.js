class RecoveryHandler {
    setNext(handler) { this.nextHandler = handler; return handler; }
    handle(request) { return this.nextHandler ? this.nextHandler.handle(request) : { success: true }; }
}

class SecurityQuestionHandler extends RecoveryHandler {
    constructor(question, expectedAnswer) {
        super();
        this.question = question;
        this.expectedAnswer = expectedAnswer.toLowerCase();
    }

    handle(request) {
        const userAnswer = request.answers[this.question];
        if (!userAnswer || userAnswer.toLowerCase() !== this.expectedAnswer) {
            return { success: false, error: `Incorrect answer for: ${this.question}` };
        }
        return super.handle(request);
    }
}

class RecoveryManager {
    constructor() { this.handlerChain = null; }

    setupChain(securityQuestions) {
        let handler = null;
        securityQuestions.forEach(q => {
            const newHandler = new SecurityQuestionHandler(q.question, q.answer);
            if (!this.handlerChain) this.handlerChain = handler = newHandler;
            else handler = handler.setNext(newHandler);
        });
        return this;
    }

    processRecovery(answers) {
        return this.handlerChain ? this.handlerChain.handle({ answers }) : { success: false, error: 'No recovery chain' };
    }
}

module.exports = RecoveryManager;