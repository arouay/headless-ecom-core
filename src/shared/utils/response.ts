import type { Response } from 'express';
import type { PaginatedResult } from '../types/common';

export function sendSuccess<T>(res: Response, data: T, statusCode = 200): void {
  res.status(statusCode).json({ data });
}

export function sendPaginated<T>(res: Response, result: PaginatedResult<T>): void {
  res.status(200).json(result);
}

export function sendCreated<T>(res: Response, data: T): void {
  res.status(201).json({ data });
}

export function sendNoContent(res: Response): void {
  res.status(204).send();
}

export function sendError(res: Response, statusCode: number, code: string, message: string, details?: unknown): void {
  const body: Record<string, unknown> = {
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };
  res.status(statusCode).json(body);
}
