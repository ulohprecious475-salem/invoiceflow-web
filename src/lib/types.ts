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

export type LineItem = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: string;
  taxRate: string;
  lineTotal: string;
};

export type StatusHistoryEntry = {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  reason: string | null;
  changedBy: string | null;
  createdAt: string;
};

export type Payment = {
  id: string;
  amount: string;
  currency: string;
  status: string;
  providerReference: string | null;
  createdAt: string;
};

export type InvoiceDetail = Invoice & {
  lineItems: LineItem[];
  payments: Payment[];
  statusHistory: StatusHistoryEntry[];
};

export type Account = {
  id: string;
  businessId: string | null;
  name: string;
  type: string;
  currency: string;
  balance: string;
};

export type Business = {
  id: string;
  name: string;
  defaultCurrency: string;
};