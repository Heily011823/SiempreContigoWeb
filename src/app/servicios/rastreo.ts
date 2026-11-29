import { inject, Injectable, signal } from '@angular/core';
import { Coordenadas, PuntoUbicacion } from '../modelos/modelos';
import { Geolocalizacion } from './geolocalizacion';

const CLAVE = 'sc_ubicaciones';
const MAX_PUNTOS = 100;
const INTERVALO_MS = 30_000;

type Historiales = Record<string, PuntoUbicacion[]>;

/**
 * Guarda las ubicaciones que comparte cada adulto mayor para que su cuidador las consulte.
 * Usa localStorage (sin servidor): sirve entre pestañas del mismo navegador.
 */
@Injectable({ providedIn: 'root' })
export class Rastreo {
  private readonly geo = inject(Geolocalizacion);
  private readonly todos = signal<Historiales>(this.leer());
  private idVigilancia: number | null = null;
  private ultimoMs = 0;

  readonly compartiendo = signal(false);
  readonly error = signal('');

  constructor() {
    // Cuando otra pestaña (el adulto) guarda un punto, el cuidador lo ve sin recargar.
    window.addEventListener('storage', (e) => {
      if (e.key === CLAVE) {
        this.todos.set(this.leer());
      }
    });
  }

  historial(correo: string): PuntoUbicacion[] {
    return this.todos()[correo] ?? [];
  }

  /** El adulto mayor empieza a compartir su ubicación con su cuidador. */
  iniciar(correo: string): void {
    this.error.set('');
    this.idVigilancia = this.geo.vigilar(
      (c) => this.registrarPeriodico(correo, c),
      (tipo) => {
        this.error.set(this.geo.mensajeError(tipo));
        this.detener();
      },
    );
    this.compartiendo.set(this.idVigilancia !== null);
  }

  detener(): void {
    if (this.idVigilancia !== null) {
      this.geo.detener(this.idVigilancia);
      this.idVigilancia = null;
    }
    this.compartiendo.set(false);
  }

  /** Emergencia: guarda la ubicación actual marcada como alerta (aunque no esté compartiendo). */
  async alertar(correo: string): Promise<boolean> {
    try {
      const c = await this.geo.obtenerPosicion();
      this.guardar(correo, { ...c, fecha: new Date().toISOString(), alerta: true });
      return true;
    } catch {
      return false;
    }
  }

  private registrarPeriodico(correo: string, c: Coordenadas): void {
    const ahora = Date.now();
    if (ahora - this.ultimoMs < INTERVALO_MS) {
      return;
    }
    this.ultimoMs = ahora;
    this.guardar(correo, { ...c, fecha: new Date(ahora).toISOString() });
  }

  private guardar(correo: string, punto: PuntoUbicacion): void {
    const actual = this.leer();
    actual[correo] = [...(actual[correo] ?? []), punto].slice(-MAX_PUNTOS);
    this.todos.set(actual);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(actual));
    } catch {
      /* almacenamiento no disponible */
    }
  }

  private leer(): Historiales {
    try {
      return JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Historiales;
    } catch {
      return {};
    }
  }
}
