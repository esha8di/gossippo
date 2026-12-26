import httpStatus from "http-status";
import { Prisma } from "../../generated/prisma/client";

type TPrismaErrorResult = {
    statusCode: number;
    message: string;
};

// Which field broke a unique rule. The Postgres adapter gives the index name,
// for example "users_email_key" (table_field_key), so take the field out of it.
const getUniqueField = (err: Prisma.PrismaClientKnownRequestError): string | undefined => {
    const cause = (err.meta as any)?.driverAdapterError?.cause;
    const index = cause?.constraint?.index;
    const prefix = `${cause?.table}_`;

    if (typeof index === "string" && index.startsWith(prefix) && index.endsWith("_key")) {
        return index.slice(prefix.length, -"_key".length);
    }
    return cause?.constraint?.fields?.join(", ");
};

// PrismaClientKnownRequestError: the database refused the query, `code` says why
const handleKnownError = (err: Prisma.PrismaClientKnownRequestError): TPrismaErrorResult => {
    switch (err.code) {
        case "P2000":
            return { statusCode: httpStatus.BAD_REQUEST, message: "One of the values is too long" };
        case "P2002": {
            const field = getUniqueField(err);
            return {
                statusCode: httpStatus.CONFLICT,
                message: field ? `This ${field} is already in use` : "This record already exists",
            };
        }
        case "P2003":
            return { statusCode: httpStatus.BAD_REQUEST, message: "A related record does not exist or is still in use" };
        case "P2025":
            return { statusCode: httpStatus.NOT_FOUND, message: "Record not found" };
        case "P1001": // cannot reach the database
        case "P1002": // database timed out
        case "P2024": // no free connection
            return { statusCode: httpStatus.SERVICE_UNAVAILABLE, message: "Database is not available. Please try again later" };
        default:
            return { statusCode: httpStatus.INTERNAL_SERVER_ERROR, message: "Something went wrong with the database" };
    }
};

// PrismaClientValidationError: a field is missing or has the wrong type
const handleValidationError = (err: Prisma.PrismaClientValidationError): TPrismaErrorResult => {
    const missing =
        err.message.match(/Argument `(\w+)` is missing/)?.[1] ??
        err.message.match(/^\s*(\w+): undefined/m)?.[1];
    const invalid =
        err.message.match(/Argument `(\w+)`: Invalid value/)?.[1] ??
        err.message.match(/Invalid value for argument `(\w+)`/)?.[1];

    let message = "Invalid data. Please check the fields you sent";
    if (missing) message = `${missing} is required`;
    else if (invalid) message = `Invalid value for ${invalid}`;

    return { statusCode: httpStatus.BAD_REQUEST, message };
};

// Returns our own status code and message, or null if it is not a Prisma error
export const handlePrismaError = (err: unknown): TPrismaErrorResult | null => {
    if (err instanceof Prisma.PrismaClientValidationError) {
        return handleValidationError(err);
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        return handleKnownError(err);
    }
    if (err instanceof Prisma.PrismaClientInitializationError) {
        return { statusCode: httpStatus.SERVICE_UNAVAILABLE, message: "Database is not available. Please try again later" };
    }
    if (
        err instanceof Prisma.PrismaClientUnknownRequestError ||
        err instanceof Prisma.PrismaClientRustPanicError
    ) {
        return { statusCode: httpStatus.INTERNAL_SERVER_ERROR, message: "Something went wrong with the database" };
    }
    return null;
};
