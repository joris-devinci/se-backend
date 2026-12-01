export default function QuantityControl({ name, quantity, onChange, labelId, min = 0, max = 2147483647, disabled = false }) {
  return <div className="shoe-quantity" role="group" aria-label={`Quantity for ${name}`}>
    <button type="button" aria-label={`Decrease quantity for ${name}`} disabled={disabled || quantity <= min}
      onClick={() => onChange(Math.max(min, quantity - 1))}>−</button>
    <output aria-labelledby={labelId} aria-label={labelId ? undefined : `Quantity for ${name}`} aria-live="polite">{quantity}</output>
    <button type="button" aria-label={`Increase quantity for ${name}`} disabled={disabled || quantity >= max}
      onClick={() => onChange(Math.min(max, quantity + 1))}>+</button>
  </div>;
}
