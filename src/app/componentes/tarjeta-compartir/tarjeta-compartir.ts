import { Component, inject } from '@angular/core';
import { Auth } from '../../servicios/auth';
import { Rastreo } from '../../servicios/rastreo';

@Component({
  selector: 'app-tarjeta-compartir',
  templateUrl: './tarjeta-compartir.html',
  styleUrl: './tarjeta-compartir.css',
})
export class TarjetaCompartir {
  private readonly auth = inject(Auth);
  protected readonly rastreo = inject(Rastreo);
  protected readonly usuario = this.auth.sesion;

  protected alternar(): void {
    const correo = this.usuario()?.correo;
    if (!correo) return;
    if (this.rastreo.compartiendo()) {
      this.rastreo.detener();
    } else {
      this.rastreo.iniciar(correo);
    }
  }
}
