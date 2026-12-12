import type { ComponentPropsWithoutRef } from 'react';

type AdminFitInputProps = Omit<ComponentPropsWithoutRef<'input'>, 'value'> & {
  value: string;
  wrapValue?: boolean;
};

export function AdminFitInput({ value, placeholder, wrapValue = false, ...props }: AdminFitInputProps) {
  const showValue = wrapValue && Boolean(value);
  const copy = showValue ? value : value ? undefined : placeholder;

  return <span className="admin-fit-input" data-wrap-value={showValue || undefined}>
    <input {...props} value={value} placeholder={placeholder}/>
    {copy && <span className="admin-fit-input-copy" aria-hidden="true" data-placeholder={!showValue || undefined}>{copy}</span>}
  </span>;
}
