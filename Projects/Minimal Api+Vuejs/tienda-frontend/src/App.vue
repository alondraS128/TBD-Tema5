<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  Flower2, Sparkles, Search, Plus, RefreshCw, Pencil, Trash2, Sun, Moon,
  ShoppingBag, Wallet, TrendingUp, CalendarDays, CircleCheck, CircleX,
  TriangleAlert, Gem, Heart, Truck, ShieldCheck, ArrowRight,
} from 'lucide-vue-next'
import ArticuloModal from './components/ArticuloModal.vue'
import * as api from './services/api'

const articulos = ref([])
const loading = ref(true)
const errorMsg = ref('')
const search = ref('')
const orden = ref('reciente')
const modalOpen = ref(false)
const editing = ref(null)
const saving = ref(false)
const toDelete = ref(null)
const toasts = ref([])
const theme = ref(
  localStorage.getItem('theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
)

function applyTheme() {
  document.documentElement.dataset.theme = theme.value
  localStorage.setItem('theme', theme.value)
}
function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  applyTheme()
}

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const fmtDate = (f) =>
  f ? new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

// Emoji representativo según el nombre del producto
const iconos = [
  ['labial', '💄'], ['lip', '💄'], ['esmalte', '💅'], ['uña', '💅'], ['perfume', '🌸'],
  ['fragancia', '🌸'], ['colonia', '🌸'], ['crema', '🧴'], ['serum', '🧴'], ['sérum', '🧴'],
  ['shampoo', '🧴'], ['acondicionador', '🧴'], ['loción', '🧴'], ['sombra', '🎨'],
  ['paleta', '🎨'], ['brocha', '🖌️'], ['pincel', '🖌️'], ['rímel', '👁️'], ['pestaña', '👁️'],
  ['máscara', '👁️'], ['rubor', '🌷'], ['polvo', '🌷'], ['base', '✨'], ['espejo', '🪞'],
  ['mascarilla', '🧖‍♀️'], ['jabón', '🧼'], ['delineador', '🖊️'],
]
function emojiFor(nombre) {
  const t = nombre.toLowerCase()
  return iconos.find(([k]) => t.includes(k))?.[1] ?? '✨'
}

function toast(text, type = 'ok') {
  const id = Date.now() + Math.random()
  toasts.value.push({ id, text, type })
  setTimeout(() => (toasts.value = toasts.value.filter((t) => t.id !== id)), 3500)
}

async function cargar() {
  loading.value = true
  errorMsg.value = ''
  try {
    articulos.value = await api.getArticulos()
  } catch (e) {
    errorMsg.value =
      e instanceof TypeError
        ? 'No se pudo conectar con la API. ¿Está corriendo en http://localhost:5170?'
        : e.message
  } finally {
    loading.value = false
  }
}

const stats = computed(() => {
  const l = articulos.value
  const total = l.reduce((s, a) => s + Number(a.costo), 0)
  const ultima = l.map((a) => a.fechaVenta).sort().at(-1)
  return { cantidad: l.length, total, promedio: l.length ? total / l.length : 0, ultima }
})

const lista = computed(() => {
  const q = search.value.trim().toLowerCase()
  const orderFn = {
    reciente: (a, b) => b.id - a.id,
    nombre: (a, b) => a.nombreArticulo.localeCompare(b.nombreArticulo),
    menor: (a, b) => a.costo - b.costo,
    mayor: (a, b) => b.costo - a.costo,
  }[orden.value]
  return articulos.value.filter((a) => a.nombreArticulo.toLowerCase().includes(q)).sort(orderFn)
})

function nuevo() {
  editing.value = null
  modalOpen.value = true
}
function editar(a) {
  editing.value = a
  modalOpen.value = true
}

async function guardar(data) {
  saving.value = true
  try {
    if (editing.value) {
      await api.actualizarArticulo(editing.value.id, data)
      toast('Artículo actualizado')
    } else {
      await api.crearArticulo(data)
      toast('Artículo creado')
    }
    modalOpen.value = false
    await cargar()
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    saving.value = false
  }
}

async function eliminar() {
  try {
    await api.eliminarArticulo(toDelete.value.id)
    toast('Artículo eliminado')
    toDelete.value = null
    await cargar()
  } catch (e) {
    toast(e.message, 'error')
  }
}

onMounted(() => {
  applyTheme()
  cargar()
})
</script>

