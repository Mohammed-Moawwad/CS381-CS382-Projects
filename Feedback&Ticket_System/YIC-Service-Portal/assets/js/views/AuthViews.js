/* Login and registration pages (public) */
class LoginView extends YIC.BaseView {
  template() {
    return `
      <section class="card auth-card" aria-labelledby="login-title">
        <h1 id="login-title">Welcome back</h1>
        <p class="muted">Log in to YIC Insights with your college account.</p>
        <div class="alert alert--error" id="login-error" hidden role="alert"></div>
        <form class="form" id="login-form">
          <div class="field">
            <label for="email">Email</label>
            <input type="email" id="email" name="email" autocomplete="username" placeholder="name@yic.edu.sa">
          </div>
          <div class="field">
            <label for="password">Password</label>
            <input type="password" id="password" name="password" autocomplete="current-password">
          </div>
          <button class="btn btn--block" type="submit">Log in</button>
        </form>
        <p class="mt-4">New student? <a href="#/register">Create an account</a></p>
        <details class="mt-4">
          <summary>Demo accounts</summary>
          <p class="field__hint">Click to fill the form.</p>
          <div class="page-header__actions">
            <button type="button" class="btn btn--secondary btn--sm" data-demo="student@yic.edu.sa|Student@123">Student</button>
            <button type="button" class="btn btn--secondary btn--sm" data-demo="tech@yic.edu.sa|Staff@123">Technician</button>
            <button type="button" class="btn btn--secondary btn--sm" data-demo="admin@yic.edu.sa|Admin@123">Admin</button>
          </div>
        </details>
      </section>`;
  }

  bindEvents() {
    const $form = this.$container.find('#login-form');
    const validator = new YIC.FormValidator($form, {
      email: { label: 'Email', required: true, email: true },
      password: { label: 'Password', required: true }
    });
    this.on('click', '[data-demo]', (e) => {
      const [email, password] = $(e.currentTarget).data('demo').split('|');
      $form.find('[name="email"]').val(email);
      $form.find('[name="password"]').val(password);
      validator.clear();
    });
    $form.on('submit', async (e) => {
      e.preventDefault();
      const $error = this.$container.find('#login-error').prop('hidden', true);
      if (!validator.validate()) return;
      const data = validator.data();
      try {
        await this.app.auth.login(data.email, data.password);
        await this.app.loadLookups(true);
        this.app.router.navigate('#/dashboard');
      } catch (err) {
        $error.text(err.message).prop('hidden', false);
      }
    });
  }
}

class RegisterView extends YIC.BaseView {
  async load() {
    this.departments = await this.api.get('lookups/departments');
  }

  template() {
    return `
      <section class="card auth-card" aria-labelledby="register-title">
        <h1 id="register-title">Create student account</h1>
        <form class="form" id="register-form">
          <div class="field">
            <label for="full_name">Full name</label>
            <input type="text" id="full_name" name="full_name" autocomplete="name">
          </div>
          <div class="field">
            <label for="email">Email</label>
            <input type="email" id="email" name="email" autocomplete="email">
          </div>
          <div class="form-row">
            <div class="field">
              <label for="student_no">Student number</label>
              <input type="text" id="student_no" name="student_no" inputmode="numeric" maxlength="9" placeholder="9 digits">
            </div>
            <div class="field">
              <label for="department_id">Department</label>
              <select id="department_id" name="department_id">${this.options(this.departments, 'id', (d) => d.name)}</select>
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="password">Password</label>
              <input type="password" id="password" name="password" autocomplete="new-password">
              <span class="field__hint">At least 8 characters.</span>
            </div>
            <div class="field">
              <label for="confirm">Confirm password</label>
              <input type="password" id="confirm" name="confirm" autocomplete="new-password">
            </div>
          </div>
          <button class="btn btn--block" type="submit">Register</button>
        </form>
        <p class="mt-4">Already registered? <a href="#/login">Log in</a></p>
      </section>`;
  }

  bindEvents() {
    const $form = this.$container.find('#register-form');
    const validator = new YIC.FormValidator($form, {
      full_name: { label: 'Full name', required: true, min: 3, max: 100 },
      email: { label: 'Email', required: true, email: true },
      student_no: { label: 'Student number', required: true, pattern: /^\d{9}$/, patternMessage: 'Student number must be 9 digits.' },
      password: { label: 'Password', required: true, min: 8 },
      confirm: { label: 'Confirmation', required: true, match: 'password' }
    });
    $form.on('submit', async (e) => {
      e.preventDefault();
      if (!validator.validate()) return;
      const { confirm, ...payload } = validator.data();
      try {
        await this.api.post('auth/register', payload);
        YIC.Toast.success('Account created. You can log in now.');
        this.app.router.navigate('#/login');
      } catch (err) {
        if (err.fields) validator.showServerErrors(err.fields);
        else YIC.Toast.error(err.message);
      }
    });
  }
}

YIC.LoginView = LoginView;
YIC.RegisterView = RegisterView;
