import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import './style.css'
import { initialiserTheme } from './theme'

initialiserTheme()

createApp(App).use(router).mount('#app')
