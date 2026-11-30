import { api } from './client';
import { PublicCustomerLookup } from '../types';
import { digitsOnly } from '../utils/formatters';

export async function lookupCustomerOrders(rawQuery: string): Promise<PublicCustomerLookup> {
  const normalized = digitsOnly(rawQuery);
  const { data } = await api.get<PublicCustomerLookup>('/public/orders', {
    params: { query: normalized },
  });
  return data;
}