<template>
  <!-- NAVBAR -->
  <nav class="nav">
    <div class="wrap nav-in">
      <a href="#inicio" class="logo">
        <span class="logo-icon"><Flower2 :size="20" /></span>
        <span class="logo-text">Glow <em>Beauty</em></span>
      </a>
      <div class="nav-links">
        <a href="#inicio">Inicio</a>
        <a href="#resumen">Resumen</a>
        <a href="#catalogo">Catálogo</a>
      </div>
      <div class="nav-actions">
        <button class="btn icon" @click="toggleTheme" title="Cambiar tema">
          <Sun v-if="theme === 'dark'" :size="18" />
          <Moon v-else :size="18" />
        </button>
        <button class="btn primary nav-cta" @click="nuevo">
          <Plus :size="18" /> <span class="cta-text">Nuevo artículo</span>
        </button>
      </div>
    </div>
  </nav>

  <main class="wrap">
    <!-- HERO -->
    <section id="inicio" class="hero">
      <div>
        <span class="badge"><Sparkles :size="14" /> Nueva colección 2026</span>
        <h1>Realza tu <em>belleza natural</em></h1>
        <p class="hero-text">
          Administra el catálogo y las ventas de tu tienda de maquillaje, cuidado de la piel y
          fragancias en un solo lugar.
        </p>
        <div class="hero-btns">
          <a href="#catalogo" class="btn primary big">Ver catálogo <ArrowRight :size="18" /></a>
        </div>
      </div>
      <div class="hero-art">
        <div class="blob"></div>
        <div class="big-emoji">💄</div>
        <div class="float-card fc1"><span>🌸</span> Fragancias</div>
        <div class="float-card fc2"><span>💅</span> Esmaltes</div>
        <div class="float-card fc3"><span>🧴</span> Skincare</div>
      </div>
    </section>

    <!-- BENEFICIOS -->
    <section class="features">
      <div><Truck :size="22" /><b>Envíos rápidos</b><small>A todo el país</small></div>
      <div><ShieldCheck :size="22" /><b>Calidad garantizada</b><small>Marcas originales</small></div>
      <div><Heart :size="22" /><b>Cruelty free</b><small>Sin pruebas en animales</small></div>
      <div><Gem :size="22" /><b>Productos premium</b><small>Selección exclusiva</small></div>
    </section>

    <!-- RESUMEN -->
    <section id="resumen" class="stats">
      <div class="stat">
        <span class="stat-icon"><ShoppingBag :size="22" /></span>
        <div><small>Artículos</small><strong>{{ stats.cantidad }}</strong></div>
      </div>
      <div class="stat">
        <span class="stat-icon gold"><Wallet :size="22" /></span>
        <div><small>Ventas totales</small><strong>{{ money.format(stats.total) }}</strong></div>
      </div>
      <div class="stat">
        <span class="stat-icon"><TrendingUp :size="22" /></span>
        <div><small>Costo promedio</small><strong>{{ money.format(stats.promedio) }}</strong></div>
      </div>
      <div class="stat">
        <span class="stat-icon gold"><CalendarDays :size="22" /></span>
        <div><small>Última venta</small><strong class="sm">{{ fmtDate(stats.ultima) }}</strong></div>
      </div>
    </section>

    <!-- CATÁLOGO -->
    <section id="catalogo" class="catalog">
      <div class="section-head">
        <div>
          <h2>Nuestro catálogo</h2>
          <p class="muted">{{ lista.length }} producto(s) disponible(s)</p>
        </div>
      </div>

      <div class="toolbar">
        <div class="search">
          <Search :size="18" />
          <input v-model="search" placeholder="Buscar labial, perfume, crema…" />
        </div>
        <select v-model="orden" class="select">
          <option value="reciente">Más recientes</option>
          <option value="nombre">Nombre A-Z</option>
          <option value="menor">Precio: menor a mayor</option>
          <option value="mayor">Precio: mayor a menor</option>
        </select>
        <button class="btn ghost" @click="cargar"><RefreshCw :size="16" /> Actualizar</button>
      </div>

      <div v-if="errorMsg" class="error-box">
        <TriangleAlert :size="20" /> {{ errorMsg }}
        <button class="btn ghost" @click="cargar">Reintentar</button>
      </div>

      <div v-else-if="loading" class="products">
        <div v-for="n in 6" :key="n" class="product"><div class="skeleton tall"></div><div class="p-body"><div class="skeleton"></div></div></div>
      </div>

      <div v-else-if="!lista.length" class="empty">
        <div>🛍️</div>
        <h3>{{ search ? 'Sin resultados' : 'Tu catálogo está vacío' }}</h3>
        <p class="muted">{{ search ? 'Prueba con otra búsqueda.' : 'Agrega tu primer producto de belleza.' }}</p>
      </div>

      <div v-else class="products">
        <article v-for="a in lista" :key="a.id" class="product">
          <div class="thumb">
            <span class="tag">#{{ a.id }}</span>
            <span class="emoji">{{ emojiFor(a.nombreArticulo) }}</span>
          </div>
          <div class="p-body">
            <h3 class="p-name">{{ a.nombreArticulo }}</h3>
            <div class="price">{{ money.format(a.costo) }}</div>
            <div class="p-meta"><CalendarDays :size="14" /> Vendido el {{ fmtDate(a.fechaVenta) }}</div>
            <div class="p-actions">
              <button class="btn small ghost grow" @click="editar(a)"><Pencil :size="15" /> Editar</button>
              <button class="btn small danger" @click="toDelete = a" title="Eliminar"><Trash2 :size="15" /></button>
            </div>
          </div>
        </article>
      </div>
    </section>
  </main>

  <!-- FOOTER -->
  <footer class="footer">
    <div class="wrap footer-in">
      <span class="logo-text">Glow <em>Beauty</em></span>
      <span class="muted">© 2026 Glow Beauty · Hecho con Vue 3 y ASP.NET Core</span>
    </div>
  </footer>

  <ArticuloModal
    :open="modalOpen"
    :articulo="editing"
    :saving="saving"
    @close="modalOpen = false"
    @save="guardar"
  />

  <div v-if="toDelete" class="overlay" @click.self="toDelete = null">
    <div class="modal">
      <div class="modal-head">
        <span class="modal-icon danger"><Trash2 :size="22" /></span>
        <div>
          <h2>¿Eliminar artículo?</h2>
          <p class="muted">Se eliminará <b>{{ toDelete.nombreArticulo }}</b>. Esta acción no se puede deshacer.</p>
        </div>
      </div>
      <div class="actions">
        <button class="btn ghost" @click="toDelete = null">Cancelar</button>
        <button class="btn danger-solid" @click="eliminar">Sí, eliminar</button>
      </div>
    </div>
  </div>

  <div class="toasts">
    <div v-for="t in toasts" :key="t.id" class="toast" :class="t.type">
      <CircleX v-if="t.type === 'error'" :size="18" />
      <CircleCheck v-else :size="18" />
      {{ t.text }}
    </div>
  </div>
</template>