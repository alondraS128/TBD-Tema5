import { Component, HostListener, OnInit, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EstudianteService } from './services/estudiante.service';
import { Estudiante, EstudianteForm } from './models/estudiante';

interface Toast {
  id: number;
  tipo: 'ok' | 'error';
  texto: string;
}

type Columna = 'id' | 'nombre' | 'correo' | 'carrera' | 'edad';
interface Orden {
  col: Columna;
  dir: 1 | -1;
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private api = inject(EstudianteService);
  private fb = inject(FormBuilder);

  // ---------- Estado ----------
  estudiantes = signal<Estudiante[]>([]);
  cargando = signal(true);
  errorApi = signal(false);
  guardando = signal(false);

  busqueda = signal('');
  carreraFiltro = signal('');

  vista = signal<'tabla' | 'tarjetas'>('tabla');
  orden = signal<Orden>({ col: 'id', dir: -1 });
  pagina = signal(1);
  porPagina = signal(8);

  modalAbierto = signal(false);
  editandoId = signal<number | null>(null);
  eliminando = signal<Estudiante | null>(null);

  toasts = signal<Toast[]>([]);
  private toastId = 0;

  oscuro = signal(
    (localStorage.getItem('tema') ??
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro')) === 'oscuro',
  );

  // ---------- Formulario ----------
  form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    correo: ['', [Validators.required, Validators.email]],
    telefono: ['', [Validators.required, Validators.pattern(/^[0-9+\s-]{7,15}$/)]],
    direccion: ['', [Validators.required, Validators.minLength(5)]],
    edad: [18, [Validators.required, Validators.min(15), Validators.max(99)]],
    carrera: ['', Validators.required],
  });

  // ---------- Datos calculados ----------
  carreras = computed(() =>
    [...new Set(this.estudiantes().map((e) => e.carrera ?? ''))].filter(Boolean).sort(),
  );

  filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const c = this.carreraFiltro();
    return this.estudiantes().filter(
      (e) =>
        (!c || e.carrera === c) &&
        (!q ||
          [e.nombre, e.correo, e.carrera, e.telefono].some((v) =>
            String(v ?? '').toLowerCase().includes(q),
          )),
    );
  });

  ordenados = computed(() => {
    const { col, dir } = this.orden();
    return [...this.filtrados()].sort((a, b) => {
      const x = a[col];
      const y = b[col];
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
      return String(x ?? '').localeCompare(String(y ?? ''), 'es', { sensitivity: 'base' }) * dir;
    });
  });

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.ordenados().length / this.porPagina())));
  paginaActual = computed(() => Math.min(this.pagina(), this.totalPaginas()));

  visibles = computed(() => {
    const p = this.paginaActual();
    const n = this.porPagina();
    return this.ordenados().slice((p - 1) * n, p * n);
  });

  desde = computed(() =>
    this.ordenados().length ? (this.paginaActual() - 1) * this.porPagina() + 1 : 0,
  );
  hasta = computed(() => Math.min(this.paginaActual() * this.porPagina(), this.ordenados().length));

  numerosPagina = computed(() => {
    const t = this.totalPaginas();
    const p = this.paginaActual();
    let ini = Math.max(1, p - 2);
    const fin = Math.min(t, ini + 4);
    ini = Math.max(1, fin - 4);
    return Array.from({ length: fin - ini + 1 }, (_, i) => ini + i);
  });

  total = computed(() => this.estudiantes().length);

  edadPromedio = computed(() => {
    const lista = this.estudiantes();
    return lista.length ? Math.round(lista.reduce((s, e) => s + (e.edad ?? 0), 0) / lista.length) : 0;
  });

  carreraTop = computed(() => {
    const conteo = new Map<string, number>();
    this.estudiantes().forEach((e) => conteo.set(e.carrera, (conteo.get(e.carrera) ?? 0) + 1));
    let top = '—';
    let max = 0;
    conteo.forEach((n, c) => {
      if (n > max) {
        max = n;
        top = c;
      }
    });
    return top;
  });

   // ---------- Gráficas y colores ----------
  private paletaCarreras = [
    '#4f86e8', '#14b8a6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4',
    '#84cc16', '#f97316', '#6366f1', '#ef4444', '#0ea5e9', '#a855f7',
  ];

  private rangosEdad = [
    { etq: '≤ 17', min: 0, max: 17, color: '#06b6d4' },
    { etq: '18–20', min: 18, max: 20, color: '#4f86e8' },
    { etq: '21–23', min: 21, max: 23, color: '#8b5cf6' },
    { etq: '24–26', min: 24, max: 26, color: '#f59e0b' },
    { etq: '27+', min: 27, max: 200, color: '#ec4899' },
  ];

  // Cada carrera conserva su color según el orden en que apareció por primera vez
  private mapaColores = computed(() => {
    const mapa = new Map<string, string>();
    [...this.estudiantes()]
      .sort((a, b) => a.id - b.id)
      .forEach((e) => {
        const c = e.carrera || 'Sin carrera';
        if (!mapa.has(c)) mapa.set(c, this.paletaCarreras[mapa.size % this.paletaCarreras.length]);
      });
    return mapa;
  });

  colorCarrera(carrera: string): string {
    return this.mapaColores().get(carrera || 'Sin carrera') ?? '#4f86e8';
  }

  colorEdad(edad: number): string {
    return this.rangosEdad.find((r) => edad >= r.min && edad <= r.max)?.color ?? '#4f86e8';
  }

  distCarreras = computed(() => {
    const conteo = new Map<string, number>();
    this.estudiantes().forEach((e) => {
      const c = e.carrera || 'Sin carrera';
      conteo.set(c, (conteo.get(c) ?? 0) + 1);
    });
    const orden = [...conteo.entries()].sort((a, b) => b[1] - a[1]);
    const items = orden
      .slice(0, 5)
      .map(([nombre, n]) => ({ nombre, n, color: this.colorCarrera(nombre) }));
    const resto = orden.slice(5).reduce((s, [, n]) => s + n, 0);
    if (resto) items.push({ nombre: 'Otras', n: resto, color: '#94a3b8' });

    const total = this.total();
    let acumulado = 0;
    return items.map((it) => {
      const pct = total ? (it.n / total) * 100 : 0;
      const seg = {
        nombre: it.nombre,
        n: it.n,
        pct: Math.round(pct),
        color: it.color,
        dash: `${pct} ${100 - pct}`,
        offset: 25 - acumulado,
      };
      acumulado += pct;
      return seg;
    });
  });

  distEdades = computed(() => {
    const lista = this.estudiantes();
    const cuentas = this.rangosEdad.map((r) => ({
      etq: r.etq,
      color: r.color,
      n: lista.filter((e) => e.edad >= r.min && e.edad <= r.max).length,
    }));
    const max = Math.max(1, ...cuentas.map((c) => c.n));
    return cuentas.map((c) => ({ ...c, alto: Math.round((c.n / max) * 100) }));
  });
  
  constructor() {
    effect(() => {
      const o = this.oscuro();
      document.documentElement.setAttribute('data-theme', o ? 'dark' : 'light');
      localStorage.setItem('tema', o ? 'oscuro' : 'claro');
    });
  }

  ngOnInit() {
    this.cargar();
  }

  @HostListener('document:keydown.escape')
  alEscape() {
    this.cerrarModal();
    this.cancelarEliminar();
  }

  // ---------- Tabla: búsqueda, orden y paginación ----------
  buscar(valor: string) {
    this.busqueda.set(valor);
    this.pagina.set(1);
  }

  filtrarCarrera(valor: string) {
    this.carreraFiltro.set(valor);
    this.pagina.set(1);
  }

  ordenarPor(col: Columna) {
    const o = this.orden();
    this.orden.set(o.col === col ? { col, dir: o.dir === 1 ? -1 : 1 } : { col, dir: 1 });
  }

  iconoOrden(col: Columna): string {
    const o = this.orden();
    if (o.col !== col) return 'bi-chevron-expand';
    return o.dir === 1 ? 'bi-caret-up-fill' : 'bi-caret-down-fill';
  }

  irA(n: number) {
    this.pagina.set(Math.min(Math.max(1, n), this.totalPaginas()));
  }

  cambiarTamano(valor: string) {
    this.porPagina.set(Number(valor));
    this.pagina.set(1);
  }

  // ---------- API ----------
  cargar(mostrarCarga = true) {
    if (mostrarCarga) this.cargando.set(true);
    this.errorApi.set(false);
    this.api.listar().subscribe({
      next: (datos) => {
        this.estudiantes.set([...(datos ?? [])]);
        this.cargando.set(false);
      },
      error: () => {
        this.errorApi.set(true);
        this.cargando.set(false);
      },
    });
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.form.getRawValue() as EstudianteForm;
    const id = this.editandoId();
    this.guardando.set(true);

    const peticion = id === null ? this.api.crear(datos) : this.api.actualizar(id, datos);
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModal();
        this.mostrarToast('ok', id === null ? 'Estudiante registrado correctamente' : 'Cambios guardados');
        this.cargar(false);
      },
      error: (err) => {
        this.guardando.set(false);
        this.mostrarToast(
          'error',
          err.status === 500
            ? 'No se pudo guardar. ¿Ese correo ya está registrado?'
            : 'No se pudo conectar con la API',
        );
      },
    });
  }

  confirmarEliminar() {
    const est = this.eliminando();
    if (!est) return;
    this.guardando.set(true);
    this.api.eliminar(est.id).subscribe({
      next: () => {
        this.estudiantes.update((lista) => lista.filter((x) => x.id !== est.id));
        this.guardando.set(false);
        this.eliminando.set(null);
        this.mostrarToast('ok', 'Estudiante eliminado');
      },
      error: () => {
        this.guardando.set(false);
        this.mostrarToast('error', 'No se pudo eliminar el estudiante');
      },
    });
  }

  // ---------- Modales ----------
  abrirNuevo() {
    this.editandoId.set(null);
    this.form.reset({ nombre: '', correo: '', telefono: '', direccion: '', edad: 18, carrera: '' });
    this.modalAbierto.set(true);
  }

  abrirEditar(e: Estudiante) {
    this.editandoId.set(e.id);
    this.form.reset({
      nombre: e.nombre ?? '',
      correo: e.correo ?? '',
      telefono: e.telefono ?? '',
      direccion: e.direccion ?? '',
      edad: e.edad ?? 18,
      carrera: e.carrera ?? '',
    });
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
  }

  pedirEliminar(e: Estudiante) {
    this.eliminando.set(e);
  }

  cancelarEliminar() {
    this.eliminando.set(null);
  }

  // ---------- Utilidades ----------
  invalido(campo: string): boolean {
    const c = this.form.get(campo);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  iniciales(nombre: string): string {
    return (nombre ?? '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }

  mostrarToast(tipo: 'ok' | 'error', texto: string) {
    const id = ++this.toastId;
    this.toasts.update((t) => [...t, { id, tipo, texto }]);
    setTimeout(() => this.toasts.update((t) => t.filter((x) => x.id !== id)), 3500);
  }
}