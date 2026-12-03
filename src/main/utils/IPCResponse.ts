export type IPCResponse<T> =
    | {
          success: true;
          data?: T;
      }
    | {
          success: false;
          error: {
              code: string;
              message: string;
          };
      };

export enum IPCErrorCode {
    DATABASE_ERROR = "DATABASE_ERROR",
    VALIDATION_ERROR = "VALIDATION_ERROR",
    NOT_FOUND = "NOT_FOUND",
    DUPLICATE_ENTRY = "DUPLICATE_ENTRY",
    UNKNOWN_ERROR = "UNKNOWN_ERROR",
}
