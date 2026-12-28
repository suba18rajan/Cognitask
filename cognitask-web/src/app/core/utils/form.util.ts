import { AbstractControl, FormGroup, ValidationErrors } from '@angular/forms';
import { ApiError } from '../models/api-error.model';

/** Mirrors the API's custom [NotEmpty] attribute. */
export function notBlank(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  return typeof value === 'string' && value.length > 0 && value.trim().length === 0
    ? { blank: true }
    : null;
}

export function fieldError(control: AbstractControl, label: string): string | null {
  const errors = control.errors;
  if (!errors || !control.touched) {
    return null;
  }
  if (errors['required']) return `${label} is required.`;
  if (errors['blank']) return `${label} cannot be only spaces.`;
  if (errors['email']) return 'Enter a valid email address.';
  if (errors['minlength']) {
    return `${label} must be at least ${errors['minlength'].requiredLength} characters.`;
  }
  if (errors['maxlength']) {
    return `${label} must be at most ${errors['maxlength'].requiredLength} characters.`;
  }
  if (errors['server']) return String(errors['server']);
  return `${label} is invalid.`;
}

/** The API keys validation errors by C# property name (e.g. "FirstName"). */
export function applyServerErrors(form: FormGroup, error: ApiError): void {
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const control = form.get(key.charAt(0).toLowerCase() + key.slice(1));
    control?.setErrors({ server: messages.join(' ') });
    control?.markAsTouched();
  }
}
