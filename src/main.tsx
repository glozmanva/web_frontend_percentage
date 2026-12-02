import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { store } from './state/store'
import './deposit_month.css'

createRoot(document.getElementById('root')!).render(
  <Provider store={store}>
    <BrowserRouter basename={import.meta.env.BASE_URL}><App /></BrowserRouter>
  </Provider>,
)

if (import.meta.env.MODE === 'pages' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(error => {
    console.error('Не удалось зарегистрировать service worker:', error)
  })
}
