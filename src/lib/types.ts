export type Invoice = {
  id: string;
  businessId: string;
  invoiceNumber: string;
  status: string;
  currency: string;
  subtotal: string;
  taxTotal: string;
  totalAmount: string;
  dueDate: string;
  issuedAt: string | null;
  nrsReference: string | null;
  createdAt: string;
  business?: { id: string; name: string };
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type Paginated<T> = {
  data: T[];
  pagination: Pagination;
};