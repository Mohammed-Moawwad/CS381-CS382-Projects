/*
 * Client-side form validation (for usability; the server repeats every check).
 * Each input sits inside a .field element; errors are shown in .field__error.
 */
class FormValidator {
  /**
   * rules: { fieldName: { label, required, min, max, email, pattern, patternMessage, match, minValue, maxValue } }
   */
  constructor($form, rules) {
    this.$form = $form;
    this.rules = rules;
    this.$form.attr('novalidate', 'novalidate');
    this.$form.on('blur', '[name]', (e) => this.validateField(e.target.name));
  }

  value(name) {
    const $el = this.$form.find(`[name="${name}"]`);
    if ($el.is(':radio')) return $el.filter(':checked').val() || '';
    if ($el.is(':checkbox')) return $el.is(':checked') ? '1' : '';
    return String($el.val() ?? '').trim();
  }

  check(name) {
    const r = this.rules[name];
    const v = this.value(name);
    const label = r.label || name;
    if (r.required && !v) return `${label} is required.`;
    if (!v) return '';
    if (r.min && v.length < r.min) return `${label} must be at least ${r.min} characters.`;
    if (r.max && v.length > r.max) return `${label} must be at most ${r.max} characters.`;
    if (r.email && !/^\S+@\S+\.\S+$/.test(v)) return 'Enter a valid email address.';
    if (r.pattern && !r.pattern.test(v)) return r.patternMessage || `${label} is not valid.`;
    if (r.minValue !== undefined && Number(v) < r.minValue) return `${label} must be at least ${r.minValue}.`;
    if (r.maxValue !== undefined && Number(v) > r.maxValue) return `${label} must be at most ${r.maxValue}.`;
    if (r.match && v !== this.value(r.match)) return 'Values do not match.';
    return '';
  }

  validateField(name) {
    if (!this.rules[name]) return true;
    const message = this.check(name);
    this.setError(name, message);
    return !message;
  }

  validate() {
    let valid = true;
    let firstBad = null;
    Object.keys(this.rules).forEach((name) => {
      if (!this.validateField(name)) { valid = false; firstBad = firstBad || name; }
    });
    if (firstBad) this.$form.find(`[name="${firstBad}"]`).first().trigger('focus');
    return valid;
  }

  setError(name, message) {
    const $input = this.$form.find(`[name="${name}"]`).first();
    const $field = $input.closest('.field');
    let $err = $field.find('.field__error');
    if (!$err.length) $err = $('<span class="field__error" role="alert"></span>').appendTo($field);
    $field.toggleClass('has-error', !!message);
    $err.text(message || '');
    $input.attr('aria-invalid', message ? 'true' : 'false');
  }

  // Show errors returned by the server: { field: message }
  showServerErrors(fields) {
    Object.entries(fields || {}).forEach(([name, message]) => this.setError(name, message));
  }

  clear() {
    this.$form.find('.field').removeClass('has-error').find('.field__error').text('');
  }

  data() {
    const out = {};
    this.$form.find('[name]').each((_, el) => {
      const $el = $(el);
      if ($el.is(':radio') && !$el.is(':checked')) return;
      out[el.name] = $el.is(':checkbox') ? $el.is(':checked') : String($el.val() ?? '').trim();
    });
    return out;
  }
}
YIC.FormValidator = FormValidator;
