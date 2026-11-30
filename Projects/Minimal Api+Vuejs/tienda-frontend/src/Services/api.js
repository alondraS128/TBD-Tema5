const BASE = 'http://localhost:5170/articulos'

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    throw new Error(
      res.status === 404 ? 'No se encontró el artículo' : `Error del servidor (${res.status})`
    )
  }
  return res.status === 204 ? null : res.json()
}

export const getArticulos = () => request(BASE)
export const crearArticulo = (a) => request(BASE, { method: 'POST', body: JSON.stringify(a) })
export const actualizarArticulo = (id, a) =>
  request(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify(a) })
export const eliminarArticulo = (id) => request(`${BASE}/${id}`, { method: 'DELETE' })