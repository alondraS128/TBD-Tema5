<script setup>
import { reactive, watch, computed } from 'vue'
import { X, Sparkles } from 'lucide-vue-next'

const props = defineProps({ open: Boolean, articulo: Object, saving: Boolean })
const emit = defineEmits(['close', 'save'])

const form = reactive({ nombreArticulo: '', costo: '', fechaVenta: '' })
const hoy = () => new Date().toLocaleDateString('en-CA')

watch(
  () => props.open,
  (abierto) => {
    if (!abierto) return
    form.nombreArticulo = props.articulo?.nombreArticulo ?? ''
    form.costo = props.articulo?.costo ?? ''
    form.fechaVenta = props.articulo?.fechaVenta?.slice(0, 10) ?? hoy()
  }
)

const valido = computed(
  () => form.nombreArticulo.trim() && Number(form.costo) >= 0 && form.costo !== '' && form.fechaVenta
)

function enviar() {
  if (!valido.value) return
  emit('save', {
    nombreArticulo: form.nombreArticulo.trim(),
    costo: Number(form.costo),
    fechaVenta: `${form.fechaVenta}T00:00:00`,
  })
}
</script>

<template>
  <div v-if="open" class="overlay" @click.self="emit('close')">
    <div class="modal">
      <button class="modal-close" @click="emit('close')" title="Cerrar"><X :size="18" /></button>

      <div class="modal-head">
        <span class="modal-icon"><Sparkles :size="22" /></span>
        <div>
          <h2>{{ articulo ? 'Editar artículo' : 'Nuevo artículo' }}</h2>
          <p class="muted">Completa los datos del producto vendido.</p>
        </div>
      </div>

      <label>Nombre del artículo
        <input v-model="form.nombreArticulo" placeholder="Ej. Labial mate rosa" autofocus />
      </label>
      <div class="row">
        <label>Costo (MXN)
          <input v-model="form.costo" type="number" min="0" step="0.01" placeholder="0.00" />
        </label>
        <label>Fecha de venta
          <input v-model="form.fechaVenta" type="date" />
        </label>
      </div>

      <div class="actions">
        <button class="btn ghost" @click="emit('close')">Cancelar</button>
        <button class="btn primary" :disabled="!valido || saving" @click="enviar">
          {{ saving ? 'Guardando…' : 'Guardar artículo' }}
        </button>
      </div>
    </div>
  </div>
</template>