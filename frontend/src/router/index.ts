import { createRouter, createWebHistory } from 'vue-router'

import Overview from '@/views/Overview.vue'
import HandoverDesk from '@/views/HandoverDesk.vue'
import ObservationDesk from '@/views/ObservationDesk.vue'
import ReportArchive from '@/views/ReportArchive.vue'
import WorkbenchView from '@/views/WorkbenchView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'overview', component: Overview },
    { path: '/observations', name: 'observations', component: ObservationDesk },
    { path: '/handover', name: 'handover', component: HandoverDesk },
    { path: '/reports', name: 'reports', component: ReportArchive },
    { path: '/:moduleKey', name: 'module', component: WorkbenchView, props: true },
  ],
})

export default router
