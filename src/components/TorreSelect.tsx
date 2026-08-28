import { FormDropdown } from './FormDropdown';
import { GPS_TORRES } from '../data/gpsMock';

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

/** Lista desplegable: Torre instalación / reparación de GPS. */
export function TorreSelect({
  value,
  onChange,
  placeholder = 'Seleccione la torre',
}: Props) {
  return (
    <FormDropdown
      value={value}
      options={GPS_TORRES}
      onChange={onChange}
      placeholder={placeholder}
      accessibilityLabel="Seleccionar torre de instalación o reparación GPS"
    />
  );
}
