/* eslint-disable react-refresh/only-export-components -- a route table, not a component module */
import { lazy } from 'react'
import type { RouteObject } from 'react-router'

import HomePage from './pages/HomePage'
import ErrorPage from './pages/ErrorPage'
import Layout from './Layout'

// The home page is the common entry point, so it stays in the main bundle.
// The filter-heavy routes are split out and fetched on navigation.
const CoursesPage = lazy(() => import('./pages/CoursesPage'))
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'))
const ProjectPage = lazy(() => import('./pages/ProjectPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

// The whole dashboard is lazy, so a public visitor downloads none of it.
const AdminRoot = lazy(() => import('./pages/admin/AdminRoot'))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'))
const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage'))
const RequireAdmin = lazy(() => import('./components/admin/RequireAdmin'))
const AdminProjectsPage = lazy(() => import('./pages/admin/AdminProjectsPage'))
const AdminCoursesPage = lazy(() => import('./pages/admin/AdminCoursesPage'))
const AdminCertificationsPage = lazy(() => import('./pages/admin/AdminCertificationsPage'))
const AdminLookupsPage = lazy(() => import('./pages/admin/AdminLookupsPage'))
const ProjectFormPage = lazy(() => import('./pages/admin/ProjectFormPage'))
const CredentialFormPage = lazy(() => import('./pages/admin/CredentialFormPage'))

/**
 * The route tree, shared by the browser router (main.tsx) and the build-time
 * pre-renderer (entry-server.tsx) so the two cannot drift apart.
 */
const publicPages = (): RouteObject[] => [
  { index: true, element: <HomePage /> },
  { path: 'courses', element: <CoursesPage /> },
  { path: 'projects', element: <ProjectsPage /> },
  { path: 'projects/:slug', element: <ProjectPage /> },
  { path: '*', element: <NotFoundPage /> },
]

const routes: RouteObject[] = [
  // The same pages once per language: English at the root, Spanish and German
  // under /es and /de (see src/i18n/paths.ts). The URL decides the language.
  {
    path: '/',
    element: <Layout locale='en' />,
    errorElement: <ErrorPage />,
    children: publicPages(),
  },
  {
    path: '/es',
    element: <Layout locale='es' />,
    errorElement: <ErrorPage />,
    children: publicPages(),
  },
  {
    path: '/de',
    element: <Layout locale='de' />,
    errorElement: <ErrorPage />,
    children: publicPages(),
  },
  // A sibling of '/' rather than a child, so the dashboard skips the public
  // navbar and footer entirely and is matched ahead of the '*' catch-all above.
  {
    path: '/admin',
    element: <AdminRoot />,
    errorElement: <ErrorPage />,
    children: [
      { path: 'login', element: <AdminLoginPage /> },
      {
        element: <RequireAdmin />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: <AdminOverviewPage /> },
              { path: 'projects', element: <AdminProjectsPage /> },
              // ':id' is 'new' for a create, or a numeric id for an edit, so one
              // component covers both and cannot drift between them.
              { path: 'projects/:id', element: <ProjectFormPage /> },
              { path: 'courses', element: <AdminCoursesPage /> },
              { path: 'courses/:id', element: <CredentialFormPage kind='course' /> },
              { path: 'certifications', element: <AdminCertificationsPage /> },
              {
                path: 'certifications/:id',
                element: <CredentialFormPage kind='certification' />,
              },
              { path: 'lookups', element: <AdminLookupsPage /> },
            ],
          },
        ],
      },
    ],
  },
]

export default routes
