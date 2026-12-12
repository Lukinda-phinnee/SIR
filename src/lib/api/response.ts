import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "DATABASE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export function apiSuccess<T>(
  data: T,
  init?: ResponseInit,
): NextResponse<{ data: T }> {
  return NextResponse.json({ data }, init);
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number,
): NextResponse<{ error: { code: ApiErrorCode; message: string } }> {
  return NextResponse.json(
    { error: { code, message } },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
