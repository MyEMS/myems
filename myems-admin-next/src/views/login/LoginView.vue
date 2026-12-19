<template>
  <!-- Login page, a 1:1 port of the legacy login state templates:
       content_top_login_navigation.html (wrapper + header + footer-login)
       + views/login/login.html (the form) + login.controller.js behavior.
       Layout note: the legacy page relies on percentage padding-top plus an
       absolutely positioned footer, which overflows short/wide viewports and
       produces scrollbars. Here the same elements are arranged in a
       viewport-locked flex column (header top, form center, footer bottom).
       All visual styles (colors, fonts, panel look) still come from the
       migrated Inspinia CSS and match the legacy page exactly. -->
  <div
    id="wrapper"
    class="top-navigation login-bg"
  >
    <div class="row login-header-row">
      <nav
        class="navbar"
        role="navigation"
      >
        <div class="navbar-header header-login">
          <div class="login-center">
            <h1>{{ t('MY_EMS_NAME') }} {{ t('LOGIN.TITLE') }}</h1>
          </div>
        </div>
      </nav>
    </div>
    <div id="page-wrapper">
      <div class="login-body">
        <div class="row">
          <div class="paddingtop">
            <div class="margincenter">
              <div class="panel panel-warning loginform">
                <div class="panel-body">
                  <p class="text-center">
                    {{ t('LOGIN.USERLOGIN') }}
                  </p>
                  <div class="input-group m-b">
                    <span class="input-group-addon">{{ t('LOGIN.USERNAME') }}</span>
                    <input
                      v-model="user.name"
                      type="text"
                      placeholder="Username"
                      class="form-control"
                      required
                      autofocus
                      @keyup.enter="onSubmit"
                    >
                  </div>
                  <div
                    class="input-group m-b"
                    style="position: relative"
                  >
                    <span class="input-group-addon">{{ t('LOGIN.PASSWORD') }}</span>
                    <input
                      v-model="user.password"
                      :type="showPassword ? 'text' : 'password'"
                      placeholder="Password"
                      class="form-control"
                      required
                      maxlength="100"
                      style="padding-right: 40px"
                      @keyup.enter="onSubmit"
                    >
                    <span
                      class="password-toggle"
                      @click="showPassword = !showPassword"
                    >
                      <svg
                        v-if="!showPassword"
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        fill="currentColor"
                        viewBox="0 0 16 16"
                      >
                        <path
                          d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"
                        />
                        <path
                          d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8zm8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"
                        />
                      </svg>
                      <svg
                        v-else
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        fill="currentColor"
                        viewBox="0 0 16 16"
                      >
                        <path
                          d="M13.359 11.238C15.06 9.72 16 8 16 8s-3-5.5-8-5.5a7.028 7.028 0 0 0-2.165.338L2.5 1.5 1.5 2.5l3.359 3.359a2.5 2.5 0 0 0 3.5 3.5l3.359 3.359 1-1zM11.297 9.176a3.5 3.5 0 0 1-4.474-4.474l4.474 4.474zm-2.045-4.425a2.5 2.5 0 0 1 1.421 2.528l-1.421-1.421zM4.646 4.646 8 8l3.354 3.354a7.029 7.029 0 0 1-1.993.338C4.308 11.692 0 8 0 8s3-5.5 8-5.5c.264 0 .526.01.784.029l-4.138 4.138z"
                        />
                      </svg>
                    </span>
                  </div>
                  <div class="input-group m-b table-parent">
                    <span class="input-group-addon cell-span">{{ t('LOGIN.CAPTCHA') }}</span>
                    <input
                      v-model="captcha"
                      type="text"
                      placeholder="Captcha"
                      class="form-control cell-input"
                      required
                      @keyup.enter="onSubmit"
                    >
                    <CaptchaCanvas
                      ref="captchaRef"
                      v-model="captchaText"
                    />
                  </div>
                  <div class="input-group m-x">
                    <span class="input-group-addon">{{ t('LANGUAGE') }}</span>
                    <LanguageSelect />
                  </div>
                  <div>
                    <!-- Legacy template binds the top-level key 'LOGIN'; angular-translate
                         resolves it to the LOGIN.LOGIN string ("登 录" / "Login"),
                         so the same key is used here for parity. -->
                    <button
                      type="submit"
                      class="btn btn-block"
                      @click.prevent="onSubmit"
                    >
                      {{ t('LOGIN.LOGIN') }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="footer-login">
      <div>
        <strong>
          {{ t('MY_EMS_NAME') }} v{{ appVersion }}
          <a href="https://myems.cn">https://myems.cn</a>
        </strong>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import LanguageSelect from '@/components/LanguageSelect.vue';
import CaptchaCanvas from '@/components/CaptchaCanvas.vue';
import { submitLogin } from '@/composables/useAuth';

// Form behavior ports myems-admin/app/controllers/login/login.controller.js:
// Enter key submits, captcha is checked client-side, password can be revealed.

const { t } = useI18n();

const appVersion = '6.10.0';
const user = reactive({ name: '', password: '' });
const captcha = ref('');
const captchaText = ref('');
const showPassword = ref(false);
const captchaRef = ref(null);
let submitting = false;

async function onSubmit() {
  if (submitting) {
    return;
  }
  submitting = true;
  try {
    const result = await submitLogin(
      user,
      captcha.value,
      captchaText.value,
      () => captchaRef.value && captchaRef.value.refresh()
    );
    if (!result.captchaPassed) {
      // legacy clears the captcha input on mismatch
      captcha.value = '';
    }
  } finally {
    submitting = false;
  }
}
</script>

<style scoped>
/* Viewport-locked column: header stays on top, the form is centered,
   the footer sits at the bottom, and the page never scrolls at any
   browser zoom level or window size. */
#wrapper.login-bg {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.login-header-row {
  flex: 0 0 auto;
  margin: 0;
}
#page-wrapper {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
#page-wrapper > .login-body {
  width: 100%;
}
#page-wrapper .row {
  margin: 0;
}
/* neutralize the legacy width-based percentage padding that caused overflow;
   vertical centering above replaces it */
.paddingtop {
  padding-top: 0 !important;
}
/* keep the legacy footer look but pin it in flow instead of absolute bottom,
   which could overlap the form on short viewports */
.footer-login {
  flex: 0 0 auto;
  position: static;
  padding: 20px 0 40px;
}
.password-toggle {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  cursor: pointer;
  z-index: 10;
  color: #666;
}
</style>
