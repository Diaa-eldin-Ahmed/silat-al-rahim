import { Capacitor, registerPlugin } from '@capacitor/core';

export interface PickedContact {
  name: string;
  phone?: string;
}

interface NativeContactPickerPlugin {
  pickContact(): Promise<{ name: string; phone?: string }>;
}

const NativeContactPicker = registerPlugin<NativeContactPickerPlugin>('NativeContactPicker');

export function isContactPickerAvailable(): boolean {
  if (Capacitor.isNativePlatform()) {
    return true;
  }
  return (
    typeof navigator !== 'undefined' &&
    'contacts' in navigator &&
    typeof (navigator as unknown as { contacts?: { select?: unknown } }).contacts?.select === 'function'
  );
}

export async function pickContactsFromDevice(): Promise<PickedContact[]> {
  if (Capacitor.isNativePlatform()) {
    try {
      const result = await NativeContactPicker.pickContact();
      const name = result.name?.trim();
      if (!name) return [];
      return [{ name, phone: result.phone?.trim() || undefined }];
    } catch {
      return [];
    }
  }

  if (typeof navigator !== 'undefined' && 'contacts' in navigator) {
    try {
      const contactsApi = (navigator as unknown as {
        contacts: {
          select: (props: string[], opts: { multiple: boolean }) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
        };
      }).contacts;
      const picked = await contactsApi.select(['name', 'tel'], { multiple: true });
      return picked
        .filter((c) => Boolean(c.name?.[0]?.trim()))
        .map((c) => ({
          name: c.name![0]!.trim(),
          phone: c.tel?.[0]?.trim() || undefined
        }));
    } catch {
      return [];
    }
  }

  return [];
}
