import { computed, Injectable, signal } from '@angular/core';
import { DatosRegistro, Rol, Usuario } from '../modelos/modelos';

const CLAVE_USUARIOS = 'sc_usuarios';
const CLAVE_SESION = 'sc_sesion';

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly usuarios = signal<Usuario[]>(
    (this.leerJson<Usuario[]>(CLAVE_USUARIOS, localStorage) ?? []).map((u) => this.normalizar(u)),
  );
  /** La sesión vive en sessionStorage: así dos pestañas pueden tener usuarios distintos (cuidador y adulto). */
  readonly sesion = signal<Usuario | null>(this.normalizarSesion(this.leerJson<Usuario>(CLAVE_SESION, sessionStorage)));
  readonly estaAutenticado = computed(() => this.sesion() !== null);
  readonly rol = computed<Rol | null>(() => this.sesion()?.rol ?? null);
  readonly adultoVinculado = computed<Usuario | null>(() => {
    const correo = this.sesion()?.adultoCorreo;
    return correo ? (this.usuarios().find((u) => u.correo === correo) ?? null) : null;
  });

  /** Devuelve false si el correo ya está registrado. */
  async registrar(datos: DatosRegistro): Promise<boolean> {
    const correo = datos.correo.trim().toLowerCase();
    if (this.usuarios().some((u) => u.correo === correo)) {
      return false;
    }
    const usuario: Usuario = {
      nombre: datos.nombre.trim(),
      correo,
      claveHash: await this.cifrar(datos.clave),
      rol: datos.rol,
      ...(datos.rol === 'adulto' ? { codigo: this.generarCodigo() } : {}),
    };
    this.usuarios.update((lista) => [...lista, usuario]);
    this.guardarJson(CLAVE_USUARIOS, this.usuarios(), localStorage);
    return true;
  }

  /** Valida las credenciales contra los usuarios registrados y abre la sesión. */
  async iniciarSesion(correo: string, clave: string): Promise<boolean> {
    const hash = await this.cifrar(clave);
    const usuario = this.usuarios().find(
      (u) => u.correo === correo.trim().toLowerCase() && u.claveHash === hash,
    );
    if (!usuario) {
      return false;
    }
    this.sesion.set(usuario);
    this.guardarJson(CLAVE_SESION, usuario, sessionStorage);
    return true;
  }

  cerrarSesion(): void {
    this.sesion.set(null);
    try {
      sessionStorage.removeItem(CLAVE_SESION);
    } catch {
      /* almacenamiento no disponible */
    }
  }

  /** Un cuidador se vincula con un adulto mayor usando el código de este. Devuelve false si no existe. */
  vincular(codigo: string): boolean {
    const actual = this.sesion();
    const adulto = this.usuarios().find((u) => u.rol === 'adulto' && u.codigo === codigo.trim().toUpperCase());
    if (!actual || actual.rol !== 'cuidador' || !adulto) {
      return false;
    }
    this.actualizarSesion({ ...actual, adultoCorreo: adulto.correo });
    return true;
  }

  desvincular(): void {
    const actual = this.sesion();
    if (actual) {
      this.actualizarSesion({ ...actual, adultoCorreo: undefined });
    }
  }

  private actualizarSesion(usuario: Usuario): void {
    this.usuarios.update((lista) => lista.map((u) => (u.correo === usuario.correo ? usuario : u)));
    this.guardarJson(CLAVE_USUARIOS, this.usuarios(), localStorage);
    this.sesion.set(usuario);
    this.guardarJson(CLAVE_SESION, usuario, sessionStorage);
  }

  private generarCodigo(): string {
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const azar = crypto.getRandomValues(new Uint8Array(6));
    return Array.from(azar, (n) => letras[n % letras.length]).join('');
  }

  /** Los usuarios creados antes de existir los perfiles se tratan como adultos mayores. */
  private normalizar(u: Usuario): Usuario {
    return { ...u, rol: u.rol ?? 'adulto' };
  }

  private normalizarSesion(u: Usuario | null): Usuario | null {
    return u ? this.normalizar(u) : null;
  }

  /** SHA-256 con la API del navegador (requiere https o localhost). */
  private async cifrar(texto: string): Promise<string> {
    if (!globalThis.crypto?.subtle) {
      return texto;
    }
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
    return Array.from(new Uint8Array(bytes))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  private leerJson<T>(clave: string, almacen: Storage): T | null {
    try {
      const texto = almacen.getItem(clave);
      return texto ? (JSON.parse(texto) as T) : null;
    } catch {
      return null;
    }
  }

  private guardarJson(clave: string, valor: unknown, almacen: Storage): void {
    try {
      almacen.setItem(clave, JSON.stringify(valor));
    } catch {
      /* almacenamiento no disponible */
    }
  }
}
