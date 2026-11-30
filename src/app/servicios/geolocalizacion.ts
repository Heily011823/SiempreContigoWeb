import { Injectable } from '@angular/core';
import { Coordenadas, Sede, SedeCercana, TipoErrorGeo } from '../modelos/modelos';

export const CENTRO_MANIZALES: Coordenadas = { lat: 5.0689, lng: -75.5174 };

/** Clínicas de Manizales donde el adulto mayor puede recibir atención. */
export const SEDES: readonly Sede[] = [
  { nombre: 'Clínica de La Presentación', lat: 5.06588, lng: -75.5017 },
  { nombre: 'Hospital de Caldas (SES)', lat: 5.06295, lng: -75.50093 },
  { nombre: 'Clínica Santillana', lat: 5.06056, lng: -75.49172 },
  { nombre: 'Clínica Avidanti Manizales', lat: 5.0837, lng: -75.52602 },
  { nombre: 'Hospital Santa Sofía de Caldas', lat: 5.05741, lng: -75.5299 },
];
@Injectable({ providedIn: 'root' })
export class Geolocalizacion {
  obtenerPosicion(): Promise<Coordenadas> {
    return new Promise((resolver, rechazar) => {
      if (!('geolocation' in navigator)) {
        rechazar('sin-soporte' as TipoErrorGeo);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (p) => resolver({ lat: p.coords.latitude, lng: p.coords.longitude }),
        (e) => rechazar(this.traducirError(e)),
        { enableHighAccuracy: true, timeout: 10000 },
      );
    });
  }

  /** Sigue la posición mientras la app esté abierta. Devuelve el id para detenerla (null si no hay soporte). */
  vigilar(alPunto: (c: Coordenadas) => void, alError: (t: TipoErrorGeo) => void): number | null {
    if (!('geolocation' in navigator)) {
      alError('sin-soporte');
      return null;
    }
    return navigator.geolocation.watchPosition(
      (p) => alPunto({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => alError(this.traducirError(e)),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  }

  detener(id: number): void {
    navigator.geolocation.clearWatch(id);
  }

  sedeMasCercana(origen: Coordenadas): SedeCercana {
    return SEDES.map((sede) => ({ sede, km: this.distanciaKm(origen, sede) })).reduce((a, b) =>
      b.km < a.km ? b : a,
    );
  }

  mensajeError(tipo: TipoErrorGeo): string {
    const mensajes: Record<TipoErrorGeo, string> = {
      'sin-soporte': 'Tu navegador no permite la geolocalización.',
      denegado: 'Negaste el permiso de ubicación. Actívalo en el navegador para ver tu sede más cercana.',
      'no-disponible': 'No se pudo determinar tu ubicación en este momento.',
      tiempo: 'La ubicación tardó demasiado en responder. Intenta de nuevo.',
    };
    return mensajes[tipo];
  }

  /** Fórmula de Haversine. */
  private distanciaKm(a: Coordenadas, b: Coordenadas): number {
    const rad = (g: number) => (g * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const h =
      Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  }

  private traducirError(e: GeolocationPositionError): TipoErrorGeo {
    if (e.code === e.PERMISSION_DENIED) return 'denegado';
    if (e.code === e.TIMEOUT) return 'tiempo';
    return 'no-disponible';
  }
}
