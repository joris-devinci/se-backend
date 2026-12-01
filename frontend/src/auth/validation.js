export const registrationFields = [
  { name: 'first_name', label: 'First name', maxLength: 100, autoComplete: 'given-name' },
  { name: 'last_name', label: 'Last name', maxLength: 100, autoComplete: 'family-name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'postcode', label: 'Postcode', maxLength: 20, autoComplete: 'postal-code' },
  { name: 'house_number', label: 'House number', maxLength: 20, autoComplete: 'off' },
  { name: 'password', label: 'Password', type: 'password', maxLength: 128, autoComplete: 'new-password' },
];

export function validateForm(values, registering) {
  const errors = {};
  const fields = registering ? registrationFields : registrationFields.filter(({ name }) => ['email', 'password'].includes(name));
  for (const field of fields) {
    const value = field.name === 'password' ? values[field.name] : values[field.name].trim();
    if (!value) errors[field.name] = `${field.label} is required.`;
    else if (field.name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.email = 'Enter a valid email address.';
    else if (registering && field.maxLength && value.length > field.maxLength) errors[field.name] = `Use at most ${field.maxLength} characters.`;
    else if (registering && field.name === 'password' && value.length < 8) errors.password = 'Use at least 8 characters.';
  }
  return errors;
}
