import { EMAIL_KEYS, PHONE_KEYS, getDetailLabel, isObject, looksLikePhone, toPhoneHref } from "../../lib/contactos";

const LINK_CLASS =
  "break-words rounded-sm font-medium text-ds-blue-600 underline underline-offset-2 hover:decoration-2 focus-visible:shadow-ds-focus focus-visible:outline-none";

// Valor de un campo del detalle: enlaces tel:, mailto: y https; listas y objetos anidados.
export default function DetailValue({ value, fieldKey = "" }) {
  const normalizedKey = String(fieldKey).toLowerCase();

  if (value === null || value === undefined || value === "") {
    return <span className="text-ds-n-600">No informado</span>;
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    const textValue = String(value).trim();

    if (textValue.startsWith("http://") || textValue.startsWith("https://")) {
      return (
        <a href={textValue} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
          {textValue}
          <span className="sr-only"> (se abre en otra pestaña)</span>
        </a>
      );
    }

    if (EMAIL_KEYS.has(normalizedKey) || textValue.includes("@")) {
      return (
        <a href={`mailto:${textValue}`} className={LINK_CLASS}>
          {textValue}
        </a>
      );
    }

    if (PHONE_KEYS.has(normalizedKey) && looksLikePhone(textValue)) {
      return (
        <a href={toPhoneHref(textValue)} className={LINK_CLASS}>
          {textValue}
        </a>
      );
    }

    return <span className="break-words text-ds-n-900">{textValue}</span>;
  }

  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-ds-n-600">No informado</span>;

    if (
      (PHONE_KEYS.has(normalizedKey) || EMAIL_KEYS.has(normalizedKey)) &&
      value.every((item) => typeof item === "string" || typeof item === "number")
    ) {
      return (
        <span className="flex flex-wrap gap-x-3 gap-y-1">
          {value.map((item, index) => (
            <DetailValue key={`${normalizedKey}-${index}`} value={item} fieldKey={normalizedKey} />
          ))}
        </span>
      );
    }

    if (value.every((item) => typeof item === "string" || typeof item === "number")) {
      return <span className="break-words text-ds-n-900">{value.map((item) => String(item)).join(" · ")}</span>;
    }

    return (
      <span className="mt-1 block space-y-2">
        {value.map((item, index) => (
          <span key={index} className="block rounded-md bg-ds-navy-50 p-2.5">
            <DetailValue value={item} fieldKey={normalizedKey} />
          </span>
        ))}
      </span>
    );
  }

  if (isObject(value)) {
    return (
      <span className="block space-y-1">
        {Object.entries(value).map(([key, nestedValue]) => (
          <span key={key} className="block">
            <span className="font-semibold text-ds-n-700">{getDetailLabel(key)}: </span>
            <DetailValue value={nestedValue} fieldKey={key} />
          </span>
        ))}
      </span>
    );
  }

  return <span className="text-ds-n-900">{String(value)}</span>;
}
