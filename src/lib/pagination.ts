export const DEFAULT_PAGE_SIZE = 10;

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  skip: number;
};

export function parsePageParam(value: string | undefined): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return 1;
  return parsed;
}

export function getPaginationMeta(
  total: number,
  requestedPage: number,
  pageSize = DEFAULT_PAGE_SIZE,
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, requestedPage), totalPages);

  return {
    page,
    pageSize,
    total,
    totalPages,
    skip: (page - 1) * pageSize,
  };
}

export function buildListHref(
  pathname: string,
  params: Record<string, string | undefined>,
  page: number,
): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value && value !== "all") {
      searchParams.set(key, value);
    }
  }

  if (page > 1) {
    searchParams.set("page", String(page));
  }

  const query = searchParams.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function buildSuccessHref(
  pathname: string,
  params: Record<string, string | undefined>,
  success: string,
): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value && value !== "all") {
      searchParams.set(key, value);
    }
  }

  searchParams.set("succes", success);
  return `${pathname}?${searchParams.toString()}`;
}
