export interface PickedContact {
  fullName: string;
  phone: string;
}

interface ContactPickerItem {
  name?: string[];
  tel?: string[];
}

interface NavigatorWithContacts extends Navigator {
  contacts?: {
    select: (
      properties: Array<'name' | 'tel'>,
      options?: { multiple?: boolean }
    ) => Promise<ContactPickerItem[]>;
  };
}

export function isContactPickerSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithContacts;
  return Boolean(nav.contacts && typeof nav.contacts.select === 'function');
}

export async function pickPhoneContacts(multiple = true): Promise<PickedContact[]> {
  const nav = navigator as NavigatorWithContacts;
  if (!nav.contacts?.select) {
    throw new Error('Seleção direta de contatos não é suportada neste navegador.');
  }

  const selected = await nav.contacts.select(['name', 'tel'], { multiple });
  return selected.map((item) => ({
    fullName: (item.name?.[0] || '').trim(),
    phone: (item.tel?.[0] || '').trim(),
  }));
}
