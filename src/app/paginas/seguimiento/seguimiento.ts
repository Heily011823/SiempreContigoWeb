import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, ElementRef, inject, signal, untracked, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import * as L from 'leaflet';
import { PuntoUbicacion } from '../../modelos/modelos';
import { Auth } from '../../servicios/auth';
import { Geolocalizacion } from '../../servicios/geolocalizacion';
import { Rastreo } from '../../servicios/rastreo';

@Component({
  selector: 'app-seguimiento',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './seguimiento.html',
  styleUrl: './seguimiento.css',
})
export class Seguimiento {
  private readonly fb = inject(FormBuilder);
  private readonly geo = inject(Geolocalizacion);
  private readonly rastreo = inject(Rastreo);
  protected readonly auth = inject(Auth);
  private readonly contenedor = viewChild<ElementRef<HTMLDivElement>>('mapa');
  private mapa?: L.Map;
  private contenedorMapa?: HTMLElement;
  private readonly capa = L.layerGroup();

  protected readonly error = signal('');
  protected readonly form = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });

  protected readonly puntos = computed<PuntoUbicacion[]>(() => {
    const adulto = this.auth.adultoVinculado();
    return adulto ? this.rastreo.historial(adulto.correo) : [];
  });
  protected readonly ultimo = computed(() => this.puntos().at(-1) ?? null);
  /** Los 10 puntos más recientes, con la sede más cercana a cada uno para dar contexto. */
  protected readonly recorrido = computed(() =>
    [...this.puntos()]
      .reverse()
      .slice(0, 10)
      .map((punto) => ({ punto, cerca: this.geo.sedeMasCercana(punto) })),
  );

  constructor() {
    effect(() => {
      const cont = this.contenedor()?.nativeElement ?? null;
      const puntos = this.puntos();
      untracked(() => this.dibujar(cont, puntos));
    });
    inject(DestroyRef).onDestroy(() => this.mapa?.remove());
  }

  protected vincular(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const ok = this.auth.vincular(this.form.getRawValue().codigo);
    this.error.set(ok ? '' : 'No encontramos un adulto mayor con ese código.');
    if (ok) this.form.reset();
  }

  protected desvincular(): void {
    this.auth.desvincular();
  }

  protected centrar(p: PuntoUbicacion): void {
    this.mapa?.setView([p.lat, p.lng], 17);
  }

  private dibujar(cont: HTMLElement | null, puntos: PuntoUbicacion[]): void {
    if (!cont) {
      this.mapa?.remove();
      this.mapa = undefined;
      this.contenedorMapa = undefined;
      return;
    }
    if (!this.mapa || this.contenedorMapa !== cont) {
      this.mapa?.remove();
      this.mapa = L.map(cont).setView([5.0689, -75.5174], 13);
      this.contenedorMapa = cont;
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(this.mapa);
      this.capa.addTo(this.mapa);
    }
    this.capa.clearLayers();
    if (puntos.length === 0) return;

    const ruta = puntos.map((p): L.LatLngTuple => [p.lat, p.lng]);
    L.polyline(ruta, { color: '#08798a', weight: 3, dashArray: '6 6' }).addTo(this.capa);
    puntos.forEach((p, i) => {
      const esUltimo = i === puntos.length - 1;
      L.circleMarker([p.lat, p.lng], {
        radius: esUltimo ? 10 : 5,
        color: '#fff',
        weight: 2,
        fillColor: p.alerta ? '#b5200d' : esUltimo ? '#c0392b' : '#08798a',
        fillOpacity: 1,
      })
        .bindTooltip(esUltimo ? 'Última ubicación' : p.alerta ? 'Alerta de emergencia' : 'Estuvo aquí')
        .addTo(this.capa);
    });
    this.mapa.fitBounds(L.latLngBounds(ruta), { padding: [40, 40], maxZoom: 17 });
  }
}
