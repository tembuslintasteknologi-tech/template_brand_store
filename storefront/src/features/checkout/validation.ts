import type { ShippingAddress } from '../../types/api';

export type AddressErrors = Partial<Record<keyof ShippingAddress, string>>;

const REQUIRED_MESSAGE: Record<keyof ShippingAddress, string> = {
  recipientName: 'Nama penerima wajib diisi.',
  phone: 'Nomor telepon wajib diisi.',
  addressLine: 'Alamat lengkap wajib diisi.',
  city: 'Kota atau kabupaten wajib diisi.',
  province: 'Provinsi wajib diisi.',
  postalCode: 'Kode pos wajib diisi.',
  latitude: '',
  longitude: '',
};

export function emptyAddress(): ShippingAddress {
  return {
    recipientName: '',
    phone: '',
    addressLine: '',
    city: '',
    province: '',
    postalCode: '',
  };
}

export function validateAddress(address: ShippingAddress): AddressErrors {
  const errors: AddressErrors = {};
  const fields: Array<keyof ShippingAddress> = [
    'recipientName',
    'phone',
    'addressLine',
    'city',
    'province',
    'postalCode',
  ];

  for (const field of fields) {
    const value = String(address[field] ?? '').trim();
    if (!value) {
      errors[field] = REQUIRED_MESSAGE[field];
    }
  }

  if (!errors.postalCode && !/^\d{5}$/.test(String(address.postalCode).trim())) {
    errors.postalCode = 'Kode pos harus 5 digit angka.';
  }
  if (!errors.phone && String(address.phone).replace(/\D/g, '').length < 8) {
    errors.phone = 'Nomor telepon terlalu pendek.';
  }
  return errors;
}

export function hasErrors(errors: AddressErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function cleanAddress(address: ShippingAddress): ShippingAddress {
  return {
    recipientName: address.recipientName.trim(),
    phone: address.phone.trim(),
    addressLine: address.addressLine.trim(),
    city: address.city.trim(),
    province: address.province.trim(),
    postalCode: address.postalCode.trim(),
  };
}
