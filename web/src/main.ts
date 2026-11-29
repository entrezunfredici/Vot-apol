import { createApp } from 'vue'
import App from './App.vue'
import { remplacerPrerendu } from './prerendu'
import { router } from './router'
import './style.css'
import { initialiserTheme } from './theme'

initialiserTheme()

createApp(App).use(router).mount('#app')

const fige = document.getElementById('prerendu')
const racine = document.getElementById('app')
if (fige && racine) remplacerPrerendu(fige, racine, location.search !== '')
