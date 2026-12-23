import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { setupI18n } from './locales';
import { writeDirective } from '@/directives/write';

// Inspinia/Bootstrap theme migrated from myems-admin (milestones M1/M3).
// Import order matches myems-admin/index.html <link> order;
// toastr.min.css styles the ported toaster container (useToaster).
import '@/assets/css/bootstrap.min.css';
import '@/assets/font-awesome/css/font-awesome.css';
import '@/assets/css/animate.css';
import '@/assets/css/plugins/toastr/toastr.min.css';
import '@/assets/css/style.css';
import '@/assets/css/myems.css';

// Load the saved locale + en fallback before mounting to avoid raw key flash
async function bootstrap() {
  const app = createApp(App);

  app.use(createPinia());
  await setupI18n(app);
  app.use(router);
  app.directive('write', writeDirective);

  app.mount('#app');
}

bootstrap();
