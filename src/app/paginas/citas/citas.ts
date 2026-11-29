import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Datos } from '../../servicios/datos';

@Component({
  selector: 'app-citas',
  imports: [ReactiveFormsModule],
  templateUrl: './citas.html',
})
export class Citas {
  private readonly fb = inject(FormBuilder);
  protected readonly datos = inject(Datos);

  protected readonly formularioAbierto = signal(false);
  protected readonly aviso = signal('');

  protected readonly form = this.fb.nonNullable.group({
    medico: ['', [Validators.required, Validators.minLength(3)]],
    especialidad: ['', Validators.required],
    fecha: ['', Validators.required],
    hora: ['', Validators.required],
  });

  protected alternarFormulario(): void {
    this.formularioAbierto.update((abierto) => !abierto);
    this.aviso.set('');
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const cita = this.form.getRawValue();

    this.datos.agregarCita({
      ...cita,
      medico: cita.medico.trim(),
      especialidad: cita.especialidad.trim(),
      estado: 'Próxima',
    });

    this.form.reset();
    this.formularioAbierto.set(false);
    this.aviso.set('Cita agregada correctamente.');
  }

  protected eliminarCita(indice: number): void {
      this.datos.eliminarCita(indice);
      this.aviso.set('Cita eliminada correctamente.');
  }

  protected invalido(campo: string): boolean {
    const control = this.form.get(campo);
    return !!control && control.invalid && control.touched;
  }

  protected formatearFecha(fecha: string): string {
    if (!fecha.includes('-')) {
      return fecha;
    }

    const [anio, mes, dia] = fecha.split('-').map(Number);
    const fechaLocal = new Date(anio, mes - 1, dia);

    const formato = new Intl.DateTimeFormat('es-CO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(fechaLocal);

    const [diaSemana, resto] = formato.split(', ');

    return `${diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1)}, ${resto}`;
  }

  protected formatearHora(hora: string): string {
    if (!hora) {
      return '';
    }

    const [horas, minutos] = hora.split(':').map(Number);

    if (isNaN(horas) || isNaN(minutos)) {
      return hora;
    }

    const periodo = horas >= 12 ? 'p. m.' : 'a. m.';
    const hora12 = horas % 12 || 12;

    return `${hora12}:${String(minutos).padStart(2, '0')} ${periodo}`;
  }
  
}
