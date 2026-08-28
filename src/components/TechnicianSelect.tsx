import { FormDropdown } from './FormDropdown';
import { GPS_TECHNICIANS } from '../data/gpsMock';

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

/** Lista desplegable de técnicos GPS. */
export function TechnicianSelect({
  value,
  onChange,
  placeholder = 'Seleccione el técnico',
}: Props) {
  return (
    <FormDropdown
      value={value}
      options={GPS_TECHNICIANS}
      onChange={onChange}
      placeholder={placeholder}
      accessibilityLabel="Seleccionar técnico"
    />
  );
}
