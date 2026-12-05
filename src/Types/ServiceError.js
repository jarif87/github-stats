import { EServiceKindError } from "./EServiceKindError.js";
export class ServiceError extends Error {
    constructor(message, kind) {
        super(message);
        this.message = message;
        this.name = "ServiceError";
        this.cause = kind;
    }
    get code() {
        switch (this.cause) {
            case EServiceKindError.RATE_LIMIT:
                return 419;
            case EServiceKindError.NOT_FOUND:
                return 404;
            case EServiceKindError.UPSTREAM:
                return 502;
            default:
                return 400;
        }
    }
}
