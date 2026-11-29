import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TarjetaCompartir } from '../../componentes/tarjeta-compartir/tarjeta-compartir';
import { TarjetaUbicacion } from '../../componentes/tarjeta-ubicacion/tarjeta-ubicacion';
import { InfoClima } from '../../modelos/modelos';
import { Auth } from '../../servicios/auth';
import { Clima } from '../../servicios/clima';
import { Datos } from '../../servicios/datos';
import { Rastreo } from '../../servicios/rastreo';

type EstadoClima = 'cargando' | 'ok' | 'error';

@Component({
  selector: 'app-inicio',
  imports: [TarjetaUbicacion, TarjetaCompartir, RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  private readonly auth = inject(Auth);
  private readonly clima = inject(Clima);
  private readonly rastreo = inject(Rastreo);
  protected readonly datos = inject(Datos);
  protected readonly esAdulto = this.auth.rol() !== 'cuidador';

  protected readonly detalleAbierto = signal(false);
  protected readonly estadoClima = signal<EstadoClima>('cargando');
  protected readonly infoClima = signal<InfoClima | null>(null);
  protected readonly alertaEnviada = signal(false);
  protected readonly mensajeAlerta = signal('');

  protected readonly nombre = this.auth.sesion()?.nombre.split(' ')[0] ?? '';
  protected readonly saludo = this.calcularSaludo();
  protected readonly recomendaciones = [
    'Toma tus medicamentos a la hora indicada',
    'Bebe al menos 6 vasos de agua',
    'Sal a caminar 15 minutos',
  ];

  constructor() {
    this.cargarClima();
  }

  protected cargarClima(): void {
    this.estadoClima.set('cargando');
    this.clima.consultar().subscribe({
      next: (info) => {
        this.infoClima.set(info);
        this.estadoClima.set('ok');
      },
      error: () => this.estadoClima.set('error'),
    });
  }

  protected alternarDetalle(): void {
    this.detalleAbierto.update((v) => !v);
  }

  /** Emergencia: guarda la ubicación actual como alerta para que el cuidador la vea en Seguimiento. */
  protected async pedirAyuda(): Promise<void> {
    const correo = this.auth.sesion()?.correo;
    const enviada = correo ? await this.rastreo.alertar(correo) : false;
    this.alertaEnviada.set(enviada);
    this.mensajeAlerta.set(
      enviada
        ? 'Alerta enviada al cuidador con tu ubicación.'
        : 'No pudimos obtener tu ubicación. Permite la ubicación en el navegador o llama a tu cuidador.',
    );
    setTimeout(() => {
      this.alertaEnviada.set(false);
      this.mensajeAlerta.set('');
    }, 5000);
  }

  private calcularSaludo(): string {
    const hora = new Date().getHours();
    if (hora < 12) return 'Buenos días';
    return hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  }
}
