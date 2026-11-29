import { Component, computed, inject, input, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../servicios/auth';

interface OpcionMenu {
  ruta: string;
  texto: string;
  icono: string;
}

@Component({
  selector: 'app-menu',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './menu.html',
  styleUrl: './menu.css',
})
export class Menu {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly abierto = input(false);
  readonly cerrar = output<void>();

  private readonly base: readonly OpcionMenu[] = [
    { ruta: '/', texto: 'Inicio', icono: 'images/Inicio.png' },
    { ruta: '/citas', texto: 'Citas', icono: 'images/cita-medica.png' },
    { ruta: '/medicamentos', texto: 'Medicamentos', icono: 'images/Medicamentos.png' },
    { ruta: '/recordatorios', texto: 'Recordatorios', icono: 'images/Recordatorios.png' },
    { ruta: '/voz', texto: 'Lectura de voz', icono: 'images/Lecturadevoz.png' },
  ];

  /** El cuidador tiene una opción más: ver dónde está su adulto mayor. */
  protected readonly opciones = computed<readonly OpcionMenu[]>(() =>
    this.auth.rol() === 'cuidador'
      ? [this.base[0], { ruta: '/seguimiento', texto: 'Seguimiento', icono: 'images/usuario.png' }, ...this.base.slice(1)]
      : this.base,
  );

  protected salir(): void {
    this.auth.cerrarSesion();
    this.cerrar.emit();
    this.router.navigate(['/login']);
  }
}
