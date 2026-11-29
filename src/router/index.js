import { createRouter, createWebHistory } from 'vue-router';
import { AuthenticationService } from '@/domains/IAM/services/authentication.service.js';
import Cookies from 'js-cookie';
import adventurerRoutes from './adventurerRoutes.js';
import HomeAdventurer from '@/domains/postManagement/adventurer/views/home-adventurer.component.vue';
import entrepreneurRoutes from "@/router/entrepreneurRoutes.js";
import HomeAdmin from "@/domains/ADMIN/views/homeAdmin.vue";
import signInAdminComponent from "@/domains/IAM/pages/sign-in-admin.component.vue";
import singUpAdminComponent from "@/domains/IAM/pages/sing-up-admin.component.vue";
import adminRoutes from "@/router/adminRoutes.js";
const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeAdventurer,
    meta: { requiresAuth: true }
  },
  {
    path: '/sign-in',
    name: 'sign-in',
    component: () => import('@/domains/IAM/pages/sign-in.component.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/sign-up',
    name: 'sign-up',
    component: () => import('@/domains/IAM/pages/sign-up.component.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    meta: { requiresAuth: true }
  },
  {
    path: '/adventurous-home',
    name: 'adventurous-home',
    component: HomeAdventurer,
    meta: { requiresAuth: true, requiredRoles: ['ROLE_ADVENTUROUS'] }
  },
  {
    path: '/entrepreneur-home',
    name: 'entrepreneur-home',
    component: () => import('@/domains/postManagement/entrepreneur/views/homeEntrepreneur.vue'),
    meta: { requiresAuth: true, requiredRoles: ['ROLE_ENTREPRENEUR'] }
  },
    /////// ADMIN /////
  {
    path: '/admin-home',
    name: 'admin-home',
    component: HomeAdmin,
    meta: { requiresAuth: true, requiredRoles: ['ROLE_ADMIN'] }
  },
  {
    path: '/sign-in-admin',
    name: 'sign-in-admin',
    component: signInAdminComponent,
    meta: { requiresAuth: false }
  },
  {
    path: '/sign-up-admin',
    name: 'sign-up-admin',
    component: singUpAdminComponent,
    meta: { requiresAuth: false }
  },
  ...adventurerRoutes,
  ...entrepreneurRoutes,
  ...adminRoutes,
];


const router = createRouter({
  history: createWebHistory(),
  routes,
  // cada pantalla nueva empieza arriba; con Atrás/Adelante se vuelve a donde se estaba
  scrollBehavior(to, from, savedPosition) {
    return savedPosition || { top: 0, behavior: 'instant' };
  }
});

router.beforeEach(async (to, from, next) => {
  const isSignedIn = !!Cookies.get('token');
  const userId = Cookies.get('userId');

  // Handle public routes
  if (!to.meta.requiresAuth) {
    return next();
  }

  // Handle protected routes
  if (!isSignedIn) {
    return next({ name: 'sign-in' });
  }

  if (to.name === 'home' || to.name === 'dashboard') {
    try {
      const authService = new AuthenticationService();
      const response = await authService.getUserRoles(userId);
      const roles = response.data.roles || [];

      if (roles.includes('ROLE_ENTREPRENEUR')) {
        return next({ name: 'entrepreneur-home' });
      } else if (roles.includes('ROLE_ADVENTUROUS')) {
        return next({ name: 'adventurous-home' });
      } else if (roles.includes('ROLE_ADMIN')){
        return next({ name: 'admin-home' });
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
    }
    return next({ name: 'sign-in' });
  }

  // Check role-based access for other routes
  if (to.meta.requiredRoles) {
    try {
      const authService = new AuthenticationService();
      const response = await authService.getUserRoles(userId);
      const roles = response.data.roles || [];

      const hasAccess = to.meta.requiredRoles.some((role) => roles.includes(role));
      if (!hasAccess) {
        return next({ name: 'sign-in' });
      }
    } catch (error) {
      console.error('Error checking roles:', error);
      return next({ name: 'sign-in' });
    }
  }

  next();
});

export default router;