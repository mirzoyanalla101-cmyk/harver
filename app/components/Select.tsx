import { Field, NativeSelect } from "@chakra-ui/react";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  hideLabel?: boolean;
  name?: string;
  size?: "sm" | "md" | "lg";
}

export function Select({ label, value, onChange, options, hideLabel = false, name, size = "lg" }: Props) {
  return (
    <Field.Root w={hideLabel ? "auto" : "full"}>
      <Field.Label srOnly={hideLabel}>{label}</Field.Label>
      <NativeSelect.Root size={size}>
        <NativeSelect.Field name={name} value={value} onChange={(e) => onChange(e.currentTarget.value)} borderRadius="control" borderColor="slate" bg="white">
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator color="ink" />
      </NativeSelect.Root>
    </Field.Root>
  );
}
