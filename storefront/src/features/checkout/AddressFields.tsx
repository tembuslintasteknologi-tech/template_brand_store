import { TextAreaInput, TextInput } from '../../components/ui/Field';
import type { ShippingAddress } from '../../types/api';
import type { AddressErrors } from './validation';

interface AddressFieldsProps {
  address: ShippingAddress;
  errors: AddressErrors;
  onChange: (field: keyof ShippingAddress, value: string) => void;
}

export function AddressFields({ address, errors, onChange }: AddressFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextInput
        id="recipientName"
        label="Nama penerima"
        value={address.recipientName}
        error={errors.recipientName}
        autoComplete="name"
        onChange={(event) => onChange('recipientName', event.target.value)}
      />
      <TextInput
        id="phone"
        label="Nomor telepon"
        value={address.phone}
        error={errors.phone}
        inputMode="tel"
        autoComplete="tel"
        placeholder="08xxxxxxxxxx"
        onChange={(event) => onChange('phone', event.target.value)}
      />
      <div className="sm:col-span-2">
        <TextAreaInput
          id="addressLine"
          label="Alamat lengkap"
          value={address.addressLine}
          error={errors.addressLine}
          autoComplete="street-address"
          placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
          onChange={(event) => onChange('addressLine', event.target.value)}
        />
      </div>
      <TextInput
        id="city"
        label="Kota atau kabupaten"
        value={address.city}
        error={errors.city}
        autoComplete="address-level2"
        onChange={(event) => onChange('city', event.target.value)}
      />
      <TextInput
        id="province"
        label="Provinsi"
        value={address.province}
        error={errors.province}
        autoComplete="address-level1"
        onChange={(event) => onChange('province', event.target.value)}
      />
      <TextInput
        id="postalCode"
        label="Kode pos"
        value={address.postalCode}
        error={errors.postalCode}
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={5}
        onChange={(event) => onChange('postalCode', event.target.value)}
      />
    </div>
  );
}
